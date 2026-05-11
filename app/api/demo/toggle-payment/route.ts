import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { fail } = (await req.json()) as { fail?: boolean };
  process.env.DEMO_FORCE_PAYMENT_FAIL = fail ? "true" : "false";
  return NextResponse.json({ ok: true, fail: !!fail });
}

export async function GET() {
  return NextResponse.json({
    fail: process.env.DEMO_FORCE_PAYMENT_FAIL === "true",
  });
}
