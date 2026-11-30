**Live site:** [https://apriljzhang.com](https://apriljzhang.com) .

thank goodness it works

## Build and preview

Use Node.js 22.12 or newer and install the pinned dependencies with `npm ci`. Run `npm run dev` for local editing or `npm run build` followed by `npm run preview` to check the production output.

The [GitHub Pages workflow](.github/workflows/deploy.yml) builds and publishes `dist/` when changes reach `main`.

The build generates the workshop config at `public/teaching/training/app/config.js`. Older Training URLs forward visitors to the current student and host pages.

## Teaching design

Interactive HTML lessons follow [the lesson design requirements](docs/lesson-design.md), using the shared lesson control component and stylesheet.
