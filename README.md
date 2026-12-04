# WalkOne 白模工坊 Skill (`baimo-workshop`)

<p align="center">
  <a href="#中文说明">中文说明</a> ·
  <a href="#english-documentation">English</a> ·
  <a href="#preview-gallery">效果预览 / Preview</a> ·
  <a href="#installation">安装方式 / Installation</a> ·
  <a href="#release-variants">发行版对比 / Variants</a>
</p>

将任意产品实拍图、手绘草图或文字方案，转化为**工业设计标准 5 视图哑光粘土白模**（正视 / 侧视 / 顶视 / 45° 等轴测 / 局部微距）、**毫米级 1:1 工程规格书（Markdown + JSON）** 与 **3D 建模规范包 ZIP**，并支持按需导出交互式离线 HTML 工作台或对接 Rhino / Blender 进行三视图底图对位。

Turn any product photo, sketch, or text brief into **standardized 5-view industrial design matte clay white models** (front / side / top orthographic, 45° isometric, and macro detail close-up), **1:1 millimeter CAD specifications (Markdown + JSON)**, and a **3D modeling reference kit ZIP**, with optional interactive offline HTML workbenches and Rhino / Blender alignment guides.

当前版本：**v1.0.1**（[Releases](https://github.com/QifUI/baimo-workshop/releases)）

---

<a id="preview-gallery"></a>
## 效果预览 / Preview Gallery (`MushLight-T1`)

| 45° 等轴测白模 (`V-04` Isometric) | 正视正交 (`V-02` Front Ortho) | 侧视正交 (`V-01` Side Ortho) |
| :---: | :---: | :---: |
| ![Isometric Clay](docs/assets/mushlight_iso_clay.jpg) | ![Front Ortho](docs/assets/mushlight_ortho_front.jpg) | ![Side Ortho](docs/assets/mushlight_ortho_side.jpg) |

| 顶视正交 (`V-03` Top Ortho) | 局部结构微距 (`V-05` Macro Detail) |
| :---: | :---: |
| ![Top Ortho](docs/assets/mushlight_ortho_top.jpg) | ![Macro Detail](docs/assets/mushlight_detail_clay.jpg) |

---

<a id="中文说明"></a>
## 中文说明

### 核心能力

1. **智能自适应尺寸定调**：支持直接出图（依据人体工学估算 `L × W × H mm` 并标注基准）与结构改型先确认再出图两种通道。
2. **两阶段锚定生图与视觉质检**：先由原图生成正视 (`V-02`) 与 45° 等轴测 (`V-04`) 双锚点，质检通过后再联合传入 `[原图, V-02, V-04]` 生成侧视 (`V-01`)、顶视 (`V-03`) 与微距特写 (`V-05`)，有效避免多视图几何漂移。
3. **1:1 像素包围盒反算**：基于 `bounds: { left, right, top, bottom }` 自动反算每张 4:3 图框代表的真实毫米跨度（`frameWidthMm × frameHeightMm`），方便直接导入 CAD / 三维软件按 1:1 比例贴图放样。（精度说明：云安全版下 `bounds` 由模型目测估算，1:1 精度受限于此；像素级实测请用本地完整版的 `measure_bounds.mjs`；`V-05` 微距图框为 0.65× 估算值。）
4. **工程规范导出与 3D 桥接**：自动校验 JSON 参数、输出双格式工程规格书（`.md` + `.json`）、打包标准 `Modeling_Kit.zip`，并附带 Rhino / Blender / SolidWorks 导入指引。

### 工作流程概览

```text
[产品图片 / 草图 / 文字描述]
        │
        ▼  Step 1: 需求判断与尺寸定调 (L × W × H mm)
        │
        ▼  Step 2: 两阶段锚定生图
        │          Stage 1: V-02 Front + V-04 Iso ──▶ 视觉 QA 门禁
        │          Stage 2: [原图, V-02, V-04] ──▶ V-01 Side + V-03 Top + V-05 Detail
        │
        ▼  Step 3: 像素包围盒标定 & 1:1 毫米图框反算
        │
        ▼  Step 4: node scripts/build_specs.js + export_kit_zip.js
        │
        ▼  交付：5 视图白模 + 毫米规格书 (MD/JSON) + Modeling_Kit.zip (+ 可选 HTML 工作台 / 3D 导入指引)
```

### 快速验证（仓库根目录执行）

```bash
node skills/baimo-workshop/scripts/build_specs.js --spec ./examples/mushlight-t1.json --out-dir ./output
node skills/baimo-workshop/scripts/export_kit_zip.js --spec ./examples/mushlight-t1.json --out ./output/MushLight-T1_Modeling_Kit.zip
```

示例项目为 `examples/mushlight-t1.json`（MushLight-T1 蘑菇灯，136 × 136 × 168 mm），可直接跑通规格书生成与 ZIP 打包；其中 `bounds` 为示意值，实际项目请按 `project-schema.md` 实测后替换。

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

本仓库主目录 `skills/baimo-workshop/` 已采用纯 CommonJS `.js` 与零外网零子进程实现，可直接通过安全扫描。若平台仍对上传包体有特定限制，请前往 [Releases 页面](https://github.com/QifUI/baimo-workshop/releases) 下载对应便携 ZIP：

- **`baimo-workshop-cloud-safe.zip`**：云安全通用版（纯 `.js` 零依赖脚本，仅使用 `node:fs` / `node:path` / `node:zlib`）。
- **`baimo-workshop-markdown-only.zip`**：纯文档零脚本版（100% Markdown，适合禁止任何 `.js` / `.mjs` 脚本上传的平台）。
- **`baimo-workshop-local-full.zip`**：脱敏版完整本地工具包（包含像素边界自动测量、单文件离线交互 HTML 工作台生成、本地 Hub 注册与可选 Gemini API 直出脚本，可通过 `--hub` 或环境变量 `BAIMO_HUB_DIR` 指定工作坊目录）。

<a id="release-variants"></a>
### 三个发行版本对比

| 特性 | `cloud-safe`（主仓库默认） | `markdown-only` | `local-full`（Release 附件） |
| :--- | :---: | :---: | :---: |
| `SKILL.md` + 4 份工业设计参考文档 | ✅ | ✅ | ✅ |
| 规则引擎 / 纯文档驱动执行 | ✅ | ✅ | ✅ |
| 规格校验 & `Modeling_Kit.zip` 打包脚本 (`.js`) | ✅ | ❌ | ✅ (`.mjs`) |
| 像素包围盒自动测距 (`measure_bounds.mjs`) | 手动/工具计算公式 | 手动/工具计算公式 | ✅ |
| 一键导出单文件离线 HTML 工作台 | 按 `workbench-spec.md` 生成 | 按 `workbench-spec.md` 生成 | ✅ |
| 本地 WalkOne Hub 自动注册与 Gemini 直出 | ❌ | ❌ | ✅ |
| 云平台静态安全扫描通过率 | 极高（0 子进程 / 0 外网） | 100%（无任何脚本） | 仅建议本地 Agent 环境 |

### 仓库目录结构

```text
baimo-workshop/
├── README.md
├── LICENSE
├── plugin.json
├── examples/
│   └── mushlight-t1.json
├── docs/
│   └── assets/
│       ├── mushlight_iso_clay.jpg
│       ├── mushlight_ortho_front.jpg
│       ├── mushlight_ortho_side.jpg
│       ├── mushlight_ortho_top.jpg
│       └── mushlight_detail_clay.jpg
└── skills/
    └── baimo-workshop/
        ├── SKILL.md
        ├── scripts/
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

### Overview

**`baimo-workshop`** equips AI coding and design agents with a repeatable industrial-design white-model workflow:

1. **Adaptive Dimensioning**: Infers ergonomic `L × W × H (mm)` baselines directly from photos/sketches (or asks one concise question when structural redesign is requested).
2. **Two-Stage Anchored Generation**: Generates `V-02` Front Orthographic and `V-04` 45° Isometric anchors first, verifies fidelity, and passes `[original, V-02, V-04]` together to lock silhouette and height across `V-01` Side, `V-03` Top, and `V-05` Macro Detail views.
3. **1:1 Pixel-to-Millimeter Calibration**: Converts normalized `[left, right, top, bottom]` bounds into exact `frameWidthMm × frameHeightMm` reference planes for Rhino, Blender, and SolidWorks.
4. **Zero-Risk Cloud Compatibility**: The main branch ships the `cloud-safe` edition (pure CommonJS `.js` using only `node:fs`, `node:path`, and `node:zlib`, with zero `child_process`, zero `fetch`, and zero inline HTML concatenation). Additional `markdown-only` and sanitized `local-full` bundles are published under [GitHub Releases](https://github.com/QifUI/baimo-workshop/releases).

### Quick Install

```bash
# Install via universal skills CLI
npx skills add QifUI/baimo-workshop

# Or install as an Antigravity plugin
agy plugin install https://github.com/QifUI/baimo-workshop
```

Run bundled utilities locally on any `<projectId>.json`:

```bash
node skills/baimo-workshop/scripts/build_specs.js --spec ./<projectId>.json --out-dir ./output
node skills/baimo-workshop/scripts/export_kit_zip.js --spec ./<projectId>.json --images-dir ./white_models --original ./original.jpg --out ./output/<CODE>_Modeling_Kit.zip
```

## License

[MIT](./LICENSE) © 2026 QifUI
