# Watchlist Feature — Design Spec

**Date**: 2025-08-09  
**Status**: Approved — ready for implementation  
**Scope**: Symbol-only watchlist with sidebar/drawer UI

---

## Overview

Add a watchlist feature to NSE-Screener. Users can save/remove stock symbols to a
watchlist, view them in a collapsible left sidebar drawer, and click any symbol to
immediately load it into the single-stock analyzer.

Decisions:
- **Symbol-only**: no live summary data, no sorting/filtering, no alerts. Click loads
  the symbol into the existing analyzer.
- **Persistence**: `localStorage` in browser/dev mode, JSON file via Tauri Rust
  commands in the desktop app.
- **UI**: MUI temporary Drawer anchored left, toggled from a bookmark icon in the
  AppBar.

---

## Files Changed / Created

| Action   | File | Purpose |
|----------|------|---------|
| **New**  | `frontend/src/hooks/useWatchlist.ts` | Custom hook: reads/writes watchlist, detects Tauri vs localStorage |
| **New**  | `frontend/src/components/WatchlistPanel.tsx` | MUI Drawer with the watchlist UI |
| Modified | `frontend/src/App.tsx` | Add `currentSymbol` state, drawer toggle state, bookmark icon in AppBar, pass callbacks down, render WatchlistPanel |
| Modified | `frontend/src/components/SymbolInput.tsx` | Accept optional controlled `value`/`onValueChange` props so the watchlist can inject a symbol |
| Modified | `src-tauri/src/lib.rs` | Add `get_watchlist` / `set_watchlist` Tauri commands (JSON file in app data dir) |

**Total: 2 new files, 3 modified.** No backend changes, no new types, no new API routes.

---

## Component: `useWatchlist` Hook

**File**: `frontend/src/hooks/useWatchlist.ts`

Interface:
```typescript
interface UseWatchlist {
  symbols: string[];
  add: (symbol: string) => void;
  remove: (symbol: string) => void;
  includes: (symbol: string) => boolean;
}
```

Internal logic:
1. On mount, detect Tauri via dynamic `import("@tauri-apps/api/core")` — same 6-line
   `getTauri()` pattern from `SettingsDialog.tsx:19-26`. Duplicate it into this hook
   (no shared utility extraction; follows the codebase convention).
2. **Browser mode**: `localStorage.getItem("nse-screener-watchlist")` -> `JSON.parse()` -> fallback `[]`
3. **Tauri mode**: `invoke("get_watchlist")` -> Rust returns `string[]` -> fallback `[]`
4. On every `add`/`remove`: compute new array, persist immediately, no debounce needed
5. `add` is idempotent — calls `includes()` first, normalizes to `.toUpperCase()`
6. `useEffect` has a cancel flag to prevent stale `setSymbols` on unmount

The hook is self-contained — `App.tsx` just destructures `{ symbols, add, remove, includes }`.

---

## Component: `WatchlistPanel`

**File**: `frontend/src/components/WatchlistPanel.tsx`

Props:
```typescript
interface Props {
  open: boolean;
  onClose: () => void;
  currentSymbol: string;
  onSelectSymbol: (symbol: string) => void;
  watchlist: UseWatchlist;
}
```

Layout (top to bottom):
1. Drawer header: "Watchlist" (`Typography variant="h6"`) + `CloseIcon` `IconButton`
2. Add/Remove button for the current symbol:
   - If `currentSymbol` is NOT in the watchlist: "Add {SYMBOL} to watchlist" chip/button
   - If `currentSymbol` IS in the watchlist: "Remove {SYMBOL}" chip (grey/outlined)
3. MUI `Divider`
4. Scrollable `List` of symbols — each row is a `ListItemButton`:
   - Left: `Bookmark` icon (filled if `symbol === currentSymbol`, border otherwise)
   - Center: symbol name (`ListItemText`)
   - Right: `CloseIcon` `IconButton` to remove
   - Active row: `primary.main` background color (sx conditional)
5. Empty state (when `symbols.length === 0`):
   - Centered `Typography` "No stocks in your watchlist."
   - Sub-text: "Analyze a stock and click Add to save it here."

Behavior:
- Clicking a row calls `onSelectSymbol(symbol)` then `onClose()` (closes drawer)
- Clicking `CloseIcon` on a row calls `watchlist.remove(symbol)`
- Keyboard: `Escape` closes drawer (MUI Drawer default)
- The Drawer is `temporary` (overlays content), anchored `"left"`, width ~280px

MUI components used: `Drawer`, `Box`, `IconButton`, `Typography`, `List`, `ListItemButton`,
`ListItemText`, `Divider`, `CloseIcon`, `Bookmark`/`BookmarkBorder`.

---

## App.tsx Changes

### New state
```typescript
const [currentSymbol, setCurrentSymbol] = useState("TCS");
const [drawerOpen, setDrawerOpen] = useState(false);
const watchlist = useWatchlist();
```

### New imports
```typescript
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import WatchlistPanel from "./components/WatchlistPanel";
import { useWatchlist } from "./hooks/useWatchlist";
```

### AppBar: add bookmark icon (before SettingsIcon)
```tsx
<IconButton color="inherit" onClick={() => setDrawerOpen(true)}>
  <BookmarkBorderIcon />
</IconButton>
```

### handleAnalyze: also track current symbol
Add `setCurrentSymbol(symbol)` as the first line inside `handleAnalyze` after the existing
validation logic but before the fetch.

### SymbolInput: pass controlled props
```tsx
<SymbolInput
  onAnalyze={handleAnalyze}
  loading={loading}
  value={currentSymbol}
  onValueChange={setCurrentSymbol}
/>
```

### Render WatchlistPanel (after SettingsDialog, before closing `</Box>`)
```tsx
<WatchlistPanel
  open={drawerOpen}
  onClose={() => setDrawerOpen(false)}
  currentSymbol={currentSymbol}
  onSelectSymbol={(sym) => {
    setCurrentSymbol(sym);
    handleAnalyze(sym, 2, "daily");
  }}
  watchlist={watchlist}
/>
```

Note: `onSelectSymbol` uses default lookback (2 years) and timeframe ("daily") when
clicked from the watchlist. The user can adjust years/timeframe in SymbolInput after
loading.

---

## SymbolInput Changes

Add two optional props. When both are provided, the component becomes fully controlled.
When absent, behavior is unchanged (uncontrolled, internal `symbol` state).

```typescript
interface Props {
  onAnalyze: (symbol: string, years: number, timeframe: string) => void;
  loading: boolean;
  value?: string;
  onValueChange?: (symbol: string) => void;
}
```

Internal logic change — derive `symbol` and `setSymbol` from props or internal state:
```typescript
const [internalSymbol, setInternalSymbol] = useState("TCS");
const symbol = value ?? internalSymbol;
const setSymbol = onValueChange ?? setInternalSymbol;
```

Add a `useEffect` that syncs external `value` into internal state when it changes:
```typescript
useEffect(() => {
  if (value !== undefined) {
    setInternalSymbol(value);
  }
}, [value]);
```

Replace all usages of `setSymbol` and `symbol` with the derived versions above.
No other logic changes. The `Autocomplete` `value` prop, the `onInputChange` handler,
and `handleSubmit` all use the derived `symbol`/`setSymbol`.

---

## Tauri Rust Commands

**File**: `src-tauri/src/lib.rs`

Two new commands appended before the `run()` function. No new crate dependencies
(`serde_json` and `std::fs` are already available).

```rust
const WATCHLIST_FILENAME: &str = "watchlist.json";

fn watchlist_path(app: &AppHandle) -> Result<std::path::PathBuf, String> {
    app.path()
        .app_data_dir()
        .map_err(|e| e.to_string())
        .map(|p| p.join(WATCHLIST_FILENAME))
}

#[tauri::command]
fn get_watchlist(app: AppHandle) -> Vec<String> {
    let path = watchlist_path(&app).unwrap_or_default();
    std::fs::read_to_string(&path)
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

#[tauri::command]
fn set_watchlist(symbols: Vec<String>, app: AppHandle) -> Result<(), String> {
    let path = watchlist_path(&app)?;
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let json = serde_json::to_string(&symbols).map_err(|e| e.to_string())?;
    std::fs::write(&path, json).map_err(|e| e.to_string())
}
```

Register in the handler (line 109):
```rust
.invoke_handler(tauri::generate_handler![get_token, set_token, get_watchlist, set_watchlist])
```

**File location**: `{app_data_dir}/watchlist.json` (e.g.
`~/Library/Application Support/com.nse-screener.app/watchlist.json` on macOS).

---

## Edge Cases

| Edge case | Handling |
|-----------|----------|
| Empty watchlist | Empty state message in drawer panel |
| Duplicate add | `useWatchlist.add()` is idempotent — checks `includes()` first |
| Tauri not available | Falls back to `localStorage`, no error surfaced to user |
| localStorage cleared | `JSON.parse()` fallback -> `[]`, nothing breaks |
| `app_data_dir` missing in Tauri | `create_dir_all` on first save |
| Symbol removed from list while loaded in analyzer | No force-reload; user keeps analyzing. Add button reappears |
| Very long watchlist | Drawer list is scrollable via MUI Drawer body overflow |
| Concurrent add/remove during mount | `useEffect` cancel flag prevents stale `setSymbols` |
| Symbol with weird casing | All symbols normalized to `.toUpperCase()` on add and lookup |

---

## What Does NOT Change

- **Server** — zero backend changes. No new routes, no new types.
- **Types files** — no new types needed (watchlist is just `string[]`).
- **`frontend/src/api.ts`** — no new API calls.
- **Any existing component** beyond `App.tsx` and `SymbolInput.tsx`.

---

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| `localStorage` quota (5MB) | `string[]` of 5000 symbols is about 50KB — negligible |
| Desktop Tauri: file IO on main thread | Watchlist read once on mount, write on each add/remove — sub-1ms, not a perf concern |
| SymbolInput controlled/uncontrolled transition | The `value` prop is optional — internal state fallback ensures zero behavior change when not passed |
| Tauri compile-test needed | Rust build is for desktop packaging only; `npm start` mode is unaffected |

---

## Implementation Order

1. `frontend/src/hooks/useWatchlist.ts` — create hook
2. `frontend/src/components/WatchlistPanel.tsx` — create drawer component
3. `frontend/src/App.tsx` — wire everything together
4. `frontend/src/components/SymbolInput.tsx` — add controlled props
5. `src-tauri/src/lib.rs` — add Rust commands
6. Manual smoke test: `npm start`, add/remove symbols, reload page, verify persistence
