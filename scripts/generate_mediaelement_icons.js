// Writes the mediaelement player's icons as a JavaScript module, so every
// build includes them and implementations don't have to serve them. Runs
// before each build, so they always match the installed mediaelement. The
// output is ignored by git.
const fs = require("fs");
const path = require("path");

const ICONS = "mediaelement/build/mejs-controls.svg";
const OUT = path.resolve(
  __dirname,
  "../src/content-handlers/iiif/modules/uv-mediaelementcenterpanel-module/js/mejs-icons.js"
);

const svg = fs.readFileSync(require.resolve(ICONS), "utf8");
// The XML declaration before <svg> isn't valid in HTML.
const content = svg.slice(svg.indexOf("<svg"));

fs.writeFileSync(
  OUT,
  `// Generated from ${ICONS} by scripts/generate_mediaelement_icons.js.\nmodule.exports = ${JSON.stringify({ content })};\n`
);
