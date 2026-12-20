"use client";

/*
 * The top nav and its two menus, brought over from the `final` build (/Volumes/Work Station/GMC/final,
 * src/components/Header.tsx) on 16 Dec 2026. Lives in GMC-B's overlay/ and replaces GMC-V2's own headers on / and /calm.
 * Differences from final: plain links (GMC-B has no page curtain), no Jump to Top, Lenis locked through lenis/react,
 * and the bar's tone falls back to GMC-B's html[data-header] where the page has no data-tone marks.
 * Its styles are Tailwind compiled ahead of time into nav.css, all scoped to .gmcnav (GMC-B has no Tailwind).
 */
import "./nav.css";

import s from "./Header.module.css";

import { useLenis } from "lenis/react";
import { Roboto } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type MouseEvent, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";

import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

import { Icon } from "./Icon";
import { MapOverlay } from "./MapOverlay";
import { AskGmc } from "@/components/askGmc/AskGmc";
import { AboutMenu, GlobalMenu } from "./NavMenus";

// Menus only. Inter and Lora come from GMC-B's own fonts (src/styles/fonts.ts).
const roboto = Roboto({ variable: "--font-roboto-face", subsets: ["latin"], weight: ["500", "700"] });

// A hairline stroke thickens the labels a touch; 0.25px since 17 Dec 2026 (was 0.5px), a little lighter at the user's
// request. Header.module.css holds the other hand-written changes (the right group's gap, Menu's two bars).
const stroke = { WebkitTextStroke: "0.25px currentColor" };
// All header labels share one style: Inter 14px medium, --fg, the same stroke.
type Menu = "about" | "menu" | null;
type Toggle = (which: Exclude<Menu, null>, e: MouseEvent<HTMLButtonElement>) => void;

// The sticky bar's glass, shared with the top header on GMC-B.
const glass =
  "border-b border-[color-mix(in_srgb,var(--fg)_6%,transparent)] shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-1px_0_rgb(255_255_255/0.08)] backdrop-blur-[30px] transition-colors duration-500";
const bar =
  "inset-x-0 top-0 z-50 flex h-(--nav-h) items-center justify-between pr-5 pl-4 text-sm leading-[17px] text-fg sm:pr-[43px] sm:pl-[30px]";

// The setting lives in localStorage ("menuFull"); the event tells this tab, "storage" tells the others.
const readFull = () => localStorage.getItem("menuFull") === "1";
const setFull = (full: boolean) => {
  localStorage.setItem("menuFull", full ? "1" : "0");
  dispatchEvent(new Event("menufull"));
};
const onFullChange = (notify: () => void) => {
  addEventListener("menufull", notify);
  addEventListener("storage", notify);
  return () => {
    removeEventListener("menufull", notify);
    removeEventListener("storage", notify);
  };
};

/**
 * Like an iOS bar, glass over the page reads what is behind it: white labels over surfaces marked data-tone="dark", dark
 * labels over data-tone="light", the theme's own ink over everything else. Checked every frame at the given point of the
 * window, since surfaces also move under it without the page scrolling (the City Now transition).
 */
function useTone(ref: React.RefObject<HTMLElement | null>, at: () => [number, number], solid: () => boolean) {
  const point = useEffectEvent(at);
  const isSolid = useEffectEvent(solid);
  useEffect(() => {
    const el = ref.current!;
    const read = () => {
      // A solid white bar (a menu is open) always takes the dark labels.
      const [x, y] = point();
      const tone = isSolid() ? "light" : toneAt(document.elementsFromPoint(x, y).filter((n) => !el.contains(n)), x, y);
      if (el.dataset.tone !== tone) el.dataset.tone = tone;
    };
    gsap.ticker.add(read);
    return () => gsap.ticker.remove(read);
  }, [ref]);
}

/**
 * GMC-B rule (user, 16 Dec 2026): white labels on dark backgrounds, black on white and near-white ones. The first
 * painted thing under the point decides: a flat colour by its brightness; a picture, video or canvas (which cannot be
 * measured cheaply) by the page's data-tone marks or GMC-B's html[data-header], else as dark. A transparent element
 * marked data-tone decides for what is under it. Nothing painted: the white page.
 */
function toneAt(stack: Element[], x: number, y: number): "dark" | "light" {
  for (const n of stack) {
    if (n === document.body || n === document.documentElement) break; // the page itself: white, checked last
    const cs = getComputedStyle(n);
    const media = /^(IMG|VIDEO|CANVAS|PICTURE|image)$/.test(n.tagName) || cs.backgroundImage !== "none";
    if (media) {
      const marked = n.closest("[data-tone]")?.getAttribute("data-tone");
      if (marked === "dark" || marked === "light") return marked;
      // html[data-header] names the labels, not the surface: "dark" labels mean a light page.
      return document.documentElement.dataset.header === "dark" ? "light" : "dark";
    }
    const c = rgba(cs.backgroundColor);
    if (c && c[3] > 0.5) return luminance(c) > 0.7 ? "light" : "dark";
    // A section marked light or dark whose own surface sits outside the hit test (a backdrop that ignores the
    // pointer, such as the thread's blue) says so itself.
    const own = n.getAttribute("data-tone");
    if (own === "dark" || own === "light") return own;
  }
  // Nothing in the hit test: a visible marked surface that ignores the pointer (the thread's blue backdrop) may
  // still cover the point. The last one in the page is the one on top.
  const hidden = [...document.querySelectorAll<HTMLElement>("[data-tone='dark'], [data-tone='light']")].filter((e) => {
    if (e.closest("[data-bar]")) return false;
    const r = e.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
    const cs = getComputedStyle(e);
    return cs.visibility === "visible" && Number(cs.opacity) > 0.05;
  });
  return (hidden.at(-1)?.dataset.tone as "dark" | "light" | undefined) ?? "light";
}

/** rgb()/rgba() or color(srgb …) as [r, g, b, a], 0–1; null for anything else. */
function rgba(css: string): [number, number, number, number] | null {
  const n = css.match(/[\d.]+/g)?.map(Number);
  if (!n || n.length < 3) return null;
  if (css.startsWith("rgb")) return [n[0]! / 255, n[1]! / 255, n[2]! / 255, n[3] ?? 1];
  if (css.startsWith("color(srgb")) return [n[0]!, n[1]!, n[2]!, n[3] ?? 1];
  return null;
}

const luminance = ([r, g, b]: number[]) => {
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!);
};

export function Header() {
  const root = useRef<HTMLElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const lenis = useLenis();
  const [menu, setMenu] = useState<Menu>(null);
  // the 3D map, full screen under the nav (MapOverlay)
  const [map, setMap] = useState(false);
  const mapOpener = useRef<HTMLButtonElement | null>(null);
  const showBar = useRef<(on: boolean) => void>(() => {});
  const openMap = (e: MouseEvent<HTMLButtonElement>) => {
    mapOpener.current = e.currentTarget;
    setMenu(null);
    setMap(true);
  };
  const closeMap = () => {
    setMap(false);
    mapOpener.current?.focus({ preventScroll: true });
  };
  // Full-page layout: one setting for both menus, kept until switched back, across closing, reopening and reloads.
  const full = useSyncExternalStore(onFullChange, readFull, () => false);
  const opener = useRef<HTMLButtonElement | null>(null);
  const toggle: Toggle = (which, e) => {
    opener.current = e.currentTarget;
    setMenu((m) => (m === which ? null : which));
  };

  // Page scroll stays frozen while a menu or the map is open.
  const locked = menu !== null || map;
  useEffect(() => {
    if (!locked) return;
    lockScroll(lenis, true);
    return () => lockScroll(lenis, false);
  }, [locked, lenis]);

  // Escape closes the open menu (handing focus back to its button), else the map. Keys pressed inside the map's
  // iframe never reach this page, so there Escape stays the map's own (stepping back out of a landmark).
  useEffect(() => {
    if (!menu && !map) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (menu) {
        setMenu(null);
        opener.current?.focus();
      } else closeMap();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [menu, map]);

  // While the map is open the sticky bar is shown over it, wherever the page was scrolled to; on close it follows
  // the scroll position again.
  useEffect(() => showBar.current(map), [map]);

  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-nav]", {
          autoAlpha: 0,
          y: -18,
          stagger: 0.08,
          delay: 0.7,
          duration: 0.9, // final's gsap defaults; GMC-B's differ
          ease: "power3.out",
        });
      });
    },
    { scope: root },
  );

  // The sticky bar is available once the page passes [data-nav-after] (on home, the end of the Vision transition),
  // or the header itself on pages without one, and slides out again above that point. Past it, it gets out of the
  // way while you read on: it slides up and away as you scroll down and comes back on any scroll up, like the
  // first calm nav (user, 17 Dec 2026). The top header needs nothing: it scrolls away with the hero.
  useGSAP(() => {
    const el = sticky.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shown = false;
    const show = (on: boolean) => {
      if (on === shown) return;
      shown = on;
      const timing = { autoAlpha: on ? 1 : 0, duration: reduced ? 0 : on ? 0.7 : 0.4, ease: on ? "power3.out" : "power2.in" };
      gsap.to(el, { yPercent: on ? 0 : -100, ...timing, overwrite: true });
    };
    gsap.set(el, { yPercent: -100, autoAlpha: 0 });
    let st: ScrollTrigger | undefined;
    const past = () => !!st && st.scroll() > st.start;
    // the map (above) shows the bar; on close it stays until the next scroll down
    showBar.current = (on) => show(on || past());
    // Next frame: the page's own pins (created after this layout effect) must exist before positions are measured.
    const id = requestAnimationFrame(() => {
      const after = document.querySelector<HTMLElement>("[data-nav-after]");
      st = ScrollTrigger.create({
        trigger: after ?? root.current,
        // [data-nav-after="<ScrollTrigger id>"]: show part-way through that trigger (data-nav-at, 0-1 of its length; on
        // home, as the Vision copy arrives) or at its end; without such a trigger, once the element has scrolled past.
        start: () => {
          const pin = ScrollTrigger.getById(after?.dataset.navAfter ?? "");
          if (!pin) return after ? "bottom-=1 bottom" : "bottom top";
          // -1: on reaching the point, not after it (the home page ends exactly where the Vision pin does).
          return pin.start + (pin.end - pin.start) * Number(after?.dataset.navAt ?? 1) - 1;
        },
        refreshPriority: -1, // after the page's own triggers, so their end is current
        onLeaveBack: () => show(false),
      });
      if (past()) show(true); // landed below the point (reload, back navigation)
    });
    // Past the point: a scroll down hides it, a scroll up brings it back (2px either way, so a stray pixel does not).
    let last = scrollY;
    const onScroll = () => {
      const dy = scrollY - last;
      last = scrollY;
      if (!past()) return;
      if (dy > 2) show(false);
      else if (dy < -2) show(true);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(id);
      removeEventListener("scroll", onScroll);
      st?.kill();
    };
  }, [pathname]);

  // GMC-B (user, 16 Dec 2026): while either menu is open, both bars turn solid white.
  useTone(sticky, () => [innerWidth / 2, sticky.current!.offsetHeight / 2], () => menu !== null); // not its own box: the bar slides
  useTone(root, () => [innerWidth / 2, root.current!.getBoundingClientRect().top + 40], () => menu !== null);

  return (
    <div className={`gmcnav ${roboto.variable} ${s.nav}`}>
      {/* GMC-B (user, 16 Dec 2026): the top header has no surface at all (no glass, blur or line pattern), so the hero shows through; its labels
          follow the surface behind it like the bar's. */}
      <header
        ref={root}
        data-bar
        className={`absolute overflow-clip transition-colors duration-300 ${bar}`}
        style={{ background: menu ? "#ffffff" : "transparent" }}
      >
        <About className="border-transparent" menu={menu} toggle={toggle} />

        <Logo priority />

        <Links menu={menu} toggle={toggle} map={map} onMap={openMap} onCloseMap={closeMap} />
      </header>

      {/* Sticky bar (Figma 197:7292, logo from 220:7668): no pattern, clear glass, and the pill without its outline. */}
      <div
        ref={sticky}
        data-bar
        className={`invisible fixed ${glass} ${bar}`}
        style={{
          // A web approximation of liquid glass, not Apple's material: 1% white over a 30px blur of the page, with a
          // light line along the top edge and a fainter one along the bottom. No saturation boost: it made the bar
          // a brighter colour than the page behind it. Solid while a full-page menu hangs from it.
          // Over the 3D map a light dark tint, so its white words read on the map's pale haze and cream loading screen.
          background: menu ? "#ffffff" : map ? "rgb(28 22 16 / 0.28)" : "rgb(255 255 255 / 0.01)",
        }}
      >
        <About className="border-transparent" menu={menu} toggle={toggle} />
        <Logo small />
        <Links menu={menu} toggle={toggle} map={map} onMap={openMap} onCloseMap={closeMap} />
      </div>

      {/* Click-away scrim: dims the page while a menu is open. */}
      <div
        aria-hidden
        onClick={() => setMenu(null)}
        className={`fixed inset-0 z-40 bg-[#1c1414]/50 transition-opacity duration-500 ${menu ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      {/* Following a link inside a menu closes it. */}
      <div onClick={(e) => (e.target as Element).closest("a") && setMenu(null)}>
        <AboutMenu id="menu-about" open={menu === "about"} onClose={() => setMenu(null)} full={full} onFull={setFull} />
        <GlobalMenu id="menu-menu" open={menu === "menu"} onClose={() => setMenu(null)} full={full} onFull={setFull} />
      </div>
      <MapOverlay open={map} onClose={closeMap} />
      {/* "Ask the City" chatbot pill, bottom right (user, 17 Dec 2026); hidden over the 3D map */}
      <AskGmc hidden={map} />
    </div>
  );
}

/** Centred home link. Colour mark on light, line emblem on terracotta: crossfaded by --t. */
function Logo({ priority = false, small = false }: { priority?: boolean; small?: boolean }) {
  return (
    <Link
      data-nav
      href="/"
      aria-label="Gelephu Mindfulness City, home"
      className={`absolute top-1/2 left-1/2 grid size-[66px] -translate-1/2 place-items-center ${small ? "scale-90" : ""}`}
    >
      <Image
        src="/hero/logo-color.png"
        alt=""
        width={65}
        height={66}
        priority={priority}
        className="col-start-1 row-start-1"
        style={{ opacity: "calc(1 - var(--t))" }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/hero/emblem-nav.svg" alt="" width={62} height={62} className="col-start-1 row-start-1" style={{ opacity: "var(--t)" }} />
    </Link>
  );
}

function About({ className, menu, toggle }: { className: string; menu: Menu; toggle: Toggle }) {
  return (
    // shortcut: no mobile design yet, hidden below 640px where it collides with the centred logo; revisit with the mobile frames
    <button
      data-nav
      type="button"
      aria-expanded={menu === "about"}
      aria-controls="menu-about"
      onClick={(e) => toggle("about", e)}
      className={`relative flex h-[49px] items-center justify-center gap-[3px] rounded-full border px-4 font-medium transition-colors duration-300 max-sm:hidden ${className} aria-expanded:border-[#ad4823] aria-expanded:text-[#ad4823]`}
      style={stroke}
    >
      About GMCA
      <span className="grid size-4 place-items-center">
        <Icon name="sort" w={5} h={10} />
      </span>
    </button>
  );
}

function Links({
  menu,
  toggle,
  map,
  onMap,
  onCloseMap,
}: {
  menu: Menu;
  toggle: Toggle;
  map: boolean;
  onMap: (e: MouseEvent<HTMLButtonElement>) => void;
  onCloseMap: () => void;
}) {
  return (
    <nav aria-label="Primary" className={`relative ml-auto flex items-center ${s.links}`}>
      <button data-nav type="button" aria-label="Search" className="flex items-center" style={stroke}>
        <Icon name="search" />
      </button>
      <span data-nav aria-hidden className={`size-[5px] max-lg:hidden ${s.dot}`} />
      <button
        data-nav
        type="button"
        aria-expanded={map}
        aria-controls="experience-map"
        onClick={(e) => (map ? onCloseMap() : onMap(e))}
        className="flex items-center gap-[3px] font-medium max-lg:hidden"
        style={stroke}
      >
        <Icon name="experience" />
        Experience GMC
      </button>
      <span data-nav aria-hidden className={`size-[5px] max-lg:hidden ${s.dot}`} />
      <button
        data-nav
        type="button"
        aria-expanded={menu === "menu"}
        aria-controls="menu-menu"
        onClick={(e) => toggle("menu", e)}
        className={`flex items-center gap-2.5 font-medium ${s.menu}`}
        style={stroke}
      >
        <span className="max-sm:sr-only">Menu</span>
        <span aria-hidden className={s.bars}>
          <span />
          <span />
        </span>
      </button>
    </nav>
  );
}

/** Freezes page scrolling (Lenis and native) while a menu is open. */
function lockScroll(lenis: ReturnType<typeof useLenis>, on: boolean) {
  if (on) lenis?.stop();
  else lenis?.start();
  document.documentElement.style.overflow = on ? "hidden" : "";
}
