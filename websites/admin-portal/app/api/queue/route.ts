import { NextResponse } from "next/server";
import { getQueue, createQueueToken, updateQueueToken } from "../../../src/db/db";

export async function GET() {
  return NextResponse.json({ queue: await getQueue() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const missing = ["token", "patient", "service", "arrival", "status", "kind"].filter((key) => typeof body[key] !== "string" || !body[key].trim());
    if (missing.length) return NextResponse.json({ error: `Missing required fields: ${missing.join(", ")}` }, { status: 400 });
    return NextResponse.json({ success: true, queueItem: await createQueueToken(body) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid queue item" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { token, status, kind } = await request.json();
    if (!token || !status || !kind) return NextResponse.json({ error: "Missing queue update fields" }, { status: 400 });
    await updateQueueToken(token, status, kind);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid queue update" }, { status: 400 });
  }
}
