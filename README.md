# Carson Wu — Portfolio

**A living index of 93 projects across 31 public repositories.**

This is a bilingual (English / 繁體中文), dark/light, fully responsive portfolio for
**Carson Wu (@dev1virtuoso)**. It introduces Carson, foregrounds the work worth
opening first, and maps every project found in the public GitHub — including every
distinct idea inside the `Machine-Learning`, `Application`, `CAD`, `Utility`,
`Event` and other monorepos.

![Home page preview](docs/preview-home.png)

![Project index preview](docs/preview-projects.png)

## What is inside

| Surface | What it does |
| --- | --- |
| **Home** | An editorial introduction, a live, pointer-reactive neural graph drawn on canvas, six featured works, an “about” essay, animated counts, the current workbench (from Carson’s GitHub profile), toolkit and contact details. |
| **Project index** (`#/projects`) | Search, category pills, repository, origin and sort filters, an animated card grid, a “Surprise me” jump, a designed empty state, shareable URL parameters and progressive “Load more”. |
| **Project drawer** (`#/projects/:id`) | A deep-linkable, keyboard-accessible case panel with visuals, a plain-language explanation, highlights, tech stack, repository metadata, verified links, copy-link and previous/next navigation. |
| **Source ledger** | Every one of the 31 public repositories, with its role, how it was counted and what was deliberately not double-counted. Repository names are clickable filters. |
| **Preferences** | 繁體中文 / English and dark / light, both remembered in `localStorage`; layout and motion respect `prefers-reduced-motion`. |

### The numbers

| Measure | Value |
| --- | ---: |
| Public repositories catalogued | **31** (23 original + 8 forks) |
| Repositories that contribute indexed works | **24** |
| Supporting / archive repositories, listed in the ledger | **7** |
| Indexed projects | **93** (85 original entries + 8 credited forks) |
| Disciplines | **9** — AI/ML, Robotics, Apps, Hardware & CAD, Tools & Web, Games, Systems & Languages, Writing & Talks, Open Source |
| Featured works on the home page | **6** (10 are ranked featured in the index) |
| Local, optimised project visuals | **19** |
| Automated browser checks | **59** |

## Data provenance & counting rules

The snapshot was collected on **22 December 2026** from:

- the GitHub API for `dev1virtuoso` (profile, 31 public repositories, star counts, dates, forks);
- a shallow partial clone of **every** repository and its full file tree;
- **191 README files**, the profile README, `Documentation/.../carson-wu.md`, and selected project docs such as the PyCon materials and the MindFit deck.

Descriptions were written from what is actually in each folder. Nothing is padded or invented.

- **A project** is a distinct folder, standalone file or design concept. `K.R.I.S.T.Y.`’s versions are grouped as one evolving project; `Python Toolbox` groups the loose one-file scripts under `Utility/Tools`.
- **K.R.I.S.T.Y.**, **Heracles**, **CSQADSS**, **Magenta**, **EvoOS** and **EyesOS** are marked deprecated where their upstream README says so.
- **Forked repositories** live in the Open Source category and name their upstream owner/repo (`forkOf`), e.g. `zx12864/cantonese-voice-input`, `jamiepine/voicebox`, `rupertl/eliza-ctss`.
- **Duplicate archives are excluded from the count**: `Obsolete` and `Fork` mirror earlier versions; `AndroidStudioProjects/Platform` is a vendored Android sample snapshot; `.github`, `dev1virtuoso`, `dev1virtuoso.github.io`, `Template` and `Website` are infrastructure or superseded pages. All seven are still shown in the source ledger.
- Repository images are local and compressed to WebP. Avatars come from GitHub and the public profile pictures in `Documentation`. No remote image hotlinks are required at runtime.

The data checks in `scripts/check-data.mjs` enforce that repo counts, bilingual copy, category/status values, fork credits, local visuals and featured ranks agree.

## Stack

- **React 19 + TypeScript + Vite 8** with hash-based routing, so every project has a shareable URL and the build drops onto any static host.
- **No UI framework** — a hand-written design system in `src/styles/` (CSS custom properties, fluid responsive breakpoints, `clamp()` type, `color-mix()`, scroll-driven reveal states).
- **Canvas 2D neural graph** — a deterministic 138-node, 164-edge 3D point cloud with perspective projection, pointer repulsion, travelling signals and click ripples. It adapts to the theme and stops when off-screen or when reduced motion is requested.
- **Local typography** — Geist Variable, Geist Mono Variable and Instrument Serif, bundled via Fontsource. No Google Fonts request.
- **React Router 7** with nested routes for the project drawer; closing a drawer preserves the index scroll position.

### Accessibility & interaction notes

- Drawer uses `role="dialog"`, `aria-modal`, an accessible title, focus trap, Escape-to-close, restored focus and body-scroll locking.
- `/` or `⌘K` focuses search; search is local-first while the URL catches up after a 180 ms debounce so very fast typing never drops characters.
- All images have alt text, icon-only controls have labels, category filters expose `aria-pressed`, results are announced with `aria-live`, and a skip link is present.
- All animation is disabled or simplified under `prefers-reduced-motion`.

## Run it

```bash
pnpm install
pnpm dev        # local development at http://127.0.0.1:4173
pnpm build      # type-check + production build into dist/
pnpm preview    # serve the built site at http://127.0.0.1:4173
pnpm check:data # catalogue integrity checks
pnpm qa         # Playwright checks against a running preview
```

Requires Node 22.12+ and pnpm. `qa` uses the locally installed Google Chrome
(override with `PW_CHANNEL` if needed) and expects the site at
`http://127.0.0.1:4173` (override with `BASE_URL`).

> **Native-addon note.** The bundled Node runtime used to build this workspace
> refuses ad-hoc-signed native addons. The project therefore pins
> `@rolldown/binding-wasm32-wasi` and turns off CSS minification in
> `vite.config.ts`. On a regular Node install this is harmless; simply remove
> both workarounds if you prefer the native binding and a smaller CSS file.

## Project map

```text
.
├── public/
│   ├── assets/projects/      19 optimised project visuals
│   ├── assets/profile/       avatar
│   ├── favicon.svg
│   └── robots.txt
├── scripts/
│   ├── check-data.mjs        catalogue invariants
│   └── qa.mjs                59 Playwright checks (desktop + mobile)
├── src/
│   ├── components/           Layout, NeuralOrb, ProjectVisual, ProjectCard,
│   │                         ProjectDrawer, RepoLedger, Brand, icons
│   ├── data/
│   │   ├── repos.json        31 repositories + coverage notes (bilingual)
│   │   ├── projects.json     93 projects (bilingual, localised, linked)
│   │   └── index.ts          types, labels, counts, URL helpers
│   ├── lib/                  UI preferences + reveal/scroll hooks
│   ├── pages/                HomePage, ProjectsPage, NotFoundPage
│   ├── styles/               global.css, home.css, projects.css
│   ├── App.tsx
│   └── main.tsx
├── docs/                     README preview screenshots
├── index.html
├── vite.config.ts
├── tsconfig.json
├── package.json
└── pnpm-lock.yaml
```

## Editing the catalogue

1. Add or edit an entry in `src/data/projects.json`. Every entry needs `id`, `title`,
   `repo`, `path`, `category`, `origin`, `status`, `desc` and `detail` in both
   languages, plus `tags`.
2. If the number of entries for a repository changes, update its `projectCount` in
   `src/data/repos.json` and the totals in the campaign copy (the home page and
   index header use `stats` from `src/data/index.ts`; a few prose lines are written
   for the current 93/31 snapshot).
3. Put images in `public/assets/projects/` and reference the filename in `image`
   (and optionally `gallery`). Tones: `ink`, `paper`, `warm`.
4. Run `pnpm check:data`, then `pnpm build` and `pnpm qa`.

Project source links are generated from `repo` + `path` + `kind` (`tree` or `blob`);
original projects link to `main`, and the eight forked repos link to the fork root
with an explicit upstream link in the drawer.

## Deploy

`pnpm build` produces a self-contained `dist/` directory. Upload it to GitHub Pages,
Cloudflare Pages, Netlify, Vercel, or any static file host. The site uses hash
routes (`/#/projects/lepaute`) and relative asset paths (`base: './'`), so it needs
no server rewrites and works from a project subpath.

## Credits

Design, data mapping and build by **Carson Wu**. All projects, quotations and
repository visuals belong to Carson and their respective upstream authors; every
fork is credited. Site code is MIT licensed — see [LICENSE](LICENSE).

Contact: [carson.developer1125@gmail.com](mailto:carson.developer1125@gmail.com) ·
[GitHub @dev1virtuoso](https://github.com/dev1virtuoso)
