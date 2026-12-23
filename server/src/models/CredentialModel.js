import mongoose from "mongoose";

export const USER_ID_MAX_LENGTH = 80;
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 128;
export const ALLOWED_THEMES = ["light", "dark", "mixed"];
export const DEFAULT_THEME = "light";

const credentialSchema = new mongoose.Schema(
  {
    UserID: {
      type: String,
      required: [true, "UserID is required and cannot be empty."],
      trim: true,
      unique: true,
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
    Password: {
      type: String,
      required: [true, "Password is required."],
      minlength: [1, "Password cannot be empty."],
      maxlength: [255, "Stored Password exceeds maximum length."],
    },
    LastLogin: {
      type: Date,
      required: [true, "LastLogin timestamp is required."],
      default: () => new Date(),
    },
    Theme: {
      type: String,
      required: [true, "Theme is required."],
      enum: {
        values: ALLOWED_THEMES,
        message: `Theme must be one of: ${ALLOWED_THEMES.join(", ")}.`,
      },
      default: DEFAULT_THEME,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    collection: "Credentials",
    versionKey: false,
  }
);

credentialSchema.index(
  { UserID: 1 },
  { name: "uq_credentials_userid", unique: true }
);

export const CredentialModel = mongoose.model("Credentials", credentialSchema);
