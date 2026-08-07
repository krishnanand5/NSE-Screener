import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, FormGroup, FormControlLabel, Checkbox,
  Typography, Box, Divider,
} from "@mui/material";

interface PatternFilters {
  candlestick: boolean;
  structural: boolean;
  triangle: boolean;
  breakout: boolean;
}

interface Props {
  open: boolean;
  filters: PatternFilters;
  showSR: boolean;
  onClose: () => void;
  onFiltersChange: (filters: PatternFilters) => void;
  onShowSRChange: (v: boolean) => void;
}

export type { PatternFilters };

export default function ChartSettingsDialog({ open, filters, showSR, onClose, onFiltersChange, onShowSRChange }: Props) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Chart Indicators</DialogTitle>
      <DialogContent>
        <Typography variant="subtitle2" gutterBottom>Patterns</Typography>
        <FormGroup>
          <FormControlLabel
            control={<Checkbox size="small" checked={filters.candlestick} onChange={(_, v) => onFiltersChange({ ...filters, candlestick: v })} />}
            label={<Box component="span" sx={{ fontSize: "0.85rem" }}>Candlestick</Box>}
          />
          <FormControlLabel
            control={<Checkbox size="small" checked={filters.structural} onChange={(_, v) => onFiltersChange({ ...filters, structural: v })} />}
            label={<Box component="span" sx={{ fontSize: "0.85rem" }}>Structural</Box>}
          />
          <FormControlLabel
            control={<Checkbox size="small" checked={filters.triangle} onChange={(_, v) => onFiltersChange({ ...filters, triangle: v })} />}
            label={<Box component="span" sx={{ fontSize: "0.85rem" }}>Triangles</Box>}
          />
          <FormControlLabel
            control={<Checkbox size="small" checked={filters.breakout} onChange={(_, v) => onFiltersChange({ ...filters, breakout: v })} />}
            label={<Box component="span" sx={{ fontSize: "0.85rem" }}>Breakout / Breakdown</Box>}
          />
        </FormGroup>

        <Divider sx={{ my: 1.5 }} />

        <Typography variant="subtitle2" gutterBottom>Levels</Typography>
        <FormGroup>
          <FormControlLabel
            control={<Checkbox size="small" checked={showSR} onChange={(_, v) => onShowSRChange(v)} />}
            label={<Box component="span" sx={{ fontSize: "0.85rem" }}>Support / Resistance</Box>}
          />
        </FormGroup>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} size="small">Close</Button>
      </DialogActions>
    </Dialog>
  );
}
