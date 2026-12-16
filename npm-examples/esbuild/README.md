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

## PDFs

PDFs need no setup. UV includes [PDF.js](https://mozilla.github.io/pdf.js/) and everything it uses, and loads it when someone opens a PDF.

If your site sends a `Content-Security-Policy` header:

- `script-src` must allow `'unsafe-eval'`, or PDFs won't open. UV's thumbnail list needs it.
- Allow `blob:` in `worker-src` if you can. UV then reads PDFs in the background. Without it, PDFs still open, but the page may be slow to respond while a large one loads.

## Audio and video icons

The audio and video player's buttons use an image file, `mejs-controls.svg`. Import it so esbuild copies it into your build, then give UV its URL. This needs a UV release newer than 4.4.4.

1. In your script, import the file and set the `iconSprite` option:

   ```ts
   import { init } from "universalviewer";
   import "universalviewer/dist/esm/index.css";
   import iconSprite from "universalviewer/dist/mejs-controls.svg";

   const uv = init(container, { manifest: "https://…/manifest" });

   uv.on("configure", ({ cb }) => {
     cb({
       modules: {
         mediaElementCenterPanel: {
           options: { iconSprite },
         },
       },
     });
   });
   ```

2. In your esbuild options, tell esbuild to copy `.svg` files:

   ```js
   loader: { ".svg": "file" },
   ```

3. If your HTML page isn't in the same folder as the bundle, also set `publicPath` to the bundle folder's URL. Otherwise the buttons are blank.

   ```js
   publicPath: "/assets",
   ```

If you use TypeScript, add `declare module "*.svg";` to a `.d.ts` file so it accepts the import.

This example doesn't include these changes, as it opens images. To try them here, first run `npm run build` from the repository root, which writes `dist/mejs-controls.svg`. `npm run build-es` doesn't.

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

## Using UV without a bundler

UV's ES module build includes all its dependencies, so a browser can also load it directly. Serve the whole `dist/esm` folder, for example at `/uv/`:

```html
<link rel="stylesheet" href="/uv/index.css" />
<div id="uv" style="height: 600px"></div>
<script type="module">
  import { init } from "/uv/index.js";

  init(document.getElementById("uv"), { manifest: "https://…/manifest" });
</script>
```

For audio and video, also copy `dist/mejs-controls.svg` into the same folder as your HTML page, or set `iconSprite` to its URL.
