# App Icon Logo Design

## Goal
Replace the default Tauri placeholder icons in `src-tauri/icons/` with a custom
logo derived from `image.png` (2816×1536, 16:9, RGBA, opaque white corners).

## Approach
1. Center-crop `image.png` (2816×1536) → square 1536×1536.
   - Keep the middle band (x ≈ 640–2176); the blue/cyan chart region sits
     around x ≈ 1200–1700 and is preserved.
2. Resize to the required icon set:
   - `src-tauri/icons/32x32.png`
   - `src-tauri/icons/64x64.png`
   - `src-tauri/icons/128x128.png`
   - `src-tauri/icons/128x128@2x.png` (256×256)
3. Regenerate:
   - `src-tauri/icons/icon.icns` via `iconutil` (macOS iconset → icns)
   - `src-tauri/icons/icon.ico` via a Python/PIL script (multi-res .ico)
4. No changes needed to `src-tauri/tauri.conf.json` — the `bundle.icons` list
   already references all of the above files.

## Verification
- Rebuild the macOS `.app` locally (`npm run tauri:build` equivalent, debug).
- `codesign --verify` passes; icon embeds without bundler errors.
- Confirm the generated `.icns`/`.ico` open cleanly (file-size sanity check;
  visual confirmation by the user since I cannot view images).

## Out of Scope
- Frontend favicon / in-app logo (not requested).
- Any source image edits — the 16:9 original is left untouched.
- Windows-side install verification (same icon set is shared; CI covers it).
