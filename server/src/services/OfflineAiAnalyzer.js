const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "but", "by", "for", "from",
  "has", "have", "he", "her", "his", "how", "i", "in", "is", "it", "its",
  "me", "my", "no", "not", "of", "on", "or", "our", "she", "so", "that",
  "the", "their", "them", "there", "these", "this", "to", "us", "was",
  "we", "were", "what", "when", "where", "which", "who", "why", "will",
  "with", "you", "your", "note", "notes", "tag", "tags", "record", "records",
  "data", "stored", "database", "tell", "show", "give", "find", "list",
  "about", "all", "any", "can", "please", "do", "does", "did", "many",
]);

const CATEGORY_RULES = [
  { name: "credentials", terms: ["password", "pass", "login", "token", "key", "secret", "api", "auth", "ssh", "pin", "otp", "credential"] },
  { name: "security", terms: ["encrypt", "decrypt", "ssl", "cert", "hash", "firewall", "vpn", "backup", "recovery", "2fa", "security"] },
  { name: "finance", terms: ["bank", "card", "upi", "account", "invoice", "salary", "tax", "budget", "payment", "loan", "finance", "wallet"] },
  { name: "code", terms: ["code", "sql", "mongo", "node", "react", "git", "github", "docker", "deploy", "server", "port", "env", "config", "db"] },
  { name: "work", terms: ["meeting", "project", "task", "deadline", "client", "report", "office", "email", "team", "sprint", "work", "jira"] },
  { name: "personal", terms: ["home", "family", "travel", "health", "doctor", "birthday", "phone", "address", "shopping", "personal", "diary"] },
];

const URL_REGEX = /https?:\/\/\S+|www\.\S+/i;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const NUMBER_REGEX = /\d/;

export function tokenize(text) {
  if (!text || typeof text !== "string") return [];
  return text
    .toLowerCase()
    .split(/[^a-z0-9_@.-]+/)
    .map((t) => t.replace(/^[._-]+|[._-]+$/g, ""))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

export function detectCategory(tag, plainText) {
  const combined = `${tag || ""} ${plainText || ""}`.toLowerCase();
  let best = { name: "general", score: 0 };

  for (const rule of CATEGORY_RULES) {
    let score = 0;
    for (const term of rule.terms) {
      if (combined.includes(term)) score += 1;
    }
    if (score > best.score) {
      best = { name: rule.name, score };
    }
  }
  return best.name;
}

function formatDate(value) {
  if (!value) return "unknown";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "unknown" : d.toLocaleString("en-IN");
}

/**
 * Pure offline analyzer that builds per-user metadata from decrypted USER_NOTES records.
 */
export class OfflineAiAnalyzer {
  static buildMetadata(records) {
    const nowIso = new Date().toISOString();
    const safeRecords = Array.isArray(records) ? records : [];
    const categories = {};
    const termFreq = {};
    const tagSummaries = [];

    let nonEmptyNotesCount = 0;
    let emptyNotesCount = 0;
    let totalWords = 0;
    let totalChars = 0;
    let longestNote = null;
    let shortestNote = null;

    for (const rec of safeRecords) {
      const plain = typeof rec.decryptedNotes === "string" ? rec.decryptedNotes : "";
      const hasNotes = plain.length > 0;
      const words = hasNotes ? plain.trim().split(/\s+/).filter(Boolean).length : 0;
      const chars = plain.length;
      const category = detectCategory(rec.Tag, plain);
      const lmdtIso = rec.LMDT ? new Date(rec.LMDT).toISOString() : null;

      if (hasNotes) {
        nonEmptyNotesCount += 1;
        totalWords += words;
        totalChars += chars;
        if (!longestNote || chars > longestNote.charCount) {
          longestNote = { tag: rec.Tag, charCount: chars, wordCount: words };
        }
        if (!shortestNote || chars < shortestNote.charCount) {
          shortestNote = { tag: rec.Tag, charCount: chars, wordCount: words };
        }
      } else {
        emptyNotesCount += 1;
      }

      categories[category] = (categories[category] || 0) + 1;

      const tokens = [...new Set([...tokenize(rec.Tag), ...tokenize(plain)])];
      for (const token of tokens) {
        termFreq[token] = (termFreq[token] || 0) + 1;
      }

      tagSummaries.push({
        tag: rec.Tag,
        hasNotes,
        wordCount: words,
        charCount: chars,
        lmdt: lmdtIso,
        category,
        keywords: tokens.slice(0, 8),
        hasUrls: hasNotes && URL_REGEX.test(plain),
        hasEmails: hasNotes && EMAIL_REGEX.test(plain),
        hasNumbers: hasNotes && NUMBER_REGEX.test(plain),
      });
    }

    const sortedByLmdt = [...tagSummaries].sort((a, b) => {
      const ta = a.lmdt ? new Date(a.lmdt).getTime() : 0;
      const tb = b.lmdt ? new Date(b.lmdt).getTime() : 0;
      return tb - ta;
    });

    const topKeywords = Object.entries(termFreq)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 20)
      .map(([term, count]) => ({ term, count }));

    return {
      modelVersion: "offline-ai-v1",
      updatedAt: nowIso,
      totalRecords: safeRecords.length,
      nonEmptyNotesCount,
      emptyNotesCount,
      totalWords,
      totalChars,
      avgNoteLength:
        nonEmptyNotesCount > 0 ? Math.round(totalChars / nonEmptyNotesCount) : 0,
      categories,
      topKeywords,
      newestTag: sortedByLmdt[0]
        ? { tag: sortedByLmdt[0].tag, lmdt: sortedByLmdt[0].lmdt }
        : null,
      oldestTag:
        sortedByLmdt.length > 0
          ? {
              tag: sortedByLmdt[sortedByLmdt.length - 1].tag,
              lmdt: sortedByLmdt[sortedByLmdt.length - 1].lmdt,
            }
          : null,
      longestNote,
      shortestNote,
      tagSummaries,
    };
  }

  static answerQuestion(question, metadata, records) {
    const qRaw = (question || "").trim();
    const q = qRaw.toLowerCase();
    const summaries = metadata?.tagSummaries || [];
    const total = records.length;

    if (total === 0) {
      return {
        answer:
          "You don't have any notes stored yet. Add some records in the Notes workspace and I'll analyze them automatically!",
        sources: [],
      };
    }

    // 1. Direct exact/partial tag lookup (e.g., "what is my github note" or just "github")
    const exactTagMatches = records.filter(
      (r) => r.Tag.toLowerCase() === q || q.includes(r.Tag.toLowerCase())
    );
    if (
      exactTagMatches.length > 0 &&
      (q.includes("what") ||
        q.includes("show") ||
        q.includes("value") ||
        q.includes("content") ||
        q.includes("read") ||
        q.includes("tell") ||
        q.includes("get") ||
        q.includes("display") ||
        exactTagMatches.some((r) => r.Tag.toLowerCase() === q))
    ) {
      const lines = exactTagMatches.map((r) => {
        const meta = summaries.find((s) => s.tag === r.Tag);
        const body =
          r.decryptedNotes && r.decryptedNotes.length > 0
            ? `"${r.decryptedNotes}"`
            : "(empty / null)";
        return `• ${r.Tag}: ${body} [Category: ${meta?.category || "general"}, Last modified: ${formatDate(r.LMDT)}]`;
      });
      return {
        answer: `Here is what I found for your Tag(s):\n${lines.join("\n")}`,
        sources: exactTagMatches.map((r) => r.Tag),
      };
    }

    // 2. Count questions
    if (/\b(how many|count|total|number of)\b/.test(q)) {
      if (q.includes("empty") || q.includes("null") || q.includes("blank")) {
        return {
          answer: `You have ${metadata.emptyNotesCount} empty note(s) out of ${total} total record(s).`,
          sources: summaries.filter((s) => !s.hasNotes).map((s) => s.tag),
        };
      }
      if (q.includes("word")) {
        return {
          answer: `Across your ${metadata.nonEmptyNotesCount} non-empty note(s), there are ${metadata.totalWords} total word(s) (${metadata.totalChars} characters).`,
          sources: [],
        };
      }
      return {
        answer: `You have ${total} total record(s): ${metadata.nonEmptyNotesCount} with notes and ${metadata.emptyNotesCount} empty.`,
        sources: [],
      };
    }

    // 3. Empty / null notes
    if (q.includes("empty") || q.includes("null") || q.includes("blank")) {
      const empties = summaries.filter((s) => !s.hasNotes);
      if (empties.length === 0) {
        return {
          answer: "All of your records currently contain notes — none are empty!",
          sources: [],
        };
      }
      return {
        answer: `Empty note(s) (${empties.length}): ${empties.map((s) => s.tag).join(", ")}.`,
        sources: empties.map((s) => s.tag),
      };
    }

    // 4. Recent / latest / newest / last modified
    if (
      /\b(recent|latest|newest|last modified|recently|lmdt|updated)\b/.test(q)
    ) {
      const sorted = [...summaries].sort(
        (a, b) => new Date(b.lmdt || 0) - new Date(a.lmdt || 0)
      );
      const top = sorted.slice(0, 5);
      const lines = top.map(
        (s) => `• ${s.tag} — ${formatDate(s.lmdt)} (${s.category})`
      );
      return {
        answer: `Most recently modified record(s):\n${lines.join("\n")}`,
        sources: top.map((s) => s.tag),
      };
    }

    // 5. Oldest record
    if (q.includes("oldest") || q.includes("first modified") || q.includes("earliest")) {
      const oldest = metadata.oldestTag;
      return {
        answer: oldest
          ? `Your oldest modified record is "${oldest.tag}" (Last modified: ${formatDate(oldest.lmdt)}).`
          : "No timestamp metadata is available yet.",
        sources: oldest ? [oldest.tag] : [],
      };
    }

    // 6. Longest / shortest note
    if (q.includes("longest") || q.includes("biggest") || q.includes("largest")) {
      const l = metadata.longestNote;
      return {
        answer: l
          ? `Your longest note is "${l.tag}" with ${l.charCount} characters (${l.wordCount} words).`
          : "You don't have any non-empty notes yet.",
        sources: l ? [l.tag] : [],
      };
    }
    if (q.includes("shortest") || q.includes("smallest")) {
      const s = metadata.shortestNote;
      return {
        answer: s
          ? `Your shortest non-empty note is "${s.tag}" with ${s.charCount} characters (${s.wordCount} words).`
          : "You don't have any non-empty notes yet.",
        sources: s ? [s.tag] : [],
      };
    }

    // 7. Categories / topics
    if (q.includes("categor") || q.includes("topic") || q.includes("group")) {
      const lines = Object.entries(metadata.categories || {})
        .sort((a, b) => b[1] - a[1])
        .map(([cat, count]) => {
          const tags = summaries.filter((s) => s.category === cat).map((s) => s.tag);
          return `• ${cat} (${count}): ${tags.join(", ")}`;
        });
      return {
        answer: `Here is the category breakdown of your notes:\n${lines.join("\n")}`,
        sources: [],
      };
    }

    // 8. URLs / Emails / Numbers detection
    if (q.includes("url") || q.includes("link") || q.includes("website")) {
      const matches = summaries.filter((s) => s.hasUrls);
      return {
        answer:
          matches.length > 0
            ? `Records containing URLs/links (${matches.length}): ${matches.map((s) => s.tag).join(", ")}.`
            : "None of your notes appear to contain URLs or links.",
        sources: matches.map((s) => s.tag),
      };
    }
    if (q.includes("email") || q.includes("mail")) {
      const matches = summaries.filter((s) => s.hasEmails);
      return {
        answer:
          matches.length > 0
            ? `Records containing email addresses (${matches.length}): ${matches.map((s) => s.tag).join(", ")}.`
            : "None of your notes appear to contain email addresses.",
        sources: matches.map((s) => s.tag),
      };
    }

    // 9. List all tags
    if (
      q.includes("list") ||
      q.includes("all tags") ||
      q.includes("show all") ||
      q.includes("what tags")
    ) {
      const tags = records.map((r) => r.Tag);
      return {
        answer: `Your stored Tags (${tags.length}): ${tags.join(", ")}.`,
        sources: tags,
      };
    }

    // 10. Summary / overview / stats
    if (
      q.includes("summary") ||
      q.includes("summarize") ||
      q.includes("overview") ||
      q.includes("stats") ||
      q.includes("analyze") ||
      q.includes("insight")
    ) {
      const catSummary = Object.entries(metadata.categories || {})
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");
      const topKw = (metadata.topKeywords || [])
        .slice(0, 6)
        .map((k) => k.term)
        .join(", ");
      return {
        answer: [
          `Offline AI Summary for your vault:`,
          `• Total records: ${total} (${metadata.nonEmptyNotesCount} with notes, ${metadata.emptyNotesCount} empty)`,
          `• Total words: ${metadata.totalWords} (avg note length: ${metadata.avgNoteLength} chars)`,
          `• Categories: ${catSummary || "none"}`,
          topKw ? `• Top keywords: ${topKw}` : null,
          metadata.newestTag
            ? `• Most recently updated: "${metadata.newestTag.tag}" (${formatDate(metadata.newestTag.lmdt)})`
            : null,
        ]
          .filter(Boolean)
          .join("\n"),
        sources: [],
      };
    }

    // 11. General keyword search across tags & decrypted notes
    const qTokens = tokenize(qRaw);
    const scored = records
      .map((rec) => {
        const tagLower = rec.Tag.toLowerCase();
        const noteLower = (rec.decryptedNotes || "").toLowerCase();
        let score = 0;
        for (const tok of qTokens) {
          if (tagLower.includes(tok)) score += 3;
          if (noteLower.includes(tok)) score += 2;
        }
        return { rec, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score);

    if (scored.length > 0) {
      const top = scored.slice(0, 5);
      const lines = top.map(({ rec }) => {
        const meta = summaries.find((s) => s.tag === rec.Tag);
        const body =
          rec.decryptedNotes && rec.decryptedNotes.length > 0
            ? `"${rec.decryptedNotes}"`
            : "(empty)";
        return `• ${rec.Tag}: ${body} [${meta?.category || "general"}, LMDT: ${formatDate(rec.LMDT)}]`;
      });
      return {
        answer: `I found ${scored.length} matching record(s):\n${lines.join("\n")}`,
        sources: top.map((x) => x.rec.Tag),
      };
    }

    return {
      answer: `I couldn't find records matching "${qRaw}". Try asking for a summary, empty notes, categories, most recently modified record, or a specific Tag name.`,
      sources: [],
    };
  }
}
