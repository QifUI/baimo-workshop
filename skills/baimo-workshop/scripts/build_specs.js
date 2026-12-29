'use strict';

const fs = require('node:fs');
const path = require('node:path');

const WHITE_MODEL_VIEW_IDS = ['side', 'front', 'top', 'iso', 'detail'];
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.bmp'];

function parseArgs(argv) {
  const opts = { spec: '', outDir: '.' };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--spec' && i + 1 < argv.length) opts.spec = argv[++i];
    else if (a === '--out-dir' && i + 1 < argv.length) opts.outDir = argv[++i];
  }
  return opts;
}

function validateAndCalibrateProject(project) {
  if (!project || typeof project !== 'object') {
    throw new Error('Project specification must be a JSON object.');
  }
  if (typeof project.id !== 'string' || !/^[a-z0-9][a-z0-9_-]*$/.test(project.id)) {
    throw new Error('Invalid or missing project.id.');
  }
  if (!project.meta || !project.meta.code || !project.meta.name) {
    throw new Error('project.meta.code and project.meta.name are required.');
  }
  if (!project.views || typeof project.views !== 'object') {
    throw new Error('project.views is required.');
  }

  for (const viewId of WHITE_MODEL_VIEW_IDS) {
    const v = project.views[viewId];
    if (!v) throw new Error(`Missing view "${viewId}" in project.views.`);
    const b = v.bounds;
    if (
      !b ||
      typeof b.left !== 'number' ||
      typeof b.right !== 'number' ||
      typeof b.top !== 'number' ||
      typeof b.bottom !== 'number' ||
      b.left < 0 ||
      b.right > 100 ||
      b.left >= b.right ||
      b.top < 0 ||
      b.bottom > 100 ||
      b.top >= b.bottom
    ) {
      throw new Error(`Invalid bounds on view "${viewId}".`);
    }

    const spanPctX = b.right - b.left;
    const spanPctY = b.bottom - b.top;
    if ((!v.frameWidthMm || v.frameWidthMm <= 0) && typeof v.deviceSpanXMm === 'number') {
      v.frameWidthMm = Math.round(v.deviceSpanXMm / (spanPctX / 100));
    }
    if ((!v.frameHeightMm || v.frameHeightMm <= 0) && typeof v.deviceSpanYMm === 'number') {
      v.frameHeightMm = Math.round(v.deviceSpanYMm / (spanPctY / 100));
    }
  }

  return project;
}

function getImageExtension(src) {
  const ext = path.extname(String(src || '')).toLowerCase();
  return IMAGE_EXTENSIONS.includes(ext) && ext !== '.jpeg' ? ext.slice(1) : 'jpg';
}

function getSingleViewFilenames(project) {
  const prefix = project.meta.code.replace(/-/g, '_');
  const getExt = (id) => getImageExtension(project.views[id].src);
  return {
    side: `01_${prefix}_side_ortho.${getExt('side')}`,
    front: `02_${prefix}_front_ortho.${getExt('front')}`,
    top: `03_${prefix}_top_ortho.${getExt('top')}`,
    iso: `04_${prefix}_iso_clay.${getExt('iso')}`,
    detail: `05_${prefix}_structure_detail.${getExt('detail')}`,
  };
}

function buildSpecJsonPayload(project) {
  const fileNames = getSingleViewFilenames(project);
  return {
    projectId: project.id,
    product: `${project.meta.code} ${project.meta.enName || project.meta.name}`,
    projection: 'ISO First-Angle (Orthographic)',
    unit: 'mm',
    coordinateSystem: {
      origin: [
        project.coordinateOriginNote && project.coordinateOriginNote.xAxis,
        project.coordinateOriginNote && project.coordinateOriginNote.yAxis,
        project.coordinateOriginNote && project.coordinateOriginNote.zAxis,
      ]
        .filter(Boolean)
        .join('; '),
      axes: {
        X: `Length / Span (${project.meta.lengthMm} mm)`,
        Y: `Width / Symmetry (${project.meta.widthMm} mm)`,
        Z: `Ground-to-Top Elevation (0..${project.meta.totalHeightMm} mm)`,
      },
      keyDatumPlanesMm: project.datumJsonPlanes || {},
    },
    imagePlaneCalibration: WHITE_MODEL_VIEW_IDS.map((id) => ({
      viewId: id,
      code: project.views[id].code,
      title: project.views[id].title,
      filename: fileNames[id],
      calibratedPlaneMm: {
        width: project.views[id].frameWidthMm,
        height: project.views[id].frameHeightMm,
      },
      deviceBoundsPercent: project.views[id].bounds,
    })),
    clayStyle: project.clayStyle || {},
    specs: project.specs || [],
    detailHotspots: project.detailHotspots || [],
  };
}

function generateSpecMarkdown(project) {
  const fileNames = getSingleViewFilenames(project);
  const viewRows = WHITE_MODEL_VIEW_IDS.map((id) => {
    const v = project.views[id];
    const plane =
      id === 'iso' || id === 'detail'
        ? '体量光影 / 局部曲面参照'
        : `${v.frameWidthMm} × ${v.frameHeightMm} mm`;
    const planeAxis =
      id === 'side'
        ? 'X-Z 正交面（右侧/左侧视口）'
        : id === 'front'
          ? 'Y-Z 正交面（前视口）'
          : id === 'top'
            ? 'X-Y 正交面（顶视口）'
            : id === 'iso'
              ? '3/4 透视体量与曲面光影对照'
              : '关键结构细节与分模缝参照';
    return `| ${v.code} | \`${fileNames[id]}\` | ${v.title} | ${plane} | ${planeAxis} |`;
  });

  const specRows = (project.specs || []).map(
    (s) => `| ${s.label} | ${s.original} | **${s.upgraded}** | ${s.unit || '—'} | ${s.note} |`
  );
  const changeBullets = (project.changeSummary || []).map(
    (item) => `- **${item.index}. ${item.title}**：${item.detail}`
  );
  const detailBullets = (project.detailHotspots || []).map(
    (h, idx) =>
      `### ${idx + 1}. ${h.title}\n- **工程指标**：${h.spec}\n- **建模指导**：${h.modelingTip}`
  );
  const datumBullets = (project.datumPlanes || []).map(
    (d) => `  - \`${d.zLabel}\`：${d.description}`
  );
  const cmfRows = (project.cmfRows || []).map(
    (r) =>
      `| ${r.group} | ${r.material} | \`${r.hex}\` | \`${r.metallic}\` | \`${r.roughness}\` | ${r.note} |`
  );

  return [
    `# ${project.meta.code} ${project.meta.name} · 3D 建模高端白模规格书`,
    '',
    '> 本文档用于指导 **Rhino / Blender / SolidWorks / Alias** 后续三维建模、曲面分模与高端工业设计白模渲染交付。',
    '',
    '## 1. 抠图净化与白模重塑要点',
    '',
    ...changeBullets,
    '',
    '## 2. 世界坐标系与基准面定义（Coordinate System & Datum）',
    '',
    '- **建模单位**：毫米（`mm`）',
    '- **投影规范**：ISO 第一角投影（First-Angle Projection）',
    `  - ${(project.coordinateOriginNote && project.coordinateOriginNote.xAxis) || ''}`,
    `  - ${(project.coordinateOriginNote && project.coordinateOriginNote.yAxis) || ''}`,
    `  - ${(project.coordinateOriginNote && project.coordinateOriginNote.zAxis) || ''}`,
    '- **关键水平基准面**：',
    ...datumBullets,
    '',
    '## 3. 关键工程尺寸对照表（mm）',
    '',
    '| 参数项 | 原图实拍状态 | 白模工程规格 | 单位 | 建模与工程备注 |',
    '| --- | --- | --- | --- | --- |',
    ...specRows,
    '',
    '## 4. 白模参考图导入与视口 1:1 校准参数',
    '',
    '| 编号 | 文件名 | 视图类型 | 1:1 背景图框尺寸 | 目标视口与用途 |',
    '| --- | --- | --- | --- | --- |',
    ...viewRows,
    '',
    '## 5. 总成结构拆解（Assembly Tree）',
    '',
    '```text',
    ...(project.assemblyTreeLines || []),
    '```',
    '',
    '## 6. 曲面细节与分模规范',
    '',
    ...detailBullets,
    '',
    '## 7. 白模渲染材质基线（Clay / CMF）',
    '',
    '| 部件分组 | 材质命名 | 参考色值 | 金属度 | 粗糙度 | 视觉特征 |',
    '| --- | --- | --- | --- | --- | --- |',
    ...cmfRows,
    '',
  ].join('\n');
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.spec) {
    throw new Error('Usage: node scripts/build_specs.js --spec <project.json> --out-dir <dir>');
  }
  const resolvedSpec = path.resolve(opts.spec);
  const raw = JSON.parse(fs.readFileSync(resolvedSpec, 'utf8'));
  const project = validateAndCalibrateProject(raw);

  const outDir = path.resolve(opts.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  const mdPath = path.join(outDir, `${project.meta.code}_Modeling_Spec.md`);
  const jsonPath = path.join(outDir, `${project.meta.code}_Modeling_Specs_mm.json`);

  fs.writeFileSync(mdPath, generateSpecMarkdown(project), 'utf8');
  fs.writeFileSync(jsonPath, JSON.stringify(buildSpecJsonPayload(project), null, 2), 'utf8');

  process.stdout.write(
    `${JSON.stringify({ status: 'ok', projectId: project.id, mdPath, jsonPath }, null, 2)}\n`
  );
}

if (require.main === module) {
  main();
}

module.exports = {
  WHITE_MODEL_VIEW_IDS,
  IMAGE_EXTENSIONS,
  getImageExtension,
  validateAndCalibrateProject,
  getSingleViewFilenames,
  buildSpecJsonPayload,
  generateSpecMarkdown,
};
