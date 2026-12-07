import { NextResponse } from "next/server";
import { getOrders, upsertOrder } from "../../../src/db/store";

export async function GET() {
  return NextResponse.json({ orders: getOrders() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const order = upsertOrder(body);
    return NextResponse.json({ success: true, order });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid order payload" },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const order = upsertOrder(body);
    return NextResponse.json({ success: true, order });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid order update" },
      { status: 400 },
    );
  }
}
