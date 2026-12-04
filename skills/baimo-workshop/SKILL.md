---
name: baimo-workshop
version: 1.1.0
description: >-
  Generate standardized industrial design matte clay white models (orthographic front/side/top,
  45-degree isometric, and macro detail close-up) from product photos, sketches, or text briefs,
  calibrate millimeter CAD specs and 1:1 viewport planes, package deliverable modeling kits as ZIP,
  and optionally build an interactive offline HTML workbench on demand. Use when the user asks to
  generate white models ("生成白模", "出三视图白模"), build CAD reference sheets ("工业设计三视图",
  "正交白模"), or export a 3D modeling reference kit.
---

# WalkOne 白模工坊 · 通用安全版 (`baimo-workshop`)

将任意产品实拍图、手绘草图或文字方案转化为**工业设计标准 5 视图哑光白模**、**毫米级工程规格书（Markdown + JSON）** 与 **3D 建模规范包 ZIP**，并在需要时现场生成**交互式离线白模预览页**。

---

## 工作流程

### Step 1：需求判断与尺寸定调（智能自适应）

1. **直接出图通道**：用户直接发图或明确产品形态，要求「做白模 / 出三视图」且未提结构改型时，**不打断确认**——结合工业设计人体工学与常见同类产品尺寸估算长×宽×高（`L × W × H mm`），在规格书里标注为「AI 估算基准，可按实物微调」，直接一条龙执行完所有步骤。
2. **先确认再出图通道**：仅当用户提出「结构改型 / 方案升级」且改动点模糊，或物体跨度极大难以判断时，先用 1 个简短问题确认核心尺寸与改动细节后再出图。
3. **默认视觉标准**：严格锁定 **5 视图哑光陶瓷白/冷灰粘土白模（纯白 `#FFFFFF` 棚拍底、无色漆、无发光数字、无水印/标尺文字）**；仅在用户明确要求时追加背/底/爆炸图或切换材质风格，见 [prompt-templates.md](./references/prompt-templates.md)。

---

### Step 2：两阶段锚定生图与视觉 QA 门禁

严格使用当前环境内置的图像生成/编辑能力，按两阶段顺序出图以避免多视图几何漂移：

1. **Stage 1（双锚点定形）**：仅传入原始参考图，生成：
   - `V-02` 正视正交白模（`ortho_front`，4:3 纯白底）
   - `V-04` 45° 等轴测白模（`iso_clay`，4:3 纯白底）
2. **Stage 1 视觉质检**：逐张查看 `V-02` 与 `V-04`，确认比例、按键/屏幕/接口相对位置忠实原图且无暖光、环境或彩漆残留；不达标立即修正重绘。
3. **Stage 2（锚定延展）**：同时传入 `[原图, 已验收的 V-02, 已验收的 V-04]` 作为参考，生成：
   - `V-01` 侧视正交白模（`ortho_side`，Z=0 接地与总高锁定对齐 `V-02`）
   - `V-03` 顶视正交白模（`ortho_top`，严格 90° 俯视、无透视露边）
   - `V-05` 关键结构微距特写（`detail_clay`，清晰呈现分模缝、倒角、按键与细节结构）
4. **Stage 2 视觉质检**：逐张检查五视图一致性（正/侧高度齐平、顶视对称匹配、无幻觉多余零件），不达标立刻定向重绘。

---

### Step 3：像素包围盒自动标定与 JSON 组装

1. 补齐坐标系原点、基准面、各视图 `src`/`deviceSpanXMm`/`deviceSpanYMm`、工程尺寸对照表（`specs`）、4 个 `V-05` 热点（`detailHotspots`）、总成树（`assemblyTreeLines`）与 CMF 基线，写入当前工作区 `<projectId>.json`。
2. 运行技能包内置的**纯 JS 零依赖像素测距脚本**（支持 PNG / Baseline JPEG / BMP，无子进程无外网），自动逐像素测量 4 张主视图的实体边界 `bounds: { left, right, top, bottom }`（取值 `0..100`）并按 [project-schema.md](./references/project-schema.md) 反算回写 `frameWidthMm` 与 `frameHeightMm`：
   ```bash
   node scripts/measure_bounds.js --spec ./<projectId>.json --write
   ```
   （也可单独测图：`node scripts/measure_bounds.js ./white_models/side.jpg ./white_models/front.jpg`；若处于无脚本可执行的纯对话环境，再按 `project-schema.md` 算法估算。）

> **精度说明**：`side`、`front`、`top`、`iso` 四张主视图由 `measure_bounds.js` 逐像素实测标定；`V-05` 微距视图的图框毫米仍采用 `0.65×` 估算值（默认跳过实测以免满幅特写覆写局部跨度），因此严格 1:1 CAD 对位请以三张正交视图为准。

---

### Step 4：生成工程规格书与 ZIP 建模规范包

使用技能包内置的纯数据安全脚本（仅依赖 Node.js 内置模块 `fs`/`path`/`zlib`）：

1. **校验参数并生成 Markdown / JSON 规格书**：
   ```bash
   node scripts/build_specs.js --spec ./<projectId>.json --out-dir ./output
   ```
2. **打包全部 5 视图白模、原图参考与双格式规格书为 ZIP**：
   ```bash
   node scripts/export_kit_zip.js --spec ./<projectId>.json --images-dir ./white_models --original ./original.jpg --out ./output/<CODE>_Modeling_Kit.zip
   ```

   示例验证（仓库根目录执行，示例项目 `examples/mushlight-t1.json`，MushLight-T1 蘑菇灯）：
   ```bash
   node skills/baimo-workshop/scripts/measure_bounds.js --spec ./examples/mushlight-t1.json
   node skills/baimo-workshop/scripts/build_specs.js --spec ./examples/mushlight-t1.json --out-dir ./output
   node skills/baimo-workshop/scripts/export_kit_zip.js --spec ./examples/mushlight-t1.json --out ./output/MushLight-T1_Modeling_Kit.zip
   ```

---

### Step 5：按需现场生成交互式白模工作台（可选）

仅当用户要求「生成网页预览页」「可双击打开的交互式白模工作台」时，按 [workbench-spec.md](./references/workbench-spec.md) 现场为当前项目生成单文件交互 HTML（严格保证全页面文字 `>= 16px` 且无角落堆砌小字）。

---

### Step 6：3D 建模软件对位指引（可选）

当用户询问如何将白模导入 **Rhino / Blender / SolidWorks** 进行曲面建模时，按 [cad-import-guide.md](./references/cad-import-guide.md) 提供对应软件的 1:1 底图与 `Z = 0` 对齐数值。
