import { NextResponse } from "next/server";

export async function GET() {
  // Jangan pernah membocorkan detail env/internal ke publik
  return NextResponse.json(
    { ok: true, status: "healthy" },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
