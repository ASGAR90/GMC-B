/** A Figma-exported SVG from /public/hero, tinted with the current text colour. Pass the SVG's own size. */
export function Icon({ name, w = 24, h = w }: { name: string; w?: number; h?: number }) {
  return (
    <span
      aria-hidden
      className="icon"
      style={{ "--src": `url(/hero/icon-${name}.svg)`, width: w, height: h } as React.CSSProperties}
    />
  );
}
