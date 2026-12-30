import { TitleAds } from "@/components/TitleAds";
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
    <div>
      <h1 className="page-h1 mb-6">{SITE.gameShort} guides</h1>
      <TitleAds />
      <ul className="guide-grid">
        {posts().map((p) => (
          <li key={p.slug}>
            {(p.image || blogPhotoUrls(p.slug).length > 0) && (
              <Link href={`/blog/${p.slug}`} className="mb-3 block" tabIndex={-1}>
                <BlogThumb slug={p.slug} image={p.image ?? { src: "", alt: p.title }} className="guide-grid-photo" lazy />
              </Link>
            )}
            <Link href={`/blog/${p.slug}`} className="guide-grid-name">{p.title}</Link>
            <p className="mt-1.5 line-clamp-3 text-sm text-muted">{p.description}</p>
            <p className="mt-2 text-xs text-muted">{p.updated ? `Updated ${shortDate(p.updated)}` : shortDate(p.date)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
