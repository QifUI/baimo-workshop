# One Photo → 5-View Clay Renders + 1:1 mm CAD Blueprints for Rhino & Blender

<p align="center">
  <strong>白模工坊 (<code>baimo-workshop</code>)</strong> — Industrial Design Agent Skill for Claude Code, Gemini CLI, Antigravity, Codex &amp; Cursor
</p>

<p align="center">
  <a href="./README.zh-CN.md"><strong>🇨🇳 阅读中文文档 (README.zh-CN.md)</strong></a> ·
  随手拍一张产品照 → AI 出五视图白模 + 1:1 毫米 CAD 底图，直接拖进 Rhino / Blender 建模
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
    <img src="docs/assets/social-preview.png" alt="baimo-workshop — One photo to 5-view orthographic clay renders and 1:1 mm CAD reference kit" width="100%">
  </a>
</p>
<!-- /HERO_DEMO_MEDIA -->

```bash
npx skills add QifUI/baimo-workshop
```

<p align="center">
  <a href="https://qifui.github.io/baimo-workshop/?case=mushlight"><strong>🌐 Live Interactive Demo</strong></a> ·
  <a href="./docs/downloads/MushLight-T1_Modeling_Kit.zip"><strong>📦 Download Sample Kit (MushLight-T1)</strong></a> ·
  <a href="https://github.com/QifUI/keyshot-2026-render-workflow"><strong>🎬 Step 4: KeyShot Batch Render</strong></a>
</p>

---

## Why `baimo-workshop`?

Industrial designers and 3D modelers spend hours hand-tracing orthographic views and eyeballing proportions before opening Rhino, Blender, or SolidWorks. **`baimo-workshop`** turns a single product photo, sketch, or text brief into:

1. **Standardized 5-View Matte Clay Renders**: Side (`V-01`), Front (`V-02`), Top (`V-03`) orthographics, 45° Isometric (`V-04`), and Macro Structural Detail (`V-05`).
2. **Two-Stage Anchored Generation + Repeat-Feature QA**: Locks proportions with `V-02` + `V-04` first, counts repeated features, and passes `[original, V-02, V-04]` together to prevent multi-view geometric drift.
3. **Pure-JS Pixel-Calibrated 1:1 mm CAD Frames**: Zero-dependency `scripts/measure_bounds.js` (PNG / Baseline JPEG / BMP, zero `child_process`, zero network calls) measures exact object pixel bounds and writes 1:1 `frameWidthMm × frameHeightMm` image plane dimensions.
4. **Ready-to-Import 3D Modeling Kit**: Exports `.md` + `.json` specs, `Modeling_Kit.zip`, optional offline HTML workbench, and Rhino / Blender / SolidWorks alignment guides.

---

## Product Showcase

### Featured Product: `MushLight-T1` — Mushroom Digital Thermometer Night Light (`Ø136 × Ø64 × 168 mm`)

> 🌐 [Open in Interactive Workbench](https://qifui.github.io/baimo-workshop/?case=mushlight) · 📦 [Download `MushLight-T1_Modeling_Kit.zip`](./docs/downloads/MushLight-T1_Modeling_Kit.zip)

| 45° Isometric Clay (`V-04`) | Front Orthographic (`V-02`) | Side Orthographic (`V-01`) |
| :---: | :---: | :---: |
| ![MushLight Isometric](docs/assets/mushlight_iso_clay.jpg) | ![MushLight Front](docs/assets/mushlight_ortho_front.jpg) | ![MushLight Side](docs/assets/mushlight_ortho_side.jpg) |

| Top Orthographic (`V-03`) | Macro Structural Detail (`V-05`) | Key Calibrated Specs |
| :---: | :---: | :--- |
| ![MushLight Top](docs/assets/mushlight_ortho_top.jpg) | ![MushLight Detail](docs/assets/mushlight_detail_clay.jpg) | **Envelope**: `136 × 136 × 168 mm`<br>**Modules**: Dome cap · Recessed oval OLED (`24×32 mm`) · Flush tactile button (`Ø14 mm`) · Slotted base (`Ø64 mm`)<br>**CAD Alignment**: Pixel-measured `bounds` across all 4 primary views |

<!-- PRODUCT_SHOWCASE_SLOTS -->
> **More real-world product cases coming in `v1.2`** (mechanical keyboard, Bluetooth speaker, desk lamp / original product + Input→Output comparisons).
<!-- /PRODUCT_SHOWCASE_SLOTS -->

### Hard Mode: `Laocoon-V1` — Classical Sculpture Stress Test (`1630 × 1120 × 2080 mm`)

Can an orthographic clay workflow handle complex organic anatomy and multi-figure entanglement? We stress-tested it on *Laocoön and His Sons* (1957 bent-arm restoration).

> 🌐 [Inspect `Laocoon-V1` in Workbench](https://qifui.github.io/baimo-workshop/?case=laocoon) · 📦 [Download `Laocoon-V1_Modeling_Kit.zip`](./docs/downloads/Laocoon-V1_Modeling_Kit.zip)

<details>
<summary>View <code>Laocoon-V1</code> 5-view clay renders &amp; Blender 3D reference</summary>

| 45° Isometric (`V-04`) | Front Ortho (`V-02`) | Side Ortho (`V-01`) |
| :---: | :---: | :---: |
| ![Laocoon Iso](docs/assets/laocoon_iso.jpg) | ![Laocoon Front](docs/assets/laocoon_front.jpg) | ![Laocoon Side](docs/assets/laocoon_side.jpg) |

| Top Ortho (`V-03`) | Macro Detail (`V-05`) | Blender 3D Reference |
| :---: | :---: | :---: |
| ![Laocoon Top](docs/assets/laocoon_top.jpg) | ![Laocoon Detail](docs/assets/laocoon_detail.jpg) | ![Laocoon Blender](docs/assets/laocoon_blender_3d.jpg) |

</details>

---

## Accuracy & Calibration Honesty

> **What "1:1 mm" actually means here:**
> - **Strict 1:1 alignment applies to the 3 orthographic views (`V-01` Side, `V-02` Front, `V-03` Top)** after pixel-bounds calibration with `measure_bounds.js`, which computes exact background plane dimensions (`frameWidthMm × frameHeightMm`) so you can type those exact numbers into Rhino `Picture` or Blender `Image Reference`.
> - **`V-05` Macro Detail keeps an estimated `0.65×` crop span** and is intended for surface/parting-line inspection, not absolute scaling.
> - Perspective distortion in raw photos affects single-photo estimation; providing a known tape-measured `L × W × H` baseline eliminates global scale drift.

<!-- ACCURACY_BENCHMARK_TABLE -->
| Reference Object | Ground Truth `L × W × H` (mm) | Calibrated Spec `L × W × H` (mm) | Max Axis Error | Notes |
| :--- | :---: | :---: | :---: | :--- |
| Standard Aluminum Can (330 ml) | `66 × 66 × 115` | *Benchmark publishing in v1.2* | *TBD* | Tape-measured ×3 avg baseline |
| Desktop Product #1 | *Measuring* | *Benchmark publishing in v1.2* | *TBD* | Real phone photo input |
| Desktop Product #2 | *Measuring* | *Benchmark publishing in v1.2* | *TBD* | Real phone photo input |
<!-- /ACCURACY_BENCHMARK_TABLE -->

---

## End-to-End Industrial Design AI Pipeline

`baimo-workshop` pairs with [**`keyshot-2026-render-workflow`**](https://github.com/QifUI/keyshot-2026-render-workflow) to cover concept-to-render:

```text
[1. Product Photo / Sketch]
        │
        ▼  2. baimo-workshop (this repo)
              5-view clay renders + pixel-calibrated 1:1 mm CAD kit
        │
        ▼  3. Rhino / Blender / SolidWorks
              1:1 image-plane alignment & blockout / surfacing
        │
        ▼  4. keyshot-2026-render-workflow
              Headless MCP & batch rendering for final CMF visuals
```

---

## Installation & Quick Verification

### Install

```bash
# Universal Agent Skills CLI (Claude Code / Gemini CLI / Antigravity / Codex / Cursor)
npx skills add QifUI/baimo-workshop

# Or install as an Antigravity native plugin
agy plugin install https://github.com/QifUI/baimo-workshop
```

For strict cloud sandboxes or local extended tooling, download portable bundles from [GitHub Releases](https://github.com/QifUI/baimo-workshop/releases):

| Feature | `cloud-safe` (main branch) | `markdown-only` | `local-full` (Release ZIP) |
| :--- | :---: | :---: | :---: |
| `SKILL.md` + 4 industrial design reference guides | ✅ | ✅ | ✅ |
| Pure-JS pixel bounds calibration (`measure_bounds.js`) | ✅ (PNG / JPEG / BMP) | Formula guide | ✅ (System engine) |
| Spec validator & `Modeling_Kit.zip` builder | ✅ (`.js`) | ❌ | ✅ (`.mjs`) |
| Single-file offline HTML workbench exporter | Via `workbench-spec.md` | Via `workbench-spec.md` | ✅ |
| Cloud static security audit pass rate | Zero `child_process` / zero network | 100% Markdown | Local agent only |

### Verify Locally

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

> ⭐ If `baimo-workshop` saves you time tracing orthographic views, consider giving it a **Star** — it helps more industrial designers and 3D modelers discover the project!

## License

[MIT](./LICENSE) © 2026 QifUI
