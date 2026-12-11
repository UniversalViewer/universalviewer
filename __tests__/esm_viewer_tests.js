let puppeteer;
const fs = require("fs");
const path = require("path");
const { buildSync } = require("esbuild");
const { BASE_URL } = require("../scripts/tests/testBaseUrl");

const repoRoot = path.resolve(__dirname, "..");

// The test server serves dist/, so a page bundled into this folder is
// same-origin with the fixtures, whose manifests point at BASE_URL.
const APP_DIR = "esm-example";
const appDir = path.join(repoRoot, "dist", APP_DIR);

const PDF_MULTI_FILE_MANIFEST = `${BASE_URL}/test-fixtures/pdf-multi-file-manifest.json`;

// Bundles a page against dist/esm (the package's "module" entry) the way an
// implementation's esbuild build does, then opens a PDF in it. Run
// `npm run build-es` first so dist/esm is current.
describe("ESM build in an implementation's page", () => {
  let browser;
  let page;
  let failedRequests;

  beforeAll(async () => {
    fs.rmSync(appDir, { recursive: true, force: true });
    buildSync({
      absWorkingDir: path.join(repoRoot, "npm-examples", "esbuild"),
      stdin: {
        contents: `
          import { init } from "universalviewer";
          import "universalviewer/dist/esm/index.css";
          const uv = init(document.getElementById("root"), {
            manifest: ${JSON.stringify(PDF_MULTI_FILE_MANIFEST)},
          });
          uv.on("configure", ({ cb }) => {
            cb({
              modules: {
                pdfCenterPanel: {
                  options: { pdfjsWorkerSrc: "./vendor/pdf.worker.min.mjs" },
                },
              },
            });
          });
        `,
        resolveDir: path.join(repoRoot, "npm-examples", "esbuild"),
        loader: "js",
      },
      outfile: path.join(appDir, "bundle.js"),
      bundle: true,
      logLevel: "silent",
      alias: { universalviewer: repoRoot },
    });
    // The ESM build doesn't include the pdf.js worker, so the page serves
    // it and sets pdfjsWorkerSrc.
    fs.mkdirSync(path.join(appDir, "vendor"));
    fs.copyFileSync(
      path.join(
        repoRoot,
        "node_modules",
        "pdfjs-dist",
        "build",
        "pdf.worker.min.mjs"
      ),
      path.join(appDir, "vendor", "pdf.worker.min.mjs")
    );
    fs.writeFileSync(
      path.join(appDir, "index.html"),
      `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="./bundle.css" />
    <style>html, body, .uv { margin: 0; height: 100%; }</style>
  </head>
  <body>
    <div class="uv" id="root"></div>
    <script src="./bundle.js"></script>
  </body>
</html>
`
    );

    puppeteer = (await import("puppeteer")).default;
    browser = await puppeteer.launch({
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
  });

  afterAll(async () => {
    await browser?.close();
    fs.rmSync(appDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    page = await browser.newPage();
    failedRequests = [];
    page.on("response", (response) => {
      if (response.status() >= 400) {
        failedRequests.push(`${response.status()} ${response.url()}`);
      }
    });
    page.on("requestfailed", (request) =>
      failedRequests.push(`failed ${request.url()}`)
    );
    // With the trailing slash, as serve redirects index.html to the
    // folder without one, which would break the page's relative URLs.
    await page.goto(`${BASE_URL}/${APP_DIR}/`, {
      waitUntil: "domcontentloaded",
    });
  });

  afterEach(async () => {
    await page.close();
  });

  it("renders a PDF with pdf.js and its worker", async () => {
    // A canvas is blank until pdf.js, which needs its worker, draws a page.
    const drawn = await page
      .waitForFunction(
        () => {
          const canvas = document.querySelector(".pdfContainer canvas");
          if (!canvas || !canvas.width || !canvas.height) return false;
          const { data } = canvas
            .getContext("2d")
            .getImageData(0, 0, canvas.width, canvas.height);
          return data.some((value, i) => i % 4 === 3 && value > 0);
        },
        { timeout: 15000 }
      )
      .then(
        () => true,
        () => false
      );

    // Checked first, as a missing file explains a blank canvas.
    expect(failedRequests).toEqual([]);
    expect(drawn).toBe(true);
  });
});
