import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { CredentialModel } from "../src/models/CredentialModel.js";
import { AuthService } from "../src/services/AuthService.js";
import { PasswordService } from "../src/services/PasswordService.js";
import { AppError } from "../src/utils/AppError.js";

const TEST_SECRET = "unit-test-secret-key-at-least-32-chars";

describe("PasswordService", () => {
  it("hashes password with salt and verifies matching vs non-matching passwords", async () => {
    const hashA = await PasswordService.hash("MySecret#123");
    const hashB = await PasswordService.hash("MySecret#123");

    assert.ok(hashA.startsWith("scrypt$"));
    assert.notEqual(hashA, "MySecret#123");
    assert.notEqual(hashA, hashB);

    assert.equal(await PasswordService.verify("MySecret#123", hashA), true);
    assert.equal(await PasswordService.verify("WrongPassword", hashA), false);
  });
});

describe("CredentialModel schema validation (DB layer)", () => {
  it("rejects empty or whitespace-only UserID", () => {
    const doc = new CredentialModel({
      UserID: "   ",
      Password: "scrypt$salt$hash",
      LastLogin: new Date(),
    });
    const err = doc.validateSync();
    assert.ok(err?.errors?.UserID);
  });

  it("rejects UserID exceeding 80 characters", () => {
    const doc = new CredentialModel({
      UserID: "U".repeat(81),
      Password: "scrypt$salt$hash",
      LastLogin: new Date(),
    });
    const err = doc.validateSync();
    assert.ok(err?.errors?.UserID);
  });

  it("accepts valid Credentials document", () => {
    const doc = new CredentialModel({
      UserID: "alice_01",
      Password: "scrypt$salt$hash",
      LastLogin: new Date(),
    });
    const err = doc.validateSync();
    assert.equal(err, undefined);
  });
  it("defaults Theme to light and rejects invalid Theme", () => {
    const validDoc = new CredentialModel({
      UserID: "alice_01",
      Password: "scrypt$salt$hash",
      LastLogin: new Date(),
    });
    assert.equal(validDoc.Theme, "light");
    assert.equal(validDoc.validateSync(), undefined);

    const invalidDoc = new CredentialModel({
      UserID: "alice_01",
      Password: "scrypt$salt$hash",
      LastLogin: new Date(),
      Theme: "neon",
    });
    assert.ok(invalidDoc.validateSync()?.errors?.Theme);
  });
});

describe("Express Auth API (/api/auth)", () => {
  const tokenService = new AuthService(TEST_SECRET);
  const users = new Map();

  const memoryAuthService = {
    verifyToken: (token) => tokenService.verifyToken(token),
    async register({ UserID, Password }) {
      const normalized = UserID.trim();
      if (users.has(normalized)) {
        throw new AppError(
          409,
          "UserID already exists. Please choose a unique UserID.",
          { field: "UserID" }
        );
      }
      const hashed = await PasswordService.hash(Password);
      const record = {
        UserID: normalized,
        Password: hashed,
        LastLogin: new Date(),
        Theme: "light",
      };
      users.set(normalized, record);
      return {
        user: { UserID: record.UserID, LastLogin: null, Theme: record.Theme },
        token: tokenService.issueToken(record.UserID, null),
      };
    },
    async login({ UserID, Password }) {
      const normalized = UserID.trim();
      const record = users.get(normalized);
      if (!record) {
        throw new AppError(401, "Invalid UserID or Password.");
      }
      const ok = await PasswordService.verify(Password, record.Password);
      if (!ok) {
        throw new AppError(401, "Invalid UserID or Password.");
      }
      const previousLogin = record.LastLogin ?? null;
      record.LastLogin = new Date();
      return {
        user: {
          UserID: record.UserID,
          LastLogin: previousLogin,
          Theme: record.Theme,
        },
        token: tokenService.issueToken(record.UserID, previousLogin),
      };
    },
    async getProfile(userId, sessionLastLogin = null) {
      const record = users.get(userId);
      if (!record) {
        throw new AppError(401, "User account no longer exists.");
      }
      return {
        UserID: record.UserID,
        LastLogin: sessionLastLogin,
        Theme: record.Theme,
      };
    },
    async updateTheme(userId, theme) {
      const record = users.get(userId);
      if (!record) {
        throw new AppError(401, "User account no longer exists.");
      }
      record.Theme = theme;
      return { UserID: record.UserID, Theme: record.Theme };
    },
    async extendSession(userId, sessionLastLogin = null) {
      const record = users.get(userId);
      if (!record) {
        throw new AppError(401, "User account no longer exists.");
      }
      return {
        user: {
          UserID: record.UserID,
          LastLogin: sessionLastLogin,
          Theme: record.Theme,
        },
        token: tokenService.issueToken(record.UserID, sessionLastLogin),
      };
    },
    async resetPassword({ UserID, OldPassword, NewPassword }) {
      const normalized = UserID.trim();
      const record = users.get(normalized);
      if (!record) {
        throw new AppError(401, "Invalid UserID or Old Password.");
      }
      const ok = await PasswordService.verify(OldPassword, record.Password);
      if (!ok) {
        throw new AppError(401, "Invalid UserID or Old Password.");
      }
      record.Password = await PasswordService.hash(NewPassword);
      return { UserID: record.UserID };
    },
  };

  let server;
  let baseUrl;

  before(async () => {
    const app = createApp({
      cryptoSecret: TEST_SECRET,
      authService: memoryAuthService,
    });
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("rejects empty UserID and short Password at middleware layer", async () => {
    const emptyUserRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ UserID: "   ", Password: "password123" }),
    });
    assert.equal(emptyUserRes.status, 400);

    const shortPwRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ UserID: "alice", Password: "123" }),
    });
    assert.equal(shortPwRes.status, 400);
  });

  it("registers new user, enforces unique UserID, verifies login, and checks /me", async () => {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ UserID: "  alice  ", Password: "password123" }),
    });
    assert.equal(regRes.status, 201);
    const regBody = await regRes.json();
    assert.equal(regBody.data.user.UserID, "alice");
    assert.equal(regBody.data.user.LastLogin, null);
    assert.ok(regBody.data.token);

    const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ UserID: "alice", Password: "anotherPassword" }),
    });
    assert.equal(dupRes.status, 409);

    const badLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ UserID: "alice", Password: "wrongPassword" }),
    });
    assert.equal(badLoginRes.status, 401);

    await new Promise((r) => setTimeout(r, 15));

    const firstLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ UserID: "alice", Password: "password123" }),
    });
    assert.equal(firstLoginRes.status, 200);
    const firstLoginBody = await firstLoginRes.json();
    assert.equal(firstLoginBody.data.user.UserID, "alice");
    assert.ok(firstLoginBody.data.user.LastLogin);
    assert.ok(firstLoginBody.data.token);

    await new Promise((r) => setTimeout(r, 15));

    const secondLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ UserID: "alice", Password: "password123" }),
    });
    assert.equal(secondLoginRes.status, 200);
    const secondLoginBody = await secondLoginRes.json();
    assert.ok(
      new Date(secondLoginBody.data.user.LastLogin).getTime() >
        new Date(firstLoginBody.data.user.LastLogin).getTime()
    );

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${secondLoginBody.data.token}` },
    });
    assert.equal(meRes.status, 200);
    const meBody = await meRes.json();
    assert.equal(meBody.data.UserID, "alice");
    assert.equal(meBody.data.Theme, "light");
    assert.equal(
      new Date(meBody.data.LastLogin).toISOString(),
      new Date(secondLoginBody.data.user.LastLogin).toISOString()
    );

    const invalidThemeRes = await fetch(`${baseUrl}/api/auth/theme`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${secondLoginBody.data.token}`,
      },
      body: JSON.stringify({ Theme: "rainbow" }),
    });
    assert.equal(invalidThemeRes.status, 400);

    const updateThemeRes = await fetch(`${baseUrl}/api/auth/theme`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${secondLoginBody.data.token}`,
      },
      body: JSON.stringify({ Theme: "mixed" }),
    });
    assert.equal(updateThemeRes.status, 200);
    const updateThemeBody = await updateThemeRes.json();
    assert.equal(updateThemeBody.data.Theme, "mixed");

    const meAfterTheme = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${secondLoginBody.data.token}` },
    });
    const meAfterThemeBody = await meAfterTheme.json();
    assert.equal(meAfterThemeBody.data.Theme, "mixed");

    const beforeExtendExp = tokenService.verifyToken(
      secondLoginBody.data.token
    ).exp;
    await new Promise((r) => setTimeout(r, 15));

    const extendRes = await fetch(`${baseUrl}/api/auth/extend`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secondLoginBody.data.token}` },
    });
    assert.equal(extendRes.status, 200);
    const extendBody = await extendRes.json();
    assert.equal(extendBody.data.user.UserID, "alice");
    assert.equal(
      new Date(extendBody.data.user.LastLogin).toISOString(),
      new Date(secondLoginBody.data.user.LastLogin).toISOString()
    );
    const afterExtendExp = tokenService.verifyToken(extendBody.data.token).exp;
    assert.ok(afterExtendExp > beforeExtendExp);

    const badResetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        UserID: "alice",
        OldPassword: "wrongPassword",
        NewPassword: "newPassword123",
      }),
    });
    assert.equal(badResetRes.status, 401);

    const sameResetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        UserID: "alice",
        OldPassword: "password123",
        NewPassword: "password123",
      }),
    });
    assert.equal(sameResetRes.status, 400);

    const goodResetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        UserID: "alice",
        OldPassword: "password123",
        NewPassword: "newPassword123",
      }),
    });
    assert.equal(goodResetRes.status, 200);

    const oldPwLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ UserID: "alice", Password: "password123" }),
    });
    assert.equal(oldPwLoginRes.status, 401);

    const newPwLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ UserID: "alice", Password: "newPassword123" }),
    });
    assert.equal(newPwLoginRes.status, 200);
  });
});
