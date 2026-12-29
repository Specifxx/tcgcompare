import { gamePage, missingPage } from "@/lib/asia/render";

export const dynamic = "force-dynamic";
export const GET = (_: Request, { params }: { params: { slug: string } }) => gamePage("ko", params.slug) ?? missingPage("ko");
