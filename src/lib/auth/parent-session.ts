import crypto from "crypto";
import { cookies } from "next/headers";
import type { ParentSessionPayload } from "@/types";
import { splitCredentialAndSid } from "./staff-session";

export const PARENT_COOKIE_NAME = "aij_parent_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24; // 24 jam (auto-expire aman)

function getSessionSecret(): string {
  const secret = process.env.PARENT_SESSION_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.GAS_WEBAPP_URL) {
    return crypto
      .createHash("sha256")
      .update(`aij-parent:${process.env.GAS_WEBAPP_URL}`)
      .digest("hex");
  }
  if (process.env.NODE_ENV !== "production") {
    return "dev-local-preview-secret-smpit-amal-insani-jepara";
  }
  throw new Error(
    "PARENT_SESSION_SECRET atau GAS_WEBAPP_URL belum dikonfigurasi di Vercel."
  );
}

export function generatePin(): string {
  const num = crypto.randomInt(100000, 999999);
  return String(num);
}

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pin.trim(), salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPin(pin: string, storedHash: string): boolean {
  const { baseHash } = splitCredentialAndSid(storedHash);
  const parts = baseHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(pin.trim(), salt, 32);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function signParentSession(
  studentId: string,
  nis: string,
  sid: string
): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: ParentSessionPayload = {
    studentId,
    nis,
    sid,
    iat: nowSec,
    exp: nowSec + SESSION_DURATION_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyParentToken(token: string): ParentSessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;

    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(encoded)
      .digest("base64url");

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as ParentSessionPayload;

    if (
      !decoded.studentId ||
      !decoded.nis ||
      typeof decoded.exp !== "number" ||
      decoded.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

export async function setParentSessionCookie(
  studentId: string,
  nis: string,
  sid: string
): Promise<void> {
  const token = signParentSession(studentId, nis, sid);
  const cookieStore = await cookies();
  cookieStore.set(PARENT_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function clearParentSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(PARENT_COOKIE_NAME);
}

export async function getParentSession(): Promise<ParentSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PARENT_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyParentToken(token);
}
