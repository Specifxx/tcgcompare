export interface Post {
  slug: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  updated?: string;
  keywords: string[];
  /** HTML body. Product links use /card/<slug>. */
  html: string;
  /** The set whose card gallery the post carries (lib/launches.ts), drawn where its html says <!--launch-gallery-->. */
  gallery?: string;
  faq?: { q: string; a: string }[];
  /** The post's own thumbnail (public/blog/<slug>.jpg, 1200×630): its link preview and the picture on its card. Absent: the site's share image. */
  image?: { src: string; alt: string };
  /** Absolute URL of the copy that search engines should index, when the guide also lives on a sister site (YGO Compare's guides,
   *  back on ygocompare.com since 2026-12-18). Set: the page's canonical points there and the sitemap leaves the post out. */
  canonical?: string;
}
