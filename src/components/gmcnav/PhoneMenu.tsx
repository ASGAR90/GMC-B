"use client";

import Image from "next/image";
import { useRef, useState } from "react";

import logoImg from "@/assets/menu/gmca-logo.png";
import governorImg from "@/assets/menu/governor.png";
import kingImg from "@/assets/menu/king.png";
import { gsap, useGSAP } from "@/lib/gsap";

import { Icon } from "./Icon";
import { ABOUT_TABS, GLOBAL_TABS, LINKS, PEOPLE } from "./NavMenus";
import s from "./PhoneMenu.module.css";

const chevron = <span aria-hidden className={`icon ${s.chevron}`} style={{ "--src": "url(/menu/chevron-right.svg)" } as React.CSSProperties} />;

/** One row of sections that swipes sideways; the chosen one is underlined. */
function Tabs({ labels }: { labels: string[] }) {
  const [tab, setTab] = useState(0);
  return (
    <div data-m className={s.tabs} role="group" aria-label="Sections">
      {labels.map((label, n) => (
        <button key={label} type="button" aria-pressed={n === tab} onClick={() => setTab(n)} className={s.tab}>
          {label}
        </button>
      ))}
    </div>
  );
}

/** A leader of the Authority: the portrait beside the name, the role and a few lines. */
function Person({ img, name, role, text }: { img: typeof kingImg; name: string; role: string; text: string }) {
  return (
    <li data-m className={s.person}>
      <Image src={img} alt={name} sizes="96px" className={s.personImg} />
      <div>
        <p className={s.personName}>{name}</p>
        <p className={s.personRole}>{role}</p>
        <p className={s.personText}>{text}</p>
      </div>
    </li>
  );
}

/**
 * The menus on phones and tablets (under 1024px, where the desktop menus' fixed Figma layouts cannot fit): one sheet
 * that unrolls from the header over the whole screen. The header has room for one button there, so the sheet holds
 * both desktop menus, with a switch at its top: the main menu (the way to the 3D map, its sections, links and card)
 * and About GMCA (its sections, the Authority and its leaders). Same motion as the desktop menus: the sheet unrolls,
 * its parts rise in one after another, and it rolls back up on close; switching sides, the new side rises in.
 */
export function PhoneMenu({ open, id }: { open: boolean; id: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<"menu" | "about">("menu");
  const rise = (delay: number) => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    return gsap.fromTo(
      root.current!.querySelectorAll("[data-m]"),
      { autoAlpha: 0, y: 14 },
      { autoAlpha: 1, y: 0, stagger: 0.035, duration: reduced ? 0 : 0.55, ease: "power3.out", delay, overwrite: true },
    );
  };

  useGSAP(
    () => {
      const el = root.current!;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.killTweensOf(el);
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
        .call(() => el.focus({ preventScroll: true }), undefined, 0.05);
      rise(0.12);
    },
    { dependencies: [open] },
  );

  // Switching sides: back to the top, and the new side's parts rise in.
  const first = useRef(true);
  useGSAP(
    () => {
      if (first.current) {
        first.current = false;
        return;
      }
      root.current!.scrollTop = 0;
      rise(0);
    },
    { dependencies: [view] },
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
      <div className={s.switch} role="group" aria-label="Menu">
        <button type="button" aria-pressed={view === "menu"} onClick={() => setView("menu")}>
          Menu
        </button>
        <button type="button" aria-pressed={view === "about"} onClick={() => setView("about")}>
          About GMCA
        </button>
      </div>

      {view === "menu" ? (
        <>
          <Tabs labels={GLOBAL_TABS} />

          {/* the 3D map: the header's own "Experience GMC" has no room here (Header opens it for any link to it) */}
          <a data-m href="#experience-map" className={s.map}>
            <span className={s.mapIcon}>
              <Icon name="experience" />
            </span>
            <span>
              <span className={s.aboutTitle}>Experience GMC</span>
              <span className={s.aboutText}>Explore Gelephu on the 3D map</span>
            </span>
            {chevron}
          </a>

          <ul className={s.links}>
            {LINKS.map((l) => (
              <li key={l.title} data-m>
                <a href={`#${l.icon}`} className={s.link}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/menu/i-${l.icon}.svg`} alt="" width={24} height={24} />
                  <span className={s.linkTitle}>{l.title}</span>
                  {chevron}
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

          <button data-m type="button" className={s.about} onClick={() => setView("about")}>
            <Image src={logoImg} alt="" sizes="48px" className={s.aboutLogo} />
            <span>
              <span className={s.aboutTitle}>About GMCA</span>
              <span className={s.aboutText}>The Authority administers the Special Administrative Region</span>
            </span>
            {chevron}
          </button>
        </>
      ) : (
        <>
          <Tabs labels={ABOUT_TABS} />

          <div data-m className={s.lead}>
            <p className={s.leadTitle}>The Gelephu Mindfulness City Authority</p>
            <p className={s.personText}>
              (GMCA) is chaired by His Majesty King <strong>Jigme Khesar Namgyel Wangchuck</strong>, who serves as the highest authority and
              Chairman of its Board of Directors.
            </p>
          </div>
          <Image
            data-m
            src={kingImg}
            alt="His Majesty King Jigme Khesar Namgyel Wangchuck"
            sizes="(min-width: 640px) 560px, 100vw"
            className={s.king}
          />

          <ul className={s.people}>
            <Person
              img={governorImg}
              name="Dasho Dr. Lotay Tshering"
              role="Governor"
              text="Acts as the primary domestic authority responsible for local execution, compliance, internal operations, and coordination with the Royal Government of Bhutan."
            />
            {PEOPLE.map((person) => (
              <Person key={person.name} img={person.img} name={person.name} role="Co-Chief Executive Officer" text={person.more} />
            ))}
          </ul>

          <a data-m href="#about" className={s.about}>
            <Image src={logoImg} alt="" sizes="48px" className={s.aboutLogo} />
            <span>
              <span className={s.aboutTitle}>About GMCA</span>
              <span className={s.aboutText}>The Authority administers the Special Administrative Region</span>
            </span>
            <span className={s.more}>learn more</span>
          </a>
        </>
      )}
    </div>
  );
}
