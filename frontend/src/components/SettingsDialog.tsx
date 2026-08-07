import { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Typography,
  Alert,
} from "@mui/material";

interface Props {
  open: boolean;
  onClose: () => void;
  onTokenSaved: () => void;
}

async function getTauri() {
  try {
    const { invoke, isTauri } = await import("@tauri-apps/api/core");
    return { invoke, isTauri, ok: true };
  } catch {
    return { ok: false } as const;
  }
}

export default function SettingsDialog({ open, onClose, onTokenSaved }: Props) {
  const [inTauri, setInTauri] = useState(false);
  const [token, setToken] = useState("");
  const [existing, setExisting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const checkTauri = useCallback(async () => {
    const t = await getTauri();
    if (t.ok && t.isTauri()) {
      setInTauri(true);
    } else {
      setInTauri(false);
    }
  }, []);

  useEffect(() => {
    checkTauri();
  }, [checkTauri]);

  useEffect(() => {
    if (!open || !inTauri) return;
    setToken("");
    setError(null);
    getTauri().then((t) => {
      if (t.ok) {
        (t as any).invoke("get_token")
          .then((tok: string | null) => setExisting(!!tok))
          .catch(() => setExisting(false));
      }
    });
  }, [open, inTauri]);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      if (!inTauri) throw new Error("Not running inside the desktop app");
      if (!token.trim()) throw new Error("Token is empty");
      const t = await getTauri();
      if (!t.ok) throw new Error("Tauri API not available");
      await (t as any).invoke("set_token", { token: token.trim() });
      onTokenSaved();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Settings</DialogTitle>
      <DialogContent>
        {!inTauri && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Running in the browser (dev mode). Set UPSTOX_ANALYTICS_TOKEN in
            server/.env instead.
          </Alert>
        )}
        {inTauri && existing && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            A token is already saved. Saving replaces it and restarts the data
            connection.
          </Alert>
        )}
        <TextField
          label="Upstox Analytics Token"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          fullWidth
          margin="dense"
          variant="outlined"
          type="password"
          placeholder="Paste your token from Upstox Developer Apps → Analytics"
          disabled={!inTauri}
        />
        <Typography variant="caption" color="text.secondary">
          Stored in the OS keychain (Keychain / Credential Manager). It never
          leaves your machine.
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mt: 1 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={save} variant="contained" disabled={!inTauri || saving}>
          Save token
        </Button>
      </DialogActions>
    </Dialog>
  );
}
