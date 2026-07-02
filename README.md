# FSI Sales Play Hub - Web Package

Decomposed from the single-file `FSI-Sales-Play-Hub.html` (321 MB) into a
standard static web package (~183 MB on disk, with pages now loading in
kilobytes instead of hundreds of megabytes).

The hub is a fully embedded immersive web app. The landing page is a
Three.js WebGL experience — an "interconnection globe" (dotted globe of
financial metros, pulsing hub nodes, bezier arcs carrying animated data
pulses, starfield and nebula glows) that parallaxes with the pointer and
drifts between scroll keyframes — under a dark glassmorphic UI with
scroll-choreographed reveals, animated counters and 3D-tilting play
cards.

The playbooks do NOT open as separate pages, and nothing hides behind
tabs or menus: the play engine (`js/hub/play-engine.js`) fetches each
play's own HTML + JS at runtime, decomposes them (content sections,
journey steps, slide maps, slide titles, tool files, download configs,
case studies, industry lists) and re-renders everything natively inside
the dark shell — as ONE continuous, explorable canvas. Every section is
visible in a numbered chapter journey; a sticky scroll-spy rail shows
the whole map at once and a reading progress bar tracks the scroll.
Deep-linkable `#play/<key>/<section>` routing with browser-back
support. The standalone pages in `plays/` remain fully functional and
are the single source of truth for all content. Everything degrades
gracefully: no WebGL falls back to the CSS gradient background,
`prefers-reduced-motion` renders a static scene, and if fetch is
unavailable (`file://`) plays open in the legacy iframe overlay
instead.

## Structure

```
fsi-sales-play-hub/
├── index.html                  Hub landing page (immersive WebGL experience)
├── css/
│   ├── hub.css                 Hub design system (dark glass UI, motion)
│   ├── play-main.css           Shared playbook styles (plays 1-4)
│   ├── play-main-ai.css        Playbook styles for the AI play
│   ├── play-components.css     Shared component styles
│   └── play-motion.css         Additive motion polish for the playbooks
├── js/
│   ├── hub/                    Hub logic (experience = Three.js scene,
│   │                           core = trends/interactions, play overlay,
│   │                           CxO download)
│   ├── lib/                    Third-party libraries (Three.js r128, JSZip,
│   │                           pptx-subset)
│   └── play/                   Playbook logic (viewers, downloads, tools,
│                               alerts, motion = scroll reveals)
├── plays/
│   ├── play-net.html           Play 1 · Interconnecting a network foundation
│   ├── play-hybrid.html        Play 2 · Scalable hybrid infrastructure
│   ├── play-eco.html           Play 3 · Financial ecosystem at scale
│   ├── play-sov.html           Play 4 · Sovereignty & resilience
│   ├── play-ai.html            Play 5 · Scalable AI infrastructure
│   └── tools/                  Battlecards, objection handlers, calculators
│                               (*-embed.html variants are pre-styled for inline embedding)
└── assets/
    ├── img/<play>/slide-NN.webp   Slide images (formerly base64 in JSON)
    └── pptx/*.pptx                Downloadable decks (formerly base64 blobs)
```

## How to run

Serve the folder with any static web server, for example:

```
cd fsi-sales-play-hub
python -m http.server 8080
```

then open http://localhost:8080. Any static host works (IIS, nginx,
SharePoint site assets, S3/Azure static sites, GitHub Pages, etc.). No build
step and no server-side code required.

Opening `index.html` directly from disk (file://) mostly works too: the hub,
plays, slide viewers, tools, and full-deck downloads all function. The only
features that require HTTP serving are the per-tab "download selected slides"
buttons (they fetch the deck to build a slide subset in the browser) and the
auto-sizing of inline embedded tools.

## What changed vs the original single file

- The 5 plays were base64-encoded inside the hub and decoded into the iframe
  at click time; they are now plain HTML files loaded via `iframe src`.
- Slide images were base64 data URIs inside an embedded JSON blob; they are
  now .webp files under `assets/img/`, referenced by path.
- The PowerPoint decks were base64 blobs (~40 MB per play); they are now real
  .pptx files under `assets/pptx/`. Full-deck download is a direct link; the
  slide-subset feature fetches the deck once and caches it.
- Battlecard / objection-handler / calculator tools were base64 payloads; they
  are now standalone pages in `plays/tools/`, with `-embed` variants that have
  the inline-embed style overrides pre-applied.
- Identical CSS/JS shared by multiple plays was deduplicated into single files.
- All inline behavior is otherwise preserved as-is.

## The reimagined hub experience

- `js/hub/experience.js` renders the Three.js scene onto the fixed `#bg`
  canvas: a fibonacci-sphere globe of ~1,300 dots, 42 pulsing hub nodes
  (custom shader), ~28 quadratic-bezier interconnection arcs with animated
  opacity, data pulses traveling along the arcs, a 1,400-point starfield
  and additive nebula sprites. Scroll position drives the globe between
  keyframes (hero → trends → plays → CxO) and the pointer adds parallax.
- Three.js is vendored locally (`js/lib/three.min.js`, r128 UMD build) so
  the hub keeps working from `file://`, SharePoint and any static host —
  no CDN, no build step.
- `js/hub/core.js` drives the DOM layer: subvertical segmented control with
  sliding indicator, staggered trend-list renders, animated stat counters,
  scroll-spy section dots, reveal-on-scroll, 3D tilt + glare tracking on
  the play cards and the pointer glow.
- `js/hub/play-engine.js` renders the playbooks natively: it fetches the
  play's HTML and its `js/play/*.js` files, extracts `SLIDE_TITLES`,
  `TAB_SLIDES`, `INDUSTRY_MAP`, `INDUSTRY_SLIDES`, `CASE_STUDIES`, `SOL`,
  `TOOL_FILES`, the pptx config and the `<main>` content, rewrites URLs to
  the hub root, and rebuilds the full playbook UI inside `#playView` as a
  one-canvas journey: sections are re-ordered to the designed narrative,
  separated by numbered chapter dividers with customer/seller badges, and
  ALL visible at once — the sticky rail is a scroll-spy map, never a gate.
  Full feature parity: slide viewers with thumbnails and keyboard
  navigation, lightbox, industry-aware pitch deck, solution-tile slide
  jumps, customer-reference popups, inline tool embeds (lazy-loaded as
  they approach the viewport, auto-sized), tool modal, ROI notice,
  per-section .pptx subset downloads (JSZip + pptx-subset lazy-loaded) and
  full-deck download. Plays are prefetched in the background for instant
  opens; the view opens through a circular clip-path reveal from the click
  point while the globe swells and dims into focus mode.
- `css/play-immersive.css` re-skins the playbook markup vocabulary
  (info cards, progression cards, toolkit grid, viewers, ribbons, popups)
  onto the dark glass design system, with a per-play accent color.
- `js/hub/play-overlay.js` is the fallback only: when fetch is
  unavailable (e.g. `file://`), plays open in the legacy full-screen
  iframe overlay.
- The playbook pages get an additive motion layer (`css/play-motion.css` +
  `js/play/motion.js`): tab-switch sweeps, scroll-in reveals, hover lifts
  and slide-change pops. No playbook content or behavior was modified.
- Performance/safety: device-pixel-ratio capped at 1.75, reduced particle
  counts on small screens, the render loop pauses when the tab is hidden,
  and everything falls back gracefully without WebGL or with
  `prefers-reduced-motion`.
