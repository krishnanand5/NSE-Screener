import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Tabs,
  Tab,
  Box,
} from "@mui/material";
import IndicatorsHelp from "./help/IndicatorsHelp";
import PatternsHelp from "./help/PatternsHelp";
import InsightsHelp from "./help/InsightsHelp";
import ConfidenceHelp from "./help/ConfidenceHelp";

interface Props {
  open: boolean;
  onClose: () => void;
}

const TABS = ["Indicators", "Patterns", "Insights", "Confidence & Terms"] as const;

export default function HelpDialog({ open, onClose }: Props) {
  const [tab, setTab] = useState(0);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Help</DialogTitle>
      <Tabs
        value={tab}
        onChange={(_e, v: number) => setTab(v)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ px: 2 }}
      >
        {TABS.map((t) => (
          <Tab key={t} label={t} />
        ))}
      </Tabs>
      <DialogContent dividers>
        <Box sx={{ display: tab === 0 ? "block" : "none" }}>
          <IndicatorsHelp />
        </Box>
        <Box sx={{ display: tab === 1 ? "block" : "none" }}>
          <PatternsHelp />
        </Box>
        <Box sx={{ display: tab === 2 ? "block" : "none" }}>
          <InsightsHelp />
        </Box>
        <Box sx={{ display: tab === 3 ? "block" : "none" }}>
          <ConfidenceHelp />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}