import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { UserNoteModel } from "../src/models/UserNoteModel.js";
import { AuthService } from "../src/services/AuthService.js";
import { CryptoService } from "../src/services/CryptoService.js";
import { AppError } from "../src/utils/AppError.js";

const TEST_SECRET = "unit-test-secret-key-at-least-32-chars";

describe("CryptoService", () => {
  const cryptoService = new CryptoService(TEST_SECRET);

  it("encrypts and decrypts plaintext round-trip", () => {
    const plain = "Confidential API payload #42";
    const encrypted = cryptoService.encrypt(plain);

    assert.ok(encrypted.startsWith("v1."));
    assert.notEqual(encrypted, plain);
    assert.ok(encrypted.length <= 500);
    assert.equal(cryptoService.decrypt(encrypted), plain);
  });

  it("produces distinct ciphertexts for identical plaintexts", () => {
    const a = cryptoService.encrypt("same note");
    const b = cryptoService.encrypt("same note");
    assert.notEqual(a, b);
    assert.equal(cryptoService.decrypt(a), "same note");
    assert.equal(cryptoService.decrypt(b), "same note");
  });

  it("handles null and empty strings as null", () => {
    assert.equal(cryptoService.encrypt(null), null);
    assert.equal(cryptoService.encrypt(""), null);
    assert.equal(cryptoService.decrypt(null), null);
  });

  it("rejects plaintext whose encrypted output exceeds 500 chars", () => {
    const oversized = "A".repeat(360);
    assert.throws(
      () => cryptoService.encrypt(oversized),
      (err) => err instanceof AppError && err.statusCode === 400
    );
  });

  it("rejects tampered ciphertext", () => {
    const encrypted = cryptoService.encrypt("secret");
    const parts = encrypted.split(".");
    parts[3] = parts[3].slice(0, -2) + "AA";
    assert.throws(
      () => cryptoService.decrypt(parts.join(".")),
      (err) => err instanceof AppError && err.statusCode === 422
    );
  });
});

describe("UserNoteModel schema validation (DB layer)", () => {
  it("rejects empty or whitespace-only Tag", () => {
    const doc = new UserNoteModel({ SlNo: 1, Tag: "   ", Notes: null });
    const err = doc.validateSync();
    assert.ok(err?.errors?.Tag);
  });

  it("rejects Tag exceeding 80 characters", () => {
    const doc = new UserNoteModel({ SlNo: 1, Tag: "T".repeat(81), Notes: null });
    const err = doc.validateSync();
    assert.ok(err?.errors?.Tag);
  });

  it("rejects Notes exceeding 500 characters", () => {
    const doc = new UserNoteModel({ SlNo: 1, Tag: "valid", Notes: "N".repeat(501) });
    const err = doc.validateSync();
    assert.ok(err?.errors?.Notes);
  });

  it("allows nullable Notes", () => {
    const doc = new UserNoteModel({ SlNo: 1, Tag: "valid-tag", Notes: null });
    const err = doc.validateSync();
    assert.equal(err, undefined);
  });
});

describe("Express API middleware and CRUD routes", () => {
  const cryptoService = new CryptoService(TEST_SECRET);
  const store = [];
  let seq = 0;

  const memoryService = {
    async listNotes() {
      return store.map((n) => ({ ...n }));
    },
    async createNote({ Tag, Notes }) {
      const normalized = Tag.trim();
      if (store.some((n) => n.Tag === normalized)) {
        throw new AppError(409, "Tag already exists. Tag must be unique.", {
          field: "Tag",
        });
      }
      seq += 1;
      const row = {
        SlNo: seq,
        Tag: normalized,
        Notes: cryptoService.encrypt(Notes),
      };
      store.push(row);
      return { ...row };
    },
    async updateNote(slNo, { Tag, Notes }) {
      const idx = store.findIndex((n) => n.SlNo === slNo);
      if (idx === -1) throw new AppError(404, "Note not found.");
      const normalized = Tag.trim();
      if (store.some((n) => n.Tag === normalized && n.SlNo !== slNo)) {
        throw new AppError(409, "Tag already exists. Tag must be unique.", {
          field: "Tag",
        });
      }
      store[idx] = {
        SlNo: slNo,
        Tag: normalized,
        Notes: cryptoService.encrypt(Notes),
      };
      return { ...store[idx] };
    },
    async deleteNote(slNo) {
      const idx = store.findIndex((n) => n.SlNo === slNo);
      if (idx === -1) throw new AppError(404, "Note not found.");
      const [removed] = store.splice(idx, 1);
      return { SlNo: removed.SlNo, Tag: removed.Tag };
    },
    async decryptNote(slNo) {
      const row = store.find((n) => n.SlNo === slNo);
      if (!row) throw new AppError(404, "Note not found.");
      return {
        SlNo: row.SlNo,
        Tag: row.Tag,
        Notes: row.Notes,
        decryptedNotes: cryptoService.decrypt(row.Notes),
      };
    },
  };

  let server;
  let baseUrl;
  let authToken;

  before(async () => {
    const authService = new AuthService(TEST_SECRET);
    authToken = authService.issueToken("test-user");
    const app = createApp({
      cryptoSecret: TEST_SECRET,
      userNoteService: memoryService,
      authService,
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

  it("rejects unauthenticated requests to /api/notes", async () => {
    const res = await fetch(`${baseUrl}/api/notes`);
    assert.equal(res.status, 401);
  });

  it("rejects empty Tag at middleware layer", async () => {
    const res = await fetch(`${baseUrl}/api/notes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ Tag: "   ", Notes: "hello" }),
    });
    assert.equal(res.status, 400);
  });

  it("performs create, duplicate rejection, decrypt, update, and delete", async () => {
    const authHeaders = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    };

    const createRes = await fetch(`${baseUrl}/api/notes`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ Tag: "  prod-key  ", Notes: "secret-value" }),
    });
    assert.equal(createRes.status, 201);
    const createdBody = await createRes.json();
    assert.equal(createdBody.data.SlNo, 1);
    assert.equal(createdBody.data.Tag, "prod-key");
    assert.ok(createdBody.data.Notes.startsWith("v1."));

    const dupRes = await fetch(`${baseUrl}/api/notes`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ Tag: "prod-key", Notes: "other" }),
    });
    assert.equal(dupRes.status, 409);

    const decryptRes = await fetch(`${baseUrl}/api/notes/1/decrypt`, {
      method: "POST",
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(decryptRes.status, 200);
    const decryptBody = await decryptRes.json();
    assert.equal(decryptBody.data.decryptedNotes, "secret-value");

    const updateRes = await fetch(`${baseUrl}/api/notes/1`, {
      method: "PUT",
      headers: authHeaders,
      body: JSON.stringify({ Tag: "prod-key-v2", Notes: "" }),
    });
    assert.equal(updateRes.status, 200);
    const updatedBody = await updateRes.json();
    assert.equal(updatedBody.data.Tag, "prod-key-v2");
    assert.equal(updatedBody.data.Notes, null);

    const delRes = await fetch(`${baseUrl}/api/notes/1`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${authToken}` },
    });
    assert.equal(delRes.status, 200);
  });
});
