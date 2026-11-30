import type { Metadata } from "next";
import { shortDate } from "@/lib/format";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { SITE } from "@/site.config";
import { morePosts, postBySlug, posts } from "@/lib/posts";
import { TOOLS } from "@/lib/tool-list";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { AdSlot } from "@/components/AdSlot";
import { abs } from "@/lib/site";
import { renderPost } from "@/lib/post-render";
import { ShareButton } from "@/components/ShareButton";

export const revalidate = 86400;
// Blog posts are code, not database rows: prerendering them costs nothing.
export const generateStaticParams = () => posts().map((p) => ({ slug: p.slug }));

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = postBySlug(params.slug);
  if (!p) return {};
  const image = p.image?.src ?? "/opengraph-image.jpg";
  return { title: p.title, description: p.description, keywords: p.keywords, alternates: { canonical: `/blog/${p.slug}` }, openGraph: { type: "article", siteName: SITE.name, url: `/blog/${p.slug}`, title: p.title, description: p.description, publishedTime: p.date, images: [{ url: image, width: 1200, height: 630, alt: p.image?.alt ?? p.title }] }, twitter: { card: "summary_large_image", images: [image] } };
}

export default function PostPage({ params }: { params: { slug: string } }) {
  const p = postBySlug(params.slug);
  if (!p) notFound();
  return (
    <article className="mx-auto max-w-3xl">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: p.title, description: p.description, datePublished: p.date, dateModified: p.updated ?? p.date, image: abs(p.image?.src ?? "/opengraph-image.jpg"), author: [{ "@type": "Person", name: "Bill", url: abs("/about"), worksFor: { "@type": "Organization", name: SITE.name } }, { "@type": "Person", name: "George", url: abs("/about"), worksFor: { "@type": "Organization", name: SITE.name } }], publisher: { "@type": "Organization", name: SITE.name, url: abs("/"), logo: { "@type": "ImageObject", url: abs("/icon.svg") } }, mainEntityOfPage: abs(`/blog/${p.slug}`) }} />
      {p.faq && <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: renderPost(f.a) } })) }} />}
      <Breadcrumbs items={[{ name: "Guides", href: "/blog" }, { name: p.title }]} />
      {/* Who wrote it and when, in the page (Google's core update guidance asks for a clear byline; the founders are named on /about). */}
      <p className="text-xs text-muted">
        By{" "}
        <Link className="link" href="/about">
          Bill and George
        </Link>
        , {SITE.name} · {p.updated ? `Updated ${shortDate(p.updated)}` : shortDate(p.date)} · Prices from our daily store check (<Link className="link" href="/methodology">how we check</Link>)
      </p>
      <h1 className="mt-2 font-display text-3xl font-black md:text-4xl">{p.title}</h1>
      <p className="mt-3 text-lg text-muted">{p.description}</p>
      <ShareButton path={`/blog/${p.slug}`} name={p.title} medium="guide" text={`${p.title}, on ${SITE.name}`} className="mt-3" />
      {p.image && (
        // The post's own thumbnail, a static file in public/blog: no optimiser, no function.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.image.src} alt={p.image.alt} width={1200} height={630} className="mt-6 aspect-[1200/630] w-full rounded-xl border border-ink-800 object-cover" />
      )}
      <div className="prose-site mt-6 overflow-x-auto" dangerouslySetInnerHTML={{ __html: renderPost(p.html) }} />
      <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE} className="my-6" />
      {p.faq && (
        <section className="mt-8">
          <h2 className="mb-3 text-xl font-bold">FAQ</h2>
          {p.faq.map((f) => (<div key={f.q} className="border-b border-ink-800 py-3"><h3 className="font-medium">{f.q}</h3><p className="mt-1 text-sm text-muted" dangerouslySetInnerHTML={{ __html: renderPost(f.a) }} /></div>))}
        </section>
      )}
      {/* Every article hands the reader on to more reading and a tool, as Rift Compare's do (its "Related tools" row). */}
      <nav className="mt-10 grid gap-6 text-sm sm:grid-cols-2" aria-label="Read next">
        <div>
          <p className="font-semibold">More guides</p>
          <ul className="mt-2 list-disc pl-5">{morePosts(p.slug).map((x) => <li key={x.slug}><Link className="link" href={`/blog/${x.slug}`}>{x.title}</Link></li>)}</ul>
        </div>
        <div>
          <p className="font-semibold">Free price tools</p>
          <ul className="mt-2 list-disc pl-5">{TOOLS.slice(0, 4).map((t) => <li key={t.href}><Link className="link" href={t.href}>{t.name}</Link></li>)}</ul>
        </div>
      </nav>
    </article>
  );
}
