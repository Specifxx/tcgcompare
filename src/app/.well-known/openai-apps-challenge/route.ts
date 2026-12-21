import { OPENAI_APPS_CHALLENGE } from "@/lib/openai-apps-challenge";

// OpenAI plugin portal domain verification: the exact token, plain text, nothing else.
export const dynamic = "force-static";

export function GET() {
  const token = OPENAI_APPS_CHALLENGE.trim();
  if (!token) return new Response("Not found", { status: 404 });
  return new Response(token, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
