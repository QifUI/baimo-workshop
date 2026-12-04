# BaimoProject JSON 数据契约与校准数学公式

## 1. 像素包围盒测量算法（纯 JS 内置实测）

技能包已内置纯 Node.js 标准库实现的 `scripts/measure_bounds.js`（支持 PNG / Baseline JPEG / BMP，无任何子进程或外网调用），可直接执行上述像素测算并一键写回 JSON：

```bash
node scripts/measure_bounds.js --spec ./<projectId>.json --write
```

算法逻辑如下（适用于 4:3 白底白模图像，建议 `1200×900` 或接近比例）：
1. 取图像四角各 `8×8` 像素区域的中位 RGB 值，记为背景基准色 `(bgR, bgG, bgB)`。
2. 跳过外围 `2px` 边缘噪点，计算图内每个像素与背景基准色的最大通道差 `max(|R - bgR|, |G - bgG|, |B - bgB|)`；差值大于阈值 `delta = 16` 的像素记为前景（透明像素跳过）。
3. 按列与按行统计前景像素数量，过滤每行/每列前景像素 `< 3` 的微弱噪点后，记录最左 `minX`、最右 `maxX`、最上 `minY`、最下 `maxY`。
4. 换算为归一化百分比边界（保留 1 位小数，取值 `0..100`）：
   - `left   = round((minX / width) * 100, 1)`
   - `right  = round(((maxX + 1) / width) * 100, 1)`
   - `top    = round((minY / height) * 100, 1)`
   - `bottom = round(((maxY + 1) / height) * 100, 1)`

> **精度说明**：使用内置 `scripts/measure_bounds.js` 时可达到像素级实测精度；仅当运行在禁止一切脚本的纯 Markdown 环境中时，才回退为目测估算或由图像工具按上述公式测算填入。

---

## 2. 1:1 CAD 图框物理跨度反算公式

设成品物理外形尺寸（单位 `mm`）：
- `lengthMm`：X 轴总跨度（侧视图横向 & 顶视图横向）
- `widthMm`：Y 轴总跨度（正视图横向 & 顶视图纵向）
- `totalHeightMm`：Z 轴总高度（侧视图纵向 & 正视图纵向）

根据上一步测出的 `bounds` 计算整张 4:3 图框所对应的现实物理宽高（`mm`）：

```text
spanPctX = bounds.right - bounds.left
spanPctY = bounds.bottom - bounds.top

frameWidthMm  = Math.round(deviceSpanXMm / (spanPctX / 100))
frameHeightMm = Math.round(deviceSpanYMm / (spanPctY / 100))
```

各视图轴向与物理跨度对应关系（ISO 第一角投影）：
- **`side`（侧视图）**：`axisX: 'X'`, `axisY: 'Z'`, `deviceSpanXMm = lengthMm`, `deviceSpanYMm = totalHeightMm`
- **`front`（正视图）**：`axisX: 'Y'`, `axisY: 'Z'`, `deviceSpanXMm = widthMm`, `deviceSpanYMm = totalHeightMm`
- **`top`（顶视图）**：`axisX: 'X'`, `axisY: 'Y'`, `deviceSpanXMm = lengthMm`, `deviceSpanYMm = widthMm`
- **`iso`（45° 等轴测）**：`axisX: 'X'`, `axisY: 'Z'`, `deviceSpanXMm = lengthMm`, `deviceSpanYMm = totalHeightMm`
- **`detail`（局部特写）**：`axisX: 'X'`, `axisY: 'Z'`，填写特写局部的合理物理跨度（如 `Math.round(lengthMm * 0.65)` 与 `Math.round(totalHeightMm * 0.65)`）——此为估算值，非实测标定；严格意义上的 1:1 仅适用于 `side` / `front` / `top` / `iso` 四张视图。

---

## 3. 完整 JSON 结构参考

`src` 和 `originalImagePath` 建议使用相对路径（如 `./white_models/side.jpg` 或 `./original.jpg`），便于随工作区整体打包迁移。

```json
{
  "id": "lowercase_slug",
  "shortLabel": "侧栏短名称",
  "subtitle": "项目副标题与材质概述",
  "materialFootnote": "材质说明脚标",
  "blueprintSummary": {
    "dimensions": "136 × 136 × 168 mm",
    "modules": "模块1 · 模块2 · 模块3",
    "cmf": "哑光陶瓷白 + 冷灰嵌件"
  },
  "detailPanelSubtitle": "V-05 · 结构与分模解析",
  "detailPanelTitle": "特写解析标题",
  "detailPanelDescription": "特写建模重点说明",
  "originalImagePath": "./original.jpg",
  "originalImageAlt": "原始参考图",
  "originalImageTag": "原图环境与主要形态说明",
  "meta": {
    "code": "ProdCode-T1",
    "name": "产品中文名称",
    "enName": "Product English Name",
    "lengthMm": 136,
    "widthMm": 136,
    "bodyHeightMm": 114,
    "totalHeightMm": 168
  },
  "coordinateOriginNote": {
    "xAxis": "X 轴原点说明",
    "yAxis": "Y 轴原点说明",
    "zAxis": "Z = 0 基准面说明"
  },
  "datumPlanes": [
    { "zLabel": "Z = 0 mm", "description": "地面接触面" }
  ],
  "datumJsonPlanes": {
    "groundPlane": 0,
    "topMax": 168
  },
  "views": {
    "side": {
      "id": "side",
      "code": "V-01",
      "title": "侧视主视图 (Right Ortho)",
      "enTitle": "Orthographic Side Elevation",
      "projectionNote": "90° 正交侧视 · Z=0 接地",
      "src": "./side_ortho.jpg",
      "frameWidthMm": 280,
      "frameHeightMm": 196,
      "deviceSpanXMm": 136,
      "deviceSpanYMm": 168,
      "bounds": { "left": 25.8, "right": 74.2, "top": 7.6, "bottom": 93.4 },
      "axisX": "X",
      "axisY": "Z",
      "dimensions": []
    },
    "front": { "...": "同上" },
    "top": { "...": "同上" },
    "iso": { "...": "同上" },
    "detail": { "...": "同上" }
  },
  "specs": [
    {
      "id": "total_dims",
      "label": "整机外形尺寸",
      "original": "实拍未标尺",
      "upgraded": "136 × 136 × 168",
      "unit": "mm",
      "changed": false,
      "note": "估算基准（按实物微调）"
    }
  ],
  "detailHotspots": [
    {
      "id": "h1",
      "x": 50,
      "y": 48,
      "title": "关键结构名称",
      "spec": "0.6 mm 分模缝 / R2 倒角",
      "modelingTip": "G2 曲率连续扫掠后做差集开槽"
    }
  ],
  "changeSummary": [
    {
      "index": "01",
      "title": "背景与光照净化",
      "detail": "去除原图环境光影，重构统一白模棚拍照明。"
    }
  ],
  "assemblyTreeLines": [
    "ProdCode_Master_Assembly",
    "├── 01_Main_Housing",
    "└── 02_Base_Assembly"
  ],
  "cmfRows": [
    {
      "group": "主外壳",
      "material": "哑光陶瓷白 (Matte Ceramic White)",
      "hex": "#EEF0F4",
      "metallic": "0.00",
      "roughness": "0.42",
      "note": "柔和漫反射突出形体转折"
    }
  ],
  "clayStyle": {
    "primaryShell": { "name": "Matte Ceramic White", "hex": "#EEF0F4", "roughness": 0.42 },
    "ergonomicPads": { "name": "Cool Matte Silicone Grey", "hex": "#C2C8D2", "roughness": 0.56 },
    "structuralJoints": { "name": "Dark Graphite", "hex": "#454C56", "metallic": 0.25, "roughness": 0.42 }
  }
}
```
