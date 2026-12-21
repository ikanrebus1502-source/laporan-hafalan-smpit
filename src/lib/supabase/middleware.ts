import { NextResponse, type NextRequest } from "next/server";

const PARENT_COOKIE_NAME = "aij_parent_session";
const STAFF_COOKIE_NAME = "aij_staff_session";

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Proteksi cepat rute /wali berdasarkan keberadaan cookie sesi orang tua
  // Verifikasi kriptografi HMAC penuh dilakukan di requireParent() pada server
  if (pathname.startsWith("/wali")) {
    const parentCookie = request.cookies.get(PARENT_COOKIE_NAME)?.value;
    if (!parentCookie || !parentCookie.includes(".")) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("tab", "wali");
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next({ request });
  }

  // Proteksi cepat rute /admin & /guru berdasarkan cookie sesi staff (HMAC)
  if (pathname.startsWith("/admin") || pathname.startsWith("/guru")) {
    const staffCookie = request.cookies.get(STAFF_COOKIE_NAME)?.value;
    if (!staffCookie || !staffCookie.includes(".")) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("tab", "staff");
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next({ request });
}
