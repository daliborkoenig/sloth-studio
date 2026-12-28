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

## Check it

| Command                | What it does                                              |
| ---------------------- | --------------------------------------------------------- |
| `npm run typecheck`    | Checks the types                                          |
| `npm run lint`         | Runs ESLint on the code and Stylelint on the style sheets |
| `npm test`             | Runs the unit tests (Vitest)                              |
| `npm run format`       | Formats every file; `npm run format:check` only checks    |
| `npm run secrets:scan` | Looks for keys and passwords in the whole history         |

Two hooks run by themselves: every commit is scanned for secrets, linted and formatted, and every push checks the types
and runs the tests. A pull request runs all of it and the build. What reaches `main` is built and published to
GitHub Pages.

## Where things are

| Folder            | What is in it                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------ |
| `src/*.html`      | The pages; `src/wandersloth/privacy/` is Wandersloth's policy                                                |
| `src/components/` | The home page in React                                                                                       |
| `src/scripts/`    | The sloth, the sky, the eyes in the name, and what starts them                                               |
| `src/styles/`     | The style sheets; `home.css` and `policy.css` put them together                                              |
| `src/assets/`     | Paintings, brand files, the font                                                                             |
| `public/`         | Files that keep their address, such as `robots.txt`                                                          |
| `tests/`          | The tests, in the same folders as `src/`: `src/styles/tokens.css` is tested in `tests/styles/tokens.test.ts` |

## Colours, sizes and distances

They are design tokens in `src/styles/tokens.css`, in two levels. Base values say what there is; roles such as
`--color-text`, `--space-200` or `--radius-large` say what a value is for, and the style sheets use only the roles.
`npm run lint` refuses a raw colour, font, margin, padding, gap, radius or shadow anywhere else. Only the drawings (`sky.css` and
`sloth.css`) keep their own numbers; a single exception elsewhere says why, in the line above it.

## Look at a certain moment

Add to the address: `?sky=night`, `?at=2026-06-21T05:30`, `?speed=600` (ten minutes a
second), or `?pose=bent`, `left`, `laugh` or `yawn` for the sloth in one fixed pose (`bent`
and `left` need a graphics card).
