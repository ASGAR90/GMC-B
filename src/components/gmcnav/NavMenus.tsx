"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

import governorImg from "@/assets/menu/governor.png";
import kingImg from "@/assets/menu/king.png";
import leeImg from "@/assets/menu/lee.png";
import logoImg from "@/assets/menu/gmca-logo.png";
import pangImg from "@/assets/menu/pang.png";
import { gsap, useGSAP } from "@/lib/gsap";

import s from "./NavMenus.module.css";

/*
 * The two header menus (Figma 220:8017, full page 230:9690). Each has a drop-down layout and a full-page layout
 * inside one shared Shell, so margins, the bar and the buttons are the same in both menus.
 *
 * Both layouts are always laid out at their final size and never move. What animates is a clip window over them
 * (--p: 0 = the drop-down's rectangle, 1 = the full page; --o: 0 = rolled up, 1 = open) plus opacity and transform,
 * so expanding costs no layout work. Units: --uc is one Figma px of the drop-down, --uf one of the full page.
 *
 * shortcut: no mobile design, so on phones the panels are simply scaled down; revisit with mobile frames.
 */

const u = (n: number) => `calc(var(--u) * ${n})`;
const at = (x: number, y: number, w?: number, h?: number): React.CSSProperties => ({
  position: "absolute",
  left: u(x),
  top: u(y),
  width: w === undefined ? undefined : u(w),
  height: h === undefined ? undefined : u(h),
});
const type = (size: number, lh: number): React.CSSProperties => ({ fontSize: u(size), lineHeight: u(lh) });

type Pair = [number, number]; // [drop-down, full page]

// The shared grid, in Figma px. Drop-down: card 9 in from the shell, content 25 in from the card.
// Full page (Figma 230:9690): card 16 in from the window, content 73 in, buttons 24 from the right.
// The bar is one component everywhere: tabs start on the content margin, their underline sits on the bar's divider,
// and the buttons are centred in the bar's height.
const BAR: Pair = [60, 93];
const PAD = 25;
const BTN: Pair = [32, 44];
// Shape rule (the calm version's): panels and cards are square; controls have 8px corners (NavMenus.module.css).
const CONTROL =
  "transition duration-200 ease-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#82303c]";

// One type scale for both menus, in Figma px. Sizes stay the same on the full page except the title, which steps up once;
// cards, buttons and icons are never enlarged there. The full page gains room, not magnification.
const PAPER = "#fbfbfb";
const INK = "rgb(79 72 57 / 0.85)";
const RULE = "rgb(79 72 57 / 0.16)";
const TITLE = s.title; // names, link titles
const titleType = (full: boolean) => type(full ? 22 : 20, 24);
const headingType = type(19, 24);
const bodyType = (full: boolean): React.CSSProperties => ({ ...(full ? type(15, 21) : type(16, 22)), color: INK }); // descriptions
const META: React.CSSProperties = { ...type(14, 18), color: INK }; // roles

type Render = (full: boolean) => React.ReactNode;
const maskIcon = (src: string, size: number) => (
  <span aria-hidden className="icon" style={{ "--src": `url(/menu/${src}.svg)`, width: u(size), height: u(size) } as React.CSSProperties} />
);

/** The bar of one layout: tabs on the content margin, then search (optional), expand / collapse, close. */
function Bar({
  full,
  cardW,
  labels,
  active,
  onTab,
  search,
  onToggle,
  onClose,
}: {
  full: boolean;
  cardW: number;
  labels: string[];
  active: number;
  onTab: (i: number) => void;
  search?: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  const i = full ? 1 : 0;
  const btn = BTN[i];
  const y = (BAR[i] - btn) / 2;
  const closeX = full ? 1820 : cardW - PAD - btn;
  const toggleX = closeX - (full ? 14 : 10) - btn;
  const searchW = full ? 341 : 278;
  const tip = full ? "Back to drop-down" : "View on full page";

  return (
    <>
      <div style={{ ...at(0, BAR[i] - 1, full ? 1888 : cardW), height: 1, background: RULE }} />
      {/* shortcut: only the first tab of each menu is designed, so switching tabs moves the underline but not the content. */}
      <div
        data-m
        role="tablist"
        className="flex"
        style={{ ...at(full ? 73 : PAD, 0), gap: u(28), ...type(14.5, 20) }}
      >
        {labels.map((label, n) => (
          <button
            key={label}
            role="tab"
            aria-selected={n === active}
            onClick={() => onTab(n)}
            className={`relative flex items-center whitespace-nowrap transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-[-4px] ${s.tab}`}
            style={{ height: u(BAR[i]) }}
          >
            {label}
            <span
              aria-hidden
              className={`absolute inset-x-0 bottom-0 h-0.5 origin-left transition-transform duration-500 ease-out ${n === active ? "" : "scale-x-0"}`}
              style={{ background: "#82303c" }}
            />
          </button>
        ))}
      </div>

      {search && (
        <label
          data-m
          className={`flex items-center ${s.search}`}
          style={{
            ...at(toggleX - 14 - searchW, y, searchW, btn),
            padding: `0 ${u(10)} 0 ${u(full ? 14 : 12)}`,
            gap: u(6),
            fontSize: u(15),
          }}
        >
          <span className="grid shrink-0">{maskIcon("search", 20)}</span>
          <span className="sr-only">Search</span>
          <input type="search" placeholder="Search" className="min-w-0 flex-1 bg-transparent outline-none" />
        </label>
      )}
      <div data-m style={at(toggleX, y, btn, btn)}>
        <button
          type="button"
          data-toggle
          aria-label={tip}
          onClick={onToggle}
          className={`group relative grid size-full place-items-center ${s.quiet} ${CONTROL}`}
        >
          {maskIcon(full ? "minimize" : "maximize", full ? 16 : 14)}
          <span
            role="tooltip"
            className="pointer-events-none absolute top-full right-0 mt-2 translate-y-1 bg-[#111] px-2.5 py-1.5 font-sans text-[11px] leading-none font-medium whitespace-nowrap text-white opacity-0 transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
          >
            {tip}
          </span>
        </button>
      </div>
      <div data-m style={at(closeX, y, btn, btn)}>
        <button
          type="button"
          aria-label="Close menu"
          onClick={onClose}
          className={`grid size-full place-items-center ${s.solid} ${CONTROL}`}
        >
          {maskIcon("close", full ? 24 : 18)}
        </button>
      </div>
    </>
  );
}

function Shell({
  id,
  label,
  open,
  onClose,
  full,
  onFull,
  w,
  h,
  cardH,
  fullH,
  fullCardH = 846,
  center,
  labels,
  search,
  children,
  below,
}: {
  id: string;
  label: string;
  open: boolean;
  onClose: () => void;
  /** Full-page layout on or off: one setting shared by both menus, kept until the visitor switches it back. */
  full: boolean;
  onFull: (full: boolean) => void;
  /** Drop-down size, and the height of its inner card. */
  w: number;
  h: number;
  cardH: number;
  /** Height of the full-page sheet and of its card. */
  fullH: number;
  fullCardH?: number;
  /** Drop-down centred in the window; otherwise it hangs 12px inside the hero frame's left edge. */
  center?: boolean;
  /** Tab labels. */
  labels: string[];
  search?: boolean;
  /** Content inside the card, and (optionally) under it, for each layout. */
  children: Render;
  below?: Render;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState(0);
  const cardW = w - 18;
  const q = (sel: string) => wrap.current!.querySelectorAll(sel);

  // Open: the window unrolls from the header and the parts follow. Close: it rolls back up.
  useGSAP(
    () => {
      const el = wrap.current!;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!open) {
        gsap
          .timeline({ defaults: { duration: reduced ? 0 : 0.4, ease: "power3.inOut" } })
          .to(q("[data-shadow]"), { opacity: 0, duration: reduced ? 0 : 0.2 }, 0)
          .to(clip.current, { "--o": 0 }, 0)
          .to(el, { y: -10 }, 0)
          .set(el, { autoAlpha: 0 });
        return;
      }
      gsap.killTweensOf([el, clip.current, ...q("[data-layer], [data-m], [data-shadow]")]);
      // Opens in whichever layout the shared setting says.
      const [on, off] = full ? ["f", "c"] : ["c", "f"];
      gsap.set(clip.current, { "--p": full ? 1 : 0, "--o": 0 });
      gsap.set(q(`[data-layer="${on}"]`), { autoAlpha: 1 });
      gsap.set(q(`[data-layer="${off}"]`), { autoAlpha: 0 });
      gsap.set(q("[data-shadow]"), { opacity: 0 });
      gsap
        .timeline({ defaults: { duration: reduced ? 0 : undefined } })
        .set(el, { autoAlpha: 1 })
        .fromTo(clip.current, { "--o": 0 }, { "--o": 1, duration: 0.7, ease: "expo.out" }, 0)
        .fromTo(el, { y: -12 }, { y: 0, duration: 0.7, ease: "expo.out" }, 0)
        .to(q(`[data-shadow="${on}"]`), { opacity: 1, duration: 0.5, ease: "power2.out" }, 0.15)
        .call(() => el.focus({ preventScroll: true }), undefined, 0.05) // focus moves in once the panel is visible
        .fromTo(
          q(`[data-layer="${on}"] [data-m]`),
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, stagger: 0.03, duration: 0.55, ease: "power3.out" },
          0.1,
        );
    },
    { dependencies: [open] },
  );

  // Expand / collapse: the old layout fades, the window glides to the new rectangle, the new layout rises in.
  const first = useRef(true);
  useGSAP(
    () => {
      if (first.current) {
        first.current = false;
        return;
      }
      if (!open) return; // the other menu switched it: this one picks the setting up when it next opens
      const el = wrap.current!;
      const [from, to] = full ? ["c", "f"] : ["f", "c"];
      const hadFocus = el.contains(document.activeElement);
      const tl = gsap
        .timeline()
        .to(q(`[data-layer="${from}"]`), { autoAlpha: 0, duration: 0.2, ease: "power1.out", overwrite: true }, 0)
        .to(clip.current, { "--p": full ? 1 : 0, duration: 0.7, ease: "power4.inOut", overwrite: "auto" }, 0)
        .to(q(`[data-shadow="${from}"]`), { opacity: 0, duration: 0.25, overwrite: true }, 0)
        .to(q(`[data-shadow="${to}"]`), { opacity: 1, duration: 0.4, overwrite: true }, 0.45)
        .to(q(`[data-layer="${to}"]`), { autoAlpha: 1, duration: 0.25, ease: "power1.out", overwrite: true }, 0.3)
        .fromTo(
          q(`[data-layer="${to}"] [data-m]`),
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.5, ease: "power3.out", stagger: { amount: 0.16 }, overwrite: true },
          0.3,
        )
        // Keyboard focus follows to the same button in the new layout, once it is visible.
        .call(() => hadFocus && el.querySelector<HTMLElement>(`[data-layer="${to}"] [data-toggle]`)?.focus({ preventScroll: true }));
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) tl.progress(1);
    },
    { dependencies: [full] },
  );

  // The drop-down's rectangle inside the shell, and the clip window that slides between it and the full sheet.
  const left = center ? `((100vw - var(--uc) * ${w}) / 2)` : "(var(--uc) * 28)";
  const H = "(100svh - var(--nav-h))";
  const visible = `(var(--uc) * ${h} * (1 - var(--p)) + var(--uf) * ${fullH} * var(--p))`;
  const bottom = `((${H} - var(--uc) * ${h + 10}) * (1 - var(--p)) + (${H} - var(--uf) * ${fullH}) * var(--p))`;
  const bar = (isFull: boolean) => (
    <Bar
      full={isFull}
      cardW={cardW}
      labels={labels}
      active={tab}
      onTab={setTab}
      search={search}
      onToggle={() => onFull(!isFull)}
      onClose={onClose}
    />
  );

  return (
    <div
      ref={wrap}
      id={id}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      className="pointer-events-none invisible fixed inset-x-0 z-50 font-sans text-left outline-none"
      style={
        {
          top: "var(--nav-h)",
          height: `calc(${H})`,
          // Drop-down: its Figma share of a 1920-wide window, never running off the bottom. Full page: fills the width.
          "--uc": `min(1px, calc(100vw / 1920), calc((100svh - var(--nav-h) - 24px) / ${h}))`,
          "--uf": `min(calc(100vw / 1920), calc((100svh - var(--nav-h) - 16px) / ${fullH}))`,
        } as React.CSSProperties
      }
    >
      {/* A clip would cut the panel's own shadow off, so each layout's shadow is a separate box that fades. */}
      <div
        data-shadow="c"
        className="absolute opacity-0 shadow-(--drop)"
        style={{
          left: `calc(${left})`,
          top: "calc(var(--uc) * 10)",
          width: `calc(var(--uc) * ${w})`,
          height: `calc(var(--uc) * ${h})`,
        }}
      />
      <div
        data-shadow="f"
        className="absolute inset-x-0 top-0 opacity-0 shadow-(--drop)"
        style={{ height: `calc(var(--uf) * ${fullH})` }}
      />

      <div
        ref={clip}
        className="pointer-events-auto absolute inset-0"
        style={{
          clipPath: `inset(calc(var(--uc) * 10 * (1 - var(--p))) calc((100vw - ${left} - var(--uc) * ${w}) * (1 - var(--p))) calc(${bottom} + ${visible} * (1 - var(--o))) calc(${left} * (1 - var(--p))))`,
        }}
      >
        {/* Full page: a white sheet across the window with the card on it. It lies under the drop-down all the time. */}
        <div className="absolute inset-x-0 top-0" style={{ height: `calc(var(--uf) * ${fullH})`, background: PAPER }} />
        {/* The 1920-wide layout stays centred when the window is too short to use its whole width. */}
        <div className="absolute top-0" style={{ "--u": "var(--uf)", left: "calc((100vw - var(--uf) * 1920) / 2)" } as React.CSSProperties}>
          <div
            className="overflow-clip"
            style={{ ...at(16, 0, 1888, fullCardH), border: `1px solid ${RULE}`, background: PAPER }}
          >
            <div data-layer="f" className="invisible opacity-0">
              {children(true)}
              {bar(true)}
            </div>
          </div>
          {below && (
            <div data-layer="f" className="invisible opacity-0">
              {below(true)}
            </div>
          )}
        </div>

        {/* Drop-down: its own opaque panel on top. */}
        <div
          data-layer="c"
          className="absolute"
          style={
            {
              "--u": "var(--uc)",
              left: `calc(${left})`,
              top: "calc(var(--uc) * 10)",
              width: `calc(var(--uc) * ${w})`,
              height: `calc(var(--uc) * ${h})`,
              background: PAPER,
            } as React.CSSProperties
          }
        >
          <div className="overflow-clip" style={{ ...at(9, 9, cardW, cardH), border: `1px solid ${RULE}`, background: PAPER }}>
            {children(false)}
            {bar(false)}
          </div>
          {below?.(false)}
        </div>
      </div>
    </div>
  );
}

export const ABOUT_TABS = ["Authority", "Leadership", "Office", "Legislation", "Notice & Publications", "Immigration"];

export const PEOPLE = [
  {
    name: "Lee Seow Hiang",
    img: leeImg,
    x: [413, 824] as Pair,
    w: [285, 465] as Pair,
    imgX: [393.85, 819] as Pair,
    gap: 8,
    short: "Aviation, infrastructure and operations.",
    more: "Brings large-scale aviation, infrastructure execution, and operational management expertise to translate the city's master plan into physical reality.",
  },
  {
    name: "Pang Yee Ean",
    img: pangImg,
    x: [746, 1390] as Pair,
    w: [285, 470] as Pair,
    imgX: [741.85, 1385] as Pair,
    gap: 8,
    short: "Capital, infrastructure finance and planning.",
    more: "Brings global capital mobilization, infrastructure financing, and sustainable urban planning experience, including helping structure land and investment models that attract international capital while keeping ultimate land ownership with Bhutan.",
  },
];

/** About GMCA, Authority tab. Each position is [drop-down (Figma 220:7739), full page (Figma 230:9690)]. */
function AboutBody({ full }: { full: boolean }) {
  const i = full ? 1 : 0;
  const p = (x: Pair, y: Pair, w?: Pair, h?: Pair) => at(x[i], y[i], w?.[i], h?.[i]);
  const name = TITLE;
  const nameType = titleType(full);
  const body = bodyType(full);
  const role = { ...META, marginTop: u(2) };
  const rule = RULE;

  return (
    <>
      <p data-m className={s.heading} style={{ ...p([PAD, 73], [108, 118], [340, 340]), ...headingType }}>
        The Gelephu Mindfulness City Authority
      </p>
      <p data-m style={{ ...p([PAD, 73], [166, 176], [337, 567]), ...body }}>
        (GMCA) is chaired by His Majesty King <strong className="font-semibold">Jigme Khesar Namgyel Wangchuck</strong>,
        <br />
        who serves as the highest authority and Chairman of its Board of Directors.
      </p>
      <div data-m style={p([20, 65], [290, 277], [325, 521.5], [325, 521.5])}>
        <Image
          src={kingImg}
          alt="His Majesty King Jigme Khesar Namgyel Wangchuck"
          sizes="(min-width: 1280px) 522px, 28vw"
          className="size-full"
        />
      </div>

      {/* The column rule runs down from the bar's divider. */}
      <div
        style={{ ...p([381, 752], BAR), width: 1, height: u(full ? 846 - BAR[1] : 680 - BAR[0]), background: rule }}
      />
      <div style={{ ...p([381, 752], [333, 415], [670, 1136]), height: 1, background: rule }} />
      <div style={{ ...p([715, 1313], [333, 415]), width: 1, height: u(full ? 431 : 347), background: rule }} />
      {!full && (
        // eslint-disable-next-line @next/next/no-img-element
        <img fetchPriority="low" data-m src="/menu/leaf.svg" alt="" style={at(406, 266, 128, 66.5)} />
      )}

      <div data-m style={p([800.2, 797.5], [88.2, 103.5], [225.6, 295], [225.6, 295])}>
        <Image src={governorImg} alt="Dasho Dr. Lotay Tshering" sizes="(min-width: 1280px) 295px, 16vw" className="size-full" />
      </div>
      <div data-m style={p([413, 1134], [108, 124], [361, 467])}>
        <p className={name} style={nameType}>
          Dasho Dr. Lotay Tshering
        </p>
        <p className="font-bold" style={role}>
          (Governor)
        </p>
        <p style={{ ...body, marginTop: u(8) }}>
          Acts as the primary domestic authority responsible for local execution, compliance, internal operations, and coordination with the
          Royal Government of Bhutan.
        </p>
        {full && (
          <p style={{ ...body, marginTop: u(29) }}>
            Leads domestic implementation inside Bhutan, coordinates with the Royal Government of Bhutan and local stakeholders, manages
            compliance and enforcement, and oversees community programs and training for households affected by projects.
          </p>
        )}
      </div>

      {PEOPLE.map((person) => (
        <div key={person.name}>
          {/* Text sits above the photo in the drop-down and below it on the full page. */}
          <div data-m style={p(person.x, [356, 695], person.w)}>
            <p className={name} style={nameType}>
              {person.name}
            </p>
            <p className="font-bold" style={role}>
              Co-Chief Executive Officer
            </p>
            <p style={{ ...body, marginTop: u(person.gap) }}>{full ? person.more : person.short}</p>
          </div>
          <div data-m style={p(person.imgX, [462, 440], [196.3, 236], [196.3, 236])}>
            <Image src={person.img} alt={person.name} sizes="(min-width: 1280px) 236px, 13vw" className="size-full" />
          </div>
        </div>
      ))}
    </>
  );
}

/** The strip under the About card. */
function AboutStrip({ full }: { full: boolean }) {
  const home = useHome();
  const i = full ? 1 : 0;
  const p = (x: Pair, y: Pair, w: number, h?: number) => at(x[i], y[i], w, h);
  return (
    <>
      <div data-m style={p([23, 39], [706, 860], 65, 66)}>
        <Image src={logoImg} alt="" sizes="65px" className="size-full" style={{ outline: `${u(3)} solid white` }} />
      </div>
      <div data-m style={p([102, 118], [719, 873], 540)}>
        <p className={TITLE} style={type(18, 21)}>
          About GMCA
        </p>
        <p style={{ ...type(14.5, 19), color: INK, marginTop: u(1) }}>The Authority administers the Special Administrative Region</p>
      </div>
      <a
        data-m
        href={`${home}#people`}
        className={`flex items-center justify-center font-medium ${s.solid} ${CONTROL}`}
        // Right edge on the card's content margin, like the close button above it.
        style={{ ...p([1070 - 9 - PAD - 125, 1756], [717, 872], 125, 43), gap: u(8), ...type(14.5, 20) }}
      >
        Learn more
        <span
          aria-hidden
          className="icon"
          style={{ "--src": "url(/menu/chevron-right.svg)", width: u(14), height: u(14) } as React.CSSProperties}
        />
      </a>
    </>
  );
}

type MenuProps = { open: boolean; id: string; onClose: () => void; full: boolean; onFull: (full: boolean) => void };

export function AboutMenu({ open, id, onClose, full, onFull }: MenuProps) {
  return (
    <Shell
      id={id}
      label="About GMCA"
      open={open}
      onClose={onClose}
      full={full}
      onFull={onFull}
      w={1070}
      h={791}
      cardH={680}
      fullH={940}
      labels={ABOUT_TABS}
      below={(full) => <AboutStrip full={full} />}
    >
      {(full) => <AboutBody full={full} />}
    </Shell>
  );
}

/** The menus' places are on the home page, which /calm also shows; from any other page their links go back to it. */
function useHome() {
  const pathname = usePathname();
  return pathname === "/" || pathname.startsWith("/calm") ? "" : "/";
}

// Three columns on the shared left margin; a rule splits the two groups.
const LINKS = [
  { col: 0, row: 0, icon: "vision", title: "The Vision & Story", text: "His Majesty’s vision for the city" },
  {
    col: 1,
    row: 0,
    icon: "masterplan",
    title: "Living Masterplan",
    text: "The city plan, district by district",
  },
  { col: 2, row: 0, icon: "architecture", title: "Architecture & typologies", text: "The city’s building types" },
  { col: 0, row: 1, icon: "sectors", title: "Sectors", text: "Eight core priority industries" },
  // its own page, not a place on this one (user, 22 Dec 2026)
  { col: 1, row: 1, icon: "invest", title: "Invest", text: "Sectors and support for investors", href: "/invest" },
  { col: 0, row: 2, icon: "royal", title: "Royal addresses", text: "Speeches by His Majesty" },
  {
    col: 1,
    row: 2,
    icon: "gallery",
    title: "Gallery & media kit",
    text: "Photos, films and press files",
  },
  { col: 0, row: 3, icon: "enquiry", title: "Enquiry", text: "Ask the GMC team" },
];

/** The main menu, Explore tab. The drop-down is Figma 220:7819; the full page follows the About full page's grid. */
function GlobalBody({ full }: { full: boolean }) {
  const home = useHome();
  // shortcut: there is no Figma frame for this menu's full page, so it is the drop-down's components at the same size,
  // given more room on the About full page's margins; replace with the real frame when there is one.
  // Typed for GMC-B's noUncheckedIndexedAccess.
  const g: { x: number; colW: number; rows: number[]; rule: [number, number, number]; card: [number, number]; pattern: [number, number, number] } = full
    ? { x: 73, colW: 420, rows: [160, 246, 369, 456], rule: [73, 326, 1300], card: [1504, 124], pattern: [760, 0, 640] }
    : { x: PAD, colW: 338, rows: [144, 230, 353, 440], rule: [PAD, 310, 982], card: [1334, 107], pattern: [546, -5, 632] };

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img fetchPriority="low"
        src="/menu/pattern.svg"
        alt=""
        className="pointer-events-none max-w-none"
        style={at(g.pattern[0], g.pattern[1], g.pattern[2], g.pattern[2])}
      />

      {LINKS.map((l) => (
        <a
          data-m
          key={l.title}
          href={"href" in l ? l.href : `${home}#${l.icon}`}
          className={`group flex transition-colors ${s.link}`}
          // 6px of padding for the hover tint, pulled back so the icon still sits on the margin.
          style={{ ...at(g.x + l.col * g.colW - 6, g.rows[l.row]! - 6, 332), padding: u(6), gap: u(12) }}
        >
          <span className="grid shrink-0">{maskIcon(`i-${l.icon}`, 24)}</span>
          <span>
            <span className={`block ${TITLE}`} style={titleType(full)}>
              {l.title}
            </span>
            <span className="block whitespace-pre-line" style={{ ...bodyType(full), marginTop: u(4) }}>
              {l.text}
            </span>
          </span>
        </a>
      ))}
      <div data-m style={{ ...at(g.rule[0], g.rule[1], g.rule[2], 1), background: RULE }} />

      {/* Promo card, at its Figma size in both layouts. Its 6px frame ends on the right margin. */}
      <a
        data-m
        href="/invest"
        className={`group overflow-clip ${s.promo}`}
        style={at(g.card[0], g.card[1], 354, 468)}
      >
        <p
          className={s.lead}
          style={{ ...at(24, 36, 306), ...type(22, 28) }}
        >
          Mindful prosperity
        </p>
        <p
          className={s.heading}
          style={{ ...at(24, 72, 306), ...type(28, 33) }}
        >
          Everything you need to know about GMC Opportunity
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img fetchPriority="low"
          src="/menu/card-shape.svg"
          alt=""
          className={`max-w-none transition-transform duration-500 group-hover:-translate-y-1 ${s.shape}`}
          style={at(24, 228, 240, 142)}
        />
        <span
          className={`flex items-center justify-center ${s.cta}`}
          // Same 44px control height and 14px label as the rest of the menus (Figma draws it 55px / 16px).
          style={{ ...at(24, 396, 160, 48), gap: u(8), ...type(16, 20) }}
        >
          Explore more
          <span
            aria-hidden
            className="icon transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            style={{ "--src": "url(/menu/arrow-up-right.svg)", width: u(18), height: u(18) } as React.CSSProperties}
          />
        </span>
      </a>
    </>
  );
}

export function GlobalMenu({ open, id, onClose, full, onFull }: MenuProps) {
  return (
    <Shell
      id={id}
      label="Menu"
      open={open}
      onClose={onClose}
      full={full}
      onFull={onFull}
      w={1737}
      h={651}
      cardH={633}
      fullH={656}
      fullCardH={640}
      center
      search
      labels={["Explore", "Progress", "Invest", "Live & Work", "Visit", "Take Part"]}
    >
      {(full) => <GlobalBody full={full} />}
    </Shell>
  );
}
