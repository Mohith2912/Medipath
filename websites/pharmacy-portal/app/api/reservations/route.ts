import { NextResponse } from "next/server";
import { getReservations, upsertDelivery, upsertPickup } from "../../../src/db/store";

export async function GET() {
  return NextResponse.json(getReservations());
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.kind || (body.kind !== "delivery" && body.kind !== "pickup")) {
      return NextResponse.json({ error: "Invalid reservation type" }, { status: 400 });
    }
    if (body.kind === "delivery") {
      const delivery = upsertDelivery(body.item);
      return NextResponse.json({ success: true, delivery });
    }
    const pickup = upsertPickup(body.item ?? body);
    return NextResponse.json({ success: true, pickup });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid reservation payload" },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    if (body.kind === "delivery") {
      const delivery = upsertDelivery(body.item);
      return NextResponse.json({ success: true, delivery });
    }
    const pickup = upsertPickup(body.item ?? body);
    return NextResponse.json({ success: true, pickup });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid reservation update" },
      { status: 400 },
    );
  }
}
