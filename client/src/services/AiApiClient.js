import { AuthApiClient } from "./AuthApiClient";

/**
 * API client class communicating with the offline AI endpoints (/api/ai).
 */
export class AiApiClient {
  constructor(baseUrl = "/api/ai") {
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
      const error = new Error(payload.message || "AI request failed.");
      error.status = response.status;
      error.details = payload.details || null;
      throw error;
    }

    return payload.data;
  }

  getMetadata() {
    return this.request("/metadata", { method: "GET" });
  }

  ask(question) {
    return this.request("/ask", {
      method: "POST",
      body: JSON.stringify({ question }),
    });
  }
}

export const aiApi = new AiApiClient();
