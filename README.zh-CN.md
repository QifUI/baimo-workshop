# 随手拍一张产品照 → AI 出五视图白模 + 1:1 毫米 CAD 底图，直接拖进 Rhino / Blender 建模

<p align="center">
  <strong>白模工坊 (<code>baimo-workshop</code>)</strong> — 面向 Claude Code / Gemini CLI / Antigravity / Codex / Cursor 的工业设计 Agent Skill
</p>

<p align="center">
  <a href="./README.md"><strong>🇬🇧 English Documentation (README.md)</strong></a> ·
  One photo → 5-view clay renders + 1:1 mm CAD blueprints for Rhino &amp; Blender
</p>

<p align="center">
  <a href="https://github.com/QifUI/baimo-workshop/releases/tag/v1.1.0"><img src="https://img.shields.io/badge/version-v1.1.0-0f172a?style=flat-square" alt="Version v1.1.0"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-2563eb?style=flat-square" alt="MIT License"></a>
  <a href="https://github.com/QifUI/baimo-workshop/actions/workflows/ci.yml"><img src="https://img.shields.io/badge/CI-passing-059669?style=flat-square" alt="CI Status"></a>
  <a href="https://qifui.github.io/baimo-workshop/"><img src="https://img.shields.io/badge/Live_Demo-GitHub_Pages-0284c7?style=flat-square" alt="Live Demo"></a>
</p>

<!-- HERO_DEMO_MEDIA -->
<p align="center">
  <a href="https://qifui.github.io/baimo-workshop/?case=mushlight">
    <img src="docs/assets/social-preview.png" alt="白模工坊 baimo-workshop — 五视图白模与 1:1 毫米 CAD 建模底图" width="100%">
  </a>
</p>
<!-- /HERO_DEMO_MEDIA -->

```bash
npx skills add QifUI/baimo-workshop
```

<p align="center">
  <a href="https://qifui.github.io/baimo-workshop/?case=mushlight"><strong>🌐 在线交互演示工作台</strong></a> ·
  <a href="./docs/downloads/MushLight-T1_Modeling_Kit.zip"><strong>📦 下载示例建模包 (MushLight-T1)</strong></a> ·
  <a href="https://github.com/QifUI/keyshot-2026-render-workflow"><strong>🎬 下游第 4 步：KeyShot 批量渲染</strong></a>
</p>

---

## 核心能力

工业设计师和 3D 建模师在进 Rhino / Blender / SolidWorks 建体块前，往往要花大量时间手描三视图并反复校准比例。**白模工坊（`baimo-workshop`）** 把任意产品实拍图、手绘草图或文字方案，一键整理为可直接导入 3D 软件的标准化底图规范包：

1. **标准 5 视图哑光粘土白模**：侧视正交 (`V-01`)、正视正交 (`V-02`)、顶视正交 (`V-03`)、45° 等轴测 (`V-04`) 与局部结构微距 (`V-05`)。
2. **两阶段锚定生图 + 重复特征 QA 门禁**：先由原图锁定正视 (`V-02`) 与 45° 等轴测 (`V-04`) 双锚点，清点孔位/按键等重复特征并核对比例后，再联合传入 `[原图, V-02, V-04]` 生成侧视、顶视与微距图，避免多视图几何漂移。
3. **纯 JS 云安全像素级 1:1 标定**：内置零依赖纯 Node.js 像素解码器 `scripts/measure_bounds.js`（原生支持 PNG / Baseline JPEG / BMP，无子进程、无外网请求），逐像素实测产品边界并反算写入精确的 `frameWidthMm × frameHeightMm` 图框尺寸。
4. **一键打包工程规格书与 3D 桥接指引**：输出双格式规格书（`.md` + `.json`）、标准 `Modeling_Kit.zip`，支持 Rhino / Blender / SolidWorks 1:1 对位导入，并可按需生成离线交互工作台。

---

## 产品案例墙

### 主推产品案例：`MushLight-T1` 蘑菇数显温度小夜灯（`Ø136 × Ø64 × 168 mm`）

> 🌐 [在交互工作台查看（含像素包围盒与鼠标毫米测距）](https://qifui.github.io/baimo-workshop/?case=mushlight) · 📦 [下载 `MushLight-T1_Modeling_Kit.zip`](./docs/downloads/MushLight-T1_Modeling_Kit.zip)

| 45° 等轴测白模 (`V-04`) | 正视正交 (`V-02`) | 侧视正交 (`V-01`) |
| :---: | :---: | :---: |
| ![MushLight Isometric](docs/assets/mushlight_iso_clay.jpg) | ![MushLight Front](docs/assets/mushlight_ortho_front.jpg) | ![MushLight Side](docs/assets/mushlight_ortho_side.jpg) |

| 顶视正交 (`V-03`) | 局部结构微距 (`V-05`) | 关键标定参数 |
| :---: | :---: | :--- |
| ![MushLight Top](docs/assets/mushlight_ortho_top.jpg) | ![MushLight Detail](docs/assets/mushlight_detail_clay.jpg) | **包络尺寸**：`136 × 136 × 168 mm`<br>**结构模块**：穹顶伞盖 · 内嵌椭圆数显 (`24×32 mm`) · 物理圆键 (`Ø14 mm`) · 限位底座 (`Ø64 mm`)<br>**底图标定**：4 张主视图均经 `measure_bounds.js` 逐像素校准 |

<!-- PRODUCT_SHOWCASE_SLOTS -->
> **更多真实产品实拍案例将在 `v1.2` 上线**（机械键盘、蓝牙音箱、原创产品设计及「原图 → 五视图」前后对比图）。
<!-- /PRODUCT_SHOWCASE_SLOTS -->

### 地狱难度（Hard Mode）：`Laocoon-V1` 拉奥孔与儿子们古典群雕（`1630 × 1120 × 2080 mm`）

为了验证多视图一致性在极端复杂有机形体上的上限，我们拿梵蒂冈博物馆《拉奥孔与儿子们》（1957 屈臂复原版）做了一次压力测试。

> 🌐 [在交互工作台查看 `Laocoon-V1`](https://qifui.github.io/baimo-workshop/?case=laocoon) · 📦 [下载 `Laocoon-V1_Modeling_Kit.zip`](./docs/downloads/Laocoon-V1_Modeling_Kit.zip)

<details>
<summary>展开查看 <code>Laocoon-V1</code> 五视图白模与 Blender 3D 参考图</summary>

| 45° 等轴测 (`V-04`) | 正视正交 (`V-02`) | 侧视正交 (`V-01`) |
| :---: | :---: | :---: |
| ![Laocoon Iso](docs/assets/laocoon_iso.jpg) | ![Laocoon Front](docs/assets/laocoon_front.jpg) | ![Laocoon Side](docs/assets/laocoon_side.jpg) |

| 顶视正交 (`V-03`) | 局部微距 (`V-05`) | Blender 3D 雕塑参考 |
| :---: | :---: | :---: |
| ![Laocoon Top](docs/assets/laocoon_top.jpg) | ![Laocoon Detail](docs/assets/laocoon_detail.jpg) | ![Laocoon Blender](docs/assets/laocoon_blender_3d.jpg) |

</details>

---

## 1:1 精度说明与实测基准

> **关于「1:1 毫米底图」的边界说明（不夸大）：**
> - **严格 1:1 对位仅针对三张正交视图（`V-01` 侧视、`V-02` 正视、`V-03` 顶视）**：通过 `measure_bounds.js` 逐像素检测白模实际包围盒，反算出整张图片在 3D 软件里应设置的物理图框尺寸（`frameWidthMm × frameHeightMm`），直接填进 Rhino `Picture` 或 Blender 参考图尺寸即可对齐。
> - **`V-05` 局部微距保留 `0.65×` 估算跨度**，用于细化倒角、分模缝与按键结构，不做绝对尺规标定。
> - 单张手机照片存在镜头透视误差；若在输入时顺手提供卷尺实测的 `L × W × H` 外包络基准，可消除整体缩放漂移。

<!-- ACCURACY_BENCHMARK_TABLE -->
| 实测实物 | 卷尺实测 `L × W × H` (mm) | 白模标定 `L × W × H` (mm) | 最大轴向误差 | 备注 |
| :--- | :---: | :---: | :---: | :--- |
| 标准 330 ml 可乐罐 | `66 × 66 × 115` | *v1.2 实测数据公布中* | *待填* | 官方尺寸 + 3 次卷尺均值 |
| 桌面数码实物 #1 | *实测中* | *v1.2 实测数据公布中* | *待填* | 手机自然光实拍 |
| 桌面数码实物 #2 | *实测中* | *v1.2 实测数据公布中* | *待填* | 手机自然光实拍 |
<!-- /ACCURACY_BENCHMARK_TABLE -->

---

## 完整工业设计 AI 流水线

本仓库与 [**`keyshot-2026-render-workflow`**](https://github.com/QifUI/keyshot-2026-render-workflow) 组成从实拍到最终渲染的完整链路：

```text
[1. 产品实拍图 / 手绘草图]
        │
        ▼  2. baimo-workshop（本仓库）
              五视图哑光白模 + 像素级 1:1 毫米 CAD 规范包
        │
        ▼  3. Rhino / Blender / SolidWorks
              三视图 1:1 底图对位与快速体块/曲面建模
        │
        ▼  4. keyshot-2026-render-workflow
              Antigravity MCP / JSON 清单无头批量渲染出图
```

---

## 安装与快速验证

### 多平台安装

```bash
# 方式 1：通用 Skill CLI（推荐，支持 Claude Code / Gemini CLI / Antigravity / Codex / Cursor）
npx skills add QifUI/baimo-workshop

# 方式 2：Antigravity 原生插件安装
agy plugin install https://github.com/QifUI/baimo-workshop
```

若需要适配不同云平台安全策略，可前往 [Releases 页面](https://github.com/QifUI/baimo-workshop/releases) 下载对应便携包：

| 特性 | `cloud-safe`（主仓库默认） | `markdown-only` | `local-full`（Release 附件） |
| :--- | :---: | :---: | :---: |
| `SKILL.md` + 4 份工业设计参考文档 | ✅ | ✅ | ✅ |
| 纯 JS 像素包围盒实测 (`measure_bounds.js`) | ✅（PNG / JPEG / BMP） | 手动公式指引 | ✅（系统图形引擎） |
| 规格校验 & `Modeling_Kit.zip` 打包脚本 | ✅ (`.js`) | ❌ | ✅ (`.mjs`) |
| 单文件离线 HTML 工作台导出 | 按 `workbench-spec.md` 生成 | 按 `workbench-spec.md` 生成 | ✅ |
| 云平台静态安全扫描通过率 | 极高（0 子进程 / 0 外网） | 100%（纯 Markdown） | 仅建议本地 Agent 环境 |

### 本地端到端验证

```bash
node skills/baimo-workshop/scripts/measure_bounds.js --spec ./examples/mushlight-t1.json
node skills/baimo-workshop/scripts/build_specs.js --spec ./examples/mushlight-t1.json --out-dir ./output
node skills/baimo-workshop/scripts/export_kit_zip.js --spec ./examples/mushlight-t1.json --out ./output/MushLight-T1_Modeling_Kit.zip
```

---

## Star History

<a href="https://star-history.com/#QifUI/baimo-workshop&Date">
  <img src="https://api.star-history.com/svg?repos=QifUI/baimo-workshop&type=Date" alt="Star History Chart" width="100%">
</a>

> ⭐ 如果「白模工坊」帮你在建模前省下了手描三视图的时间，欢迎点一个 **Star** 支持开源！

## License

[MIT](./LICENSE) © 2026 QifUI
