import { NextResponse } from "next/server";
import { getAiStatus } from "@/lib/ai";

export async function GET() {
  return NextResponse.json(getAiStatus());
}
