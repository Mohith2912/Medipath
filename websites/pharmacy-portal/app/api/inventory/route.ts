import { NextResponse } from "next/server";
import { getProducts, upsertProduct } from "../../../src/db/store";

export async function GET() {
  return NextResponse.json({ products: getProducts() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.id || typeof body.name !== "string" || !body.name.trim() || !Array.isArray(body.batches)) {
      return NextResponse.json({ error: "Invalid catalog payload" }, { status: 400 });
    }
    const product = upsertProduct(body);
    return NextResponse.json({ success: true, product });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid catalog payload" },
      { status: 400 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const product = upsertProduct(body);
    return NextResponse.json({ success: true, product });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid catalog update" },
      { status: 400 },
    );
  }
}
