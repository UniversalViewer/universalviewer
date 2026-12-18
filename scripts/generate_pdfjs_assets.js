// Writes pdf.js's worker and image decoders as JavaScript modules, so every
// build includes them and implementations don't have to serve them. Runs
// before each build, so they always match the installed pdfjs-dist. The output
// is ignored by git.
const fs = require("fs");
const path = require("path");

const PDFJS = path.dirname(require.resolve("pdfjs-dist/package.json"));
const OUT = path.resolve(
  __dirname,
  "../src/content-handlers/iiif/modules/uv-pdfcenterpanel-module/js"
);

const ASSETS = [
  ["build/pdf.worker.min.mjs", "pdf-worker.js", "utf8"],
  // JPEG 2000
  ["wasm/openjpeg.wasm", "openjpeg-wasm.js", "base64"],
  // JBIG2 and CCITT fax
  ["wasm/jbig2.wasm", "jbig2-wasm.js", "base64"],
];

fs.mkdirSync(OUT, { recursive: true });
for (const [from, to, encoding] of ASSETS) {
  const content = fs.readFileSync(path.join(PDFJS, from), encoding);
  fs.writeFileSync(
    path.join(OUT, to),
    `// Generated from pdfjs-dist/${from} by scripts/generate_pdfjs_assets.js.\nmodule.exports = ${JSON.stringify({ content })};\n`
  );
}
