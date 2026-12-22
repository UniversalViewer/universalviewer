let puppeteer;
const fs = require("fs");
const path = require("path");
const { buildSync } = require("esbuild");
const { version } = require("../package.json");
const { BASE_URL } = require("../scripts/tests/testBaseUrl");
const {
  waitForPdf,
  waitForPlayerIcons,
  waitForScannedPdf,
} = require("../scripts/tests/testViewer");

const repoRoot = path.resolve(__dirname, "..");

const fixture = (name) => `${BASE_URL}/test-fixtures/${name}`;
const PDF_MANIFEST = fixture("pdf-multi-file-manifest.json");
const PDF_SCANNED_MANIFEST = fixture("pdf-scanned-manifest.json");

// BaseExtension adds the name of the viewer that opened to UV's element.
const expectViewer = (page, name) =>
  page.waitForSelector(`.uv-${name}-extension`);

const CASES = [
  [
    "a PDF",
    PDF_MANIFEST,
    async (page) => {
      await expectViewer(page, "pdf");
      await waitForPdf(page);
    },
  ],
  [
    "a scanned PDF",
    PDF_SCANNED_MANIFEST,
    async (page) => {
      await expectViewer(page, "pdf");
      await waitForScannedPdf(page);
    },
  ],
  [
    "images",
    fixture("image-paged-book-manifest.json"),
    async (page) => {
      await expectViewer(page, "openseadragon");
      // OpenSeadragon's canvas is transparent until it draws the image.
      await page.waitForFunction(() => {
        const canvas = document.querySelector(".openseadragon-canvas canvas");
        if (!canvas || !canvas.width || !canvas.height) return false;
        const { data } = canvas
          .getContext("2d")
          .getImageData(0, 0, canvas.width, canvas.height);
        return data.some((value, i) => i % 4 === 3 && value > 0);
      });
      // UV adds a timestamp to the thumbnail's URL.
      await page.waitForFunction(
        (src) => {
          const thumb = document.querySelector("#thumb-0 img");
          return thumb?.src.startsWith(src) && thumb.naturalWidth > 0;
        },
        {},
        fixture("image-fixture-1-euclid-page-thumb.jpg")
      );
    },
  ],
  // UV loads the AV extension for any video, then falls back to mediaelement
  // if the manifest has no ranges, so this loads both.
  [
    "a video",
    fixture("captioned-video-manifest.json"),
    async (page) => {
      await expectViewer(page, "mediaelement");
      await page.waitForSelector(".mejs__container.mejs__video", {
        visible: true,
      });
      expect(
        await page.$eval(".mejs__mediaelement video", (video) => video.src)
      ).toBe("http://localhost:4444/test-fixtures/blackbird-feeding.mp4");
      await waitForPlayerIcons(page, ["play", "mute", "fullscreen"]);
      // UV's own captions control, which isn't one of the player's icons.
      await page.waitForSelector(".mejs__controls .captions-button", {
        visible: true,
      });
    },
  ],
  [
    "audio",
    "https://iiif.io/api/cookbook/recipe/0002-mvm-audio/manifest.json",
    async (page) => {
      await expectViewer(page, "mediaelement");
      await page.waitForSelector(".mejs__container.mejs__audio", {
        visible: true,
      });
      await waitForPlayerIcons(page, ["play", "mute"]);
    },
  ],
  [
    "a 3D model",
    fixture("model-manifest.json"),
    async (page) => {
      await expectViewer(page, "model-viewer");
      await page.waitForFunction(
        (src) => {
          const model = document.querySelector("model-viewer");
          return model?.src === src && model.loaded;
        },
        {},
        fixture("model-fixture-1-box.glb")
      );
    },
  ],
  // The same manifest as av_tests.js, as no local AV fixture has ranges.
  [
    "a video with a table of contents",
    "https://iiif.io/api/cookbook/recipe/0064-opera-one-canvas/manifest.json",
    async (page) => {
      await expectViewer(page, "av");
      await page.waitForSelector(".iiif-av-component .player", {
        visible: true,
      });
      await page.waitForSelector(".iiif-av-component video.anno");
    },
  ],
];

// Opens the manifest named in the page's URL.
const script = (from) => `
  import { init } from "${from}";
  init(document.getElementById("root"), {
    manifest: new URLSearchParams(location.search).get("manifest"),
  });
`;

const html = (head, scriptTag) => `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    ${head}
    <style>html, body, .uv { margin: 0; height: 100%; }</style>
  </head>
  <body>
    <div class="uv" id="root"></div>
    ${scriptTag}
  </body>
</html>
`;

const ESM_CSS = '<link rel="stylesheet" href="/esm/index.css" />';
const ESM_SCRIPT = '<script type="module" src="./app.js"></script>';

// Blocks workers made from blob: URLs. The PDF viewer's thumbnails need
// 'unsafe-eval', for their jsviews templates.
const STRICT_POLICY = `<meta http-equiv="Content-Security-Policy"
  content="script-src 'self' 'unsafe-eval'; worker-src 'self'" />`;

// Run `npm run build-es` first so dist/esm is current. The test server serves
// dist/, so pages in these folders are same-origin with the fixtures, whose
// manifests point at BASE_URL.
const PAGES = {
  // Bundles dist/esm (the package's "module" entry), the way an
  // implementation's esbuild build does.
  "esm-bundled": (dir) => {
    buildSync({
      stdin: {
        contents: `${script("universalviewer")}
          import "universalviewer/dist/esm/index.css";`,
        resolveDir: path.join(repoRoot, "npm-examples", "esbuild"),
        loader: "js",
      },
      outfile: path.join(dir, "bundle.js"),
      bundle: true,
      logLevel: "silent",
      alias: { universalviewer: repoRoot },
    });
    return html(
      '<link rel="stylesheet" href="./bundle.css" />',
      '<script src="./bundle.js"></script>'
    );
  },
  // Loads dist/esm in the browser as it is.
  "esm-direct": (dir) => {
    fs.writeFileSync(path.join(dir, "app.js"), script("/esm/index.js"));
    return html(ESM_CSS, ESM_SCRIPT);
  },
  "esm-strict-policy": (dir) => {
    fs.writeFileSync(path.join(dir, "app.js"), script("/esm/index.js"));
    return html(`${STRICT_POLICY}\n${ESM_CSS}`, ESM_SCRIPT);
  },
};

describe("ESM build in the browser", () => {
  let browser;
  let page;
  let problems;

  const pageDir = (name) => path.join(repoRoot, "dist", name);

  beforeAll(async () => {
    for (const [name, write] of Object.entries(PAGES)) {
      const dir = pageDir(name);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "index.html"), write(dir));
    }

    puppeteer = (await import("puppeteer")).default;
    browser = await puppeteer.launch({
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
  });

  afterAll(async () => {
    await browser?.close();
    for (const name of Object.keys(PAGES)) {
      fs.rmSync(pageDir(name), { recursive: true, force: true });
    }
  });

  beforeEach(async () => {
    page = await browser.newPage();
    page.setDefaultTimeout(15000);
    problems = [];
    page.on("pageerror", (error) =>
      problems.push(`error: ${error?.message ?? error}`)
    );
    // UV alerts "Unable to load manifest" if a viewer fails to load. An
    // unanswered alert blocks the page.
    page.on("dialog", async (dialog) => {
      problems.push(`alert: ${dialog.message()}`);
      await dialog.dismiss();
    });
    // Requests to other hosts, such as the fixtures' video, may fail.
    // "none" is the ID of UV's "no captions" option, which the player requests
    // as if it were a captions file (MediaElementCenterPanel), in every build.
    const onFailure = (url, reason) => {
      if (url.startsWith(BASE_URL) && !url.endsWith("/none"))
        problems.push(`${reason} ${url}`);
    };
    page.on("response", (response) => {
      if (response.status() >= 400)
        onFailure(response.url(), response.status());
    });
    // The browser cancels a media request once it has buffered enough, which
    // isn't a failure.
    page.on("requestfailed", (request) => {
      if (
        request.resourceType() === "media" &&
        request.failure()?.errorText === "net::ERR_ABORTED"
      )
        return;
      onFailure(request.url(), "failed");
    });
  });

  afterEach(async () => {
    await page.close();
  });

  const open = (name, manifest) =>
    // With the trailing slash, as serve redirects index.html to the folder
    // without one, which would break the page's relative URLs.
    page.goto(`${BASE_URL}/${name}/?manifest=${encodeURIComponent(manifest)}`, {
      waitUntil: "domcontentloaded",
    });

  // Runs a wait, and reports the page's problems along with a timeout, as
  // they usually explain it.
  const expectReady = async (wait) => {
    const failure = await Promise.resolve(wait(page)).then(
      () => null,
      (error) => error.message
    );
    expect({ failure, problems }).toEqual({ failure: null, problems: [] });
  };

  describe.each([
    ["bundled by an implementation", "esm-bundled"],
    ["loaded without a bundler", "esm-direct"],
  ])("%s", (_description, name) => {
    it.each(CASES)("opens %s", async (_type, manifest, wait) => {
      await open(name, manifest);
      await expectReady(wait);
    });

    it("shows UV's version in the settings", async () => {
      await open(name, PDF_MANIFEST);
      await expectReady(waitForPdf);
      await page.click("button.settings");
      await expectReady((p) =>
        p.waitForSelector(".overlay.settings .version", { visible: true })
      );
      expect(
        await page.$eval(".overlay.settings .version", (el) => el.textContent)
      ).toBe(`v${version}`);
    });
  });

  // A site's Content-Security-Policy can block the blob: URL that UV starts
  // the pdf.js worker from. UV then runs pdf.js on the page's main thread.
  describe("with blob: workers blocked", () => {
    it.each(CASES.slice(0, 2))("opens %s", async (_type, manifest, wait) => {
      await open("esm-strict-policy", manifest);
      await expectReady(wait);
      expect(page.workers()).toEqual([]);
    });
  });
});
