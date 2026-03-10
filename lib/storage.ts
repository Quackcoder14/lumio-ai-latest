/**
 * Safe localStorage wrapper that never throws on SSR.
 * Next.js 15 App Router SSRs even "use client" components on first render.
 * Always use these helpers instead of calling localStorage directly.
 */

export function safeGetItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetItem(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

export function safeRemoveItem(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function safeGetWindowKey(key: string): string {
  if (typeof window === "undefined") return "";
  try {
    return (window as any)[key] || "";
  } catch {
    return "";
  }
}

export function safeSetWindowKey(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    (window as any)[key] = value;
  } catch {
    // ignore
  }
}
