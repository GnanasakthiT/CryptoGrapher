import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { DEFAULT_LMDT, UserNoteModel } from "../src/models/UserNoteModel.js";
import { AuthService } from "../src/services/AuthService.js";
import { OfflineAiAnalyzer } from "../src/services/OfflineAiAnalyzer.js";

const TEST_SECRET = "unit-test-secret-key-at-least-32-chars";

describe("USER_NOTES.LMDT default value", () => {
  it("defaults LMDT to 2026-12-16 00:00:00 UTC", () => {
    const doc = new UserNoteModel({
      SlNo: 1,
      UserID: "alice",
      Tag: "sample",
      Notes: null,
    });
    assert.equal(doc.LMDT.toISOString(), DEFAULT_LMDT.toISOString());
    assert.equal(doc.LMDT.toISOString(), "2026-12-16T00:00:00.000Z");
  });
});

describe("OfflineAiAnalyzer", () => {
  const sampleRecords = [
    {
      SlNo: 1,
      Tag: "api-token",
      decryptedNotes: "secret auth token key https://api.example.com",
      LMDT: "2026-12-20T10:00:00.000Z",
    },
    {
      SlNo: 2,
      Tag: "bank-budget",
      decryptedNotes: "monthly invoice 4821",
      LMDT: "2026-12-18T08:00:00.000Z",
    },
    {
      SlNo: 3,
      Tag: "empty-reminder",
      decryptedNotes: "",
      LMDT: "2026-12-16T00:00:00.000Z",
    },
  ];

  it("builds structured metadata from user records", () => {
    const meta = OfflineAiAnalyzer.buildMetadata(sampleRecords);
    assert.equal(meta.modelVersion, "offline-ai-v1");
    assert.equal(meta.totalRecords, 3);
    assert.equal(meta.nonEmptyNotesCount, 2);
    assert.equal(meta.emptyNotesCount, 1);
    assert.equal(meta.newestTag.tag, "api-token");
    assert.equal(meta.oldestTag.tag, "empty-reminder");
    assert.equal(meta.longestNote.tag, "api-token");
    assert.equal(meta.shortestNote.tag, "bank-budget");
    assert.ok(meta.categories.credentials >= 1);
    assert.ok(meta.categories.finance >= 1);
  });

  it("answers summary, empty, recent, URL, and specific tag questions offline", () => {
    const meta = OfflineAiAnalyzer.buildMetadata(sampleRecords);

    const summary = OfflineAiAnalyzer.answerQuestion(
      "Give me a summary",
      meta,
      sampleRecords
    );
    assert.match(summary.answer, /Total records: 3/);

    const empty = OfflineAiAnalyzer.answerQuestion(
      "Which notes are empty?",
      meta,
      sampleRecords
    );
    assert.match(empty.answer, /empty-reminder/);

    const recent = OfflineAiAnalyzer.answerQuestion(
      "Most recently modified note?",
      meta,
      sampleRecords
    );
    assert.match(recent.answer, /api-token/);

    const urls = OfflineAiAnalyzer.answerQuestion(
      "Any links?",
      meta,
      sampleRecords
    );
    assert.match(urls.answer, /api-token/);

    const lookup = OfflineAiAnalyzer.answerQuestion(
      "What is bank-budget?",
      meta,
      sampleRecords
    );
    assert.match(lookup.answer, /4821/);
  });
});

describe("Express Offline AI API (/api/ai)", () => {
  const sampleRecords = [
    {
      SlNo: 1,
      Tag: "api-key",
      decryptedNotes: "demo-key-xyz",
      LMDT: "2026-12-23T06:00:00.000Z",
    },
  ];
  const sampleMetadata = OfflineAiAnalyzer.buildMetadata(sampleRecords);

  const mockAiService = {
    async getMetadata() {
      return sampleMetadata;
    },
    async ask(_userId, question) {
      return {
        ...OfflineAiAnalyzer.answerQuestion(
          question,
          sampleMetadata,
          sampleRecords
        ),
        metadata: sampleMetadata,
      };
    },
  };

  let server;
  let baseUrl;
  let token;

  before(async () => {
    const authService = new AuthService(TEST_SECRET);
    token = authService.issueToken("alice");
    const app = createApp({
      cryptoSecret: TEST_SECRET,
      authService,
      offlineAiService: mockAiService,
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

  it("requires auth for /api/ai endpoints", async () => {
    const res = await fetch(`${baseUrl}/api/ai/metadata`);
    assert.equal(res.status, 401);
  });

  it("returns metadata and answers questions offline", async () => {
    const metaRes = await fetch(`${baseUrl}/api/ai/metadata`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(metaRes.status, 200);
    const metaBody = await metaRes.json();
    assert.equal(metaBody.data.totalRecords, 1);

    const askRes = await fetch(`${baseUrl}/api/ai/ask`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ question: "What is api-key?" }),
    });
    assert.equal(askRes.status, 200);
    const askBody = await askRes.json();
    assert.match(askBody.data.answer, /demo-key-xyz/);
  });
});
