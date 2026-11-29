import { NextRequest } from "next/server";
import { GET as legacyGET, POST as legacyPOST } from "../../../grades/lookup/route";
import { v1Options, withV1 } from "@/lib/apiV1";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return withV1(await legacyGET(req));
}

export async function POST(req: NextRequest) {
  return withV1(await legacyPOST(req));
}

export async function OPTIONS() {
  return v1Options();
}
