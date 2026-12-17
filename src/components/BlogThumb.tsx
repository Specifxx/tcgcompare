import { blogPhotoUrls } from "@/content/blog/photos";

/** A post's thumbnail: real TCGplayer product or card photos on a plate (src/content/blog/photos.ts), else its drawn cover. */
export function BlogThumb({ slug, image, className, lazy = false }: { slug: string; image: { src: string; alt: string }; className: string; lazy?: boolean }) {
  const photos = blogPhotoUrls(slug);
  if (photos.length === 0) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image.src} alt={image.alt} width={1200} height={630} loading={lazy ? "lazy" : undefined} decoding={lazy ? "async" : undefined} className={className} />;
  }
  return (
    <div className={`${className.replace(/object-cover|transition-transform|duration-\d+|group-hover:scale-\S+|motion-reduce:\S+/g, "")} flex items-center justify-center gap-2 overflow-hidden p-3`} style={{ background: "rgba(127,127,127,0.12)" }}>
      {photos.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt={i === 0 ? image.alt : `${image.alt} (photo ${i + 1})`} loading={lazy ? "lazy" : undefined} decoding="async" className="h-full min-w-0 flex-1 object-contain" />
      ))}
    </div>
  );
}
