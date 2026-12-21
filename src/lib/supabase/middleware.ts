import { NextResponse, type NextRequest } from "next/server";

const PARENT_COOKIE_NAME = "aij_parent_session";
const STAFF_COOKIE_NAME = "aij_staff_session";

async function getEdgeSecret(prefix: "aij-staff" | "aij-parent"): Promise<string | null> {
  const explicit =
    prefix === "aij-staff"
      ? process.env.SESSION_SECRET || process.env.PARENT_SESSION_SECRET
      : process.env.PARENT_SESSION_SECRET;
  if (explicit && explicit.length >= 16) return explicit;

  if (process.env.GAS_WEBAPP_URL) {
    const buf = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(`${prefix}:${process.env.GAS_WEBAPP_URL}`)
    );
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  if (process.env.NODE_ENV !== "production") {
    return "dev-local-preview-secret-smpit-amal-insani-jepara";
  }
  return null;
}

function base64UrlToUint8Array(str: string): Uint8Array {
  const pad = "=".repeat((4 - (str.length % 4)) % 4);
  const b64 = (str + pad).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function verifyEdgeToken<T extends { exp?: number }>(
  token: string | undefined,
  prefix: "aij-staff" | "aij-parent"
): Promise<T | null> {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const secret = await getEdgeSecret(prefix);
  if (!secret) return null;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sigBuf = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(encoded)
    );
    const expectedSig = uint8ArrayToBase64Url(new Uint8Array(sigBuf));
    if (sig !== expectedSig) return null;

    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlToUint8Array(encoded))
    ) as T;

    if (
      typeof payload.exp !== "number" ||
      payload.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function applySecurityHeaders(res: NextResponse, isPrivate: boolean): NextResponse {
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "no-referrer");
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  if (isPrivate) {
    res.headers.set(
      "Cache-Control",
      "private, no-store, no-cache, must-revalidate, max-age=0"
    );
    res.headers.set("Pragma", "no-cache");
  }
  return res;
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isPrivateRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/guru") ||
    pathname.startsWith("/wali") ||
    pathname.startsWith("/api/");

  // 1. Proteksi ketat Portal Orang Tua (/wali/*) dengan verifikasi kriptografi HMAC di Edge
  if (pathname.startsWith("/wali")) {
    const parentToken = request.cookies.get(PARENT_COOKIE_NAME)?.value;
    const payload = await verifyEdgeToken<{
      studentId?: string;
      nis?: string;
      exp?: number;
    }>(parentToken, "aij-parent");

    if (!payload?.studentId || !payload?.nis) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("tab", "wali");
      const redirectRes = NextResponse.redirect(loginUrl);
      redirectRes.cookies.delete(PARENT_COOKIE_NAME);
      return applySecurityHeaders(redirectRes, true);
    }
    return applySecurityHeaders(NextResponse.next({ request }), true);
  }

  // 2. Proteksi ketat Portal Admin (/admin/*) & Guru (/guru/*) + Cek Role di Edge
  if (pathname.startsWith("/admin") || pathname.startsWith("/guru")) {
    const staffToken = request.cookies.get(STAFF_COOKIE_NAME)?.value;
    const payload = await verifyEdgeToken<{
      userId?: string;
      role?: "admin" | "teacher";
      exp?: number;
    }>(staffToken, "aij-staff");

    if (!payload?.userId || !payload?.role) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("tab", "staff");
      const redirectRes = NextResponse.redirect(loginUrl);
      redirectRes.cookies.delete(STAFF_COOKIE_NAME);
      return applySecurityHeaders(redirectRes, true);
    }

    // Isolasi peran ketat di Edge: Guru tidak boleh buka /admin, Admin diarahkan sesuai peran
    if (pathname.startsWith("/admin") && payload.role !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = "/guru";
      return applySecurityHeaders(NextResponse.redirect(url), true);
    }
    if (pathname.startsWith("/guru") && payload.role !== "teacher") {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      return applySecurityHeaders(NextResponse.redirect(url), true);
    }

    return applySecurityHeaders(NextResponse.next({ request }), true);
  }

  return applySecurityHeaders(NextResponse.next({ request }), isPrivateRoute);
}
