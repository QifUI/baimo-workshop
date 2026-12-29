'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  buildSpecJsonPayload,
  generateSpecMarkdown,
} = require('../skills/baimo-workshop/scripts/build_specs.js');

function example() {
  const project = structuredClone(require('../examples/laocoon-v1.json'));
  project.views.side.src = 'side.BMP';
  project.views.front.src = 'front.webp';
  project.views.top.src = 'top.PNG';
  project.views.iso.src = 'iso.jpeg';
  project.views.detail.src = 'detail.jpg';
  return project;
}

test('both specs preserve BMP, WebP and PNG and normalize JPEG to jpg', () => {
  const project = example();
  const planes = buildSpecJsonPayload(project).imagePlaneCalibration;
  const names = planes.map((plane) => plane.filename);
  assert.deepEqual(
    names.map((name) => path.extname(name)),
    ['.bmp', '.webp', '.png', '.jpg', '.jpg']
  );
  const markdown = generateSpecMarkdown(project);
  for (const name of names) assert.ok(markdown.includes(name));
});

function exportKit(t, side) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'baimo-ext-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const project = example();
  project.views.side.src = 'missing.jpg';
  for (const name of [side, 'front.webp', 'top.PNG', 'iso.jpeg', 'detail.jpg', 'ref.WEBP']) {
    fs.writeFileSync(path.join(dir, name), name);
  }
  fs.writeFileSync(path.join(dir, 'project.json'), JSON.stringify(project));
  const script = require.resolve('../skills/baimo-workshop/scripts/export_kit_zip.js');
  const output = execFileSync(process.execPath, [
    script, '--spec', 'project.json', '--out', 'kit.zip', '--images-dir', '.', '--original', 'ref.WEBP',
  ], { cwd: dir, encoding: 'utf8' });
  return JSON.parse(output).includedFiles.map((file) => path.basename(file));
}

test('kit filenames follow resolved images, including directory fallbacks and the original', (t) => {
  const names = exportKit(t, 'side.png');
  assert.ok(names.includes('01_Laocoon_V1_side_ortho.png'));
  assert.ok(names.includes('02_Laocoon_V1_front_ortho.webp'));
  assert.ok(names.includes('00_Laocoon_V1_original_ref.webp'));
});

test('the images directory also accepts BMP views', (t) => {
  assert.ok(exportKit(t, 'side.bmp').includes('01_Laocoon_V1_side_ortho.bmp'));
});
