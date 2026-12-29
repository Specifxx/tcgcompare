import { gamePage, missingPage } from "@/lib/asia/render";

export const dynamic = "force-dynamic";
export const GET = (_: Request, { params }: { params: { slug: string } }) => gamePage("ja", params.slug) ?? missingPage("ja");
