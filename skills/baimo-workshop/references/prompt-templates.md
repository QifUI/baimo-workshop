# 白模工坊工业设计生图 Prompt 规范与质量门禁

## 1. 核心视觉标准（默认强制锁定）

除非用户明确要求其他渲染风格或加出额外视图，否则所有产品一律严格执行以下 **5 视图哑光浅灰粘土白模标准**：

- **背景与灯光**：Pure solid `#FFFFFF` studio cyclorama backdrop, soft diffused top-down 3-point key + rim + bounce studio lighting, crisp subtle ambient occlusion (AO) in seams and undercuts, light ground contact shadow only.
- **材质规范**：
  - 主壳体：Matte ceramic white / cool light gray industrial clay (`#EEF0F4` – `#E2E4E8`, roughness `0.42`).
  - 软胶 / 硅胶 / 差异分件：Cool matte grey clay (`#C2C8D2`, roughness `0.56`).
  - 金属锁件 / 屏幕镜片 / 结构缝底：Dark matte graphite (`#454C56`, metallic `0.2`, roughness `0.42`).
- **纯净约束（Negative Rules）**：NO colored paint, NO glowing LED/display text, NO brand logo/decals, NO tabletop props/background scenery, NO dimension text or arrows inside the generated image.

---

## 2. 两阶段锚定生图流程（解决多视图几何漂移）

### Stage 1：双锚点定形（仅以原图为参考）

1. **`V-02` 正视图（`ortho_front`）**
   - `Strict 0-degree eye-level orthographic front elevation view (zero perspective foreshortening), centered horizontally on a 4:3 pure solid #FFFFFF background. Complete faithful industrial design matte clay white model of <PRODUCT_DESC> from reference photo. Replace all colors, glowing lights, and lit displays with matte ceramic white (#EEF0F4) and cool matte grey (#C2C8D2) clay materials, dark graphite (#454C56) recessed lens/bezel (unlit). Symmetrical alignment, crisp 0.6mm parting seams and soft AO ground shadow, no text, no dimensions.`
   - 参考输入：`[原产品图]`

2. **`V-04` 45° 等轴测白模（`iso_clay`）**
   - `Three-quarter front-right 45-degree isometric studio clay white model render of <PRODUCT_DESC> from reference photo, centered on pure solid #FFFFFF background, 4:3 framing. Matte ceramic white (#EEF0F4) main body, cool matte grey (#C2C8D2) secondary accents, dark graphite (#454C56) unlit lens/joints. Emphasize crisp bevel highlights, parting lines, and studio clay form. Completely remove warm lights, room background, props, color paint, and text.`
   - 参考输入：`[原产品图]`

> **Stage 1 视觉门禁**：打开查看 `V-02` 与 `V-04`，核对大轮廓比例、按键/屏幕/支架位置关系与原图是否一致，并清点重复特征数量（如灯罩圆点、按键、接口）在两张锚点图中是否一致；若偏离则立即带纠正提示重绘。

### Stage 2：锚定延展（同时传入 `[原图, V-02 正视图, V-04 等轴测]` 作为参考）

3. **`V-01` 侧视图（`ortho_side`）**
   - `Strict 90-degree eye-level orthographic side profile view facing right (or canonical CAD X-axis direction), zero perspective distortion, vertical height and Z=0 ground plane matched 1:1 with the reference front orthographic clay model. Centered in 4:3 #FFFFFF frame. Matte ceramic white/cool grey industrial clay finish, crisp seams and contact shadow, no color, no glow, no text.`

4. **`V-03` 顶视图（`ortho_top`）**
   - `Strict 90-degree top-down planimetric orthographic view looking straight down from overhead, zero perspective distortion, footprint centered in 4:3 #FFFFFF frame. Match exact width-to-length silhouette and parting-line placement of the reference clay models. Matte ceramic white/cool grey clay finish, soft AO in grooves, no text.`

5. **`V-05` 关键结构微距特写（`detail_clay`）**
   - `Macro 3/4 close-up studio clay render zooming into the key functional joints, buttons, bezel chamfers, or mechanical parting seams of <PRODUCT_DESC>, matching the reference clay models. Matte ceramic white and cool grey clay surfaces with razor-sharp sub-millimeter chamfer highlights and ambient occlusion inside parting grooves. No color, no glowing digits, no labels.`

> **Stage 2 视觉门禁**：逐张检查五视图之间高度/宽长比/特征一一对应：
> - 侧视与正视垂直高度（顶部到底部 `Z=0`）必须对齐；
> - 顶视对称性与轮廓外接矩必须与侧视/正视匹配；
> - 重复特征数量在五张图中必须一致（如灯罩圆点、按键、接口数量），多一件少一件都算不通过；
> - 任何一张出现多余零件、漏件、透视歪斜（正交视图露顶面/侧面）或暖光残留，立刻定向重绘。

---

## 3. 按需扩展模式（仅当用户明确提出时启用）

- **补充视图**：可追加 `V-06` 后视图（Back Ortho）、`V-07` 仰视图（Bottom Ortho）、`V-08` 轴测爆炸图（Exploded Assembly View）。
- **风格切换**：
  - `CAD 工程灰模`：`#B8BFC8` 工业石膏灰，增强边缘曲率高光；
  - `线框白模（Clay + Wireframe Overlay）`：浅灰实体叠加深灰 UV 结构网格线；
  - `半透结构拆解`：外壳 35% 磨砂半透明白模显露内部支架/电池仓轮廓。
