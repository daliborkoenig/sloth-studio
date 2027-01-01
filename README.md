# Sloth Studio

The website of Sloth Studio, [slothstudio.app](https://slothstudio.app): who makes the apps, what is coming, and the
apps' privacy policies.

It is a static site. The home page is written as React components in TypeScript, and the build turns it into finished
HTML, so every word is there without JavaScript. In the browser React takes over only the first scene; the sloth, the
sky and everything else that moves are drawn by the site's own scripts.

## Start it

You need Node 24 (see `.nvmrc`) and [gitleaks](https://github.com/gitleaks/gitleaks) for the commit hook.

```sh
npm install
npm run dev
```

`npm run dev` opens the site with live reload. `npm run build` writes the finished site to `dist/`, and
`npm run preview` serves `dist/` on this computer, 404 page included.

`npm run storybook` shows the design tokens and the components, each alone, at `http://localhost:6006/`. The
toolbar switches between day and night. It is a workshop for this computer only: nothing of it reaches `dist/`.

## Check it

| Command                | What it does                                              |
| ---------------------- | --------------------------------------------------------- |
| `npm run typecheck`    | Checks the types                                          |
| `npm run lint`         | Runs ESLint on the code and Stylelint on the style sheets |
| `npm test`             | Runs the unit tests (Vitest)                              |
| `npm run test:browser` | Runs the parts of the page in real browsers (Vitest)      |
| `npm run test:e2e`     | Builds the site and tests it as a whole (Playwright)      |
| `npm run format`       | Formats every file; `npm run format:check` only checks    |
| `npm run secrets:scan` | Looks for keys and passwords in the whole history         |

Nothing leaves this computer unchecked. Every commit is scanned for secrets, linted and formatted. Every push runs the
types, the unit tests and all browser tests. GitHub repeats only the quick checks on a pull request, and the build. What
reaches `main` is built and published to GitHub Pages.

### Browser tests

They need the browsers once: `npx playwright install --with-deps`. There are two kinds:

- **One part of the page, in Vitest:** `*.browser.test.tsx`, beside the unit tests. What the sloth, the buttons and the
  apps do, straight from the source, in Chromium, Firefox and WebKit (Safari's engine).
- **The finished site, in Playwright:** `tests/e2e/`. What only the built site can show: its addresses, what it
  downloads, blocked or missing scripts, a reload, window sizes, reading the words on the picture. In Chromium; loading
  and the page without scripts in all three.

A new test belongs in Vitest unless it needs the finished site. The clock of a tested page stands still and is moved on
by the test, so no result depends on how fast the computer is.

`picture.spec.ts` compares the sloth and the sky with stored pictures. After a wanted change, make new ones with
`npx playwright test picture --update-snapshots`, look at them, and commit them. Another system draws a little
differently and needs its own.

### Speed

Speed is measured by hand, because shared machines vary too much. Build the site and serve it (`npm run build`, then
`npm run preview`), and in a second terminal, on two processor cores (Linux):

```sh
taskset -c 4,5 node tests/speed/run.ts day
taskset -c 4,5 node tests/speed/run.ts night
```

The middle one of the three visits counts: at least 45 pictures a second, at most 300 ms blocked by day and 450 ms by
night, and the page never pauses itself.

## Where things are

| Folder            | What is in it                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `src/*.html`      | The pages; `src/wandersloth/privacy/` is Wandersloth's policy                                                          |
| `src/components/` | The home page in React                                                                                                 |
| `src/scripts/`    | The sloth, the sky, the page as its own blueprint (`xray/`), and what starts them                                      |
| `src/styles/`     | The style sheets; `home.css` and `policy.css` put them together                                                        |
| `src/assets/`     | Paintings, brand files, the font; `scenes/` has the places he lies in front of                                         |
| `stories/`        | What Storybook shows: the components and the design tokens, and what these files share                                 |
| `.storybook/`     | Storybook's settings, such as the switch for day and night                                                             |
| `public/`         | Files that keep their address, such as `robots.txt`                                                                    |
| `tests/`          | Unit tests and browser tests, in the same folders as `src/`: `src/styles/tokens.css` has `tests/styles/tokens.test.ts` |
| `tests/e2e/`      | The tests of the finished site                                                                                         |
| `tests/speed/`    | The speed measurement                                                                                                  |

## Colours, sizes and distances

They are design tokens in `src/styles/tokens.css`, in two levels. Base values say what there is; roles such as
`--color-text`, `--space-200` or `--radius-large` say what a value is for, and the style sheets use only the roles.
`npm run lint` refuses a raw colour, font, margin, padding, gap, radius or shadow anywhere else. Only the drawings (`sky.css` and
`sloth.css`) keep their own numbers; a single exception elsewhere says why, in the line above it.

## Look at a certain moment

Every visit shows one of three places in Costa Rica by chance. Add to the address: `?scene=bay`, `waterfall` or `river`,
`?sky=night`, `?at=2026-06-21T05:30`, `?speed=600` (ten minutes a second), or `?pose=bent`, `left`, `laugh` or `yawn` for the sloth in one fixed pose (`bent`
and `left` need a graphics card).
