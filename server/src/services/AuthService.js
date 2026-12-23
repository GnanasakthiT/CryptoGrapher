import crypto from "node:crypto";
import {
  ALLOWED_THEMES,
  CredentialModel,
  DEFAULT_THEME,
} from "../models/CredentialModel.js";
import { AppError } from "../utils/AppError.js";
import { PasswordService } from "./PasswordService.js";

export const SESSION_DURATION_MS = 2 * 60 * 1000; // 2 minutes

/**
 * Manages user registration, login verification, LastLogin updates, and session tokens.
 */
export class AuthService {
  constructor(tokenSecret) {
    if (!tokenSecret || typeof tokenSecret !== "string" || tokenSecret.trim().length < 16) {
      throw new Error("AuthService requires a token secret of at least 16 characters.");
    }
    this.signingKey = crypto
      .createHash("sha256")
      .update(tokenSecret, "utf8")
      .digest();
  }

  issueToken(userId, previousLastLogin = null) {
    const payload = {
      sub: userId,
      prevLogin: previousLastLogin
        ? new Date(previousLastLogin).toISOString()
        : null,
      exp: Date.now() + SESSION_DURATION_MS,
    };
    const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
      "base64url"
    );
    const signature = crypto
      .createHmac("sha256", this.signingKey)
      .update(encodedPayload)
      .digest("base64url");
    return `${encodedPayload}.${signature}`;
  }

  verifyToken(token) {
    if (!token || typeof token !== "string") {
      throw new AppError(401, "Authentication required.");
    }

    const parts = token.split(".");
    if (parts.length !== 2) {
      throw new AppError(401, "Invalid authentication token.");
    }

    const [encodedPayload, signature] = parts;
    const expectedSig = crypto
      .createHmac("sha256", this.signingKey)
      .update(encodedPayload)
      .digest("base64url");

    const actualBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (
      actualBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(actualBuf, expectedBuf)
    ) {
      throw new AppError(401, "Invalid authentication token.");
    }

    let payload;
    try {
      payload = JSON.parse(
        Buffer.from(encodedPayload, "base64url").toString("utf8")
      );
    } catch {
      throw new AppError(401, "Invalid authentication token.");
    }

    if (!payload?.sub || !payload?.exp || Date.now() > payload.exp) {
      throw new AppError(401, "Session expired. Please sign in again.");
    }

    return {
      UserID: payload.sub,
      LastLogin: payload.prevLogin ?? null,
      exp: payload.exp,
    };
  }

  /**
   * Registers a new user in Credentials with a unique UserID and encrypted password.
   */
  async register({ UserID, Password }) {
    const normalizedUserId = UserID.trim();
    const exists = await CredentialModel.exists({ UserID: normalizedUserId });
    if (exists) {
      throw new AppError(
        409,
        "UserID already exists. Please choose a unique UserID.",
        { field: "UserID" }
      );
    }

    const encryptedPassword = await PasswordService.hash(Password);
    const now = new Date();

    const created = await CredentialModel.create({
      UserID: normalizedUserId,
      Password: encryptedPassword,
      LastLogin: now,
      Theme: DEFAULT_THEME,
    });

    return {
      user: {
        UserID: created.UserID,
        LastLogin: null,
        Theme: created.Theme || DEFAULT_THEME,
      },
      token: this.issueToken(created.UserID, null),
    };
  }

  /**
   * Verifies an existing user's credentials and updates their LastLogin timestamp.
   */
  async login({ UserID, Password }) {
    const normalizedUserId = UserID.trim();
    const user = await CredentialModel.findOne({ UserID: normalizedUserId });

    if (!user) {
      throw new AppError(401, "Invalid UserID or Password.");
    }

    const isMatch = await PasswordService.verify(Password, user.Password);
    if (!isMatch) {
      throw new AppError(401, "Invalid UserID or Password.");
    }

    const previousLogin = user.LastLogin ?? null;
    user.LastLogin = new Date();
    await user.save();

    return {
      user: {
        UserID: user.UserID,
        LastLogin: previousLogin,
        Theme: user.Theme || DEFAULT_THEME,
      },
      token: this.issueToken(user.UserID, previousLogin),
    };
  }

  async getProfile(userId, sessionLastLogin = null) {
    const user = await CredentialModel.findOne(
      { UserID: userId },
      { _id: 0, UserID: 1, Theme: 1 }
    ).lean();

    if (!user) {
      throw new AppError(401, "User account no longer exists.");
    }

    return {
      UserID: user.UserID,
      LastLogin: sessionLastLogin,
      Theme: user.Theme || DEFAULT_THEME,
    };
  }

  /**
   * Issues a fresh 2-minute session token preserving the previous LastLogin timestamp.
   */
  async extendSession(userId, sessionLastLogin = null) {
    const user = await this.getProfile(userId, sessionLastLogin);
    return {
      user,
      token: this.issueToken(user.UserID, sessionLastLogin),
    };
  }

  /**
   * Updates the authenticated user's UI theme preference in Credentials.
   */
  async updateTheme(userId, theme) {
    if (!ALLOWED_THEMES.includes(theme)) {
      throw new AppError(
        400,
        `Theme must be one of: ${ALLOWED_THEMES.join(", ")}.`,
        { field: "Theme" }
      );
    }

    const updated = await CredentialModel.findOneAndUpdate(
      { UserID: userId },
      { $set: { Theme: theme } },
      { new: true, projection: { _id: 0, UserID: 1, Theme: 1 } }
    ).lean();

    if (!updated) {
      throw new AppError(401, "User account no longer exists.");
    }

    return {
      UserID: updated.UserID,
      Theme: updated.Theme || DEFAULT_THEME,
    };
  }

  /**
   * Verifies UserID and OldPassword, then replaces Password with a hashed NewPassword.
   */
  async resetPassword({ UserID, OldPassword, NewPassword }) {
    const normalizedUserId = UserID.trim();
    const user = await CredentialModel.findOne({ UserID: normalizedUserId });

    if (!user) {
      throw new AppError(401, "Invalid UserID or Old Password.");
    }

    const isMatch = await PasswordService.verify(OldPassword, user.Password);
    if (!isMatch) {
      throw new AppError(401, "Invalid UserID or Old Password.");
    }

    user.Password = await PasswordService.hash(NewPassword);
    await user.save();

    return {
      UserID: user.UserID,
    };
  }
}
