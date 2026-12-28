// The home page's guides row (owner, 2026-12-20: guides are "our biggest lever to get visitors … I see a lot of sites putting it on
// the homepage … very easily accessible"). It replaces the folded "Guides" line at the foot of the page with a row of its own right
// after the two product rows: the four newest guides this site is the home of (a guide whose canonical is a sister site's is left
// out), each with a real product photo (content/blog/photos.ts, the owner's 2026-12-18 rule). A swipe row on phones, four across
// from lg. Plain links, server-drawn.
import Link from "@/components/Link";
import { Row } from "@/components/home/Store";
import { blogPhotoUrls } from "@/content/blog/photos";
import type { Post } from "@/content/blog/types";
import { posts } from "@/lib/posts";

export function homeGuides(list: readonly Post[] = posts(), n = 4): Post[] {
  return list.filter((p) => !p.canonical).slice(0, n);
}

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "short", timeZone: "UTC" });

export function HomeGuides({ title = "Buying guides and price analysis" }: { title?: string }) {
  const list = homeGuides();
  if (list.length < 2) return null;
  return (
    <Row id="guides-row-h" title={title} href="/blog" linkLabel="All guides">
      <ul role="list" data-home-guides="" className="-mx-4 mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
        {list.map((p) => {
          const photo = blogPhotoUrls(p.slug)[0] ?? p.image?.src ?? null;
          return (
            <li key={p.slug} className="flex w-[72%] shrink-0 snap-start sm:w-auto">
              <Link href={`/blog/${p.slug}`} prefetch={false} className="pc-link group flex w-full flex-col">
                <span className="relative block aspect-[16/10] w-full overflow-hidden rounded-xl plate">
                  {photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt={`${p.title}: product photo`} width={480} height={300} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-4 mix-blend-multiply" />
                  )}
                </span>
                <span className="pc-body flex flex-1 flex-col">
                  <span className="text-xs text-muted">
                    <time dateTime={p.updated ?? p.date}>{day(p.updated ?? p.date)}</time>
                  </span>
                  <span className="mt-1 line-clamp-3 font-semibold leading-snug group-hover:text-brand">{p.title}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Row>
  );
}
