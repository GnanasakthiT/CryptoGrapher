import { NoteRow } from "./NoteRow";

/**
 * Displays USER_NOTES records with SlNo hidden and no additional columns.
 */
export function NotesTable({
  notes,
  loading,
  decryptedMap,
  revealedSet,
  busySlNo,
  isFiltered = false,
  onToggleDecrypt,
  onCopy,
  onEdit,
  onDelete,
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/80 shadow-lg">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
              <th className="px-4 py-3 font-semibold">Tag</th>
              <th className="px-4 py-3 font-semibold">Notes</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-8 text-center text-sm text-slate-400"
                >
                  Loading notes...
                </td>
              </tr>
            ) : notes.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-8 text-center text-sm text-slate-400"
                >
                  {isFiltered
                    ? "No matching records found."
                    : "No notes saved yet. Add your first encrypted note above."}
                </td>
              </tr>
            ) : (
              notes.map((note) => (
                <NoteRow
                  key={note.SlNo}
                  note={note}
                  decryptedText={decryptedMap[note.SlNo] ?? ""}
                  isRevealed={revealedSet.has(note.SlNo)}
                  busySlNo={busySlNo}
                  onToggleDecrypt={onToggleDecrypt}
                  onCopy={onCopy}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
