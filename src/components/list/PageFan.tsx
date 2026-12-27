import { imageAt } from "@/lib/image";

/** Three of a page's products fanned at the side of its heading, wide windows only (nothing narrower downloads them). Decorative. */
export function PageFan({ srcs }: { srcs: (string | null | undefined)[] }) {
  const art = srcs.filter((s): s is string => Boolean(s)).slice(0, 3);
  if (art.length < 3) return null;
  return (
    <div className="page-fan" aria-hidden="true">
      {art.map((s, i) => (
        <span key={s} style={{ "--i": i - 1 } as React.CSSProperties}>
          <img src={imageAt(s, "400w")!} alt="" aria-hidden="true" width={152} height={152} loading="lazy" decoding="async" />
        </span>
      ))}
    </div>
  );
}
