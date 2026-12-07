import { NextResponse } from "next/server";
import { addActivityEvent, getActivity } from "../../../src/db/store";

export async function GET() {
  return NextResponse.json({ activity: getActivity() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const event = addActivityEvent(body);
    return NextResponse.json({ success: true, event });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid activity payload" },
      { status: 400 },
    );
  }
}
