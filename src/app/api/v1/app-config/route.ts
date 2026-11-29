import { NextResponse } from "next/server";
import { buildAppConfig, V1_HEADERS } from "@/lib/apiV1";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(buildAppConfig(), { headers: V1_HEADERS });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: V1_HEADERS });
}
