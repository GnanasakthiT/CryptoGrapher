import { AuthApiClient } from "./AuthApiClient";

/**
 * API client class communicating with Express USER_NOTES endpoints.
 */
export class UserNoteApiClient {
  constructor(baseUrl = "/api/notes") {
    this.baseUrl = baseUrl;
  }

  async request(path = "", options = {}) {
    const token = AuthApiClient.getStoredToken();
    const { headers, ...restOptions } = options;
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...restOptions,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload.message || "Request failed.");
      error.status = response.status;
      error.details = payload.details || null;
      throw error;
    }

    return payload.data;
  }

  listNotes() {
    return this.request("");
  }

  createNote({ Tag, Notes }) {
    return this.request("", {
      method: "POST",
      body: JSON.stringify({ Tag, Notes }),
    });
  }

  updateNote(slNo, { Tag, Notes }) {
    return this.request(`/${slNo}`, {
      method: "PUT",
      body: JSON.stringify({ Tag, Notes }),
    });
  }

  deleteNote(slNo) {
    return this.request(`/${slNo}`, {
      method: "DELETE",
    });
  }

  decryptNote(slNo) {
    return this.request(`/${slNo}/decrypt`, {
      method: "POST",
    });
  }
}

export const userNoteApi = new UserNoteApiClient();
