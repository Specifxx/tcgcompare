import Link from "@/components/Link";
import { SearchBox } from "@/components/SearchBox";
import { SealedShelf } from "@/components/home/SealedShelf";
import { products, setById, worthFeaturing } from "@/lib/data";
import { rankProducts } from "@/lib/home-demand";
import { heroItem } from "@/lib/sealed-hero";

// A dead end costs the visit (design pass 2026-12-16): the 404 said "search for the card instead" on a sealed-only site and
// offered nothing else. It now names what the site has, keeps the search, and shows the products shoppers open most today
// (the home page's own "most popular" list, the same rules) with the main ways in.
export default function NotFound() {
  const popular = rankProducts(
    products().filter((p) => p.kind === "sealed" && p.sealedType !== "Insert" && worthFeaturing(p.id) && !setById(p.setId)?.upcoming),
  )
    .map(heroItem)
    .filter((i) => Object.keys(i.prices).length > 0)
    .slice(0, 8);
  return (
    <div className="py-12">
      <div className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-3xl font-black">Page not found</h1>
        <p className="mt-2 text-muted">It may have moved, or sold out of every store. Search sealed products instead:</p>
        <div className="mt-6"><SearchBox big /></div>
        <p className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-semibold">
          <Link href="/" className="link">Home</Link>
          <Link href="/sealed" className="link">All sealed</Link>
          <Link href="/tools/deal-finder" className="link">Today&rsquo;s deals</Link>
        </p>
      </div>
      {popular.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-xl font-bold">What shoppers are buying</h2>
          <SealedShelf items={popular} strip />
        </section>
      )}
    </div>
  );
}
