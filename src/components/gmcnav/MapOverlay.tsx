"use client";

import { useEffect, useRef } from "react";

/*
 * GMC-B (user, 17 Dec 2026): the 3D Gelephu map, opened full screen from the top nav's "Experience GMC". The site's
 * nav stays on top of it (Header keeps the bar shown); a close button sits top-right under the bar.
 * The map itself is the static folder public/landmarks (from experiment_1/1_web/_deploy, owned by the map's own
 * session). It is embedded with an iframe as its README asks, loaded only while open: unmounting frees its GPU memory.
 * ?top tells the map how far to push its own top UI down, clear of the nav bar (80px; the calm pages' is taller, so its
 * height is read when the map opens).
 */
/**
 * The map's big files (34 MB on a desktop), fetched quietly once the page has loaded and gone idle, so "Experience GMC"
 * opens from the browser's cache instead of starting the download then. Desktop only: phones load the map's lighter
 * set (LITE in public/landmarks/ui/bhutan-map.js) and their data isn't spent on a map they may never open. Same
 * addresses as the map asks for (?v= included), or the cache misses.
 * shortcut: the list is copied from bhutan-map.js; when the map's files or version change, update it here.
 */
const WARM = ["v7.json", "trees.bin", "map.glb", "ground.jpg", "ground_far.jpg", "clay.jpg", "herd.glb", "water.png",
  "houses/bhutan_style_house.glb", "houses/bhutan_building.glb", "houses/bhutan_building_3.glb"].map((f) => `/landmarks/map/v7/${f}?v=x7`);

// One at a time and at low priority, so it never competes with the page; plain fetches (not <link rel=prefetch>, which
// some browsers skip) land in the HTTP cache the map's own loaders read from.
async function warmMap() {
  const lite = matchMedia("(pointer: coarse)").matches || Math.min(innerWidth, innerHeight) < 700;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (lite || saveData) return;
  for (const url of WARM) {
    await fetch(url, { priority: "low" } as RequestInit)
      .then((r) => r.arrayBuffer())
      .catch(() => undefined);
  }
}

const src = () => `/landmarks/index.html?top=${document.querySelector<HTMLElement>("header[data-bar]")?.offsetHeight ?? 80}`;

export function MapOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let t = 0;
    const later = () => (t = window.setTimeout(() => void warmMap(), 6000));
    if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    return () => {
      window.removeEventListener("load", later);
      clearTimeout(t);
    };
  }, []);
  useEffect(() => {
    if (open) close.current?.focus({ preventScroll: true });
  }, [open]);

  if (!open) return null;
  return (
    <div
      id="experience-map"
      role="dialog"
      aria-modal="true"
      aria-label="Experience GMC: 3D map of Gelephu"
      className="fixed inset-0 z-[39] bg-[#faf7ee]"
    >
      <iframe
        src={src()}
        title="Gelephu landmarks"
        allow="autoplay; fullscreen"
        // the nav reads this for its text colour: always white inside the 3D scene (user, 17 Dec 2026)
        data-tone="dark"
        className="block h-svh w-screen border-0"
      />
      <button
        ref={close}
        type="button"
        onClick={onClose}
        aria-label="Close the map"
        className="absolute top-[calc(var(--nav-h)+16px)] right-5 grid size-12 place-items-center rounded-full border border-black/10 bg-white/80 text-black shadow-[0_4px_20px_rgb(0_0_0/0.12)] backdrop-blur-md transition-colors duration-300 hover:bg-white sm:right-[43px]"
      >
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
    </div>
  );
}
