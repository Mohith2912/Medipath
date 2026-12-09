import { NextResponse } from "next/server";
import { getPayments, createPayment } from "../../../src/db/db";

export async function GET() {
  return NextResponse.json({ payments: await getPayments() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const missing = ["id", "patient", "service", "method", "status", "kind", "date"].filter((key) => typeof body[key] !== "string" || !body[key].trim());
    if (missing.length || !Number.isFinite(body.amount)) {
      return NextResponse.json({ error: "Missing required payment fields" }, { status: 400 });
    }
    return NextResponse.json({ success: true, payment: await createPayment(body) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid payment" }, { status: 400 });
  }
}
