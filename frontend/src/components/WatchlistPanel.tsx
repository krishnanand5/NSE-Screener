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