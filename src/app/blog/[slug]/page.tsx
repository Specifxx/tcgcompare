import { TitleAds } from "@/components/TitleAds";
import { guideLine, pageAds } from "@/lib/card-ads";
import { LOGO_SRC } from "@/lib/logo-src";
import type { Metadata } from "next";
import { shortDate } from "@/lib/format";
import { BlogThumb } from "@/components/BlogThumb";
import { BLOG_PHOTOS, blogOgPhoto, blogPhotoUrls } from "@/content/blog/photos";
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
import { launchGallery } from "@/lib/launch-data";
import { PostBody } from "@/components/blog/PostBody";
import { ShareButton } from "@/components/ShareButton";

export const revalidate = 86400;
// Blog posts are code, not database rows: prerendering them costs nothing.
export const generateStaticParams = () => posts().map((p) => ({ slug: p.slug }));

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = postBySlug(params.slug);
  if (!p) return {};
  // A real product photo first (owner, 2026-12-18), the drawn cover or the site's image only for a post without one.
  const photo = blogOgPhoto(p.slug);
  const image = photo ?? p.image?.src ?? "/opengraph-image.jpg";
  const size = photo ? { width: 1000, height: 1000 } : { width: 1200, height: 630 };
  return { title: p.title, description: p.description, keywords: p.keywords, alternates: { canonical: p.canonical ?? `/blog/${p.slug}` }, openGraph: { type: "article", siteName: SITE.name, url: `/blog/${p.slug}`, title: p.title, description: p.description, publishedTime: p.date, images: [{ url: image, ...size, alt: p.image?.alt ?? p.title }] }, twitter: { card: "summary_large_image", images: [image] } };
}

export default function PostPage({ params }: { params: { slug: string } }) {
  const p = postBySlug(params.slug);
  if (!p) notFound();
  const galleryOut = !!p.gallery && !!launchGallery(p.gallery, "blog");
  return (
    <article className={galleryOut ? "[&>*:not(.launch-wide)]:max-w-3xl" : "mx-auto max-w-3xl"}>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: p.title, description: p.description, datePublished: p.date, dateModified: p.updated ?? p.date, image: blogOgPhoto(p.slug) ?? abs(p.image?.src ?? "/opengraph-image.jpg"), author: { "@type": "Organization", name: SITE.name, url: abs("/about") }, publisher: { "@type": "Organization", name: SITE.name, url: abs("/"), logo: { "@type": "ImageObject", url: abs(LOGO_SRC) } }, mainEntityOfPage: abs(`/blog/${p.slug}`) }} />
      {p.faq && <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: renderPost(f.a) } })) }} />}
      <Breadcrumbs items={[{ name: "Guides", href: "/blog" }, { name: p.title }]} />
      {/* Who stands behind it, in the page (Google's core update guidance asks who made the content; the founders are named on /about). */}
      <p className="text-xs text-muted">
        Published by{" "}
        <Link className="link" href="/about">
          Bill and George
        </Link>
        , {SITE.name} · {p.updated ? `Updated ${shortDate(p.updated)}` : shortDate(p.date)} · Prices from our daily store check (<Link className="link" href="/methodology">how we check</Link>)
      </p>
      <h1 className="page-h1 mt-2">{p.title}</h1>
      <p className="mt-3 text-lg text-muted">{p.description}</p>
      <TitleAds {...pageAds({ line: guideLine(BLOG_PHOTOS[p.slug] ?? []) })} />
      <ShareButton path={`/blog/${p.slug}`} name={p.title} medium="guide" text={`${p.title}, on ${SITE.name}`} className="mt-3" />
      {(p.image || blogPhotoUrls(p.slug).length > 0) && (
        // The post's real product photos (hotlinked), else its drawn cover in public/blog: no optimiser, no function.
        <BlogThumb slug={p.slug} image={p.image ?? { src: "", alt: p.title }} className="guide-photo mt-6 w-full object-cover" />
      )}
      {/* A box that scrolls sideways would hold the story blocks' scroll animations still, so a post with them clips instead. */}
      <PostBody post={p} className={`prose-site mt-6 ${p.html.includes('class="st ') ? "overflow-x-clip" : "overflow-x-auto"}`} />
      <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE} className="my-6" />
      {p.faq && (
        <section className="mt-8">
          <h2 className="sec-h2 mb-3">FAQ</h2>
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
