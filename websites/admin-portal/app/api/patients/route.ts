import { NextResponse } from "next/server";
import { getPatients, createPatient } from "../../../src/db/db";

export async function GET() {
  return NextResponse.json({ patients: await getPatients() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const missing = ["id", "patient", "lastVisit", "detail", "status", "kind"].filter((key) => typeof body[key] !== "string" || !body[key].trim());
    if (missing.length) return NextResponse.json({ error: `Missing required fields: ${missing.join(", ")}` }, { status: 400 });
    return NextResponse.json({ success: true, patient: await createPatient(body) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid patient" }, { status: 400 });
  }
}
