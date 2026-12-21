import crypto from "crypto";
import { cookies } from "next/headers";

export const STAFF_COOKIE_NAME = "aij_staff_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 12; // 12 jam (auto-expire aman)

export interface StaffSessionPayload {
  userId: string;
  username: string;
  role: "admin" | "teacher";
  exp: number;
}

function getSecret(): string {
  const secret =
    process.env.SESSION_SECRET || process.env.PARENT_SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.GAS_WEBAPP_URL) {
    return crypto
      .createHash("sha256")
      .update(`aij-staff:${process.env.GAS_WEBAPP_URL}`)
      .digest("hex");
  }
  if (process.env.NODE_ENV !== "production") {
    return "dev-local-preview-secret-smpit-amal-insani-jepara";
  }
  throw new Error(
    "PARENT_SESSION_SECRET atau GAS_WEBAPP_URL belum dikonfigurasi di Vercel Environment Variables."
  );
}

function getAesKey(): Buffer {
  return crypto.createHash("sha256").update(`aes:${getSecret()}`).digest();
}

export function hashPassword(password: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getAesKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(password, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `enc:${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function revealPasswordForAdmin(
  storedHash: string | null | undefined
): string | null {
  if (!storedHash) return null;
  if (storedHash.startsWith("plain:")) {
    return storedHash.slice(6);
  }
  if (storedHash.startsWith("enc:")) {
    try {
      const [, ivHex, tagHex, dataHex] = storedHash.split(":");
      if (!ivHex || !tagHex || !dataHex) return null;
      const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        getAesKey(),
        Buffer.from(ivHex, "hex")
      );
      decipher.setAuthTag(Buffer.from(tagHex, "hex"));
      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(dataHex, "hex")),
        decipher.final(),
      ]);
      return decrypted.toString("utf8");
    } catch {
      return null;
    }
  }
  return null;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false;
  if (storedHash.startsWith("plain:") || storedHash.startsWith("enc:")) {
    const revealed = revealPasswordForAdmin(storedHash);
    if (revealed === null) return false;
    const a = Buffer.from(password, "utf8");
    const b = Buffer.from(revealed, "utf8");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function signStaffSession(
  userId: string,
  username: string,
  role: "admin" | "teacher"
): string {
  const payload: StaffSessionPayload = {
    userId,
    username,
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyStaffToken(token: string): StaffSessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;

    const expectedSig = crypto
      .createHmac("sha256", getSecret())
      .update(encoded)
      .digest("base64url");

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as StaffSessionPayload;

    if (
      !decoded.userId ||
      !decoded.username ||
      (decoded.role !== "admin" && decoded.role !== "teacher") ||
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

export async function setStaffSessionCookie(
  userId: string,
  username: string,
  role: "admin" | "teacher"
): Promise<void> {
  const token = signStaffSession(userId, username, role);
  const cookieStore = await cookies();
  cookieStore.set(STAFF_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function clearStaffSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(STAFF_COOKIE_NAME);
  cookieStore.delete("aij_demo_staff");
}

export async function getStaffSession(): Promise<StaffSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STAFF_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyStaffToken(token);
}
