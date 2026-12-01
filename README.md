# Matheus Pedrosa — Portfolio

A single-page software engineering portfolio. The main page is written in HTML and CSS. The “Building now” text uses the React Bits TextType component with React and GSAP.

## Preview locally

```sh
npm ci
npm run dev
```

- [Vercel dark palette](http://127.0.0.1:8000/)
- [Original dark palette](http://127.0.0.1:8000/?tema=original)
- [Light minimalist preview](http://127.0.0.1:8000/?tema=minimalista)

Run `npm run build` to generate the static site in `dist/` and `npm run preview` to inspect that build locally.

## Publish

Run the **Deploy portfolio to GitHub Pages** workflow from `main` after approving the changes for release. The workflow builds and publishes `dist/` to GitHub Pages.
