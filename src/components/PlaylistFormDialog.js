import { useEffect, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from "@mui/material";
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";

const emptyForm = () => ({
  title: "",
  dateCreated: dayjs().valueOf(),
  note: "",
});

export default function PlaylistFormDialog({
  open,
  onClose,
  playlist,
  onSave,
}) {
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (!open) return;
    setForm({
      title: playlist?.title || "",
      dateCreated: playlist?.dateCreated || dayjs().valueOf(),
      note: playlist?.note || "",
    });
  }, [open, playlist]);

  const handleSave = async () => {
    if (!form.title.trim()) return;
    await onSave({
      title: form.title.trim(),
      dateCreated: form.dateCreated,
      note: form.note,
    });
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 750 }}>
        {playlist ? "Edit playlist" : "New playlist"}
      </DialogTitle>
      <DialogContent sx={{ pt: "16px !important" }}>
        <TextField
          autoFocus
          fullWidth
          label="Title"
          value={form.title}
          onChange={(event) =>
            setForm((current) => ({ ...current, title: event.target.value }))
          }
          sx={{ mb: 2 }}
        />
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <DatePicker
            label="Date created"
            format="DD/MM/YYYY"
            value={form.dateCreated ? dayjs(form.dateCreated) : null}
            onChange={(value) =>
              setForm((current) => ({
                ...current,
                dateCreated: value ? value.valueOf() : null,
              }))
            }
            slotProps={{ textField: { fullWidth: true, sx: { mb: 2 } } }}
          />
        </LocalizationProvider>
        <TextField
          fullWidth
          multiline
          rows={5}
          label="Note"
          value={form.note}
          onChange={(event) =>
            setForm((current) => ({ ...current, note: event.target.value }))
          }
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={!form.title.trim()}
        >
          {playlist ? "Save changes" : "Create playlist"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
