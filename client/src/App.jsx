import { useCallback, useEffect, useState } from "react";
import { NoteForm } from "./components/NoteForm";
import { NotesTable } from "./components/NotesTable";
import { userNoteApi } from "./services/UserNoteApiClient";

export function App() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busySlNo, setBusySlNo] = useState(null);
  const [formError, setFormError] = useState("");
  const [tableError, setTableError] = useState("");
  const [editingNote, setEditingNote] = useState(null);
  const [decryptedMap, setDecryptedMap] = useState({});
  const [revealedSet, setRevealedSet] = useState(new Set());

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    setTableError("");
    try {
      const data = await userNoteApi.listNotes();
      setNotes(data);
    } catch (err) {
      setTableError(err.message || "Failed to load notes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  const handleSave = async (payload) => {
    setSubmitting(true);
    setFormError("");
    try {
      if (editingNote) {
        const updated = await userNoteApi.updateNote(editingNote.SlNo, payload);
        setNotes((prev) =>
          prev.map((item) => (item.SlNo === updated.SlNo ? updated : item))
        );
        setDecryptedMap((prev) => {
          const copy = { ...prev };
          delete copy[updated.SlNo];
          return copy;
        });
        setRevealedSet((prev) => {
          const next = new Set(prev);
          next.delete(updated.SlNo);
          return next;
        });
        setEditingNote(null);
      } else {
        const created = await userNoteApi.createNote(payload);
        setNotes((prev) => [...prev, created]);
      }
      return true;
    } catch (err) {
      setFormError(err.message || "Failed to save note.");
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleDecrypt = async (slNo) => {
    setTableError("");
    if (revealedSet.has(slNo)) {
      setRevealedSet((prev) => {
        const next = new Set(prev);
        next.delete(slNo);
        return next;
      });
      return;
    }

    if (Object.prototype.hasOwnProperty.call(decryptedMap, slNo)) {
      setRevealedSet((prev) => new Set(prev).add(slNo));
      return;
    }

    setBusySlNo(slNo);
    try {
      const result = await userNoteApi.decryptNote(slNo);
      setDecryptedMap((prev) => ({
        ...prev,
        [slNo]: result.decryptedNotes ?? "",
      }));
      setRevealedSet((prev) => new Set(prev).add(slNo));
    } catch (err) {
      setTableError(err.message || "Failed to decrypt note.");
    } finally {
      setBusySlNo(null);
    }
  };

  const handleEdit = async (note) => {
    setFormError("");
    setTableError("");
    if (note.Notes === null || note.Notes === "") {
      setEditingNote({ ...note, decryptedNotes: "" });
      return;
    }

    if (Object.prototype.hasOwnProperty.call(decryptedMap, note.SlNo)) {
      setEditingNote({ ...note, decryptedNotes: decryptedMap[note.SlNo] });
      return;
    }

    setBusySlNo(note.SlNo);
    try {
      const result = await userNoteApi.decryptNote(note.SlNo);
      const plain = result.decryptedNotes ?? "";
      setDecryptedMap((prev) => ({ ...prev, [note.SlNo]: plain }));
      setEditingNote({ ...note, decryptedNotes: plain });
    } catch (err) {
      setTableError(err.message || "Unable to load decrypted note for edit.");
    } finally {
      setBusySlNo(null);
    }
  };

  const handleDelete = async (slNo, tag) => {
    setTableError("");
    setBusySlNo(slNo);
    try {
      await userNoteApi.deleteNote(slNo);
      setNotes((prev) => prev.filter((item) => item.SlNo !== slNo));
      if (editingNote?.SlNo === slNo) {
        setEditingNote(null);
      }
      setDecryptedMap((prev) => {
        const copy = { ...prev };
        delete copy[slNo];
        return copy;
      });
      setRevealedSet((prev) => {
        const next = new Set(prev);
        next.delete(slNo);
        return next;
      });
    } catch (err) {
      setTableError(err.message || `Failed to delete "${tag}".`);
    } finally {
      setBusySlNo(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            CryptoGrapher
          </h1>
          <p className="text-sm text-slate-400">
            AES-256-GCM encrypted notes workspace backed by MongoDB
          </p>
        </header>

        <NoteForm
          existingNotes={notes}
          editingNote={editingNote}
          submitting={submitting}
          serverError={formError}
          onSubmit={handleSave}
          onCancelEdit={() => {
            setEditingNote(null);
            setFormError("");
          }}
        />

        {tableError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-4 py-2.5 text-sm text-rose-200"
          >
            {tableError}
          </div>
        )}

        <NotesTable
          notes={notes}
          loading={loading}
          decryptedMap={decryptedMap}
          revealedSet={revealedSet}
          busySlNo={busySlNo}
          onToggleDecrypt={handleToggleDecrypt}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </div>
    </div>
  );
}

export default App;
