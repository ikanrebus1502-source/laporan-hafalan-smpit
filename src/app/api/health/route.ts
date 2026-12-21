import { NextResponse } from "next/server";

export async function GET() {
  const hasGasUrl = Boolean(process.env.GAS_WEBAPP_URL);
  const hasGasSecret = Boolean(process.env.GAS_API_SECRET);
  const hasSessionSecret = Boolean(
    process.env.SESSION_SECRET ||
      process.env.PARENT_SESSION_SECRET ||
      process.env.GAS_WEBAPP_URL
  );

  let gasReachable = false;
  let gasDetail = "GAS_WEBAPP_URL belum diisi di Environment Variables.";

  if (process.env.GAS_WEBAPP_URL) {
    try {
      const res = await fetch(process.env.GAS_WEBAPP_URL, {
        method: "GET",
        redirect: "follow",
        cache: "no-store",
      });
      const txt = await res.text();
      if (txt.trim().startsWith("{")) {
        gasReachable = true;
        gasDetail = "Terhubung ke Google Apps Script Web App.";
      } else {
        gasDetail =
          "URL Apps Script merespons HTML (bukan JSON). Pastikan Deploy Web App memakai 'Yang memiliki akses: Siapa saja'.";
      }
    } catch (e) {
      gasDetail = e instanceof Error ? e.message : "Gagal menghubungi Apps Script.";
    }
  }

  return NextResponse.json({
    ok: hasGasUrl && hasSessionSecret && gasReachable,
    env: {
      GAS_WEBAPP_URL: hasGasUrl,
      GAS_API_SECRET: hasGasSecret,
      PARENT_SESSION_SECRET: hasSessionSecret,
    },
    gas: {
      reachable: gasReachable,
      detail: gasDetail,
    },
  });
}
