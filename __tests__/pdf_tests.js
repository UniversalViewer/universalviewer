let puppeteer;
const { BASE_URL } = require("../scripts/tests/testBaseUrl");
const {
  viewerUrl,
  waitForPdf,
  waitForScannedPdf,
} = require("../scripts/tests/testViewer");

// Local multi-file PDF manifest (three single-page PDFs) for PDF-specific
// behaviour, modelled on the Villanova manifest vudl:294631.
const PDF_MULTI_FILE_MANIFEST = `${BASE_URL}/test-fixtures/pdf-multi-file-manifest.json`;

// A PDF whose images are JPEG 2000, CCITT fax and JBIG2, which pdf.js decodes
// with WebAssembly.
const PDF_SCANNED_MANIFEST = `${BASE_URL}/test-fixtures/pdf-scanned-manifest.json`;

describe("Universal Viewer", () => {
  let browser;
  let page;

  beforeAll(async () => {
    puppeteer = (await import("puppeteer")).default;
    browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    page = await browser.newPage();
  });

  afterAll(async () => {
    await browser.close();
  });

  // PDF MANIFEST TEST
  describe("PDF manifest", () => {
    beforeEach(async () => {
      await page.goto(viewerUrl(PDF_MULTI_FILE_MANIFEST), {
        waitUntil: "domcontentloaded",
      });
    });

    it("loads PDF manifest successfully", async () => {
      expect(page.url()).toContain(encodeURIComponent(PDF_MULTI_FILE_MANIFEST));

      await page.waitForSelector(".uv", { visible: true });

      await page.waitForFunction(() => {
        return document.querySelectorAll("iframe").length > 0;
      });

      const viewerFrame = page.frames().find((f) => {
        const url = f.url();

        return (
          url.includes("uv.html") ||
          url.includes("viewer") ||
          url.includes("manifest")
        );
      });

      expect(viewerFrame).toBeTruthy();

      await viewerFrame.waitForSelector("canvas", { visible: true });

      const canvasInfo = await viewerFrame.evaluate(() => {
        const canvas = document.querySelector("canvas");

        if (!canvas) return null;
        return {
          width: canvas.width,
          height: canvas.height,
        };
      });
      expect(canvasInfo).not.toBeNull();
      expect(canvasInfo.width).toBeGreaterThan(0);
      expect(canvasInfo.height).toBeGreaterThan(0);

      const pageText = await viewerFrame.evaluate(
        () => document.body.innerText
      );

      expect(pageText).not.toContain("Unable to load");
      expect(pageText).not.toContain("Error loading");
    });

    it("shows multiple PDF files in the sidebar and allows navigation", async () => {
      // In a fresh browser session the left panel opens automatically
      // (panelOpen defaults to true), so wait for it rather than clicking
      // the expand button, which is only visible while the panel is closed.
      await page.waitForSelector(".leftPanel.open", { visible: true });

      await page.waitForSelector(".thumb", { visible: true });

      const thumbs = await page.$$(".thumb");

      expect(thumbs.length).toBeGreaterThan(1);
      await thumbs[1].click();

      await page.waitForFunction(() => window.location.href.includes("cv=1"));

      expect(page.url()).toContain("cv=1");
    });

    it("can collapse and re-expand the sidebar with the expand button", async () => {
      // The sidebar opens automatically, so collapse it first to make the
      // expand button available. The open-finished class is toggled once
      // the panel animation completes.
      await page.waitForSelector(".leftPanel.open-finished", {
        visible: true,
      });
      await page.click(".leftPanel button.collapseButton");

      // Collapsed: the panel content hides and the expand button appears.
      await page.waitForFunction(() => {
        const panel = document.querySelector(".leftPanel");
        return panel && !panel.classList.contains("open-finished");
      });
      await page.waitForSelector(".leftPanel button.expandButton", {
        visible: true,
      });
      await page.waitForSelector(".leftPanel .tabs", { hidden: true });

      expect(
        await page.$eval(".leftPanel button.expandButton", (btn) =>
          btn.getAttribute("aria-expanded")
        )
      ).toBe("false");

      await page.click(".leftPanel button.expandButton");

      // Expanded again: the panel reopens and the thumbnails are visible.
      await page.waitForSelector(".leftPanel.open-finished", {
        visible: true,
      });
      await page.waitForSelector(".thumb", { visible: true });

      expect(
        await page.$eval(".leftPanel", (el) => el.classList.contains("open"))
      ).toBe(true);
      expect(
        await page.$eval(".leftPanel button.expandButton", (btn) =>
          btn.getAttribute("aria-expanded")
        )
      ).toBe("true");
    });

    // The paging buttons are icons named by a .sr-only label
    // (scaffolding.less), which must be hidden on screen but not from
    // assistive technology.
    it("hides the paging button labels visually but keeps them as names", async () => {
      const button = await page.waitForSelector("button.paging.next", {
        visible: true,
      });
      const label = await button.$eval(".sr-only", (el) => {
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return {
          text: el.textContent.trim(),
          width: box.width,
          height: box.height,
          display: style.display,
          clipPath: style.clipPath,
        };
      });

      expect(label.width).toBeLessThanOrEqual(1);
      expect(label.height).toBeLessThanOrEqual(1);
      expect(label.display).not.toBe("none");
      expect(label.clipPath).toBe("inset(50%)");
      const { name } = await page.accessibility.snapshot({ root: button });
      expect(name).toBe(label.text);
    });
  });

  // UV bundles pdf.js, its worker and its image decoders, and lazy-loads them
  // as webpack chunks (usePdfJs defaults to true).
  describe("pdf.js", () => {
    let pdfPage;
    let requests;

    beforeEach(async () => {
      pdfPage = await browser.newPage();
      requests = [];
      pdfPage.on("request", (request) => requests.push(request.url()));
    });

    const open = (manifest) =>
      pdfPage.goto(viewerUrl(manifest), { waitUntil: "domcontentloaded" });

    afterEach(async () => {
      await pdfPage.close();
    });

    // CVE-2024-4367 (GHSA-wgrm-67xf-hhpq): pdf.js <= 4.1.392 can run
    // JavaScript from a malicious PDF.
    it("uses a pdf.js version newer than 4.1.392", () => {
      const { version } = require("pdfjs-dist/package.json");
      const [major, minor, patch] = version.split(".").map(Number);
      const isPatched =
        major > 4 ||
        (major === 4 && (minor > 1 || (minor === 1 && patch > 392)));

      expect(isPatched).toBe(true);
    });

    it("runs the bundled pdf.js in a worker, with no separate worker file", async () => {
      await open(PDF_MULTI_FILE_MANIFEST);
      await waitForPdf(pdfPage);

      expect(pdfPage.workers().map((worker) => worker.url())).toEqual([
        expect.stringMatching(/^blob:/),
      ]);
      expect(requests).toContainEqual(
        expect.stringMatching(/\/pdfjs\.[0-9a-f]+\.js$/)
      );
      expect(requests).not.toContainEqual(
        expect.stringMatching(/pdf\.worker|cdnjs\.cloudflare\.com/)
      );
    });

    it("draws the JPEG 2000, CCITT and JBIG2 images in a scanned PDF", async () => {
      await open(PDF_SCANNED_MANIFEST);
      await waitForScannedPdf(pdfPage);
    });

    it("opens the next PDF after pdf.js fails to download", async () => {
      const isWorkerChunk = (url) => /\/pdfjs-worker\.[0-9a-f]+\.js$/.test(url);
      let blocked = false;
      await pdfPage.setRequestInterception(true);
      pdfPage.on("request", (request) => {
        if (!blocked && isWorkerChunk(request.url())) {
          blocked = true;
          request.abort();
        } else {
          request.continue();
        }
      });
      const loadError = new Promise((resolve) =>
        pdfPage.once("pageerror", resolve)
      );

      await open(PDF_MULTI_FILE_MANIFEST);
      expect((await loadError).message).toContain("pdfjs-worker");

      await pdfPage.waitForSelector(".thumb", { visible: true });
      const thumbs = await pdfPage.$$(".thumb");
      await thumbs[1].click();
      await waitForPdf(pdfPage);

      expect(requests.filter(isWorkerChunk)).toHaveLength(2);
    });
  });
});
