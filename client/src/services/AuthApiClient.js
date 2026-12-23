const TOKEN_STORAGE_KEY = "cg_auth_token";

/**
 * API client class handling user registration, login, session checks, and token storage.
 */
export class AuthApiClient {
  constructor(baseUrl = "/api/auth") {
    this.baseUrl = baseUrl;
  }

  static getStoredToken() {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || "";
  }

  static setStoredToken(token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }

  static clearStoredToken() {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }

  async request(path, options = {}) {
    const { headers, ...restOptions } = options;
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...restOptions,
      headers: {
        "Content-Type": "application/json",
        ...(headers || {}),
      },
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload.message || "Authentication request failed.");
      error.status = response.status;
      error.details = payload.details || null;
      throw error;
    }

    return payload.data;
  }

  register({ UserID, Password }) {
    return this.request("/register", {
      method: "POST",
      body: JSON.stringify({ UserID, Password }),
    });
  }

  login({ UserID, Password }) {
    return this.request("/login", {
      method: "POST",
      body: JSON.stringify({ UserID, Password }),
    });
  }

  me(token = AuthApiClient.getStoredToken()) {
    return this.request("/me", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  updateTheme(Theme, token = AuthApiClient.getStoredToken()) {
    return this.request("/theme", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ Theme }),
    });
  }

  extendSession(token = AuthApiClient.getStoredToken()) {
    return this.request("/extend", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  resetPassword({ UserID, OldPassword, NewPassword }) {
    return this.request("/reset-password", {
      method: "POST",
      body: JSON.stringify({ UserID, OldPassword, NewPassword }),
    });
  }
}

export const authApi = new AuthApiClient();
