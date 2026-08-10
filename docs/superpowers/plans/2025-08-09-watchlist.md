# Watchlist Feature Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a symbol-only watchlist to NSE-Screener with a left drawer UI, click-to-analyze, and local persistence.

**Architecture:** A self-contained `useWatchlist` hook owns the symbol list and abstracts persistence (localStorage in browser, Tauri Rust JSON file in desktop). A `WatchlistPanel` MUI Drawer renders the list and calls back into App.tsx to trigger analysis. App.tsx tracks `currentSymbol` and wires the drawer together. No backend changes.

**Tech Stack:** React 19, MUI 6, TypeScript 5.6, Tauri 2 (Rust), lightweight existing patterns from `SettingsDialog.tsx`.

## Global Constraints

- No code comments in source files unless the pattern is non-obvious (AGENTS.md).
- No backend / server changes. No changes to `frontend/src/types.ts` or `frontend/src/api.ts`.
- Follow the existing `getTauri()` dynamic-import pattern from `SettingsDialog.tsx` — duplicate it (no shared utility extraction).
- Symbols normalized to `.toUpperCase()` on add and on lookup.
- Web dev mode uses `localStorage` key `"nse-screener-watchlist"`.
- Tauri mode uses Rust commands `get_watchlist` / `set_watchlist` writing `watchlist.json` in the app data dir.
- Storage is opaque to the UI layer — `App.tsx` only destructures `{ symbols, add, remove, includes }`.
- No new npm/crate dependencies.
- Verification: `frontend` type-check via `npm run build` (runs `tsc -b && vite build`); Rust via `cargo check` in `src-tauri`. There is **no test framework** in this repo — manual smoke test is the acceptance check.

---

### Task 1: Create the `useWatchlist` hook

**Files:**
- Create: `frontend/src/hooks/useWatchlist.ts`

**Interfaces:**
- Consumes: nothing (standalone hook; replicates the `getTauri()` helper pattern from `SettingsDialog.tsx:19-26`).
- Produces:
  ```typescript
  export interface UseWatchlist {
    symbols: string[];
    add: (symbol: string) => void;
    remove: (symbol: string) => void;
    includes: (symbol: string) => boolean;
  }
  export function useWatchlist(): UseWatchlist
  ```
  This is the single source of truth for Tasks 2, 3, 4.

- [ ] **Step 1: Create the hooks directory**

Run:
```bash
mkdir -p frontend/src/hooks
```
Expected: directory created, no output.

- [ ] **Step 2: Verify the repo cannot currently import the hook (typecheck fails — this is the "failing test" equivalent)**

Run:
```bash
cd frontend && npx tsc -b
```
Expected: PASS (no reference to the hook exists yet). This is purely a baseline check: types compile before we start.

- [ ] **Step 3: Write the hook**

Create `frontend/src/hooks/useWatchlist.ts`:

```typescript
import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "nse-screener-watchlist";

async function getTauri() {
  try {
    const { invoke, isTauri } = await import("@tauri-apps/api/core");
    return { invoke, isTauri, ok: true };
  } catch {
    return { ok: false } as const;
  }
}

export interface UseWatchlist {
  symbols: string[];
  add: (symbol: string) => void;
  remove: (symbol: string) => void;
  includes: (symbol: string) => boolean;
}

export function useWatchlist(): UseWatchlist {
  const [symbols, setSymbols] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    getTauri().then(async (t) => {
      if (cancelled) return;
      if (t.ok && t.isTauri()) {
        const list = await (t as any).invoke("get_watchlist");
        setSymbols(list ?? []);
      } else {
        const raw = localStorage.getItem(STORAGE_KEY);
        setSymbols(raw ? JSON.parse(raw) : []);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback(async (list: string[]) => {
    const t = await getTauri();
    if (t.ok && t.isTauri()) {
      await (t as any).invoke("set_watchlist", { symbols: list });
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }
  }, []);

  const add = useCallback(
    (symbol: string) => {
      const upper = symbol.toUpperCase();
      setSymbols((prev) => {
        if (prev.includes(upper)) return prev;
        const next = [...prev, upper];
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const remove = useCallback(
    (symbol: string) => {
      const upper = symbol.toUpperCase();
      setSymbols((prev) => {
        const next = prev.filter((s) => s !== upper);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const includes = useCallback(
    (symbol: string) => symbols.includes(symbol.toUpperCase()),
    [symbols]
  );

  return { symbols, add, remove, includes };
}
```

Note: the two `(t as any)` casts mirror the existing `(t as any).invoke(...)` casts in `SettingsDialog.tsx` (the Tauri SDK isn't statically typed for these custom commands).

- [ ] **Step 4: Typecheck the hook in isolation**

Run:
```bash
cd frontend && npx tsc -b
```
Expected: PASS. (The hook is imported nowhere yet, so this only catches syntax/type errors inside the file.)

- [ ] **Step 5: Commit**

```bash
git add frontend/src/hooks/useWatchlist.ts
git commit -m "feat: add useWatchlist hook with localStorage/Tauri persistence"
```

---

### Task 2: Create the `WatchlistPanel` drawer component

**Files:**
- Create: `frontend/src/components/WatchlistPanel.tsx`

**Interfaces:**
- Consumes:
  - `import { useWatchlist, UseWatchlist } from "../hooks/useWatchlist"` — `UseWatchlist` type + the hook (type-only import of the interface).
- Produces:
  ```typescript
  interface Props {
    open: boolean;
    onClose: () => void;
    currentSymbol: string;
    onSelectSymbol: (symbol: string) => void;
    watchlist: UseWatchlist;
  }
  export default function WatchlistPanel(props: Props): JSX.Element
  ```

- [ ] **Step 1: Write the component**

Create `frontend/src/components/WatchlistPanel.tsx`:

```typescript
import {
  Drawer,
  Box,
  IconButton,
  Typography,
  List,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Divider,
  Button,
  ListItem,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";

import type { UseWatchlist } from "../hooks/useWatchlist";

interface Props {
  open: boolean;
  onClose: () => void;
  currentSymbol: string;
  onSelectSymbol: (symbol: string) => void;
  watchlist: UseWatchlist;
}

export default function WatchlistPanel({
  open,
  onClose,
  currentSymbol,
  onSelectSymbol,
  watchlist,
}: Props) {
  const active = watchlist.includes(currentSymbol);

  return (
    <Drawer open={open} onClose={onClose} anchor="left" PaperProps={{ sx: { width: 280 } }}>
      <Box sx={{ p: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          Watchlist
        </Typography>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </Box>

      <Box sx={{ px: 2, pb: 2 }}>
        <Button
          variant={active ? "outlined" : "contained"}
          fullWidth
          startIcon={active ? <RemoveIcon /> : <AddIcon />}
          onClick={() => {
            if (active) {
              watchlist.remove(currentSymbol);
            } else {
              watchlist.add(currentSymbol);
            }
          }}
        >
          {active ? `Remove ${currentSymbol}` : `Add ${currentSymbol}`}
        </Button>
      </Box>

      <Divider />

      {watchlist.symbols.length === 0 ? (
        <Box sx={{ p: 3, textAlign: "center" }}>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
            No stocks in your watchlist.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Analyze a stock and click Add to save it here.
          </Typography>
        </Box>
      ) : (
        <List>
          {watchlist.symbols.map((sym) => {
            const isActive = sym === currentSymbol;
            return (
              <ListItem
                key={sym}
                disablePadding
                secondaryAction={
                  <IconButton
                    edge="end"
                    size="small"
                    onClick={() => watchlist.remove(sym)}
                  >
                    <CloseIcon />
                  </IconButton>
                }
              >
                <ListItemButton
                  onClick={() => {
                    onSelectSymbol(sym);
                    onClose();
                  }}
                  sx={
                    isActive
                      ? {
                          bgcolor: "primary.main",
                          color: "primary.contrastText",
                          "&:hover": { bgcolor: "primary.dark" },
                        }
                      : undefined
                  }
                >
                  <ListItemIcon sx={isActive ? { color: "primary.contrastText" } : undefined}>
                    {isActive ? <BookmarkIcon /> : <BookmarkBorderIcon />}
                  </ListItemIcon>
                  <ListItemText primary={sym} />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      )}
    </Drawer>
  );
}
```

Note: `secondaryAction` is used for the remove button so the remove click does not also trigger the row's select handler (MUI handles this propagation correctly for `ListItemButton`).

- [ ] **Step 2: Typecheck**

Run:
```bash
cd frontend && npx tsc -b
```
Expected: PASS. The `WatchlistPanel.tsx` import of `../hooks/useWatchlist` resolves because Task 1 already committed the hook. This confirms the component and hook compile together.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/WatchlistPanel.tsx
git commit -m "feat: add WatchlistPanel drawer component"
```

---

### Task 3: Wire the watchlist into `App.tsx`

**Files:**
- Modify: `frontend/src/App.tsx`

**Interfaces:**
- Consumes:
  - `import { useWatchlist } from "./hooks/useWatchlist";`
  - `import WatchlistPanel from "./components/WatchlistPanel";`
  - `import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";`
- Produces:
  - `currentSymbol: string` state updated by `handleAnalyze`.
  - `drawerOpen: boolean` state.
  - Passes `value`/`onValueChange` to `SymbolInput` (consumed by Task 4).
  - Renders `<WatchlistPanel>`.

- [ ] **Step 1: Add imports**

Add to the imports in `frontend/src/App.tsx` (after the `SettingsIcon` import at line 16):

```typescript
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
```

And after existing component imports (after line 24 `import SettingsDialog ...`):

```typescript
import WatchlistPanel from "./components/WatchlistPanel";
import { useWatchlist } from "./hooks/useWatchlist";
```

- [ ] **Step 2: Add state**

Inside `App()` at the top of the state declarations (after line 45 `healthErr`):

```typescript
const [currentSymbol, setCurrentSymbol] = useState("TCS");
const [drawerOpen, setDrawerOpen] = useState(false);
const watchlist = useWatchlist();
```

- [ ] **Step 3: Update `handleAnalyze` to track the current symbol**

Change `handleAnalyze` (line 68) so it sets the symbol before fetching:

```typescript
const handleAnalyze = useCallback(async (symbol: string, years: number, timeframe: string) => {
  setCurrentSymbol(symbol);
  setLoading(true);
  setError(null);
  setData(null);
  try {
    const result = await analyzeSymbol(symbol, years, timeframe);
    setData(result);
  } catch (e) {
    setError(e instanceof Error ? e.message : "Analysis failed");
  } finally {
    setLoading(false);
  }
}, []);
```

- [ ] **Step 4: Add bookmark icon to AppBar**

Inside the `<Toolbar>`, before the Settings icon button (line 109):

```tsx
<IconButton color="inherit" onClick={() => setDrawerOpen(true)}>
  <BookmarkBorderIcon />
</IconButton>
```

- [ ] **Step 5: Pass controlled symbol props to SymbolInput**

Change the `<SymbolInput>` JSX (line 117) to:

```tsx
<SymbolInput
  onAnalyze={handleAnalyze}
  loading={loading}
  value={currentSymbol}
  onValueChange={setCurrentSymbol}
/>
```

Note: `value`/`onValueChange` are new optional props added in Task 4 — this change will not typecheck until Task 4 lands. ordered accordingly.

- [ ] **Step 6: Render WatchlistPanel**

After `<SettingsDialog .../>` (line 202-206), before the closing `</Box>`:

```tsx
<WatchlistPanel
  open={drawerOpen}
  onClose={() => setDrawerOpen(false)}
  currentSymbol={currentSymbol}
  onSelectSymbol={(sym: string) => {
    setCurrentSymbol(sym);
    handleAnalyze(sym, 2, "daily");
  }}
  watchlist={watchlist}
/>
```

- [ ] **Step 7: Commit (typecheck deferred to end of Task 4)**

Since `SymbolInput` gains the new props in Task 4, typecheck is deferred. Commit the wiring:

```bash
git add frontend/src/App.tsx
git commit -m "feat: wire watchlist drawer and current symbol into app"
```

---

### Task 4: Add controlled symbol props to `SymbolInput`

**Files:**
- Modify: `frontend/src/components/SymbolInput.tsx`

**Interfaces:**
- Consumes: `value?: string`, `onValueChange?: (symbol: string) => void` from `App.tsx` (Task 3).
- Produces: fully controlled `symbol` when `value` prop is provided; otherwise preserves the existing uncontrolled behavior.

- [ ] **Step 1: Add the optional props to the Props interface**

Change the `interface Props` (line 17-20) to:

```typescript
interface Props {
  onAnalyze: (symbol: string, years: number, timeframe: string) => void;
  loading: boolean;
  value?: string;
  onValueChange?: (symbol: string) => void;
}
```

- [ ] **Step 2: Destructure the new props**

Change the function signature signature (line 24) to:

```typescript
export default function SymbolInput({ onAnalyze, loading, value, onValueChange }: Props) {
```

- [ ] **Step 3: Derive symbol/setSymbol from props or internal state**

Change line 25 (`const [symbol, setSymbol] = useState("TCS");`) to:

```typescript
const [internalSymbol, setInternalSymbol] = useState("TCS");
const symbol = value ?? internalSymbol;
const setSymbol = onValueChange ?? setInternalSymbol;
```

- [ ] **Step 4: Add a sync effect**

Add after the state declarations (after `searchLoading`/`timerRef`, around line 31):

```typescript
useEffect(() => {
  if (value !== undefined) {
    setInternalSymbol(value);
  }
}, [value]);
```

`useEffect` is already imported at line 1, so no import change is needed.

- [ ] **Step 5: Verify no stale usages remain**

`symbol` and `setSymbol` are referenced in: `handleSubmit` (`symbol.trim()`), `handleSearch` (uses neither — it reads its own input arg), the `Autocomplete` `value={symbol}` and `onInputChange`/`onChange`. All now resolve to the derived versions. Confirm with grep:

Run:
```bash
cd frontend && rg -n "symbol|setSymbol" src/components/SymbolInput.tsx
```
Expected: all references compile under the derived `symbol`/`setSymbol` defined in Step 3. No other edits to logic.

- [ ] **Step 6: Full typecheck + build**

Run:
```bash
cd frontend && npm run build
```
Expected: PASS — `tsc -b` typechecks all of Tasks 1-4 and `vite build` bundles. This is the combined acceptance check for the frontend.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/components/SymbolInput.tsx
git commit -m "feat: support controlled symbol in SymbolInput for watchlist selection"
```

---

### Task 5: Add Tauri `get_watchlist` / `set_watchlist` Rust commands

**Files:**
- Modify: `src-tauri/src/lib.rs`

**Interfaces:**
- Consumes: nothing new from earlier tasks (backend of the frontend hook's Tauri branch).
- Produces:
  - `get_watchlist(app: AppHandle) -> Vec<String>` — read from `{app_data_dir}/watchlist.json`.
  - `set_watchlist(symbols: Vec<String>, app: AppHandle) -> Result<(), String>` — write JSON to that path.
  - Registered in `invoke_handler`.

- [ ] **Step 1: Add the commands before `run()`**

Insert after `set_token` (after line 102), before `#[cfg_attr(mobile, tauri::mobile_entry_point)]` (line 104):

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

`AppHandle` is already imported at line 3 (`use tauri::{AppHandle, Manager, RunEvent, State};`).

- [ ] **Step 2: Register the commands in `invoke_handler`**

Change line 109 from:

```rust
.invoke_handler(tauri::generate_handler![get_token, set_token])
```

to:

```rust
.invoke_handler(tauri::generate_handler![get_token, set_token, get_watchlist, set_watchlist])
```

- [ ] **Step 3: Typecheck the Rust**

Run:
```bash
cd src-tauri && cargo check
```
Expected: PASS (no errors, no new crates fetched beyond what is already in `Cargo.toml`; `serde_json` is present at line 18).

- [ ] **Step 4: Commit**

```bash
git add src-tauri/src/lib.rs
git commit -m "feat: add get/set watchlist Tauri commands backed by app-data JSON"
```

---

### Task 6: Manual smoke test (acceptance)

**Files:** none (verification only).

- [ ] **Step 1: Build the frontend**

Run:
```bash
cd frontend && npm run build
```
Expected: PASS.

- [ ] **Step 2: Start the stack and verify the walkable flows**

Run in a terminal:
```bash
npm start
```
Expected: API on :8000, Vite on :5173.

In the browser at http://localhost:5173:

1. **Add:** Analyze `TCS` (defaults). Click the bookmark icon in the AppBar. The drawer opens. Click "Add TCS". The row appears; the button now reads "Remove TCS".
2. **Select:** Click a different symbol in the watchlist. Verify the drawer closes and `TCS` analysis reloads (header, chart, metrics). The active row is highlighted on next open.
3. **Remove:** Open the drawer, click the `X` on the row (or "Remove TCS"). The row disappears.
4. **Empty state:** With all rows removed, verify "No stocks in your watchlist." is shown.
5. **Persistence:** Add two symbols, reload the page. Verify both persist (localStorage branch).
6. **Duplicate guard:** Click "Add TCS" again — no duplicate row appears.
7. **Casing:** The current symbol is normalized to uppercase in the list.
8. **Ctrl/Cmd + click a row** — no crash; drawer still closes.

- [ ] **Step 3: Verify no regression in baseline**

Still in the browser:
1. Type `RELIANCE` in the symbol input, press Enter. Analysis loads.
2. Toggle chart settings (gear icon) — dialog opens and closes.
3. Confirm no console errors in DevTools.

- [ ] **Step 4: Commit any fixes**

If any test in Step 2/3 fails, fix and commit as a follow-up commit. If all pass, no commit needed for this task.

---

## Self-Review Notes (for the planner)

- **Spec coverage:** every spec section maps to a task — hook (T1), panel (T2), App wiring (T3), SymbolInput (T4), Rust (T5), smoke test (T6). No spec section is left without a task.
- **No placeholders:** every code block is the full final code; every step has an exact command and expected output.
- **Type consistency:** `UseWatchlist` interface is defined once in T1 and consumed by T2/T3; `value`/`onValueChange` props defined in T4 match usage in T3; Rust command names `get_watchlist`/`set_watchlist` match the hook's `invoke` strings in T1 and the handler registration in T5.
