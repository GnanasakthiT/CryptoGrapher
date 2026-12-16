import { useEffect, useState } from "react";
import {
  NOTES_MAX_LENGTH,
  TAG_MAX_LENGTH,
  estimateEncryptedNotesLength,
  validateNoteForm,
} from "../validators/noteFormValidator";

/**
 * Form component for creating or editing a USER_NOTES record with multi-layer validation.
 */
export function NoteForm({
  existingNotes,
  editingNote,
  submitting,
  serverError,
  onSubmit,
  onCancelEdit,
}) {
  const [tag, setTag] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({ Tag: false, Notes: false });

  useEffect(() => {
    if (editingNote) {
      setTag(editingNote.Tag || "");
      setNotes(editingNote.decryptedNotes ?? "");
      setFieldErrors({});
      setTouched({ Tag: false, Notes: false });
    } else {
      setTag("");
      setNotes("");
      setFieldErrors({});
      setTouched({ Tag: false, Notes: false });
    }
  }, [editingNote]);

  const runLiveValidation = (nextTag, nextNotes) => {
    const result = validateNoteForm(
      { Tag: nextTag, Notes: nextNotes },
      existingNotes,
      editingNote?.SlNo ?? null
    );
    setFieldErrors(result.errors);
    return result;
  };

  const handleTagChange = (e) => {
    const value = e.target.value;
    setTag(value);
    setTouched((prev) => ({ ...prev, Tag: true }));
    runLiveValidation(value, notes);
  };

  const handleNotesChange = (e) => {
    const value = e.target.value;
    setNotes(value);
    setTouched((prev) => ({ ...prev, Notes: true }));
    runLiveValidation(tag, value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ Tag: true, Notes: true });

    const validation = runLiveValidation(tag, notes);
    if (!validation.isValid) {
      return;
    }

    const ok = await onSubmit(validation.normalized);
    if (ok && !editingNote) {
      setTag("");
      setNotes("");
      setFieldErrors({});
      setTouched({ Tag: false, Notes: false });
    }
  };

  const estimatedEncrypted = estimateEncryptedNotesLength(notes);

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-slate-800 bg-slate-900/80 p-6 shadow-lg"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-100">
          {editingNote ? "Edit & Re-Encrypt Note" : "Create Encrypted Note"}
        </h2>
        {editingNote && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="rounded-md border border-slate-700 px-3 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            Cancel Edit
          </button>
        )}
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-500/40 bg-rose-950/60 px-4 py-2.5 text-sm text-rose-200"
        >
          {serverError}
        </div>
      )}

      <div className="grid gap-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="note-tag"
              className="text-sm font-medium text-slate-200"
            >
              Tag <span className="text-rose-400">*</span>
            </label>
            <span className="text-xs text-slate-400">
              {tag.trim().length}/{TAG_MAX_LENGTH}
            </span>
          </div>
          <input
            id="note-tag"
            type="text"
            value={tag}
            onChange={handleTagChange}
            maxLength={TAG_MAX_LENGTH}
            placeholder="Unique tag (e.g., api-prod-token)"
            className={`w-full rounded-lg border bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
              touched.Tag && fieldErrors.Tag
                ? "border-rose-500 focus:ring-rose-500/40"
                : "border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/40"
            }`}
          />
          {touched.Tag && fieldErrors.Tag && (
            <p className="mt-1 text-xs text-rose-400">{fieldErrors.Tag}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="note-payload"
              className="text-sm font-medium text-slate-200"
            >
              Notes <span className="text-xs text-slate-400">(optional, encrypted on save)</span>
            </label>
            <span
              className={`text-xs ${
                estimatedEncrypted > NOTES_MAX_LENGTH
                  ? "text-rose-400"
                  : "text-slate-400"
              }`}
            >
              Encrypted size: {estimatedEncrypted}/{NOTES_MAX_LENGTH}
            </span>
          </div>
          <textarea
            id="note-payload"
            rows={3}
            value={notes}
            onChange={handleNotesChange}
            placeholder="Enter sensitive text to encrypt, or leave empty for null..."
            className={`w-full rounded-lg border bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
              touched.Notes && fieldErrors.Notes
                ? "border-rose-500 focus:ring-rose-500/40"
                : "border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/40"
            }`}
          />
          {touched.Notes && fieldErrors.Notes && (
            <p className="mt-1 text-xs text-rose-400">{fieldErrors.Notes}</p>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : editingNote
              ? "Update & Encrypt"
              : "Encrypt & Save"}
          </button>
        </div>
      </div>
    </form>
  );
}
