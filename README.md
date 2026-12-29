# Portfolio website

The portfolio of **Nida Shehu**: five projects, each with a case study in English and a live demo.

**[Visit the site](https://shehunida07.github.io/)**

![Homepage banner with a receipt pricing a visit to a public office](src/images/share.png)

## The idea

My projects start with what a problem costs people, so the site is built around a receipt. On the homepage it is a small working version of my cost calculator. On each case study it lists the project's facts.

## How it is built

Plain HTML, CSS and one small script. There is no framework, no tracker and no request to another site. The homepage works without JavaScript.

| Path | Contents |
| --- | --- |
| `src/site.json` | Name, links and project facts, in one place |
| `src/pages/` | The text of each page |
| `src/layout.html`, `src/case.html` | Shared page templates |
| `src/css/site.css`, `src/js/receipt.js` | Design and the homepage calculator |
| `build.mjs` | Combines them into `docs/`, which GitHub Pages serves |
| `tools/serve.mjs` | Local preview |
| `test/` | Browser tests |

## Run it

You need [Node.js](https://nodejs.org) 20 or newer. The live demos are separate repositories, so clone `sporteli-cost-calculator`, `next-please`, `codepath-albanian`, `real-price` and `lulezo` next to this one.

```
npm install
npm start
```

Then open <http://localhost:4173>.

## Test it

```
npx playwright install chromium
npm test
```

The tests check that:

- every page passes the automated axe accessibility rules, without errors or sideways scrolling, on desktop, tablet and a small phone
- every internal link and image exists
- the homepage receipt gives the same answer as the full calculator
- `docs/` matches the source

Automated accessibility rules cannot find every problem, so they do not replace testing with people.

## How it was made

The design, text and code were built with AI assistance (Claude), under my direction.

Fonts: Familjen Grotesk and Atkinson Hyperlegible Next, under the SIL Open Font License. Licences are in `src/fonts/`.

© 2026 Nida Shehu
