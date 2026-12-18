/**
 * Renders a single USER_NOTES table row with SlNo hidden.
 */
export function NoteRow({
  note,
  decryptedText,
  isRevealed,
  busySlNo,
  onToggleDecrypt,
  onCopy,
  onEdit,
  onDelete,
}) {
  const isBusy = busySlNo === note.SlNo;
  const hasNotes = note.Notes !== null && note.Notes !== "";

  return (
    <tr className="border-b border-slate-800/80 hover:bg-slate-800/30">
      <td className="px-4 py-3 align-top font-medium text-indigo-300 break-words max-w-[14rem]">
        {note.Tag}
      </td>

      <td className="px-4 py-3 align-top text-sm">
        {!hasNotes ? (
          <span className="inline-block rounded bg-slate-800 px-2 py-0.5 text-xs italic text-slate-400">
            null
          </span>
        ) : isRevealed ? (
          <div className="space-y-1">
            <span className="inline-block rounded bg-emerald-950/80 px-2 py-0.5 text-[11px] font-medium text-emerald-300 border border-emerald-700/50">
              Decrypted
            </span>
            <p className="whitespace-pre-wrap break-all font-mono text-xs text-emerald-200">
              {decryptedText}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            <span className="inline-block rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300 border border-slate-700">
              Encrypted
            </span>
            <p className="break-all font-mono text-xs text-slate-400">
              {note.Notes}
            </p>
          </div>
        )}
      </td>

      <td className="px-4 py-3 align-top text-right whitespace-nowrap">
        <div className="inline-flex items-center gap-2">
          {hasNotes && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onToggleDecrypt(note.SlNo)}
              className="rounded-md border border-emerald-700/60 bg-emerald-950/50 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-900/60 disabled:opacity-50"
            >
              {isBusy ? "..." : isRevealed ? "Hide" : "Decrypt"}
            </button>
          )}
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onCopy(note)}
            className="rounded-md border border-indigo-700/60 bg-indigo-950/50 px-2.5 py-1 text-xs font-medium text-indigo-300 hover:bg-indigo-900/60 disabled:opacity-50"
          >
            Copy
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onEdit(note)}
            className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
          >
            Edit
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onDelete(note.SlNo, note.Tag)}
            className="rounded-md border border-rose-700/60 bg-rose-950/50 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-900/60 disabled:opacity-50"
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}
