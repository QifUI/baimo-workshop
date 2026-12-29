'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const {
  WHITE_MODEL_VIEW_IDS,
  IMAGE_EXTENSIONS,
  getImageExtension,
  validateAndCalibrateProject,
  getSingleViewFilenames,
  buildSpecJsonPayload,
  generateSpecMarkdown,
} = require('./build_specs.js');

function parseArgs(argv) {
  const opts = { spec: '', out: '', imagesDir: '', original: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--spec' && i + 1 < argv.length) opts.spec = argv[++i];
    else if (a === '--out' && i + 1 < argv.length) opts.out = argv[++i];
    else if (a === '--images-dir' && i + 1 < argv.length) opts.imagesDir = argv[++i];
    else if (a === '--original' && i + 1 < argv.length) opts.original = argv[++i];
  }
  return opts;
}

function buildCrc32Table() {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
}

const CRC_TABLE = buildCrc32Table();

function computeCrc32(buf) {
  if (typeof zlib.crc32 === 'function') {
    return zlib.crc32(buf) >>> 0;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries) {
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf8');
    const rawBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, 'utf8');
    const crc = computeCrc32(rawBuf);
    const compBuf = zlib.deflateRawSync(rawBuf, { level: 6 });

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compBuf.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, nameBuf, compBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compBuf.length, 20);
    centralHeader.writeUInt32LE(rawBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compBuf.length;
  }

  const centralSize = centralChunks.reduce((sum, b) => sum + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, ...centralChunks, eocd]);
}

function resolveImageFile(srcValue, specDir, imagesDir, projectId, viewId) {
  const candidates = [];
  if (srcValue) {
    if (path.isAbsolute(srcValue)) candidates.push(srcValue);
    candidates.push(path.resolve(specDir, srcValue));
    if (imagesDir) {
      candidates.push(path.join(imagesDir, path.basename(srcValue)));
    }
  }
  if (imagesDir) {
    for (const ext of IMAGE_EXTENSIONS) {
      candidates.push(path.join(imagesDir, `${projectId}_${viewId}${ext}`));
      candidates.push(path.join(imagesDir, `${viewId}${ext}`));
    }
  }
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return '';
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.spec || !opts.out) {
    throw new Error(
      'Usage: node scripts/export_kit_zip.js --spec <project.json> --out <output.zip> [--images-dir <dir>] [--original <path>]'
    );
  }

  const resolvedSpec = path.resolve(opts.spec);
  const specDir = path.dirname(resolvedSpec);
  const imagesDir = opts.imagesDir ? path.resolve(opts.imagesDir) : '';
  const project = validateAndCalibrateProject(JSON.parse(fs.readFileSync(resolvedSpec, 'utf8')));

  // Resolve fallbacks before naming the files in both specs and the archive.
  for (const id of WHITE_MODEL_VIEW_IDS) {
    const view = project.views[id];
    const abs = resolveImageFile(view.src, specDir, imagesDir, project.id, id);
    if (!abs) throw new Error(`Missing image file for view "${id}": ${view.src}`);
    view.src = abs;
  }

  const filenames = getSingleViewFilenames(project);
  const rootName = `${project.meta.code}_WhiteModel_Modeling_Kit`;

  const entries = [
    {
      name: `${rootName}/${project.meta.code}_Modeling_Spec.md`,
      data: generateSpecMarkdown(project),
    },
    {
      name: `${rootName}/${project.meta.code}_Modeling_Specs_mm.json`,
      data: JSON.stringify(buildSpecJsonPayload(project), null, 2),
    },
  ];

  for (const id of WHITE_MODEL_VIEW_IDS) {
    entries.push({
      name: `${rootName}/white_models/${filenames[id]}`,
      data: fs.readFileSync(project.views[id].src),
    });
  }

  let origAbs = '';
  if (opts.original && fs.existsSync(path.resolve(opts.original))) {
    origAbs = path.resolve(opts.original);
  } else if (project.originalImagePath) {
    origAbs = resolveImageFile(project.originalImagePath, specDir, imagesDir, project.id, 'original');
  }
  if (origAbs) {
    const ext = getImageExtension(origAbs);
    const origName = `00_${project.meta.code.replace(/-/g, '_')}_original_ref.${ext}`;
    entries.push({
      name: `${rootName}/white_models/${origName}`,
      data: fs.readFileSync(origAbs),
    });
  }

  const resolvedOut = path.resolve(opts.out);
  fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
  const zipBuf = buildZipBuffer(entries);
  fs.writeFileSync(resolvedOut, zipBuf);

  process.stdout.write(
    `${JSON.stringify(
      {
        status: 'exported',
        projectId: project.id,
        outputPath: resolvedOut,
        sizeBytes: zipBuf.byteLength,
        includedFiles: entries.map((e) => e.name),
      },
      null,
      2
    )}\n`
  );
}

main();
