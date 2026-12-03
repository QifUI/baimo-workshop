# 通用 3D 建模软件三视图底图 1:1 对位导入指南

> 本指南适用于将生成的 `V-01 侧视`、`V-02 正视`、`V-03 顶视` 与建模规格参数手动导入 **Rhino / Blender / SolidWorks / Alias**，实现零误差 1:1 描边与曲面重建。

---

## 1. 导入前准备数据

从 `<CODE>_Modeling_Specs_mm.json` 中读取三组核心参数：
- 整机外包尺寸：`lengthMm` (`L`)、`widthMm` (`W`)、`totalHeightMm` (`H`)
- 正交视图图框物理尺寸：`frameWidthMm × frameHeightMm`（代表整张图片在真实空间中占有的毫米宽与高）
- 实体边界底边百分比：`bounds.bottom`（`Z = 0` 地面线位于整张图片高度的比例位置）

地面基准修正高度计算：
- `bottomMarginMm = frameHeightMm * (1 - bounds.bottom / 100)`
- 把背景图往下偏移 `-bottomMarginMm`（使模型接地底面严格压在世界坐标 `Z = 0 mm` 平面上）。

---

## 2. Rhino 导入步骤

1. 确认文档单位为 **毫米 (`mm`)**，新建图层 `Reference_Views` 与 `BoundingBox`。
2. **创建毫米包围盒**：使用 `Box` 命令在世界坐标绘制 `[-L/2 .. +L/2] × [-W/2 .. +W/2] × [0 .. H]` 的线框基准盒，锁定该图层用于校准对齐。
3. **放置三张正交参考图**：使用 `Picture`（图形平面）命令依次放置：
   - **Front（前视口 `Y-Z` 面）**：图片宽度设 `front.frameWidthMm`，高度设 `front.frameHeightMm`，水平居中于 `Y = 0`，底边下沉 `bottomMarginMm`，使底座踩在 `Z = 0`。
   - **Right/Side（侧视口 `X-Z` 面）**：宽度设 `side.frameWidthMm`，高度设 `side.frameHeightMm`，水平居中，底边同上对齐 `Z = 0`。
   - **Top（顶视口 `X-Y` 面）**：宽度设 `top.frameWidthMm`，高度设 `top.frameHeightMm`，居中于 `(0, 0, -5)`（略低于底面避免遮挡描边曲线）。
4. 将三张参考平面锁定并调整透明度为 `65%`，即可直接沿着 `V-05` 细节与总成树开始建面。

---

## 3. Blender 导入步骤

1. 在 `Scene Properties → Units` 中设置 `Unit System = Metric`、`Unit Scale = 0.001`（或直接以米为单位换算 `mm / 1000`）。
2. 新建集合 `Reference_Views`，通过 `Add → Image → Reference` 分别导入 `front`、`side`、`top`：
   - 在正交视口下放置图片，调整 `Size` 为该图对应的 `Math.max(frameWidthMm, frameHeightMm)`；
   - 按 `bounds.bottom` 微调 Z 轴坐标，使白模底部与世界 `Z = 0` 网格线完全重合。
3. 添加一个尺寸为 `(L, W, H)`、底面中心在 `(0, 0, 0)` 的立方体，并将 `Viewport Display → Display As` 设为 `Wire` 作为建模包围盒标尺。

---

## 4. SolidWorks 导入步骤

1. 分别在上视基准面（`Top`）、前视基准面（`Front`）、右视基准面（`Right`）进入草图。
2. 点击 **工具 → 草图工具 → 草图图片**，勾选「锁定高宽比」，将图片宽度与高度严格填入 `frameWidthMm` 与 `frameHeightMm`（单位 `mm`）。
3. 将图片底端下移 `bottomMarginMm`，确保产品底部轮廓与基准原点水平线对齐，退出草图后设置透明度 40% 即可开始放样与扫描建模。
