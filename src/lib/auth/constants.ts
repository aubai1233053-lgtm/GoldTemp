/** Name of the httpOnly admin session cookie. */
/* In production the __Host- prefix makes browsers refuse the cookie unless it is Secure, host-only and path=/. */
export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-kj_admin_session" : "kj_admin_session";

/** Admin sessions expire after 7 days. */
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Brute-force protection: failed attempts allowed per window. */
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const MAX_FAILED_PER_EMAIL = 5;
export const MAX_FAILED_PER_IP = 20;
