import type { Metadata } from "next";
import { shortDate } from "@/lib/format";
import { BlogThumb } from "@/components/BlogThumb";
import { blogPhotoUrls } from "@/content/blog/photos";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { posts } from "@/lib/posts";

export const revalidate = 86400;
export const metadata: Metadata = {
  title: `${SITE.gameShort} guides and price analysis`,
  description: `Guides to buying ${SITE.game} cards: set price guides, most valuable cards, where to buy and pre-order advice.`,
  ...canon("/blog"),
};

export default function Blog() {
  return (
    <div className="max-w-3xl">
      <h1 className="mb-6 font-display text-3xl font-black">{SITE.gameShort} guides</h1>
      <ul className="flex flex-col gap-4">
        {posts().map((p) => (
          <li key={p.slug} className="card-surface p-5">
            {(p.image || blogPhotoUrls(p.slug).length > 0) && (
              <Link href={`/blog/${p.slug}`} className="mb-4 block" tabIndex={-1}>
                <BlogThumb slug={p.slug} image={p.image ?? { src: "", alt: p.title }} className="aspect-[1200/630] w-full rounded-lg object-cover" lazy />
              </Link>
            )}
            <Link href={`/blog/${p.slug}`} className="text-lg font-semibold hover:underline">{p.title}</Link>
            <p className="mt-1 text-sm text-muted">{p.description}</p>
            <p className="mt-2 text-xs text-muted">{p.updated ? `Updated ${shortDate(p.updated)}` : shortDate(p.date)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
