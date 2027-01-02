import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  Typography,
  FormControl,
  InputLabel,
  Select,
  Chip,
  InputAdornment,
  Container,
  TextField,
} from "@mui/material";
import {
  Add,
  MoreVert,
  Search,
  LibraryMusicOutlined,
  EditOutlined,
  DeleteOutline,
  CalendarTodayOutlined,
} from "@mui/icons-material";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import {
  createPlaylist,
  getAllPlaylists,
  removePlaylist,
  updatePlaylist,
} from "../services/search/videoApi";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { selectToken } from "../features/auth/authSlice";
import {
  addPlaylist,
  deletePlaylist,
  editPlaylist,
  selectAllPlaylists,
  setPlaylists,
} from "../features/video/videoSlice";
import PlaylistFormDialog from "../components/PlaylistFormDialog";

const formatDate = (timestamp) => {
  if (!timestamp) return "";
  return dayjs(timestamp).format("MMM D, YYYY");
};

export default function PlaylistDashboard() {
  const playlists = useAppSelector(selectAllPlaylists);
  const uid = useAppSelector(selectToken);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState("dateCreated");
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const load = async () => {
      if (!uid) return;
      const { result } = await getAllPlaylists(uid);
      if (result) dispatch(setPlaylists({ allPlaylists: result }));
    };
    load();
  }, [dispatch, uid]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return playlists
      .filter((playlist) => playlist.title?.toLowerCase().includes(term))
      .slice()
      .sort((a, b) => {
        if (sortField === "title") return (a.title || "").localeCompare(b.title || "");
        return dayjs(b.dateCreated).valueOf() - dayjs(a.dateCreated).valueOf();
      });
  }, [playlists, search, sortField]);

  const handleSave = async (form) => {
    if (!uid) return;
    if (editing) {
      await updatePlaylist(editing.id, form);
      dispatch(editPlaylist({ id: editing.id, changes: form }));
    } else {
      const { result, error } = await createPlaylist(uid, form);
      if (error) {
        console.error("Failed to create playlist:", error);
        return;
      }
      dispatch(addPlaylist({ playlist: result }));
    }
    setOpen(false);
    setEditing(null);
  };

  const handleDelete = async () => {
    const { result } = await removePlaylist(selectedId);
    if (result) dispatch(deletePlaylist({ playlistId: selectedId }));
    setMenuAnchor(null);
  };

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };

  const openEdit = () => {
    const playlist = playlists.find((item) => item.id === selectedId);
    if (!playlist) return;
    setEditing(playlist);
    setOpen(true);
    setMenuAnchor(null);
  };

  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        height: "100%",
        overflow: "hidden",
        bgcolor: "#f6f7fb",
      }}
    >
      <Container
        maxWidth="lg"
        sx={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          py: { xs: 3, md: 4 },
          overflow: "hidden",
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ sm: "center" }}
          spacing={2}
          sx={{ mb: 4 }}
        >
          <Box>
            <Typography variant="h4" fontWeight={800} letterSpacing="-0.03em">
              Your playlists
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              Organize videos and create your own listening queue.
            </Typography>
          </Box>
          <Button variant="contained" startIcon={<Add />} onClick={openCreate} sx={{ alignSelf: { xs: "stretch", sm: "center" } }}>
            New playlist
          </Button>
        </Stack>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{
            mb: 2,
            flexShrink: 0,
            p: 1.5,
            borderRadius: 3,
            bgcolor: "background.paper",
            border: "1px solid",
            borderColor: "divider",
          }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder="Search playlists"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search color="action" />
                </InputAdornment>
              ),
            }}
          />
          <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 170 } }}>
            <InputLabel>Sort by</InputLabel>
            <Select value={sortField} label="Sort by" onChange={(event) => setSortField(event.target.value)}>
              <MenuItem value="dateCreated">Newest</MenuItem>
              <MenuItem value="title">Name</MenuItem>
            </Select>
          </FormControl>
        </Stack>

        <Box
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            pr: 0.5,
          }}
        >
        {filtered.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 8, borderRadius: 4, border: "1px dashed", borderColor: "divider" }}>
            <LibraryMusicOutlined sx={{ fontSize: 52, color: "text.disabled", mb: 1 }} />
            <Typography variant="h6" fontWeight={700}>
              {search ? "No playlists found" : "No playlists yet"}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
              {search ? "Try a different search term." : "Create one to start organizing videos."}
            </Typography>
            {!search && <Button variant="outlined" startIcon={<Add />} onClick={openCreate}>Create playlist</Button>}
          </Box>
        ) : (
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 2.5, pb: 2 }}>
            {filtered.map((playlist) => (
              <Card
                key={playlist.id}
                elevation={0}
                sx={{
                  position: "relative",
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 3,
                  overflow: "hidden",
                  transition: "transform .18s ease, box-shadow .18s ease",
                  "&:hover": { transform: "translateY(-3px)", boxShadow: "0 12px 28px rgba(30,41,59,.10)" },
                }}
              >
                <CardActionArea onClick={() => navigate(`/playlists/${playlist.id}`)} sx={{ alignItems: "stretch" }}>
                  <Box sx={{ height: 88, bgcolor: "#edf0ff", display: "flex", alignItems: "center", px: 2.5 }}>
                    <LibraryMusicOutlined sx={{ fontSize: 42, color: "#5965d8" }} />
                  </Box>
                  <CardContent sx={{ minHeight: 126 }}>
                    <Typography variant="h6" fontWeight={750} noWrap>{playlist.title}</Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mt: 1, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", minHeight: 40 }}
                    >
                      {playlist.note || "No description"}
                    </Typography>
                    <Chip
                      size="small"
                      icon={<CalendarTodayOutlined />}
                      label={formatDate(playlist.dateCreated)}
                      variant="outlined"
                      sx={{ mt: 1.5 }}
                    />
                  </CardContent>
                </CardActionArea>
                <IconButton
                  aria-label="Playlist actions"
                  onClick={(event) => {
                    setMenuAnchor(event.currentTarget);
                    setSelectedId(playlist.id);
                  }}
                  sx={{ position: "absolute", top: 8, right: 8, bgcolor: "rgba(255,255,255,.92)" }}
                >
                  <MoreVert />
                </IconButton>
              </Card>
            ))}
          </Box>
        )}
        </Box>
      </Container>

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
        <MenuItem onClick={openEdit}><EditOutlined sx={{ mr: 1 }} /> Edit</MenuItem>
        <MenuItem onClick={handleDelete} sx={{ color: "error.main" }}><DeleteOutline sx={{ mr: 1 }} /> Delete</MenuItem>
      </Menu>

      <PlaylistFormDialog
        open={open}
        onClose={() => setOpen(false)}
        playlist={editing}
        onSave={handleSave}
      />
    </Box>
  );
}
