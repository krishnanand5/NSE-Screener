# App Icon Logo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Tauri placeholder icons with a custom logo derived from `image.png`.

**Architecture:** Center-crop the 16:9 source to a square, resize into the four required PNG sizes, then regenerate `icon.icns` (via `iconutil`) and `icon.ico` (via PIL). `tauri.conf.json` already references every generated file, so no config changes are needed.

**Tech Stack:** Python 3 + Pillow 11, macOS `sips`/`iconutil`, Tauri 2 bundler.

## Global Constraints

- Source is `/Users/krishnaanandan/NSE-Screener/image.png` (2816×1536, RGBA, opaque white corners). Never modify the source.
- Center-crop keeps the middle square: x from 640 to 2176, y from 0 to 1536 (1536×1536).
- Required outputs, all under `src-tauri/icons/`: `32x32.png`, `64x64.png`, `128x128.png`, `128x128@2x.png` (256×256), `icon.icns`, `icon.ico`.
- `src-tauri/tauri.conf.json` must remain unchanged.
- No code comments in source files.

---

### Task 1: Generate the custom icon set

**Files:**
- Create: `/tmp/icon_crop/icon_1024.png` (square master)
- Modify: `src-tauri/icons/32x32.png`, `src-tauri/icons/64x64.png`, `src-tauri/icons/128x128.png`, `src-tauri/icons/128x128@2x.png`, `src-tauri/icons/icon.icns`, `src-tauri/icons/icon.ico`

**Interfaces:**
- Consumes: `image.png` at repo root (2816×1536 source)
- Produces: the six icon files listed above at their documented sizes — verified via `sips -g pixelWidth -g pixelHeight`

- [ ] **Step 1: Verify the source and tooling**

Run:
```bash
sips -g pixelWidth -g pixelHeight image.png
python3 -c "import PIL; print(PIL.__version__)"
which iconutil sips
```
Expected: width 2816, height 1536; PIL version printed (11.x); both binaries resolve under `/usr/bin/`.

- [ ] **Step 2: Center-crop the source to a square master**

Run:
```bash
mkdir -p /tmp/icon_crop
sips -c 1536 1536 --cropOffset 0 640 image.png --out /tmp/icon_crop/icon_1024.png >/dev/null
sips -g pixelWidth -g pixelHeight /tmp/icon_crop/icon_1024.png
```
Expected: output is 1536×1536. (`-c H W --cropOffset Y X` — crop height 1536, width 1536, offset x=640.)

- [ ] **Step 3: Resize to the four required PNG sizes**

Run:
```bash
sips -z 32 32  /tmp/icon_crop/icon_1024.png --out src-tauri/icons/32x32.png >/dev/null
sips -z 64 64  /tmp/icon_crop/icon_1024.png --out src-tauri/icons/64x64.png >/dev/null
sips -z 128 128 /tmp/icon_crop/icon_1024.png --out src-tauri/icons/128x128.png >/dev/null
sips -z 256 256 /tmp/icon_crop/icon_1024.png --out src-tauri/icons/128x128@2x.png >/dev/null
for f in src-tauri/icons/32x32.png src-tauri/icons/64x64.png src-tauri/icons/128x128.png src-tauri/icons/128x128@2x.png; do
  echo -n "$f: "; sips -g pixelWidth -g pixelHeight "$f" | tail -2 | tr '\n' ' '; echo
done
```
Expected: 32×32, 64×64, 128×128, 256×256 respectively.

- [ ] **Step 4: Regenerate icon.icns via iconutil**

Run:
```bash
ICONSET=/tmp/icon_crop/AppIcon.iconset
mkdir -p "$ICONSET"
cp src-tauri/icons/16x16.png "$ICONSET/icon_16x16.png" 2>/dev/null
sips -z 16 16   /tmp/icon_crop/icon_1024.png --out "$ICONSET/icon_16x16.png" >/dev/null
sips -z 32 32   /tmp/icon_crop/icon_1024.png --out "$ICONSET/icon_16x16@2x.png" >/dev/null
sips -z 32 32   /tmp/icon_crop/icon_1024.png --out "$ICONSET/icon_32x32.png" >/dev/null
sips -z 64 64   /tmp/icon_crop/icon_1024.png --out "$ICONSET/icon_32x32@2x.png" >/dev/null
sips -z 128 128 /tmp/icon_crop/icon_1024.png --out "$ICONSET/icon_128x128.png" >/dev/null
sips -z 256 256 /tmp/icon_crop/icon_1024.png --out "$ICONSET/icon_128x128@2x.png" >/dev/null
sips -z 256 256 /tmp/icon_crop/icon_1024.png --out "$ICONSET/icon_256x256.png" >/dev/null
sips -z 512 512 /tmp/icon_crop/icon_1024.png --out "$ICONSET/icon_256x256@2x.png" >/dev/null
sips -z 512 512 /tmp/icon_crop/icon_1024.png --out "$ICONSET/icon_512x512.png" >/dev/null
sips -z 1024 1024 /tmp/icon_crop/icon_1024.png --out "$ICONSET/icon_512x512@2x.png" >/dev/null
iconutil -c icns "$ICONSET" -o src-tauri/icons/icon.icns
ls -la src-tauri/icons/icon.icns
```
Expected: `icon.icns` exists and is substantially larger than the 4.4KB placeholder (custom art → >100KB). If `iconutil` errors on the missing `icon_16x16.png` copy (it does not exist yet), the `cp ... 2>/dev/null` is a no-op — the `sips` write for it immediately after still creates it; order is intentional.

- [ ] **Step 5: Regenerate icon.ico via Pillow**

Run:
```bash
python3 - <<'EOF'
from PIL import Image
src = Image.open("/tmp/icon_crop/icon_1024.png").convert("RGBA")
src.save(
    "src-tauri/icons/icon.ico",
    format="ICO",
    sizes=[(256,256),(128,128),(64,64),(48,48),(32,32),(24,24),(16,16)],
)
print("wrote src-tauri/icons/icon.ico")
EOF
ls -la src-tauri/icons/icon.ico
```
Expected: `icon.ico` written (multi-size), no exception.

- [ ] **Step 6: Verify all six files**

Run:
```bash
for f in src-tauri/icons/32x32.png src-tauri/icons/64x64.png src-tauri/icons/128x128.png src-tauri/icons/128x128@2x.png; do
  echo -n "$f: "; sips -g pixelWidth -g pixelHeight "$f" | tail -2 | tr '\n' ' '; echo
done
file src-tauri/icons/icon.icns src-tauri/icons/icon.ico
```
Expected: the four PNGs report 32, 64, 128, 256 px; `file` reports `Apple Icon Image format` for `.icns` and `MS Windows iconresource` for `.ico`.

- [ ] **Step 7: Commit the icons**

```bash
git add src-tauri/icons/
git commit -m "feat: replace placeholder icons with StockLens logo"
```

---

### Task 2: Verify icon embeds in a local build

**Files:**
- Read: `src-tauri/tauri.conf.json` (confirm `bundle.icons` unchanged)

**Interfaces:**
- Consumes: the six icon files from Task 1
- Produces: a locally built `.app` whose `Contents/Resources` contains the new `icon.icns`

- [ ] **Step 1: Rebuild the sidecar and the .app**

Run:
```bash
cd server && bun build --compile --target=bun-darwin-arm64 --outfile=../src-tauri/binaries/nse-server-aarch64-apple-darwin src/index.ts && cd ..
npm run tauri build -- --debug
```
Expected: bundler completes with no icon errors (do not worry about notarization — CI handles release signing).

- [ ] **Step 2: Confirm the embedded icon**

Run:
```bash
ls -la src-tauri/target/debug/bundle/macos/*/Contents/Resources/icon.icns 2>/dev/null
codesign --verify src-tauri/target/debug/bundle/macos/*.app && echo "signature ok"
```
Expected: the bundled `icon.icns` exists and its size matches (or is comparable to) the generated `src-tauri/icons/icon.icns`; `codesign --verify` prints nothing and returns 0.

- [ ] **Step 3: Clean up temp artifacts**

Run:
```bash
rm -rf /tmp/icon_crop
```
Expected: no error.

- [ ] **Step 4: Commit any build-config drift (expected: none)**

Run:
```bash
git status --short
```
Expected: clean tree (no `tauri.conf.json` or generated `.app` files tracked). If unexpected files appear, do not commit them — report and stop.

## Self-Review Notes

- **Spec coverage:** center-crop (Task 1 Step 2), four PNGs (Step 3), icns (Step 4), ico (Step 5), no `tauri.conf.json` change (Task 2 Step 1 — confirmed by inspection; Global Constraints), local build + codesign verification (Task 2), temp cleanup (Task 2 Step 3). All spec sections mapped.
- **Placeholder scan:** no TBD/TODO; every step has exact commands and expected output.
- **Type consistency:** single shared input `icon_1024.png`; output paths match `tauri.conf.json` bundle list verbatim (`icons/32x32.png`, `icons/128x128.png`, `icons/128x128@2x.png`, `icons/icon.icns`, `icons/icon.ico`; note `64x64.png` is generated but not listed in the bundle — Tauri only bundles what it needs, harmless extra file).
