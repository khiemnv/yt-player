import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import {
  Box,
  Button,
  Container,
  IconButton,
  List,
  Stack,
  Typography,
  Tooltip,
  useMediaQuery,
  ToggleButton,
  Dialog,
  DialogContent,
  DialogActions,
  DialogTitle,
  ListItem,
  Paper,
  Snackbar,
  Alert,
  TextField,
  InputAdornment,
  Select,
  MenuItem,
} from "@mui/material";
import ShuffleIcon from "@mui/icons-material/Shuffle";
import ReactPlayer from 'react-player'
import { PlaylistItem } from "./PlaylistItem";
import VideoModal from "./VideoModal";
import SaveIcon from "@mui/icons-material/Save";
import { createPlaylist, updatePlaylist } from "../services/search/videoApi";
import { useSelector } from "react-redux";
import {
  addPlaylist,
  editPlaylist,
  makeSelectPlaylistById,
  selectAllPlaylists,
} from "../features/video/videoSlice";
import AddIcon from "@mui/icons-material/Add";
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import RepeatIcon from "@mui/icons-material/Repeat";
import SkipPreviousIcon from "@mui/icons-material/SkipPrevious";
import SkipNextIcon from "@mui/icons-material/SkipNext";
import StopIcon from "@mui/icons-material/Stop";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import EditIcon from "@mui/icons-material/Edit";
import CloseIcon from '@mui/icons-material/Close';
import Linkify from 'linkify-react';
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { selectToken } from "../features/auth/authSlice";
import { Navigate, useNavigate } from "react-router-dom";
import ListIcon from '@mui/icons-material/List';
import PlaylistFormDialog from "./PlaylistFormDialog";

const isPlaylistChanged = (a = [], b = []) => {
  // console.log("isPlaylistChanged")
  if (a.length !== b.length) return true;

  for (let i = 0; i < a.length; i++) {
    const itemA = a[i];
    const itemB = b[i];

    if (
      itemA.videourl !== itemB.videourl ||
      itemA.title !== itemB.title ||
      Number(itemA.startTime) !== Number(itemB.startTime) ||
      Number(itemA.endTime) !== Number(itemB.endTime) ||
      itemA.repeate !== itemB.repeate
    ) {
      return true;
    }
  }

  return false;
};
// Hàm trộn mảng sử dụng thuật toán Fisher-Yates
function shuffleArray(array) {
  const arr = [...array]; // sao chép mảng để không làm thay đổi mảng gốc
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1)); // số ngẫu nhiên từ 0 tới i
    [arr[i], arr[j]] = [arr[j], arr[i]]; // hoán đổi vị trí
  }
  return arr;
}

const secondsToTimeInput = (seconds) => {
  const total = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return [hours, minutes, secs]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
};

const parseTimeInput = (value) => {
  const parts = String(value).trim().split(":");
  if (parts.length !== 3 || parts.some((part) => !/^\d+$/.test(part))) {
    return null;
  }
  const [hours, minutes, seconds] = parts.map(Number);
  if (minutes >= 60 || seconds >= 60) return null;
  return hours * 3600 + minutes * 60 + seconds;
};

function PlaylistManager({ playlistId }) {
  const navigate = useNavigate();
  const uid = useAppSelector(selectToken);
  const dispatch = useAppDispatch();
  const allPlaylists = useSelector(selectAllPlaylists);
  const selectPlaylist = useMemo(makeSelectPlaylistById, []);
  const currentPlaylist = useSelector(state =>
    selectPlaylist(state, playlistId)
  );

  const [originalPlaylist, setOriginalPlaylist] = useState([]);
  const [playlist, setPlaylist] = useState([]);
  const [playlistTitle, setPlaylistTitle] = useState("");
  const [originalPlaylistTitle, setOriginalPlaylistTitle] = useState("");

  useEffect(() => {
    setEditingIdx(null);
    setTimeEditIdx(null);
    setPlayingVideo(null);
    setPlaying(false);
    setQueue([]);
    setQueueIdx(null);

    if (!currentPlaylist) {
      setOriginalPlaylist([]);
      setPlaylist([]);
      setPlaylistTitle("");
      setOriginalPlaylistTitle("");
      return;
    }

    let videoList = [];
    try {
      videoList = currentPlaylist.videos
        ? JSON.parse(currentPlaylist.videos)
        : [];
    } catch (error) {
      console.error("Failed to parse playlist videos:", error);
    }

    setOriginalPlaylist(videoList);
    setPlaylist(videoList.map((element) => ({
      ...element,
      id: crypto.randomUUID(),
    })));
    setPlaylistTitle(currentPlaylist.title || "");
    setOriginalPlaylistTitle(currentPlaylist.title || "");
  }, [currentPlaylist, playlistId]);

  const [editingIdx, setEditingIdx] = useState(null);
  const [timeEditIdx, setTimeEditIdx] = useState(null);
  const [timeForm, setTimeForm] = useState({ startTime: "", endTime: "" });
  const [playingVideo, setPlayingVideo] = useState(null);
  const [repeatAll, setRepeatAll] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [queue, setQueue] = useState([]);
  const [queueIdx, setQueueIdx] = useState(false);

  const [sb, setSb] = useState(); // {error, success, waring}

  const playerRef = useRef(null);
  const timeUpdateRef = useRef(null);

  const handleEdit = (idx) => {
    setEditingIdx(idx);
  };

  const handleDelete = (idx) => {
    setPlaylist((pl) => pl.filter((_, i) => i !== idx));
  };

  const handleToggleRepeat = (idx) => {
    const toggledRepeat = !playlist[idx]?.repeate;
    const targetId = playlist[idx]?.id;
    setPlaylist((items) =>
      items.map((item, itemIdx) =>
        itemIdx === idx ? { ...item, repeate: !item.repeate } : item,
      ),
    );
    setPlayingVideo((current) =>
      current?.id === targetId
        ? { ...current, repeate: toggledRepeat }
        : current,
    );
    setQueue((items) =>
      items.map((item) =>
        item.id === targetId ? { ...item, repeate: toggledRepeat } : item,
      ),
    );
  };

  const openTimeEditor = (idx) => {
    const video = playlist[idx];
    setTimeEditIdx(idx);
    setTimeForm({
      startTime: secondsToTimeInput(video?.startTime),
      endTime: secondsToTimeInput(video?.endTime),
    });
  };

  const getCurrentPlayerTime = () => {
    const elementTime = playerRef.current?.currentTime;
    return Number.isFinite(elementTime)
      ? Math.max(0, Math.floor(elementTime))
      : null;
  };

  const isTimeEditorForCurrentVideo =
    timeEditIdx !== null &&
    (playingVideo?.id === playlist[timeEditIdx]?.id ||
      queue[queueIdx]?.id === playlist[timeEditIdx]?.id);

  const setCurrentPlayerTime = (field) => {
    const currentTime = getCurrentPlayerTime();
    if (currentTime === null) return;
    setTimeForm((current) => ({
      ...current,
      [field]: secondsToTimeInput(currentTime),
    }));
  };

  const saveTimeEditor = () => {
    if (timeEditIdx === null) return;
    const startTime = parseTimeInput(timeForm.startTime);
    const endTime = parseTimeInput(timeForm.endTime);
    if (startTime === null || endTime === null) return;

    setPlaylist((items) =>
      items.map((item, idx) =>
        idx === timeEditIdx ? { ...item, startTime, endTime } : item,
      ),
    );
    setTimeEditIdx(null);
  };

  const handlePlay = (video) => {
    setQueueIdx(null);
    setQueue([]);
    setPlayingVideo(video);
    setPlaying(true);
  }

  const moveItem = (from, to) => {
    const updated = [...playlist];
    const [moved] = updated.splice(from, 1);
    updated.splice(to, 0, moved);
    setPlaylist(updated);
  };

  // Hàm play all với hoặc không shuffle
  const startPlayAll = (shuffle) => {
    setPlayingVideo(null);
    if (shuffle) {
      const newList = shuffleArray(playlist); // gọi hàm trộn
      setQueue(newList);
    } else {
      setQueue([...playlist]);
    }
    setQueueIdx(0);
    setPlaying(true);
  };

  const [playing, setPlaying] = useState(false);

  const nextOrStopOne = useCallback(() => {
    if (playingVideo?.repeate || repeatAll) {
      setPlayingVideo((current) =>
        current ? { ...current, count: (current.count || 0) + 1 } : current,
      );
    } else {
      setPlayingVideo(null);
      setPlaying(false);
    }
  }, [playingVideo, repeatAll]);

  const onStopOne = useCallback(() => {
    console.log("Video ended");
    nextOrStopOne();
  }, [nextOrStopOne])

  const handleStop = useCallback(() => {
    setPlayingVideo(null);
    setQueueIdx(null);
    setQueue([]);
    setPlaying(false);
  }, [])

  const stopAllOrNext = useCallback(() => {
    const currentVideo = queue[queueIdx];
    if (currentVideo?.repeate) {
      setQueue((currentQueue) =>
        currentQueue.map((video, idx) =>
          idx === queueIdx ? { ...video, count: (video.count || 0) + 1 } : video,
        ),
      );
      return;
    }

    const nextIdx = queueIdx + 1;
    if (nextIdx >= queue.length) {
      if (repeatAll) {
        console.log("Restarting playlist from beginning...");
        if (queue.length === 1) {
          playerRef.current.currentTime = (queue[0].startTime || 0);
        } else {
          setQueueIdx(0);
        }
      } else {
        setQueueIdx(null);
        setPlaying(false);
      }
    } else {
      // play next video
      setQueueIdx(queueIdx + 1);
    }
  }, [queue, queueIdx, repeatAll]);

  const onStopAll = useCallback(() => {
    console.log("Video ended");
    stopAllOrNext();
  }, [stopAllOrNext])

  const extractVideos = (playlist) => {
    return JSON.stringify(playlist.map(({ videourl, title, startTime, endTime, repeate }) => ({
      videourl, title, startTime, endTime, repeate
    })))
  }

  const [addVideoOpen, setAddVideoOpen] = useState(false);
  const isMobile = useMediaQuery('(max-width:600px)');
  const handleSavePlaylist = async () => {
    const changes = {
      videos: extractVideos(playlist),
      title: playlistTitle.trim(),
    }
    const { result, error } = await updatePlaylist(playlistId, changes);
    if (result) {
      dispatch(editPlaylist({ id:playlistId, changes }));
      setOriginalPlaylistTitle(playlistTitle.trim());
      setSb({success: "Playlist saved successfully!"});
    } else {
      setSb({error: `Failed to save playlist: ${error}`});
    }
  };

  const handleClonePlaylist = async () => {
    const clone = {
      ...currentPlaylist,
      videos: extractVideos(playlist)
    };
    delete clone.id;
    const { result } = await createPlaylist(uid, clone);
    if (result) {
      dispatch(addPlaylist({ playlist: result }));
      navigate(`/playlists/${result.id}`);
    } else {
      console.log("Clone playlist error!")
    }
  }

  const handleEditVideoSave = (videoInfo) => {
    // Cập nhật playlist
    setPlaylist(pl => pl.map((item, idx) => (idx === editingIdx ? { ...videoInfo } : item)));
    setEditingIdx(null);
  };
  const handleAddVideoSave = (videoInfo) => setPlaylist((pl) => [
    ...pl,
    { id: crypto.randomUUID(), ...videoInfo }
  ])

  const isDirty = useMemo(
    () =>
      isPlaylistChanged(playlist, originalPlaylist) ||
      playlistTitle.trim() !== originalPlaylistTitle,
    [playlist, originalPlaylist, playlistTitle, originalPlaylistTitle]
  );
  const [showPlaylist, setShowPlaylist] = useState(true);
  const [infoOpen, setInfoOpen] = useState(false);
  const [playlistEditOpen, setPlaylistEditOpen] = useState(false);

  const handleEditPlaylist = async (changes) => {
    const { result, error } = await updatePlaylist(playlistId, changes);
    if (result) {
      dispatch(editPlaylist({ id: playlistId, changes }));
      setPlaylistTitle(changes.title);
      setOriginalPlaylistTitle(changes.title);
      setPlaylistEditOpen(false);
      setSb({ success: "Playlist updated successfully!" });
    } else {
      setSb({ error: `Failed to update playlist: ${error}` });
    }
  };
  return (
    <Box
      sx={{
        display: "flex",
        width: "100%",
        height: "100%",
        minHeight: 0,
        flexDirection: "column",
        bgcolor: "#f6f7f9",
        color: "#1f2933",
      }}
    >
      {/* content */}
      <Box
        sx={{
          display: "flex",
          flexGrow: 1,
          minHeight: 0,
          minWidth: 0,
          flexDirection: isMobile ? "column" : "row",
          alignItems: "stretch",
          bgcolor: "#f6f7f9",
        }}
      >
        {showPlaylist && <Box
          sx={{
            width: isMobile ? "100%" : "min(42vw, 500px)",
            minWidth: isMobile ? 0 : "320px",
            maxWidth: "500px",
            display: "flex",
            flexDirection: "column",
            flexShrink: 0,
            bgcolor: "#ffffff",
            borderRight: isMobile ? 0 : "1px solid",
            borderBottom: isMobile ? "1px solid" : 0,
            borderColor: "#dfe3e8",
            height: isMobile ? "44vh" : "100%",
            minHeight: 0,
            alignSelf: "stretch",
            overflow: "hidden",
          }}
        >
          {/* playlist title bar */}
          <PlaylistTitle
            currentPlaylist={currentPlaylist}
            title={playlistTitle}
            infoOpen={infoOpen}
            setInfoOpen={setInfoOpen}
            isOwner={currentPlaylist.owner === uid}
            isDirty={isDirty}
            onSave={handleSavePlaylist}
            onClone={handleClonePlaylist}
            onEditPlaylist={() => setPlaylistEditOpen(true)}
            playlists={allPlaylists}
            onSelectPlaylist={(id) => navigate(`/playlists/${id}`)}
          />
          <Box
            sx={{
              display: "flex",
              flexGrow: 1,
              minHeight: 0,
              overflowY: "auto",
              px: 1.5,
              py: 1,
            }}
          >
            <DndProvider backend={HTML5Backend}>
              <Container
                sx={{
                  p: 0,
                  minWidth: 0,
                }}
              >
                {/* videos list với drag-and-drop, edit, delete, play */}
                <List>
                  {playlist.map((video, idx) => (
                    <PlaylistItem
                      key={video.id ?? idx} // ✅ stable key
                      video={video}
                      index={idx}
                      moveItem={moveItem}
                      onEdit={() => handleEdit(idx)}
                      onDelete={handleDelete}
                      onPlay={() => handlePlay(video)}
                      onStop={handleStop}
                      onToggleRepeat={handleToggleRepeat}
                      onEditTimes={openTimeEditor}
                      isPlaying={
                        video.id === playingVideo?.id ||
                        video.id === queue[queueIdx]?.id
                      }
                    />
                  ))}

                  <ListItem
                    component={Paper}
                    sx={{
                      mb: 1,
                      px: 2,
                      py: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "flex-start",
                      gap: 1.25,
                      border: "1px dashed",
                      borderColor: "#d5dae0",
                      bgcolor: "#ffffff",
                      borderRadius: 2,
                      cursor: "pointer",
                      transition: "all 160ms ease",
                      "&:hover": {
                        borderColor: "#5965d8",
                        bgcolor: "#edf0ff",
                      },
                    }}
                    onClick={() => setAddVideoOpen(true)}
                  >
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        borderRadius: 2,
                        bgcolor: "#edf0ff",
                        color: "#5965d8",
                      }}
                    >
                      <AddIcon fontSize="small" />
                    </Box>
                    <Typography
                      variant="subtitle2"
                      sx={{ color: "#5965d8", fontWeight: 650 }}
                    >
                      Add video
                    </Typography>
                  </ListItem>
                </List>
              </Container>
            </DndProvider>
          </Box>

        </Box>}

        {/* play area  */}
        <Box
          sx={{
            display: "flex",
            flexGrow: 1,
            minWidth: 0,
            minHeight: 0,
            alignItems: "center",
            justifyContent: "center",
            p: { xs: 1.5, sm: 2 },
            overflow: "hidden",
            alignSelf: "stretch",
          }}
        >
          {playingVideo !== null && (
            <PlayVideoBox
              key={`single-${playingVideo.id}-${playingVideo.count || 0}`}
              playerRef={playerRef}
              video={playingVideo}
              onStop={onStopOne}
              count={playingVideo.count || 0}
            />
          )}
          {queueIdx !== null && queue[queueIdx] && (
            <PlayVideoBox
              key={`queue-${queue[queueIdx].id}-${queueIdx}-${queue[queueIdx].count || 0}`}
              playerRef={playerRef}
              video={queue[queueIdx]}
              onStop={onStopAll}
            />
          )}
        </Box>
      </Box>

      <PlaylistFormDialog
        open={playlistEditOpen}
        onClose={() => setPlaylistEditOpen(false)}
        playlist={currentPlaylist}
        onSave={handleEditPlaylist}
      />

      {/* footer */}
      <Box
        sx={{
          px: { xs: 1.5, sm: 2.5 },
          py: 1,
          borderTop: "1px solid #dfe3e8",
          bgcolor: "#ffffff",
          boxShadow: "0 -4px 18px rgba(15, 23, 42, 0.06)",
        }}
      >
        <PlayMode
          startPlayAll={startPlayAll}
          playlist={playlist}
          repeatAll={repeatAll}
          setRepeatAll={setRepeatAll}
          shuffle={shuffle}
          setShuffle={setShuffle}
          isPlaying={playing}
          queue={queue}
          queueIdx={queueIdx}
          showPlaylist={showPlaylist}
          setShowPlaylist={setShowPlaylist}
          hasNote={Boolean(currentPlaylist.note)}
          onShowNote={() => setInfoOpen(true)}
          onStop={handleStop}
          onNext={() => {
            const nextIdx = queueIdx + 1;
            if (nextIdx >= queue.length) {
              if (repeatAll && queue.length > 0) {
                setQueueIdx(0);
              }
              return;
            } else {
              setQueueIdx(nextIdx);
            }
          }}
          onPrev={() => {
            const nextIdx = queueIdx - 1;
            if (nextIdx >= 0) {
              setQueueIdx(nextIdx);
            } else if (repeatAll && queue.length > 0) {
              setQueueIdx(queue.length - 1);
            }
          }}
        />
      </Box>

      {/* form thêm video */}
      {addVideoOpen && (
        <VideoModal
          open={addVideoOpen}
          onClose={() => setAddVideoOpen(false)}
          onSave={handleAddVideoSave}
        />
      )}

      {editingIdx !== null && (
        <VideoModal
          open={true}
          onClose={() => setEditingIdx(null)}
          onSave={handleEditVideoSave}
          base={playlist[editingIdx]}
        />
      )}

      <Dialog
        open={timeEditIdx !== null}
        onClose={() => setTimeEditIdx(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Video time</DialogTitle>
        <DialogContent sx={{ pt: "16px !important" }}>
          <Stack spacing={2}>
            <TextField
              label="Start time"
              value={timeForm.startTime}
              onChange={(event) =>
                setTimeForm((current) => ({
                  ...current,
                  startTime: event.target.value,
                }))
              }
              placeholder="00:00:00"
              helperText="Format: HH:mm:ss"
              fullWidth
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Button
                      size="small"
                      disabled={!isTimeEditorForCurrentVideo}
                      onClick={() => setCurrentPlayerTime("startTime")}
                    >
                      Current
                    </Button>
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              label="End time"
              value={timeForm.endTime}
              onChange={(event) =>
                setTimeForm((current) => ({
                  ...current,
                  endTime: event.target.value,
                }))
              }
              placeholder="00:00:00"
              helperText="Format: HH:mm:ss"
              fullWidth
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Button
                      size="small"
                      disabled={!isTimeEditorForCurrentVideo}
                      onClick={() => setCurrentPlayerTime("endTime")}
                    >
                      Current
                    </Button>
                  </InputAdornment>
                ),
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTimeEditIdx(null)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={saveTimeEditor}
            disabled={
              parseTimeInput(timeForm.startTime) === null ||
              parseTimeInput(timeForm.endTime) === null
            }
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* snackbar */}
      <Snackbar
        open={sb}
        autoHideDuration={1600}
        onClose={() => setSb()}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {sb?.error ? (
          <Alert severity="error" variant="filled" onClose={() => setSb()}>
            {sb?.error}
          </Alert>
        ) : sb?.warning ? (
          <Alert severity="warning" variant="filled" onClose={() => setSb()}>
            {sb?.warning}
          </Alert>
        ) : (
          <Alert severity="success" variant="filled" onClose={() => setSb()}>
            {sb?.success}
          </Alert>
        )}
      </Snackbar>
    </Box>
  );


}



export default PlaylistManager;

export const PlayVideoBox = React.memo(function PlayVideoBox({ playerRef, video, onPause, onPlay, onStop, count }) {
  console.log("PlayVideoBox: ", video.id, count);
  const [playing, setPlaying] = useState(false);
  const [src, setSrc] = useState(null);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    setSrc(video.videourl);
    setPlaying(true);
    setMuted(true);
  }, [video.id, video.videourl]);

  const handlePlay = () => {
    console.log("PlayVideoBox started");
    const start = video.startTime
    if (start && playerRef.current) {
      if ((playerRef.current.currentTime || 0) < start) {
        playerRef.current.currentTime = start;
      }
    }
    setMuted(false);
    onPlay?.();
  }
  const handlePause = () => {
    console.log("PlayVideoBox paused");
    onPause?.();
  }
  const handleEnd = () => {
    console.log("PlayVideoBox ended");
    onStop?.();
  }
  const handleTimeUpdate = (event) => {
    // Khi đạt đến end (nếu có), dừng video
    const currentTime =
      event?.currentTarget?.currentTime ??
      playerRef.current?.currentTime;
    if (video.endTime && currentTime != null && currentTime >= video.endTime) {
      console.log("PlayVideoBox reached endTime");
      setPlaying(false);
      setSrc(null); // reset src
      setTimeout(() => {
        onStop?.();
      }, 100);
    }
  }
  const handleReady = () => {
    console.log("PlayVideoBox ready");
  }

  return <Box sx={{
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
    minWidth: 0,
    minHeight: 0,
    overflow: "hidden",
  }}>
    <Box
      sx={{
        width: "100%",
        maxWidth: "960px",
        maxHeight: "100%",
        aspectRatio: "16 / 9",
        minWidth: 0,
      }}
    >
      <ReactPlayer
        ref={playerRef}
        src={src}
        playing={playing}
        playsInline={true}
        muted={muted}
        controls
        config={{
          youtube: {
            cc_load_policy: 0,
            start: video.startTime || 0,
            ...(video.endTime ? { end: video.endTime } : {}),
          },
        }}
        onPause={handlePause}
        onPlay={handlePlay}
        onEnded={handleEnd}
        onTimeUpdate={handleTimeUpdate}
        onReady={handleReady}
        style={{ width: "100%", height: "100%" }}
      />
    </Box>
  </Box>;
})
function PlaylistTitle({
  currentPlaylist,
  title,
  infoOpen,
  setInfoOpen,
  isOwner,
  isDirty,
  onSave,
  onClone,
  onEditPlaylist,
  playlists,
  onSelectPlaylist,
}) {

  return <>
    <Box
      sx={{
        flexShrink: 0,
        minWidth: 0,
        display: "flex",
        alignItems: "center",
        gap: 1,
        px: { xs: 1.5, sm: 2 },
        height: 64,
        py: 0,
        borderBottom: "1px solid #dfe3e8",
        bgcolor: "#ffffff",
      }}
    >
      <Select
        value={title ? currentPlaylist.id : ""}
        onChange={(event) => onSelectPlaylist(event.target.value)}
        variant="standard"
        displayEmpty
        aria-label="Chọn playlist"
        sx={{
          minWidth: 0,
          flexGrow: 1,
          fontSize: { xs: "1.125rem", sm: "1.25rem" },
          fontWeight: 650,
          "& .MuiSelect-select": {
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            py: 0.25,
          },
          "&:before": { borderBottomColor: "transparent" },
          "&:hover:not(.Mui-disabled):before": { borderBottomColor: "#5965d8" },
          "&:after": { borderBottomColor: "#5965d8" },
        }}
      >
        {playlists.map((playlist) => (
          <MenuItem key={playlist.id} value={playlist.id}>
            {playlist.title || "Untitled playlist"}
          </MenuItem>
        ))}
      </Select>

      {isOwner && (
        <Tooltip title="Edit playlist details">
          <IconButton
            onClick={onEditPlaylist}
            size="small"
            sx={{
              flexShrink: 0,
              width: 32,
              height: 32,
              border: "1px solid",
              borderColor: "#5965d8",
              borderRadius: 2,
              color: "#5965d8",
            }}
          >
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      {isOwner ? (
        <Tooltip title={isDirty ? "Save Playlist" : "No changes"}>
          <span>
            <IconButton
              color="primary"
              onClick={onSave}
              disabled={!isDirty}
              size="small"
              sx={{
                flexShrink: 0,
                width: 32,
                height: 32,
                border: "1px solid",
                borderColor: isDirty ? "#5965d8" : "divider",
                borderRadius: 2,
                bgcolor: isDirty ? "#edf0ff" : "transparent",
              }}
            >
              <SaveIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      ) : (
        <Tooltip title="Clone Playlist">
          <IconButton
            color="primary"
            onClick={onClone}
            size="small"
            sx={{
              flexShrink: 0,
              width: 32,
              height: 32,
              border: "1px solid",
              borderColor: "#5965d8",
              borderRadius: 2,
            }}
          >
            <ContentCopyIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

    </Box>
    <Dialog
  open={infoOpen}
  onClose={() => setInfoOpen(false)}
  maxWidth="sm"
  fullWidth
>
  {/* Close button on top right */}
  <Box
    sx={{
      position: 'absolute',
      right: 8,
      top: 8,
      zIndex: 1,
    }}
  >
    <IconButton
      aria-label="close"
      onClick={() => setInfoOpen(false)}
      size="large"
    >
      <CloseIcon />
    </IconButton>
  </Box>

  {/* Nếu muốn có tiêu đề, bạn có thể thêm DialogTitle ở đây */}
  {/* <DialogTitle>Playlist Note</DialogTitle> */}

  <DialogContent dividers>
    <Typography
      variant="body1"
      sx={{ whiteSpace: "pre-line" }}
      component="div"
    >
      <Linkify
        options={{
          target: '_blank',
          rel: 'noopener noreferrer',
        }}
      >
        {currentPlaylist?.note || "No note available."}
      </Linkify>
    </Typography>
  </DialogContent>
{/* 
  <DialogActions>
    <Button onClick={() => setInfoOpen(false)}>
      Close
    </Button>
  </DialogActions> */}
</Dialog>
  </>;
}

function PlayMode({
  startPlayAll,
  playlist,
  repeatAll,
  setRepeatAll,
  shuffle,
  setShuffle,
  onPrev,
  onNext,
  onStop,
  isPlaying,
  queue = [],
  queueIdx,
  showPlaylist,
  setShowPlaylist,
  hasNote,
  onShowNote,
}) {

  // Toggle handlers
  const handleShuffleToggle = () => setShuffle(!shuffle);
  const handleRepeatToggle = () => setRepeatAll(!repeatAll);

  const isEmpty = useMemo(() => !playlist || playlist.length === 0, [playlist]);
  const controlButtonSx = {
    width: 36,
    height: 36,
    border: 0,
    borderRadius: "50%",
    bgcolor: "transparent",
    color: "#4b5563",
    transition: "color 120ms ease, background-color 120ms ease",
    "&:not(.Mui-disabled):hover": {
      bgcolor: "#edf0ff",
      color: "#5965d8",
    },
  };

  return <Box
    sx={{
      display: "grid",
      gridTemplateColumns: "1fr auto 1fr",
      alignItems: "center",
      gap: 1,
      width: "100%",
    }}
  >
    <Stack direction="row" spacing={0.25} alignItems="center" justifyContent="flex-start">
      <Tooltip title={showPlaylist ? "Ẩn playlist" : "Hiện playlist"}>
        <IconButton
          onClick={() => setShowPlaylist((visible) => !visible)}
          aria-label={showPlaylist ? "Ẩn playlist" : "Hiện playlist"}
          sx={{
            ...controlButtonSx,
            color: showPlaylist ? "#5965d8" : "#4b5563",
          }}
          size="small"
        >
          <ListIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      {hasNote && (
        <Tooltip title="Note">
          <IconButton
            onClick={onShowNote}
            aria-label="Xem note playlist"
            sx={controlButtonSx}
            size="small"
          >
            <InfoOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

    </Stack>

    <Stack direction="row" spacing={0.25} alignItems="center" justifyContent="center">
      {/* Prev */}
      <Tooltip title="Previous">
        <span>
          <IconButton
            onClick={onPrev}
            disabled={
              isEmpty ||
              !isPlaying ||
              queue.length === 0 ||
              (!repeatAll && (queueIdx == null || queueIdx <= 0))
            }
            sx={controlButtonSx}
            size="medium"
          >
            <SkipPreviousIcon />
          </IconButton>
        </span>
      </Tooltip>

      {/* Play All */}
      {/* <Button
        variant="contained"
        color="primary"
        onClick={() => startPlayAll(false)}
        startIcon={<PlaylistPlayIcon />}
        disabled={isEmpty}
        sx={{ minWidth: 132 }}
      >
        Play All
      </Button> */}
      <Tooltip title={isPlaying ? "Stop" : "Play All"}>
        <span>
          <IconButton
            onClick={() => {
              if (isPlaying) {
                onStop();
              } else if (!isEmpty) {
                startPlayAll(shuffle);
              }
            }}
            // disabled={isEmpty || !isPlaying}
            sx={{
              ...controlButtonSx,
              width: 40,
              height: 40,
              border: 0,
              color: "common.white",
              bgcolor: "#5965d8",
              boxShadow: "none",
              "&:not(.Mui-disabled):hover": {
                bgcolor: "#4854c5",
              },
            }}
            size="medium"
          >
            {isPlaying ? <StopIcon /> : <PlayArrowIcon />}
          </IconButton>
        </span>
      </Tooltip>

      {/* Next */}
      <Tooltip title="Next">
        <span>
          <IconButton
            onClick={onNext}
            disabled={
              isEmpty ||
              !isPlaying ||
              queue.length === 0 ||
              (!repeatAll &&
                (queueIdx == null || queueIdx >= queue.length - 1))
            }
            sx={controlButtonSx}
            size="medium"
          >
            <SkipNextIcon />
          </IconButton>
        </span>
      </Tooltip>
    </Stack>

    <Stack direction="row" spacing={0.25} alignItems="center" justifyContent="flex-end">
      {/* Shuffle toggle */}
      <Tooltip title={shuffle ? "Shuffle: On" : "Shuffle: Off"}>
        <ToggleButton
          value="shuffle"
          selected={shuffle}
          onChange={handleShuffleToggle}
          disabled={isEmpty}
          size="small"
          sx={{
            minWidth: 36,
            width: 36,
            height: 36,
            px: 0,
            border: 0,
            borderRadius: "50%",
            bgcolor: "transparent",
            color: "#4b5563",
            "&:hover": {
              bgcolor: "#edf0ff",
              color: "#5965d8",
            },
            "&.Mui-selected": {
              bgcolor: "transparent",
              color: "#5965d8",
              "&:hover": { bgcolor: "#edf0ff" },
            },
          }}
        >
          <ShuffleIcon fontSize="small" />
        </ToggleButton>
      </Tooltip>

      {/* Repeat toggle */}
      <Tooltip title={repeatAll ? "Repeat All: On" : "Repeat All: Off"}>
        <ToggleButton
          value="repeat"
          selected={repeatAll}
          onChange={handleRepeatToggle}
          disabled={isEmpty}
          size="small"
          sx={{
            minWidth: 36,
            width: 36,
            height: 36,
            px: 0,
            border: 0,
            borderRadius: "50%",
            bgcolor: "transparent",
            color: "#4b5563",
            "&:hover": {
              bgcolor: "#edf0ff",
              color: "#5965d8",
            },
            "&.Mui-selected": {
              bgcolor: "transparent",
              color: "#5965d8",
              "&:hover": { bgcolor: "#edf0ff" },
            },
          }}
        >
          <RepeatIcon fontSize="small" />
        </ToggleButton>
      </Tooltip>

      {/* (Tùy chọn) Nhóm toggle nếu muốn gom */}
      {/* 
        <ToggleButtonGroup exclusive>
          <ToggleButton ...> <ShuffleIcon/> </ToggleButton>
          <ToggleButton ...> <RepeatIcon/> </ToggleButton>
        </ToggleButtonGroup>
        */}
    </Stack>

    {/* 
    <Button
      variant="contained"
      color="primary"
      onClick={() => startPlayAll(false)}
      startIcon={<PlaylistPlayIcon />}
      disabled={playlist.length === 0}
    >
      Play All
    </Button>
    <Button
      variant="contained"
      color="secondary"
      onClick={() => startPlayAll(true)}
      startIcon={<ShuffleIcon />}
      disabled={playlist.length === 0}
    >
      Shuffle
    </Button> */}
    {/* <FormControlLabel
      control={<Checkbox
        checked={repeatAll}
        onChange={e => setRepeatAll(e.target.checked)} />}
      label="Lặp lại toàn bộ playlist" /> */}
  </Box>;
}

