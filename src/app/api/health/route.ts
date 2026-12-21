import { SERVICE_ID } from "@/lib/constants";

export async function GET() {
  return Response.json({
    ok: true,
    service: SERVICE_ID,
    timestamp: new Date().toISOString(),
  });
}
