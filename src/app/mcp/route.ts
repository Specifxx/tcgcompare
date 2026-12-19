import { handleRpc } from "@/lib/mcp";

// TCG Prices' MCP server for ChatGPT and Claude (lib/mcp.ts): stateless Streamable HTTP, JSON answers only, read-only.
// Nothing is stored and nothing reads a cookie; every call is a short function over the committed data/ files.
export const dynamic = "force-dynamic";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

// No server-to-client stream: the spec lets a server answer GET with 405.
export function GET() {
  return new Response("This is TCG Prices' MCP endpoint. POST JSON-RPC to it (Streamable HTTP, no session).", { status: 405, headers: { ...CORS, Allow: "POST, OPTIONS", "X-Robots-Tag": "noindex" } });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400, headers: CORS });
  }
  const batch = Array.isArray(body);
  const msgs = (batch ? (body as unknown[]) : [body]).slice(0, 20) as Parameters<typeof handleRpc>[0][];
  const out = msgs.map((m) => handleRpc(m)).filter((r): r is NonNullable<typeof r> => r !== null);
  if (!out.length) return new Response(null, { status: 202, headers: CORS });
  return Response.json(batch ? out : out[0], { headers: { ...CORS, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
