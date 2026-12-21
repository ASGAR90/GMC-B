"use client";

import Image from "next/image";
import { useRef, useState } from "react";

import logoImg from "@/assets/menu/gmca-logo.png";
import { gsap, useGSAP } from "@/lib/gsap";

import { GLOBAL_TABS, LINKS } from "./NavMenus";
import s from "./PhoneMenu.module.css";

/**
 * The menu on phones and tablets (under 1024px, where the desktop menus' fixed Figma layouts cannot fit): one sheet that unrolls
 * from the header over the whole screen, with the main menu's own tabs, links and card set in a single column, and
 * the way to About GMCA (whose button the header has no room for here). Same motion as the desktop menus: the sheet
 * unrolls, its parts rise in one after another, and it rolls back up on close.
 */
export function PhoneMenu({ open, id }: { open: boolean; id: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState(0);

  useGSAP(
    () => {
      const el = root.current!;
      const parts = el.querySelectorAll("[data-m]");
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.killTweensOf([el, ...parts]);
      if (!open) {
        gsap
          .timeline()
          .to(el, { "--o": 0, duration: reduced ? 0 : 0.4, ease: "power3.inOut" })
          .set(el, { autoAlpha: 0 });
        return;
      }
      el.scrollTop = 0;
      gsap
        .timeline()
        .set(el, { autoAlpha: 1 })
        .fromTo(el, { "--o": 0 }, { "--o": 1, duration: reduced ? 0 : 0.7, ease: "expo.out" }, 0)
        .call(() => el.focus({ preventScroll: true }), undefined, 0.05)
        .fromTo(
          parts,
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, stagger: 0.035, duration: reduced ? 0 : 0.55, ease: "power3.out" },
          0.12,
        );
    },
    { dependencies: [open] },
  );

  return (
    <div
      ref={root}
      id={id}
      role="dialog"
      aria-label="Menu"
      aria-modal="true"
      tabIndex={-1}
      inert={!open}
      data-lenis-prevent
      className={s.sheet}
    >
      <div data-m className={s.tabs} role="group" aria-label="Sections">
        {GLOBAL_TABS.map((label, n) => (
          <button
            key={label}
            type="button"
            aria-pressed={n === tab}
            onClick={() => setTab(n)}
            className={s.tab}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className={s.links}>
        {LINKS.map((l) => (
          <li key={l.title} data-m>
            <a href={`#${l.icon}`} className={s.link}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/menu/i-${l.icon}.svg`} alt="" width={24} height={24} />
              <span className={s.linkTitle}>{l.title}</span>
              <span aria-hidden className={`icon ${s.chevron}`} style={{ "--src": "url(/menu/chevron-right.svg)" } as React.CSSProperties} />
            </a>
          </li>
        ))}
      </ul>

      <a data-m href="#opportunity" className={s.card}>
        <span className={s.cardKicker}>Mindful Prosperity</span>
        <span className={s.cardTitle}>Everything you need to know about GMC Opportunity</span>
        <span className={s.cardGo}>
          Explore More
          <span aria-hidden className="icon" style={{ "--src": "url(/menu/arrow-up-right.svg)", width: 18, height: 18 } as React.CSSProperties} />
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/menu/card-shape.svg" alt="" className={s.cardShape} />
      </a>

      <a data-m href="#about" className={s.about}>
        <Image src={logoImg} alt="" sizes="48px" className={s.aboutLogo} />
        <span>
          <span className={s.aboutTitle}>About GMCA</span>
          <span className={s.aboutText}>The Authority administers the Special Administrative Region</span>
        </span>
        <span aria-hidden className={`icon ${s.chevron}`} style={{ "--src": "url(/menu/chevron-right.svg)" } as React.CSSProperties} />
      </a>
    </div>
  );
}
