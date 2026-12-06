# WalkOne 白模工坊 — Industrial Design 5-View Orthographic Clay & 1:1 CAD Skill (`baimo-workshop`)

<p align="center">
  <a href="https://github.com/QifUI/baimo-workshop/releases/tag/v1.1.0"><img src="https://img.shields.io/badge/version-v1.1.0-0f172a?style=flat-square" alt="Version v1.1.0"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-2563eb?style=flat-square" alt="MIT License"></a>
  <a href="https://github.com/QifUI/baimo-workshop/actions/workflows/ci.yml"><img src="https://github.com/QifUI/baimo-workshop/actions/workflows/ci.yml/badge.svg" alt="CI Status"></a>
  <a href="https://qifui.github.io/baimo-workshop/"><img src="https://img.shields.io/badge/Live_Demo-GitHub_Pages-059669?style=flat-square" alt="Live Demo"></a>
  <img src="https://img.shields.io/badge/Compatible-Claude_Code_%7C_Gemini_%7C_Antigravity_%7C_Cursor-1e293b?style=flat-square" alt="Compatible Agents">
</p>

<p align="center">
  <a href="https://qifui.github.io/baimo-workshop/"><strong>🌐 在线交互工作台演示 / Live Interactive Demo</strong></a> ·
  <a href="#中文说明">中文说明</a> ·
  <a href="#english-documentation">English</a> ·
  <a href="#preview-gallery">五视图详情 / Gallery</a> ·
  <a href="#installation">一键安装 / Install</a> ·
  <a href="#release-variants">发行版对比 / Variants</a>
</p>

<p align="center">
  <a href="https://qifui.github.io/baimo-workshop/">
    <img src="docs/assets/social-preview.png" alt="WalkOne Baimo Workshop — 5-View Orthographic Clay Renders & 1:1 Millimeter CAD Reference Kit" width="100%">
  </a>
</p>

> **一键安装 / Quick Install**（支持 Claude Code / Gemini / Antigravity / Codex / Cursor）
> ```bash
> npx skills add QifUI/baimo-workshop
> ```

将任意产品实拍图、手绘草图或文字方案，转化为**工业设计标准 5 视图哑光粘土白模**（正视 / 侧视 / 顶视 / 45° 等轴测 / 局部微距）、**像素级实测 1:1 毫米工程规格书（Markdown + JSON）** 与 **3D 建模规范包 ZIP**，并支持按需生成交互式离线 HTML 工作台或对接 **Rhino / Blender / SolidWorks** 进行三视图底图 1:1 对位。

Turn any product photo, sketch, or text brief into **standardized 5-view industrial design orthographic clay renders** (front / side / top orthographic, 45° isometric, and macro detail close-up), **pixel-calibrated 1:1 millimeter CAD reference specifications (Markdown + JSON)**, and a **3D modeling reference kit ZIP**, with optional interactive offline HTML workbenches and **Rhino / Blender / SolidWorks** alignment guides.

当前版本：**v1.1.0**（[Releases](https://github.com/QifUI/baimo-workshop/releases) · [在线交互工作台](https://qifui.github.io/baimo-workshop/)）

---

<a id="preview-gallery"></a>
## 效果预览 / Preview Gallery (`Laocoon-V1` 拉奥孔与儿子们)

> 🌐 在线交互工作台（5 视图切换、像素包围盒叠加、鼠标毫米级测量、1:1 图框尺度与 `V-05` 热点联动）：[https://qifui.github.io/baimo-workshop/](https://qifui.github.io/baimo-workshop/)  
> 📦 下载完整 3D 建模规范包 ZIP（含 5 视图白模、原始馆藏参考照、JSON/MD 规格书）：[Laocoon-V1_Modeling_Kit.zip](docs/downloads/Laocoon-V1_Modeling_Kit.zip)

| 45° 等轴测白模 (`V-04` Isometric) | 正视正交 (`V-02` Front Ortho) | 侧视正交 (`V-01` Side Ortho) |
| :---: | :---: | :---: |
| ![Isometric Clay](docs/assets/laocoon_iso.jpg) | ![Front Ortho](docs/assets/laocoon_front.jpg) | ![Side Ortho](docs/assets/laocoon_side.jpg) |

| 顶视正交 (`V-03` Top Ortho) | 局部结构微距 (`V-05` Macro Detail) | Blender 3D 雕塑成品 |
| :---: | :---: | :---: |
| ![Top Ortho](docs/assets/laocoon_top.jpg) | ![Macro Detail](docs/assets/laocoon_detail.jpg) | ![Blender 3D Sculpture](docs/assets/laocoon_blender_3d.jpg) |

---

<a id="中文说明"></a>
## 中文说明

### 核心能力

1. **智能自适应尺寸定调**：支持直接出图（依据人体工学估算 `L × W × H mm` 并标注基准）与结构改型先确认再出图两种通道。
2. **两阶段锚定生图与重复特征 QA 门禁**：先由原图生成正视 (`V-02`) 与 45° 等轴测 (`V-04`) 双锚点，清点重复特征数量与比例关系通过后，再联合传入 `[原图, V-02, V-04]` 生成侧视 (`V-01`)、顶视 (`V-03`) 与微距特写 (`V-05`)，有效避免多视图几何漂移。
3. **纯 JS 云安全像素级 1:1 标定**：内置零依赖纯 Node.js 像素解码器 `scripts/measure_bounds.js`（原生支持 PNG / Baseline JPEG / BMP，无子进程、无外网请求），可对 4 张主视图逐像素实测 `bounds` 并一键反算写入 `frameWidthMm × frameHeightMm`（注：`V-05` 微距图框保留 `0.65×` 估算跨度，严格 1:1 对位以三张正交视图为准）。
4. **工程规范导出与 3D 桥接**：自动校验 JSON 参数、输出双格式工程规格书（`.md` + `.json`）、打包标准 `Modeling_Kit.zip`，并附带 Rhino / Blender / SolidWorks 导入指引。

### 工作流程概览

```text
[产品图片 / 草图 / 文字描述]
        │
        ▼  Step 1: 需求判断与尺寸定调 (L × W × H mm)
        │
        ▼  Step 2: 两阶段锚定生图
        │          Stage 1: V-02 Front + V-04 Iso ──▶ 视觉与重复特征 QA 门禁
        │          Stage 2: [原图, V-02, V-04] ──▶ V-01 Side + V-03 Top + V-05 Detail
        │
        ▼  Step 3: node scripts/measure_bounds.js --spec ./<id>.json --write (逐像素标定)
        │
        ▼  Step 4: node scripts/build_specs.js + export_kit_zip.js
        │
        ▼  交付：5 视图白模 + 毫米规格书 (MD/JSON) + Modeling_Kit.zip (+ 可选 HTML 工作台 / 3D 导入指引)
```

### 快速验证（仓库根目录执行）

```bash
node skills/baimo-workshop/scripts/measure_bounds.js --delta 28 --spec ./examples/laocoon-v1.json
node skills/baimo-workshop/scripts/build_specs.js --spec ./examples/laocoon-v1.json --out-dir ./output
node skills/baimo-workshop/scripts/export_kit_zip.js --spec ./examples/laocoon-v1.json --out ./output/Laocoon-V1_Modeling_Kit.zip
```

示例项目 `examples/laocoon-v1.json`（Laocoon-V1《拉奥孔与儿子们》1957 屈臂复原版，`1630 × 1120 × 2080 mm`）包含经 `measure_bounds.js` 实测校准的 4 视图 `bounds`、完整工程尺寸标注与 4 个微距热点，可直接跑通全链路测距、规格书生成与 ZIP 打包。

<a id="installation"></a>
### 多平台安装方式

#### 方式 1：通用 Skill CLI（推荐，支持 Antigravity / Claude Code / Codex / Cursor 等）

```bash
npx skills add QifUI/baimo-workshop
```

#### 方式 2：Antigravity 原生插件 / 全局技能安装

```bash
# 通过插件 CLI 安装
agy plugin install https://github.com/QifUI/baimo-workshop
```

或将本仓库中的 `skills/baimo-workshop` 目录手动复制到本地全局技能目录 `~/.gemini/config/skills/baimo-workshop`。

#### 方式 3：云端 Gemini / 严格安全扫描平台导入

本仓库主目录 `skills/baimo-workshop/` 已采用纯 CommonJS `.js` 与零外网零子进程实现，通过自动化安全审计 CI。若平台对上传格式有特定限制，请前往 [Releases 页面](https://github.com/QifUI/baimo-workshop/releases) 下载对应便携 ZIP：

- **`baimo-workshop-cloud-safe.zip`**：云安全通用版（含纯 `.js` 像素测距、规格校验与打包脚本，仅依赖 `node:fs` / `node:path` / `node:zlib`）。
- **`baimo-workshop-markdown-only.zip`**：纯文档零脚本版（100% Markdown，适合禁止任何 `.js` / `.mjs` 脚本上传的平台）。
- **`baimo-workshop-local-full.zip`**：脱敏版完整本地工具包（含一键导出单文件离线 HTML 工作台、本地 Hub 注册与可选 Gemini API 直出脚本，可通过 `--hub` 或环境变量 `BAIMO_HUB_DIR` 指定工作坊目录）。

<a id="release-variants"></a>
### 三个发行版本对比

| 特性 | `cloud-safe`（主仓库默认） | `markdown-only` | `local-full`（Release 附件） |
| :--- | :---: | :---: | :---: |
| `SKILL.md` + 4 份工业设计参考文档 | ✅ | ✅ | ✅ |
| 规则引擎 / 纯文档驱动执行 | ✅ | ✅ | ✅ |
| 纯 JS 像素包围盒实测 (`measure_bounds`) | ✅（PNG / Baseline JPEG / BMP） | 手动/工具计算公式 | ✅（系统图形引擎） |
| 规格校验 & `Modeling_Kit.zip` 打包脚本 | ✅ (`.js`) | ❌ | ✅ (`.mjs`) |
| 一键导出单文件离线 HTML 工作台 | 按 `workbench-spec.md` 生成 | 按 `workbench-spec.md` 生成 | ✅ |
| 本地 WalkOne Hub 自动注册与 Gemini 直出 | ❌ | ❌ | ✅ |
| 云平台静态安全扫描通过率 | 极高（0 子进程 / 0 外网） | 100%（无任何脚本） | 仅建议本地 Agent 环境 |

### 仓库目录结构

```text
baimo-workshop/
├── .github/workflows/ci.yml        # 安全扫描、像素测距回归与端到端构建 CI
├── README.md
├── LICENSE
├── plugin.json
├── examples/
│   └── laocoon-v1.json             # 格式化真实实测 Laocoon-V1 完整示例
├── docs/
│   ├── .nojekyll
│   ├── index.html                  # GitHub Pages 在线交互白模演示台
│   ├── data/laocoon-v1.json
│   ├── downloads/Laocoon-V1_Modeling_Kit.zip
│   └── assets/                     # 拉奥孔 5 视图白模、Blender 3D 成品图与横幅
└── skills/
    └── baimo-workshop/
        ├── SKILL.md
        ├── scripts/
        │   ├── measure_bounds.js   # 纯 JS 零依赖像素包围盒标定（PNG/JPEG/BMP）
        │   ├── build_specs.js
        │   └── export_kit_zip.js
        └── references/
            ├── prompt-templates.md
            ├── project-schema.md
            ├── workbench-spec.md
            └── cad-import-guide.md
```

---

<a id="english-documentation"></a>
## English Documentation

### Overview (**v1.1.0**)

**`baimo-workshop`** equips AI coding and design agents with a repeatable, pixel-calibrated industrial-design white-model workflow ([Live Interactive Demo](https://qifui.github.io/baimo-workshop/)):

1. **Adaptive Dimensioning**: Infers ergonomic `L × W × H (mm)` baselines directly from photos/sketches (or asks one concise question when structural redesign is requested).
2. **Two-Stage Anchored Generation & Repeat-Feature QA**: Generates `V-02` Front Orthographic and `V-04` 45° Isometric anchors first, verifies silhouette and repeated feature counts, and passes `[original, V-02, V-04]` together to lock proportions across `V-01` Side, `V-03` Top, and `V-05` Macro Detail views.
3. **Pure-JS Pixel-Accurate Calibration (`measure_bounds.js`)**: Decodes PNG, Baseline JPEG, and BMP images in pure Node.js standard library (`node:fs`, `node:path`, `node:zlib` — zero `child_process`, zero `fetch`) to measure exact object bounds and write calibrated 1:1 `frameWidthMm × frameHeightMm` planes (note: `V-05` detail keeps a 0.65× crop estimate; strict 1:1 alignment applies to orthographic views).
4. **Zero-Risk Cloud Compatibility & Triple Distribution**: The main branch ships `cloud-safe` (`v1.1.0`), verified by GitHub Actions CI. `markdown-only` and sanitized `local-full` bundles are published under [GitHub Releases](https://github.com/QifUI/baimo-workshop/releases).

### Quick Install & Verification

```bash
# Install via universal skills CLI
npx skills add QifUI/baimo-workshop

# Or install as an Antigravity plugin
agy plugin install https://github.com/QifUI/baimo-workshop
```

Run end-to-end verification from the repository root using the bundled `Laocoon-V1` (*Laocoön and His Sons*, `1630 × 1120 × 2080 mm`) example:

```bash
node skills/baimo-workshop/scripts/measure_bounds.js --delta 28 --spec ./examples/laocoon-v1.json
node skills/baimo-workshop/scripts/build_specs.js --spec ./examples/laocoon-v1.json --out-dir ./output
node skills/baimo-workshop/scripts/export_kit_zip.js --spec ./examples/laocoon-v1.json --out ./output/Laocoon-V1_Modeling_Kit.zip
```

## License

[MIT](./LICENSE) © 2026 QifUI
