export const TAG_MAX_LENGTH = 80;
export const NOTES_MAX_LENGTH = 500;
const ENCRYPTION_OVERHEAD_CHARS = 43;

/**
 * Estimates the encrypted length of a UTF-8 plaintext string to mirror backend AES-256-GCM sizing.
 */
export function estimateEncryptedNotesLength(plainText) {
  const normalized = typeof plainText === "string" ? plainText.trim() : "";
  if (!normalized) {
    return 0;
  }
  const utf8Bytes = new TextEncoder().encode(normalized).length;
  return ENCRYPTION_OVERHEAD_CHARS + Math.ceil((utf8Bytes * 4) / 3);
}

/**
 * Validates Tag and Notes fields in the UI layer before sending to the API.
 */
export function validateNoteForm(
  { Tag, Notes },
  existingNotes = [],
  editingSlNo = null
) {
  const errors = {};
  const trimmedTag = typeof Tag === "string" ? Tag.trim() : "";

  if (!trimmedTag) {
    errors.Tag = "Tag is required and cannot be empty.";
  } else if (trimmedTag.length > TAG_MAX_LENGTH) {
    errors.Tag = `Tag cannot exceed ${TAG_MAX_LENGTH} characters.`;
  } else {
    const duplicate = existingNotes.some(
      (item) => item.Tag === trimmedTag && item.SlNo !== editingSlNo
    );
    if (duplicate) {
      errors.Tag = "Tag already exists. Tag must be unique.";
    }
  }

  let normalizedNotes = null;
  if (Notes !== null && Notes !== undefined) {
    if (typeof Notes !== "string") {
      errors.Notes = "Notes must be text.";
    } else {
      const trimmedNotes = Notes.trim();
      if (trimmedNotes.length > 0) {
        if (trimmedNotes.length > NOTES_MAX_LENGTH) {
          errors.Notes = `Notes cannot exceed ${NOTES_MAX_LENGTH} characters.`;
        } else {
          const estimatedLength = estimateEncryptedNotesLength(trimmedNotes);
          if (estimatedLength > NOTES_MAX_LENGTH) {
            errors.Notes = `Encrypted Notes (${estimatedLength} chars) would exceed the ${NOTES_MAX_LENGTH}-character limit. Please shorten your note.`;
          } else {
            normalizedNotes = trimmedNotes;
          }
        }
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      Tag: trimmedTag,
      Notes: normalizedNotes,
    },
  };
}
