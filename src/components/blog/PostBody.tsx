import type { Post } from "@/content/blog/types";
import { LaunchGallery } from "@/components/launch-gallery/LaunchGallery";
import { launchGallery } from "@/lib/launch-data";
import { renderPost } from "@/lib/post-render";

/** Where a post's gallery goes: this comment in its html. */
export const GALLERY_SLOT = "<!--launch-gallery-->";

/** A post's text, with its set's card gallery (post.gallery, lib/launches.ts) between the two halves once enough cards are out. */
export function PostBody({ post, className }: { post: Post; className: string }) {
  const g = post.gallery ? launchGallery(post.gallery, "blog") : null;
  if (!g) return <div className={className} dangerouslySetInnerHTML={{ __html: renderPost(post.html) }} />;
  const [before, after = ""] = post.html.split(GALLERY_SLOT);
  return (
    <>
      <div className={className} dangerouslySetInnerHTML={{ __html: renderPost(before) }} />
      <section id="gallery" className="launch-wide mt-10">
        <h2 className="text-xl font-bold sm:text-2xl">
          {g.launch.name} card gallery: {g.distinct} cards so far
        </h2>
        <p className="mb-5 mt-2 text-muted">Tap a card to see it full screen with its text; special versions of a card have their own picture. We read TCGplayer&apos;s card list every day, so new cards arrive here by themselves.</p>
        <LaunchGallery cards={g.cards} colourLabel={g.launch.colourLabel} swatches={g.launch.swatches} altSuffix={`${g.launch.name} card`} kindLabel="All rarities" givenLabel={g.order} />
      </section>
      <div className={className} dangerouslySetInnerHTML={{ __html: renderPost(after) }} />
    </>
  );
}
