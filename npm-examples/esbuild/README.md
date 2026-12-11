# Universal Viewer with esbuild

This example shows how to bundle the Universal Viewer (UV) into your own page with [esbuild](https://esbuild.github.io/). It uses UV's ES module build, the `module` entry in UV's `package.json`.

[`src/index.ts`](src/index.ts) does three things:

```ts
import { init } from "universalviewer";
import "universalviewer/dist/esm/index.css";

init(container, { manifest: "https://…/manifest" });
```

esbuild bundles it into `dist/bundle.js` and `dist/bundle.css`, and the example serves the result at http://localhost:3001.

## Before you start

You need Node 22.15 or higher.

The example installs UV from this repository (`"universalviewer": "../../"` in [`package.json`](package.json)) rather than from npm. So build UV's ES module output first. From the repository root:

```
npm install
npm run build-es
```

`npm run build-es` writes `dist/esm`. Run it again whenever you change UV's source, so the example picks up your changes.

## Run the example

```
cd npm-examples/esbuild
npm install
npm start
```

Then open http://localhost:3001.

- `npm start` rebuilds when `src/` changes and reloads the page.
- `npm run build` builds once. It also starts the server, so it keeps running until you stop it with Ctrl+C.

## Showing PDFs

To show PDFs, your site has to serve one extra file, `pdf.worker.min.mjs`, that isn't in your bundle. UV displays PDFs with [PDF.js](https://mozilla.github.io/pdf.js/), and PDF.js needs this file to read them. esbuild doesn't include it.

Put the file in the same folder as the HTML page that shows the viewer. UV looks for it there. From your project's folder:

```
cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs <folder with your page>/
```

Copy it again each time you update UV. The file has to come from the same PDF.js version as your bundle, or PDFs won't open.

To check it worked, open a PDF in the viewer and look in your browser's network tab: `pdf.worker.min.mjs` should load with status 200. A 404 means the file isn't where UV is looking for it, and the PDF won't appear.

### In this example

The page is `dist/index.html`, and UV is installed from this repository, so PDF.js is in the repository's `node_modules`. From `npm-examples/esbuild`:

```
cp ../../node_modules/pdfjs-dist/build/pdf.worker.min.mjs dist/
```

### Serving the file from another folder

Set the `pdfjsWorkerSrc` option to the file's URL. A relative URL counts from the page's URL. For example, if the file is at `/assets/pdf.worker.min.mjs`:

```ts
const uv = init(container, { manifest: "https://…/manifest" });

uv.on("configure", ({ cb }) => {
  cb({
    modules: {
      pdfCenterPanel: {
        options: { pdfjsWorkerSrc: "/assets/pdf.worker.min.mjs" },
      },
    },
  });
});
```

## Files

- [`src/index.ts`](src/index.ts): creates the viewer. Change the `manifest` URL here to open a different IIIF manifest.
- [`src/main.css`](src/main.css): page styles. UV fills its container, so the container needs a height; here it fills the window.
- [`esbuild.mjs`](esbuild.mjs): writes `dist/index.html`, sets the esbuild options, and starts the server on port 3001.

## Using this in your own project

Install UV from npm instead of from this repository:

```
npm install universalviewer
```

The same two imports, `universalviewer` and `universalviewer/dist/esm/index.css`, then work in your own esbuild setup.
