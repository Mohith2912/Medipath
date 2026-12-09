import { NextResponse } from "next/server";
import { getAppointments, createAppointment, updateAppointmentStatus } from "../../../src/db/db";

export async function GET() {
  return NextResponse.json({ appointments: await getAppointments() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const required = ["id", "patient", "service", "clinician", "date", "time", "status", "type", "updated"];
    const missing = required.filter((key) => typeof body[key] !== "string" || !body[key].trim());
    if (missing.length) {
      return NextResponse.json({ error: `Missing required fields: ${missing.join(", ")}` }, { status: 400 });
    }
    if (!["pending", "confirmed", "cancelled", "arrived"].includes(body.type)) {
      return NextResponse.json({ error: "Invalid appointment type" }, { status: 400 });
    }
    return NextResponse.json({ success: true, appointment: await createAppointment(body) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid appointment" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, status, type } = await request.json();
    if (!id || !status || !type) {
      return NextResponse.json({ error: "Missing appointment update fields" }, { status: 400 });
    }
    await updateAppointmentStatus(id, status, type);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid appointment update" }, { status: 400 });
  }
}
