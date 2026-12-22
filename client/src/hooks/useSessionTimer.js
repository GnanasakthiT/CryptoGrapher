import { useEffect, useRef, useState } from "react";

/**
 * Decodes the expiration timestamp (ms) from a signed base64url token payload.
 */
export function getTokenExpiry(token) {
  if (!token || typeof token !== "string") {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }

  try {
    const base64 = parts[0].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    );
    const payload = JSON.parse(window.atob(padded));
    return typeof payload?.exp === "number" ? payload.exp : null;
  } catch {
    return null;
  }
}

/**
 * Formats remaining milliseconds into MM:SS.
 */
export function formatRemainingTime(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

const SESSION_WARNING_MS = 30 * 1000;

/**
 * Tracks remaining session time against expiresAt and triggers onExpire once at zero.
 */
export function useSessionTimer(expiresAt, onExpire) {
  const [remainingMs, setRemainingMs] = useState(0);
  const expiredRef = useRef(false);

  useEffect(() => {
    if (!expiresAt) {
      expiredRef.current = false;
      setRemainingMs(0);
      return undefined;
    }

    expiredRef.current = false;

    const tick = () => {
      const left = Math.max(0, expiresAt - Date.now());
      setRemainingMs(left);
      if (left <= 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpire();
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 1000);
    return () => window.clearInterval(intervalId);
  }, [expiresAt, onExpire]);

  const isExpiringSoon = expiresAt !== null && remainingMs <= SESSION_WARNING_MS;

  return {
    remainingMs,
    formattedTime: formatRemainingTime(remainingMs),
    isExpiringSoon,
    shouldWarn: isExpiringSoon && remainingMs > 0,
  };
}
