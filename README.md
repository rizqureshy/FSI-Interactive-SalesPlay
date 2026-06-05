# FSI Sales Play Hub - Web Package

Decomposed from the single-file `FSI-Sales-Play-Hub.html` (321 MB) into a
standard static web package (~183 MB on disk, with pages now loading in
kilobytes instead of hundreds of megabytes).

## Structure

```
fsi-sales-play-hub/
├── index.html                  Hub landing page
├── css/
│   ├── hub.css                 Hub styles
│   ├── play-main.css           Shared playbook styles (plays 1-4)
│   ├── play-main-ai.css        Playbook styles for the AI play
│   └── play-components.css     Shared component styles
├── js/
│   ├── hub/                    Hub logic (core, play overlay, CxO download)
│   ├── lib/                    Third-party / shared libraries (JSZip, pptx-subset)
│   └── play/                   Playbook logic (viewers, downloads, tools, alerts)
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
