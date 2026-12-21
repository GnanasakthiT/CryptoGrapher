import { useCallback, useEffect, useState } from "react";
import { AuthCard } from "./components/AuthCard";
import { ConfirmModal } from "./components/ConfirmModal";
import { NoteForm } from "./components/NoteForm";
import { NotesTable } from "./components/NotesTable";
import { Pagination } from "./components/Pagination";
import { SearchBar } from "./components/SearchBar";
import { ThemeSelector } from "./components/ThemeSelector";
import { useTheme } from "./hooks/useTheme";
import { AuthApiClient, authApi } from "./services/AuthApiClient";
import { userNoteApi } from "./services/UserNoteApiClient";

const RECORDS_PER_PAGE = 5;

function sortNotesByTag(list) {
  return [...list].sort((a, b) =>
    a.Tag.localeCompare(b.Tag, "en", { sensitivity: "accent" })
  );
}

export function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busySlNo, setBusySlNo] = useState(null);
  const [formError, setFormError] = useState("");
  const [tableError, setTableError] = useState("");
  const [editingNote, setEditingNote] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [decryptedMap, setDecryptedMap] = useState({});
  const [revealedSet, setRevealedSet] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const {
    theme,
    savingTheme,
    applySavedTheme,
    syncThemeAfterAuth,
    selectTheme,
  } = useTheme(currentUser, setCurrentUser, setTableError);

  const handleLogout = useCallback(() => {
    AuthApiClient.clearStoredToken();
    setCurrentUser(null);
    setNotes([]);
    setEditingNote(null);
    setPendingAction(null);
    setDecryptedMap({});
    setRevealedSet(new Set());
    setFormError("");
    setTableError("");
    setSearchQuery("");
    setCurrentPage(1);
  }, []);

  const fetchNotes = useCallback(async () => {
    setLoading(true);
    setTableError("");
    try {
      const data = await userNoteApi.listNotes();
      setNotes(sortNotesByTag(data));
    } catch (err) {
      if (err.status === 401) {
        handleLogout();
        return;
      }
      setTableError(err.message || "Failed to load notes.");
    } finally {
      setLoading(false);
    }
  }, [handleLogout]);

  useEffect(() => {
    let active = true;
    const token = AuthApiClient.getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return () => {
        active = false;
      };
    }

    authApi
      .me(token)
      .then((user) => {
        if (active) {
          setCurrentUser(user);
          applySavedTheme(user.Theme);
        }
      })
      .catch(() => {
        AuthApiClient.clearStoredToken();
      })
      .finally(() => {
        if (active) {
          setAuthChecking(false);
        }
      });

    return () => {
      active = false;
    };
  }, [applySavedTheme]);

  useEffect(() => {
    if (currentUser) {
      fetchNotes();
    }
  }, [currentUser, fetchNotes]);

  const handleAuthenticated = ({ user, token }) => {
    AuthApiClient.setStoredToken(token);
    setCurrentUser(user);
    syncThemeAfterAuth(user, token);
  };

  const executeUpdate = async (slNo, payload) => {
    setSubmitting(true);
    setFormError("");
    try {
      const updated = await userNoteApi.updateNote(slNo, payload);
      setNotes((prev) =>
        sortNotesByTag(
          prev.map((item) => (item.SlNo === updated.SlNo ? updated : item))
        )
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
      setPendingAction(null);
    } catch (err) {
      setFormError(err.message || "Failed to update note.");
      setPendingAction(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSave = async (payload) => {
    setFormError("");
    if (editingNote) {
      setPendingAction({
        type: "edit",
        slNo: editingNote.SlNo,
        tag: editingNote.Tag,
        nextTag: payload.Tag,
        payload,
      });
      return false;
    }

    setSubmitting(true);
    try {
      const created = await userNoteApi.createNote(payload);
      setNotes((prev) => sortNotesByTag([...prev, created]));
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

  const handleCopy = async (note) => {
    setTableError("");
    if (note.Notes === null || note.Notes === "") {
      window.alert("Empty Notes!");
      return;
    }

    let plainText = null;
    if (Object.prototype.hasOwnProperty.call(decryptedMap, note.SlNo)) {
      plainText = decryptedMap[note.SlNo];
    } else {
      setBusySlNo(note.SlNo);
      try {
        const result = await userNoteApi.decryptNote(note.SlNo);
        plainText = result.decryptedNotes ?? "";
        setDecryptedMap((prev) => ({ ...prev, [note.SlNo]: plainText }));
      } catch (err) {
        setTableError(err.message || "Failed to decrypt note for copying.");
        return;
      } finally {
        setBusySlNo(null);
      }
    }

    if (!plainText) {
      window.alert("Empty Notes!");
      return;
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(plainText);
      } else {
        const helper = document.createElement("textarea");
        helper.value = plainText;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
      }
      window.alert("Notes copied to Clipboard!");
    } catch (_err) {
      setTableError("Unable to copy Notes to Clipboard.");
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

  const executeDelete = async (slNo, tag) => {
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
      setPendingAction(null);
    } catch (err) {
      setTableError(err.message || `Failed to delete "${tag}".`);
      setPendingAction(null);
    } finally {
      setBusySlNo(null);
    }
  };

  const handleDelete = (slNo, tag) => {
    setTableError("");
    setPendingAction({
      type: "delete",
      slNo,
      tag,
    });
  };

  const handleConfirmAction = () => {
    if (!pendingAction) return;
    if (pendingAction.type === "delete") {
      executeDelete(pendingAction.slNo, pendingAction.tag);
    } else if (pendingAction.type === "edit") {
      executeUpdate(pendingAction.slNo, pendingAction.payload);
    }
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  const normalizedSearch = searchQuery.toLowerCase();
  const filteredNotes = normalizedSearch
    ? notes.filter((note) => note.Tag.toLowerCase().includes(normalizedSearch))
    : notes;

  const totalPages = Math.max(1, Math.ceil(filteredNotes.length / RECORDS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * RECORDS_PER_PAGE;
  const paginatedNotes = filteredNotes.slice(
    startIndex,
    startIndex + RECORDS_PER_PAGE
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  return (
    <div className="app-shell flex min-h-screen flex-col bg-slate-950 px-4 py-10 text-slate-100">
      <div className="mx-auto w-full max-w-4xl flex-1 space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight text-white">
              CryptoGrapher
            </h1>
            <p className="text-sm text-slate-400">
              AES-256-GCM encrypted notes workspace backed by MongoDB
            </p>
          </div>

          {currentUser && (
            <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/80 px-3.5 py-2 text-xs">
              <div>
                <div className="font-semibold text-indigo-300">
                  {currentUser.UserID}
                </div>
                <div className="text-slate-400">
                  Last login:{" "}
                  {currentUser.LastLogin
                    ? new Date(currentUser.LastLogin).toLocaleString()
                    : "First login"}
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 font-medium text-slate-200 hover:bg-slate-700"
              >
                Logout
              </button>
            </div>
          )}
        </header>

        {authChecking ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
            Checking session...
          </div>
        ) : !currentUser ? (
          <AuthCard onAuthenticated={handleAuthenticated} />
        ) : (
          <>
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

            <SearchBar onSearch={handleSearch} />

            <NotesTable
              notes={paginatedNotes}
              loading={loading}
              decryptedMap={decryptedMap}
              revealedSet={revealedSet}
              busySlNo={busySlNo}
              isFiltered={Boolean(normalizedSearch)}
              onToggleDecrypt={handleToggleDecrypt}
              onCopy={handleCopy}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />

            {!loading && (
              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredNotes.length}
                pageSize={RECORDS_PER_PAGE}
                onPageChange={setCurrentPage}
              />
            )}

            <ConfirmModal
              open={Boolean(pendingAction)}
              title={
                pendingAction?.type === "delete"
                  ? "Confirm Delete"
                  : "Confirm Modification"
              }
              message={
                pendingAction?.type === "delete"
                  ? `Are you sure you want to delete the record for Tag "${pendingAction.tag}"? This action cannot be undone.`
                  : `Are you sure you want to save changes to the record for Tag "${pendingAction?.tag}"${
                      pendingAction?.nextTag &&
                      pendingAction.nextTag !== pendingAction.tag
                        ? ` (renaming to "${pendingAction.nextTag}")`
                        : ""
                    }?`
              }
              confirmLabel={
                pendingAction?.type === "delete" ? "Yes, Delete" : "Yes, Update"
              }
              cancelLabel="Cancel"
              variant={pendingAction?.type === "delete" ? "danger" : "primary"}
              busy={submitting || busySlNo !== null}
              onConfirm={handleConfirmAction}
              onCancel={() => setPendingAction(null)}
            />
          </>
        )}
      </div>

      <ThemeSelector
        theme={theme}
        saving={savingTheme}
        onSelectTheme={selectTheme}
      />
    </div>
  );
}

export default App;
