import { asiaSitemap } from "@/lib/asia/render";

export const dynamic = "force-dynamic"; // one CDN copy (next.config.js CDN_PAGES)
export const GET = () => new Response(asiaSitemap(), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
