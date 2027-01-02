import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Paper,
  Snackbar,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import PersonAddAlt1OutlinedIcon from "@mui/icons-material/PersonAddAlt1Outlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import dayjs from "dayjs";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import ChamDiemDialog from "../components/LHL/ChamDiemDialog";
import KhoaSinhFormDialog from "../components/LHL/KhoaSinhFormDialog";
import KhoaSinhScoreCard from "../components/LHL/KhoaSinhScoreCard";
import {
  lhlAddKhoaSinh,
  lhlDeleteKhoaSinh,
  lhlLoadAll,
  lhlSaveChamDiemMaskByDay,
  lhlUpdateKhoaSinh,
  selectLhlDsKs,
  selectLhlError,
  selectLhlLoading,
} from "../features/lhl/lhlSlice";
import { selectUsername } from "../features/auth/authSlice";
import {
  lhlGetConfig,
  lhlKsCreate,
  lhlKsDelete,
  lhlKsUpdate,
} from "../services/lhl/lhlApi";
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";

function getDay1Utc0Ms(date = new Date()) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
}

function getConfigForKhoi(config, khoi) {
  const groupTagPattern = /\s*\{([^{}]+)\}\s*$/;
  const dsBaiTap = Array.isArray(config) ? config : config?.dsBaiTap || [];
  return dsBaiTap.reduce((filtered, item) => {
    if (item.no === 0) {
      filtered.push(item);
      return filtered;
    }

    const groupTag = item.content.match(groupTagPattern);
    if (
      groupTag &&
      (!khoi ||
        !groupTag[1]
          .split(",")
          .map((group) => group.trim().toUpperCase())
          .includes(khoi.toUpperCase()))
    ) {
      return filtered;
    }

    filtered.push({
      ...item,
      content: item.content.replace(groupTagPattern, "").trim(),
    });
    return filtered;
  }, []);
}

export default function LHL() {
  const dispatch = useAppDispatch();
  const owner = useAppSelector(selectUsername);
  const group = process.env.REACT_APP_GRP;
  const dsKhoaSinh = useAppSelector(selectLhlDsKs);
  const loading = useAppSelector(selectLhlLoading);
  const error = useAppSelector(selectLhlError);

  const [day1Utc0Ms, setDay1Utc0Ms] = useState(getDay1Utc0Ms);
  const [chamDiemConfig, setChamDiemConfig] = useState({
    dsBaiTap: [],
    note: "",
  });
  const [configLoading, setConfigLoading] = useState(true);
  const [configError, setConfigError] = useState("");
  const [khoaSinhDialog, setKhoaSinhDialog] = useState({
    open: false,
    mode: "create",
    item: null,
  });
  const [scoreDialog, setScoreDialog] = useState({
    open: false,
    day: null,
    khoaSinhId: null,
    khoi: null,
  });
  const [deleteKhoaSinhDialog, setDeleteKhoaSinhDialog] = useState({
    open: false,
    item: null,
  });
  const [deletingKhoaSinh, setDeletingKhoaSinh] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    severity: "success",
    message: "",
  });
  const [exerciseInfoOpen, setExerciseInfoOpen] = useState(false);

  useEffect(() => {
    if (!group || !owner) return;
    dispatch(lhlLoadAll({ group, owner, day1Utc0Ms }));
  }, [dispatch, group, owner, day1Utc0Ms]);

  useEffect(() => {
    if (!group || !owner) return;

    let cancelled = false;
    const loadConfig = async () => {
      setConfigLoading(true);
      setConfigError("");
      try {
        const result = await lhlGetConfig();
        if (cancelled) return;
        if (result?.error) {
          setConfigError(result.error);
        } else {
          setChamDiemConfig(result.result);
        }
      } catch (loadError) {
        if (cancelled) return;
        console.error("Failed to load LHL config:", loadError);
        setConfigError(loadError?.message || "Failed to load LHL config");
      } finally {
        if (!cancelled) setConfigLoading(false);
      }
    };

    loadConfig();
    return () => {
      cancelled = true;
    };
  }, [group, owner]);

  const closeKhoaSinhDialog = () =>
    setKhoaSinhDialog((current) => ({ ...current, open: false }));

  const submitKhoaSinh = async (payload) => {
    if (khoaSinhDialog.mode === "create") {
      const result = await lhlKsCreate(group, payload);
      if (!result?.error) dispatch(lhlAddKhoaSinh(result.result));
      else {
        setSnackbar({ open: true, severity: "error", message: result.error });
      }
      return result;
    }

    const result = await lhlKsUpdate(
      group,
      khoaSinhDialog.item.id,
      payload,
    );
    if (!result?.error) {
      dispatch(
        lhlUpdateKhoaSinh({
          id: khoaSinhDialog.item.id,
          changes: payload,
        }),
      );
    } else {
      setSnackbar({ open: true, severity: "error", message: result.error });
    }
    return result;
  };

  const deleteKhoaSinh = async (id) => {
    try {
      const result = await lhlKsDelete(group, id, owner);
      if (result?.error) {
        setSnackbar({ open: true, severity: "error", message: result.error });
        return false;
      }
      dispatch(lhlDeleteKhoaSinh(id));
      return true;
    } catch (deleteError) {
      console.error("Failed to delete LHL khoa sinh:", deleteError);
      setSnackbar({
        open: true,
        severity: "error",
        message: deleteError?.message || "Delete failed",
      });
      return false;
    }
  };

  const requestDeleteKhoaSinh = (id) => {
    const item = dsKhoaSinh.find((khoaSinh) => khoaSinh.id === id);
    if (item) setDeleteKhoaSinhDialog({ open: true, item });
  };

  const closeDeleteKhoaSinhDialog = () => {
    if (!deletingKhoaSinh) {
      setDeleteKhoaSinhDialog({ open: false, item: null });
    }
  };

  const confirmDeleteKhoaSinh = async () => {
    const item = deleteKhoaSinhDialog.item;
    if (!item || deletingKhoaSinh) return;

    setDeletingKhoaSinh(true);
    const deleted = await deleteKhoaSinh(item.id);
    setDeletingKhoaSinh(false);
    if (deleted) setDeleteKhoaSinhDialog({ open: false, item: null });
  };

  const closeScoreDialog = () =>
    setScoreDialog({ open: false, day: null, khoaSinhId: null, khoi: null });

  const saveScore = ({ khoaSinhId, day, dayMask }) => {
    dispatch(
      lhlSaveChamDiemMaskByDay({
        group,
        owner,
        day1Utc0Ms,
        khoaSinhId,
        day,
        dayMask,
      }),
    )
      .unwrap()
      .then(closeScoreDialog)
      .catch((saveError) =>
        setSnackbar({
          open: true,
          severity: "error",
          message: saveError?.error || saveError?.message || "Save failed",
        }),
      );
  };

  if (!group) {
    return (
      <Container sx={{ py: 4 }}>
        <Alert severity="error">
          Set REACT_APP_GRP to the Firestore group used by the LHL page.
        </Alert>
      </Container>
    );
  }
  if (!owner) {
    return (
      <Container sx={{ py: 4 }}>
        <Alert severity="error">A signed-in user is required.</Alert>
      </Container>
    );
  }
  if (loading || configLoading) return <div>Loading...</div>;
  if (error) return <Alert severity="error">{String(error)}</Alert>;
  if (configError) return <Alert severity="error">{configError}</Alert>;

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        height: "100%",
        overflowY: "auto",
        bgcolor: "#f6f7fb",
      }}
    >
      <Container
        maxWidth="lg"
        sx={{
          py: { xs: 3, md: 5 },
          minHeight: "100%",
        }}
      >
        <Box sx={{ mb: 3, bgcolor: "transparent" }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ sm: "center" }}
            spacing={2}
          >
            <Box>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography variant="h4" fontWeight={800} letterSpacing="-0.03em">
                  Chấm điểm khóa sinh
                </Typography>
                <Tooltip title="Hướng dẫn và lợi ích bài tập">
                  <IconButton
                    aria-label="Hướng dẫn và lợi ích bài tập"
                    onClick={() => setExerciseInfoOpen(true)}
                    sx={{
                      width: 36,
                      height: 36,
                      color: "primary.main",
                      bgcolor: "rgba(89,101,216,.10)",
                      border: "1px solid",
                      borderColor: "rgba(89,101,216,.18)",
                      "&:hover": {
                        bgcolor: "rgba(89,101,216,.16)",
                        transform: "translateY(-1px)",
                      },
                      transition: "all .18s ease",
                    }}
                  >
                    <InfoOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
              <Typography color="text.secondary" sx={{ mt: 0.75 }}>
                Theo dõi bài tập và điểm rèn luyện theo tháng.
              </Typography>
            </Box>
            <Button
              variant="contained"
              startIcon={<PersonAddAlt1OutlinedIcon />}
              onClick={() =>
                setKhoaSinhDialog({ open: true, mode: "create", item: null })
              }
              sx={{ alignSelf: { xs: "stretch", sm: "center" }, whiteSpace: "nowrap" }}
            >
              Thêm khóa sinh
            </Button>
          </Stack>
        </Box>
        <Stack direction="row" alignItems="center" spacing={1} mb={3}>
          <CalendarMonthOutlinedIcon color="action" />
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DatePicker
              label="Chọn tháng"
              value={dayjs(day1Utc0Ms)}
              views={["year", "month"]}
              openTo="month"
              onChange={(month) => {
                if (month) setDay1Utc0Ms(Date.UTC(month.year(), month.month(), 1));
              }}
              slotProps={{ textField: { size: "small", sx: { minWidth: 180, bgcolor: "white" } } }}
            />
          </LocalizationProvider>
        </Stack>
        {dsKhoaSinh.length === 0 ? (
          <Paper variant="outlined" sx={{ textAlign: "center", py: 7, borderRadius: 4, bgcolor: "background.paper" }}>
            <PersonAddAlt1OutlinedIcon sx={{ fontSize: 52, color: "text.disabled", mb: 1 }} />
            <Typography variant="h6" fontWeight={700}>Chưa có khóa sinh nào</Typography>
            <Typography color="text.secondary">
              Thêm khóa sinh để bắt đầu theo dõi điểm theo tháng.
            </Typography>
          </Paper>
        ) : (
          <Grid container sx={{ justifyContent: "center" }}>
            {dsKhoaSinh.map((ks) => (
              <KhoaSinhScoreCard
                key={ks.id}
                ks={ks}
                config={getConfigForKhoi(chamDiemConfig, ks.khoi)}
                currentMonth={dayjs(day1Utc0Ms)}
                setCurrentMonth={(month) => {
                  if (month) {
                    setDay1Utc0Ms(Date.UTC(month.year(), month.month(), 1));
                  }
                }}
                onEdit={() =>
                  setKhoaSinhDialog({ open: true, mode: "edit", item: ks })
                }
                onDelete={requestDeleteKhoaSinh}
                onOpenDate={({ day }) =>
                  setScoreDialog({
                    open: true,
                    khoaSinhId: ks.id,
                    day,
                    khoi: ks.khoi,
                  })
                }
              />
            ))}
          </Grid>
        )}
      </Container>

      <KhoaSinhFormDialog
        open={khoaSinhDialog.open}
        mode={khoaSinhDialog.mode}
        owner={owner}
        item={khoaSinhDialog.item}
        onClose={closeKhoaSinhDialog}
        onSubmit={submitKhoaSinh}
      />
      <Dialog
        open={deleteKhoaSinhDialog.open}
        onClose={closeDeleteKhoaSinhDialog}
      >
        <DialogTitle>Xóa khóa sinh?</DialogTitle>
        <DialogContent>
          <Typography>
            Bạn có chắc muốn xóa{" "}
            {deleteKhoaSinhDialog.item?.name || "khóa sinh này"} không?
            {" "}Các bài tập của khóa sinh này cũng sẽ bị xóa.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDeleteKhoaSinhDialog} disabled={deletingKhoaSinh}>
            Hủy
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={confirmDeleteKhoaSinh}
            disabled={deletingKhoaSinh}
          >
            {deletingKhoaSinh ? "Đang xóa..." : "Xóa"}
          </Button>
        </DialogActions>
      </Dialog>
      <ChamDiemDialog
        open={scoreDialog.open}
        day={scoreDialog.day}
        khoaSinhId={scoreDialog.khoaSinhId}
        config={getConfigForKhoi(chamDiemConfig, scoreDialog.khoi)}
        onClose={closeScoreDialog}
        onSave={saveScore}
      />
      {renderExerciseInfo(exerciseInfoOpen, setExerciseInfoOpen, chamDiemConfig)}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((current) => ({ ...current, open: false }))}
      >
        <Alert severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
function renderExerciseInfo(exerciseInfoOpen, setExerciseInfoOpen, chamDiemConfig) {
  return (
    <Dialog
      open={exerciseInfoOpen}
      onClose={() => setExerciseInfoOpen(false)}
      fullWidth
      maxWidth="md"
    >
      <DialogTitle>Hướng dẫn bài tập</DialogTitle>
      <DialogContent dividers>
        {!chamDiemConfig.dsBaiTap || chamDiemConfig.dsBaiTap.length === 0 ? (
          <Typography color="text.secondary">
            Chưa có hướng dẫn cho bài tập.
          </Typography>
        ) : (
          <>
            {chamDiemConfig.dsBaiTap.map((item, index) => (
              <Box key={item.no}>
                {index > 0 && <Divider sx={{ my: 2 }} />}
                <Typography variant="subtitle1" fontWeight={700}>
                  {item.no === 0
                    ? item.content
                    : `${item.no}. ${item.content
                        .replace(/\s*\{[^{}]+\}\s*$/, "")
                        .trim()}`}
                </Typography>
                {item.note && (
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="body2" fontWeight={700}>
                      Ghi chú
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ whiteSpace: "pre-line", mt: 0.5 }}
                    >
                      {item.note}
                    </Typography>
                  </Box>
                )}
                {item.benefit && (
                  <Box sx={{ mt: 1 }}>
                    <Typography variant="body2" fontWeight={700}>
                      Lợi ích
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ whiteSpace: "pre-line", mt: 0.5 }}
                    >
                      {item.benefit}
                    </Typography>
                  </Box>
                )}
              </Box>
            ))}
            {chamDiemConfig.note && <Divider sx={{ my: 2 }} />}
            {chamDiemConfig.note && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="subtitle1" fontWeight={700}>
                  Ghi chú chung
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ whiteSpace: "pre-line", mt: 0.5 }}
                >
                  {chamDiemConfig.note.replace(/\\n/g, "\n")}
                </Typography>
              </Box>
            )}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setExerciseInfoOpen(false)}>Đóng</Button>
      </DialogActions>
    </Dialog>
  );
}

