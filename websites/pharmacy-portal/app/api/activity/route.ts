import { NextResponse } from "next/server";
import { addActivityEvent, getActivity } from "../../../src/db/store";

export async function GET() {
  return NextResponse.json({ activity: getActivity() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.id || typeof body.title !== "string" || typeof body.detail !== "string" || typeof body.occurredAt !== "string") {
      return NextResponse.json({ error: "Invalid activity payload" }, { status: 400 });
    }
    const event = addActivityEvent(body);
    return NextResponse.json({ success: true, event });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid activity payload" },
      { status: 400 },
    );
  }
}
