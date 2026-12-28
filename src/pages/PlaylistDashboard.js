import React, { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Typography,
  FormControl,
  InputLabel,
  Select,
  Chip,
  InputAdornment,
  Container,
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
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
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

const emptyForm = () => ({
  title: "",
  dateCreated: dayjs().valueOf(),
  note: "",
});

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
  const [form, setForm] = useState(emptyForm);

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

  const handleSave = async () => {
    if (!uid || !form.title.trim()) return;
    if (editing) {
      const changes = {
        title: form.title,
        dateCreated: form.dateCreated,
        note: form.note,
      };
      await updatePlaylist(editing.id, changes);
      dispatch(editPlaylist({ id: editing.id, changes }));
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
    setForm(emptyForm());
    setEditing(null);
    setOpen(true);
  };

  const openEdit = () => {
    const playlist = playlists.find((item) => item.id === selectedId);
    if (!playlist) return;
    setForm({
      title: playlist.title || "",
      dateCreated: dayjs(playlist.dateCreated).valueOf(),
      note: playlist.note || "",
    });
    setEditing(playlist);
    setOpen(true);
    setMenuAnchor(null);
  };

  return (
    <Box sx={{ flex: 1, bgcolor: "#f6f7fb", minHeight: "100%" }}>
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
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
            mb: 3,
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
          <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 2.5 }}>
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
      </Container>

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
        <MenuItem onClick={openEdit}><EditOutlined sx={{ mr: 1 }} /> Edit</MenuItem>
        <MenuItem onClick={handleDelete} sx={{ color: "error.main" }}><DeleteOutline sx={{ mr: 1 }} /> Delete</MenuItem>
      </Menu>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 750 }}>{editing ? "Edit playlist" : "New playlist"}</DialogTitle>
        <DialogContent sx={{ pt: "16px !important" }}>
          <TextField
            fullWidth
            label="Title"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            sx={{ mb: 2 }}
          />
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DatePicker
              label="Date created"
              format="DD/MM/YYYY"
              value={form.dateCreated ? dayjs(form.dateCreated) : null}
              onChange={(value) => setForm({ ...form, dateCreated: value ? value.valueOf() : null })}
              slotProps={{ textField: { fullWidth: true, sx: { mb: 2 } } }}
            />
          </LocalizationProvider>
          <TextField
            fullWidth
            multiline
            rows={5}
            label="Note"
            value={form.note}
            onChange={(event) => setForm({ ...form, note: event.target.value })}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={!form.title.trim()}>
            {editing ? "Save changes" : "Create playlist"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
