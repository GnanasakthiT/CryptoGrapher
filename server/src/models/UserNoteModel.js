import mongoose from "mongoose";

export const TAG_MAX_LENGTH = 80;
export const NOTES_MAX_LENGTH = 500;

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
    Tag: {
      type: String,
      required: [true, "Tag is required and cannot be empty."],
      trim: true,
      unique: true,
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
  },
  {
    collection: "USER_NOTES",
    versionKey: false,
  }
);

userNoteSchema.index({ SlNo: 1 }, { name: "pk_user_notes_slno", unique: true });
userNoteSchema.index({ Tag: 1 }, { name: "uq_user_notes_tag", unique: true });

export const UserNoteModel = mongoose.model("USER_NOTES", userNoteSchema);
