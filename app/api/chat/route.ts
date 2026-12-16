import { NextResponse } from "next/server";

// AI assistant endpoint. Not built yet.
export function POST() {
  return NextResponse.json({ error: "The AI assistant is not connected yet." }, { status: 501 });
}
