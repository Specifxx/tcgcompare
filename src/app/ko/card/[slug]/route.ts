import { cardPage, missingPage } from "@/lib/asia/render";

export const dynamic = "force-dynamic";
export const GET = (_: Request, { params }: { params: { slug: string } }) => cardPage("ko", params.slug) ?? missingPage("ko");
