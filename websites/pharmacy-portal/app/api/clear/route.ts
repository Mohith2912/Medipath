import { NextResponse } from "next/server";
import { clearAllLiveData } from "../../../src/db/store";

export async function POST() {
  clearAllLiveData();
  return NextResponse.json({ success: true, message: "Live pharmacy workspace cleared." });
}
