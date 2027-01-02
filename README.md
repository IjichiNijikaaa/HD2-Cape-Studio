# HD2 Cape Studio · 绝地潜兵 2 披风工坊

> **Online Web App / 在线直接使用（免安装）**：
> - **Main / 主入口（全球 CDN 加速）**：[https://hd2-cape-studio.pages.dev](https://hd2-cape-studio.pages.dev)
> - **Mirror / 备用入口（GitHub Pages）**：[https://ijichinijikaaa.github.io/HD2-Cape-Studio/](https://ijichinijikaaa.github.io/HD2-Cape-Studio/)

A zero-server, pure-browser visual cape designer & mod patch exporter for **Helldivers 2**. Runs 100% locally in your browser — no Python, no Blender, no server uploads.

纯前端、零服务器的《绝地潜兵 2》可视化披风编辑器与 Mod 打包工具。所有图像处理、实时 3D 预览、DDS 压缩与 `.zip` 补丁打包均在你的浏览器本地完成，无需安装 Python 或 Blender，也不会上传任何图片。

---

## Features / 核心功能

- **Bilingual UI (`中文 / EN`)** — Instant switcher in the top header (persisted in `localStorage`).
- **Cape Catalog (100 Capes / 67 Editable)** — Clean grid sorted with editable capes first, with **1–5 sheet group filter tags** (up to 5 conflict-free capes simultaneously); unavailable capes are clearly labeled by exact reason (`No independent mask`, `Special material`, or `New cape, not indexed yet`).
- **UV Whiteboard & Layer Editor** — Bell-shaped cape template with Shoulder Fold & Back-Center Golden Zone guides. Supports uploading PNG/JPG/WebP (with automatic dominant-color sampling), adding styled text (**31 curated design fonts** across Chinese, Tactical, Gothic & Creative styles), and browsing the **Decal Library** (**90 official game decals** + **54 original geometric SVG vectors**).
- **PS-Style Layer Stack** — Strict 6-dot handle drag reordering, inline rename (double-click layer name or click pencil icon), `Mirror Duplicate` (`镜像复制`), `Ctrl` / `Shift` multi-selection, `Ctrl+C / X / V / D / A / Delete` shortcuts, lock protection, visibility toggle, flip, rotate, and Undo/Redo (`Ctrl+Z` / `Ctrl+Y`).
- **Cut Base (`剪裁底布`)** — 10 starter silhouette presets (including authentic extracted vanilla silhouettes) plus an interactive symmetric `Erase / Restore` brush with a live miniature silhouette preview card.
- **Per-Layer PBR Material Controls** — `Original Color` / `Cloth` and `Solid Metal` modes with continuous sliders for **Glossiness**, **Metallic**, **Clearcoat**, **Fabric Smooth**, and **Opacity**, plus presets (`Matte Cloth`, `Soft Silk`, `Glossy Vinyl`, `24K Gold Foil`, `Brushed Silver`, `Rose Gold`).
- **Atmospheric 3D Preview** — Interactive Three.js draped cape with wind toggle, procedural woven fabric normal map, Khronos Neutral tone mapping (faithful saturated artwork), expandable cinema view, and 4 lighting modes (**`Indoor`** default, **`Day`**, **`Dusk`**, **`Night`**).
- **Project Save / Open (`.hd2cape.json`)** — Save and restore your active cape, layers, materials, cutout strokes, and export resolution locally.
- **Pure-Browser `.zip` Export (`2K / 4K`)** — Encodes transparent-base `BC3_UNORM` `DecalSheet` DDS (`2048×2048` Fast or `4096×4096` UHD), `16×5` float16 `CapeLut`, `23×N` float16 `MaterialLut` (with base-matched cape back lining), and `1024×1024` `IdMasksArray` (with exact cape mesh `UV0↔UV1` warp for crisp metallic foil and custom cutouts) into Stingray `9ba626afa44a3aa3.patch_0`.

---

## Multi-Mod Compatibility / 多披风同时启用说明

The 67 editable capes are grouped across **5 independent `DecalSheet` atlases** (`35 / 16 / 9 / 4 / 3` capes per group):

- **Within the same group**: enabling two exported `.zip` mods simultaneously will overwrite the earlier one's pattern/material (last loaded wins).
- **Across different groups**: you can safely enable **up to 5 completely different cape mods simultaneously** (one per group, avoiding the 3 cross-group `MaterialLut` overlaps).
- Capes sharing the same `CapeLut` (such as *Stars and Suffrage* + *Harbinger of True Equality*, and *Independence Bringer* + *Unblemished Allegiance*) will show a live linked-cape warning in the inspector because exporting one updates the shared pattern on its pair.

---

## Quick Start / 本地开发

```bash
npm install
npm run dev
```

Build for production / GitHub Pages:

```bash
npm run build
```

Verify TypeScript Stingray/BC3 binary packager:

```bash
npm run test:engine
```

---

## Mod Installation / Mod 安装说明

1. Export your cape as a `.zip` file from **HD2 Cape Studio** (`2K Fast` for quick tests, `4K UHD` for crisp text, fine line art & foil edges).
2. Import the `.zip` into **Helldivers 2 Mod Manager** and deploy.
3. Client-side cosmetic mods are only visible on your own screen. Use at your own risk.

---

## Authors / 作者信息

- **Author / 发起与设计**：[Ijichi_Nijikaaa（B站）](https://space.bilibili.com/513296134) · [伊地知虹夏a（小黑盒）](https://xiaoheihe.cn/app/user/profile/69040356) · [HD2-Cape-Studio（GitHub）](https://github.com/IjichiNijikaaa/HD2-Cape-Studio)
- **AI Co-Creator / 协作开发**：Google Antigravity（反重力）

---

## Attribution & License / 声明与许可证

- **Source Code, UI, Binary Packer & 54 SVG Vectors**: Original work licensed under the **[MIT License](./LICENSE)**.
- **Cape Catalog Renders (`public/capes/`)**: Sourced from [helldivers.wiki.gg](https://helldivers.wiki.gg) under **CC BY-NC-SA 4.0** (non-commercial, attribution, share-alike). Do **not** sell this tool or redistributed wiki assets.
- **Game Decals & Masks (`public/decals/`, `public/masks/`)**: Derived from *Helldivers 2* solely for non-commercial fan modding compatibility. *Helldivers 2* names, lore, and original game assets belong to **Arrowhead Game Studios / Sony Interactive Entertainment**. This project is an unofficial community tool.
- **Webfonts**: Loaded via Google Fonts CDN (`fonts.loli.net` with automatic fallback to `fonts.googleapis.com`).
