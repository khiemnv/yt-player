import { useRef, useState } from "react";
import { useDrag, useDrop } from "react-dnd";
import {
  IconButton,
  ListItem,
  ListItemText,
  Paper,
  Chip,
  Box,
  Stack,
  Tooltip,
  Typography,
  Menu,
  MenuItem,
  Divider,
  Snackbar,
  Alert,
  ListItemIcon,
} from "@mui/material";

import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import StopIcon from "@mui/icons-material/Stop";
import MoreVertIcon from "@mui/icons-material/MoreVert";

const ItemType = "playlistItem";

export function PlaylistItem({
  video,
  index,
  moveItem,
  onEdit,
  onDelete,
  onPlay,
  onStop,
  onToggleRepeat,
  onEditTimes,
  isPlaying,
}) {
  const ref = useRef(null);

  // DROP
  const [, drop] = useDrop({
    accept: ItemType,
    hover(item, monitor) {
      if (!ref.current) return;

      const dragIndex = item.index;
      const hoverIndex = index;
      if (dragIndex === hoverIndex) return;

      const hoverBoundingRect = ref.current.getBoundingClientRect();
      const hoverMiddleY =
        (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;

      const clientOffset = monitor.getClientOffset();
      if (!clientOffset) return;

      const hoverClientY = clientOffset.y - hoverBoundingRect.top;

      if (dragIndex < hoverIndex && hoverClientY < hoverMiddleY) return;
      if (dragIndex > hoverIndex && hoverClientY > hoverMiddleY) return;

      moveItem(dragIndex, hoverIndex);
      item.index = hoverIndex;
    },
  });

  // DRAG
  const [{ isDragging }, drag] = useDrag({
    type: ItemType,
    item: { id: video.id, index },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  drag(drop(ref));

  // Hàm rút gọn URL
  const trimUrl = (url, maxLength = 30) => {
    if (!url) return '';
    return url.length > maxLength ? url.substring(0, maxLength) + '...' : url;
  };

  const [menuAnchor, setMenuAnchor] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const openMenu = (e) => setMenuAnchor(e.currentTarget);
  const closeMenu = () => setMenuAnchor(null);

  const handleEdit = () => {
    closeMenu();
    onEdit(index);
  };
  const handleDel = () => {
    closeMenu();
    onDelete(index);
  }

  const handleDeleteAsk = () => {
    closeMenu();
    setConfirmOpen(true);
  };

  const handleDeleteConfirm = () => {
    setConfirmOpen(false);
    onDelete(index);
  };

  const [copied, setCopied] = useState(false);
  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch (e) {
      console.error("Copy failed:", e);
    }
  };

  return (
    <ListItem
      ref={ref}
      component={Paper}
      sx={{
        opacity: isDragging ? 0.4 : 1,
        mb: 1,
        px: 2,
        py: 1.5,
        display: "flex",
        alignItems: "center",
        gap: 2,
        border: isPlaying ? "2px solid #5965d8" : "1px solid #dfe3e8",
        backgroundColor: isPlaying ? "#edf0ff" : "#ffffff",
        color: "#1f2933",
        transition: "all 0.2s ease",
        maxWidth: "100%",
        borderRadius: 1.5,
        boxShadow: "0 4px 14px rgba(15, 23, 42, 0.08)",
      }}
    >
      {/* Drag handle */}
      <DragIndicatorIcon
        sx={{ cursor: "grab", color: "#94a3b8" }}
      />

      {/* Video info */}
      {/* <Box sx={{ flexGrow: 1 }}>
        <ListItemText
          primary={
            <span title={video.videourl}>{trimUrl(video.videourl)}</span>
          }
          secondary={`Start: ${video.startTime || 0}s • End: ${video.endTime || 0
            }s • Repeat: ${video.repeate ? "Yes" : "No"}`}
        />

        {isPlaying && (
          <Chip
            label="Playing"
            color="success"
            size="small"
            sx={{ mt: 0.5 }}
          />
        )}
      </Box> */}

      {/* Info */}
      <Stack direction="column" spacing={0.5} sx={{ flexGrow: 1, 
        minWidth: 0,
        maxWidth:"100%" }}>

        <Tooltip title="Click để copy URL" placement="top" arrow>
          <Typography
            variant="subtitle2"
            onClick={() => copyToClipboard(video.videourl)}
            sx={{
              flex: "1 1 auto",
              minWidth: 0,
              fontWeight: 600,
              color: isPlaying ? "#5965d8" : "#1f2933",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              cursor: "pointer",              // <- để người dùng thấy có thể click
              userSelect: "none",             // tránh bôi đen
              "&:hover": { color: "#5965d8" }, // feedback thị giác
              // maxWidth: "250px"
            }}
          >
            {/* {video.title ? video.title : trimUrl(video.videourl)} */}
            {video.title || getYouTubeIdByURL(video.videourl) || trimUrl(video.videourl)}
          </Typography>
        </Tooltip>


        <Stack direction="row" spacing={0.75} flexWrap="wrap" alignItems="center">
          <Chip
            label={`Start: ${formatSec(video.startTime)}`}
            size="small"
            variant="outlined"
            onClick={() => onEditTimes?.(index)}
            sx={{ cursor: "pointer", color: "#4b5563", borderColor: "#d5dae0" }}
          />
          <Chip
            label={`End: ${formatSec(video.endTime)}`}
            size="small"
            variant="outlined"
            onClick={() => onEditTimes?.(index)}
            sx={{ cursor: "pointer", color: "#4b5563", borderColor: "#d5dae0" }}
          />
          <Chip
            label={video.repeate ? "Repeat: On" : "Repeat: Off"}
            size="small"
            color={video.repeate ? "primary" : "default"}
            variant={video.repeate ? "filled" : "outlined"}
            onClick={() => onToggleRepeat?.(index)}
            sx={{
              cursor: "pointer",
              color: video.repeate ? "#071014" : "#4b5563",
              borderColor: video.repeate ? "#5965d8" : "#d5dae0",
              bgcolor: video.repeate ? "#5965d8" : "transparent",
            }}
          />
          {false && isPlaying && (
            <Chip label="Playing" size="small" color="success" sx={{ fontWeight: 600 }} />
          )}
        </Stack>
      </Stack>


        {/* Play / Stop, Edit, Delete */}
        {/* {!isPlaying ? (
          <IconButton
            color="success"
            onClick={() => onPlay(index)}
          >
            <PlayArrowIcon />
          </IconButton>
        ) : (
          <IconButton
            color="error"
            onClick={() => onStop(index)}
          >
            <StopIcon />
          </IconButton>
        )}

        <IconButton onClick={() => onEdit(index)}>
          <EditIcon />
        </IconButton>

        <IconButton onClick={() => onDelete(index)}>
          <DeleteIcon />
        </IconButton> */}


      {/* Buttons */}
      <Stack direction="row" alignItems="center" spacing={0.5}>
        {!isPlaying ? (
          <Tooltip title="Play" arrow>
            <IconButton
              color="success"
              onClick={() => onPlay(index)}
              size="small"
              sx={{
                bgcolor: "success.50",
                "&:hover": { bgcolor: "success.100" },
                border: "1px solid",
                borderColor: "success.light",
              }}
            >
              <PlayArrowIcon />
            </IconButton>
          </Tooltip>
        ) : (
          <Tooltip title="Stop" arrow>
            <IconButton
              color="error"
              onClick={() => onStop(index)}
              size="small"
              sx={{
                bgcolor: "error.50",
                "&:hover": { bgcolor: "error.100" },
                border: "1px solid",
                borderColor: "error.light",
              }}
            >
              <StopIcon />
            </IconButton>
          </Tooltip>
        )}

        {/* Menu */}
        <Tooltip title="Tùy chọn" arrow>
          <IconButton
            onClick={openMenu}
            size="small"
            aria-label="Video options"
            sx={{
              ml: 0.5,
              border: "1px solid",
              borderColor: "divider",
              bgcolor: "background.paper",
              "&:hover": { bgcolor: "action.hover" },
            }}
          >
            <MoreVertIcon />
          </IconButton>
        </Tooltip>

        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={closeMenu}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          slotProps={{
            paper: {
              sx: {
                minWidth: 210,
                mt: 1,
                borderRadius: 3,
                border: "1px solid",
                borderColor: "#dfe3e8",
                bgcolor: "#ffffff",
                color: "#1f2933",
                boxShadow: "0 12px 32px rgba(15, 23, 42, 0.14)",
              },
            },
            list: {
              "aria-label": "Video options",
              sx: { py: 1, bgcolor: "#ffffff" },
            },
          }}
        >
          <MenuItem onClick={handleEdit} sx={{ px: 2, py: 1, gap: 1.5 }}>
            <ListItemIcon sx={{ minWidth: "32px !important", color: "primary.main" }}>
              <EditIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary="Edit video"
              secondary="Change URL or details"
              slotProps={{ primary: { fontSize: 14, fontWeight: 600 } }}
            />
          </MenuItem>
          <Divider sx={{ my: 0.75 }} />
          <MenuItem
            onClick={handleDel}
            sx={{
              px: 2,
              py: 1,
              gap: 1.5,
              color: "error.main",
              "&:hover": { bgcolor: "error.50" },
            }}
          >
            <ListItemIcon sx={{ minWidth: "32px !important", color: "inherit" }}>
              <DeleteIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary="Delete video"
              secondary="Remove from playlist"
              slotProps={{
                primary: { fontSize: 14, fontWeight: 600 },
                secondary: { fontSize: 12 },
              }}
            />
          </MenuItem>
        </Menu>
      </Stack>

      <Snackbar
        open={copied}
        autoHideDuration={1600}
        onClose={() => setCopied(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity="success" variant="filled" onClose={() => setCopied(false)}>
          Đã copy URL vào clipboard!
        </Alert>
      </Snackbar>

    </ListItem>
  );
}

const formatSec = (seconds) => {
  if (seconds == null || isNaN(Number(seconds))) return "--";
  const total = Math.max(0, Math.floor(Number(seconds)));

  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  // Nếu không có giờ và không có phút => chỉ hiện số giây
  if (h === 0 && m === 0) return `${s}s`;

  // Nếu có phút nhưng không có giờ => m:ss
  if (h === 0) {
    const ss = s.toString().padStart(2, "0");
    return `${m}:${ss}`;
  }

  // Còn lại => hh:mm:ss
  const hh = h.toString().padStart(2, "0");
  const mm = m.toString().padStart(2, "0");
  const ss = s.toString().padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
};

export function getYouTubeIdByURL(url) {
  try {
    const u = new URL(url);

    if (u.hostname === "youtu.be") {
      return u.pathname.slice(1);
    }

    if (u.hostname.includes("youtube.com")) {
      return (
        u.searchParams.get("v") ||
        u.pathname.split("/").pop()
      );
    }
  } catch {
    return null;
  }
}