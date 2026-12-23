import mongoose from "mongoose";

export const TAG_MAX_LENGTH = 80;
export const NOTES_MAX_LENGTH = 500;
export const USER_ID_MAX_LENGTH = 80;
export const DEFAULT_LMDT = new Date("2026-12-16T00:00:00.000Z");

const userNoteSchema = new mongoose.Schema(
  {
    SlNo: {
      type: Number,
      required: [true, "SlNo is required."],
      unique: true,
      validate: {
        validator: (value) => Number.isInteger(value) && value >= 1,
        message: "SlNo must be a positive integer.",
      },
    },
    UserID: {
      type: String,
      required: [true, "UserID is required."],
      trim: true,
      minlength: [1, "UserID cannot be empty."],
      maxlength: [
        USER_ID_MAX_LENGTH,
        `UserID cannot exceed ${USER_ID_MAX_LENGTH} characters.`,
      ],
      validate: {
        validator: (value) => typeof value === "string" && value.trim().length > 0,
        message: "UserID cannot be empty or whitespace only.",
      },
    },
    Tag: {
      type: String,
      required: [true, "Tag is required and cannot be empty."],
      trim: true,
      minlength: [1, "Tag cannot be empty."],
      maxlength: [TAG_MAX_LENGTH, `Tag cannot exceed ${TAG_MAX_LENGTH} characters.`],
      validate: {
        validator: (value) => typeof value === "string" && value.trim().length > 0,
        message: "Tag cannot be empty or whitespace only.",
      },
    },
    Notes: {
      type: String,
      default: null,
      maxlength: [
        NOTES_MAX_LENGTH,
        `Notes cannot exceed ${NOTES_MAX_LENGTH} characters.`,
      ],
      validate: {
        validator: (value) =>
          value === null ||
          (typeof value === "string" && value.length <= NOTES_MAX_LENGTH),
        message: `Notes must be null or a string up to ${NOTES_MAX_LENGTH} characters.`,
      },
    },
    LMDT: {
      type: Date,
      required: [true, "LMDT timestamp is required."],
      default: () => new Date(DEFAULT_LMDT.getTime()),
    },
  },
  {
    collection: "USER_NOTES",
    versionKey: false,
  }
);

userNoteSchema.index({ SlNo: 1 }, { name: "pk_user_notes_slno", unique: true });
userNoteSchema.index(
  { UserID: 1, Tag: 1 },
  { name: "uq_user_notes_userid_tag", unique: true }
);
userNoteSchema.index(
  { UserID: 1, SlNo: 1 },
  { name: "idx_user_notes_userid_slno" }
);

export const UserNoteModel = mongoose.model("USER_NOTES", userNoteSchema);
