import "server-only";

/** Reads a JSON body with a size limit, so huge requests are refused before parsing. */
export async function readJson(request: Request, maxBytes = 20_000): Promise<unknown> {
  const text = await request.text();
  if (text.length > maxBytes) throw new Error("Body too large");
  return JSON.parse(text);
}

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
