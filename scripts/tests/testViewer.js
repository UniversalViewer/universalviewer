const { BASE_URL } = require("./testBaseUrl");

const oneUpButton = ".btn.imageBtn.one-up";

// The viewer publishes a double-click 100ms later (the debounce in
// OpenSeadragonCenterPanel). Browsers run timers with an equal delay in
// the order they were set, so this resolves after any pending publish.
const afterDoubleClickDebounce = (page) =>
  page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));

// Pulls #iiif_annotations element
const annotationTargets = (page) =>
  page.$eval("#iiif_annotations", (el) =>
    el.value ? JSON.parse(el.value).map(({ target }) => target) : []
  );

// Waits for annotations to be in the querySelector
const waitForAnnotationOn = (page, canvas) =>
  page.waitForFunction(
    (path) => document.querySelector("#iiif_annotations").value.includes(path),
    {},
    `/canvas/${canvas}#`
  );

// Waits for page to finish loadding and then double click action.
const doubleClickViewer = async (page) => {
  await page.waitForSelector(".openseadragon-canvas", { visible: true });
  const box = await (await page.$(".openseadragon-canvas")).boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  // Nothing may cover the viewer at the point of double-click.
  const onViewer = await page.evaluate(
    (px, py) =>
      !!document.elementFromPoint(px, py)?.closest(".openseadragon-canvas"),
    x,
    y
  );
  expect(onViewer).toBe(true);
  await page.mouse.click(x, y, { count: 2 });
};

// The center panel titles the player above the media. The mediaelement panel
// uses the manifest's label (MediaElementCenterPanel.createUI), while the AV
// panel uses the current range's label, falling back to the canvas'
// (AVCenterPanel._setTitle).
const expectPanelTitle = async (page, expected) => {
  await page.waitForSelector(".centerPanel h1.title", { visible: true });
  await page.waitForFunction(() => {
    const title = document.querySelector(".centerPanel h1.title");
    return title && title.textContent.trim().length > 0;
  });

  const title = await page.$eval(".centerPanel h1.title", (el) =>
    el.textContent.trim()
  );
  expect(title).toBe(expected);
};

// The examples page URL that opens manifestUrl, optionally with locales.
const viewerUrl = (manifestUrl, locales) => {
  const url = `${BASE_URL}#?manifest=${encodeURIComponent(manifestUrl)}`;
  return locales ? `${url}&locales=${locales}` : url;
};

// Wait for One-Up View to fully load.
const waitForOneUp = (page) =>
  page.waitForFunction(
    (sel) =>
      document.querySelector(sel)?.getAttribute("aria-pressed") === "true",
    {},
    oneUpButton
  );

// The widths of the side panels once the viewer has opened them, or created
// them closed. The viewer marked data-stale is about to be replaced.
const settledPanelWidths = async (page, open) => {
  const main = await page.waitForFunction(
    (isOpen) => {
      const mainPanel = document.querySelector(".mainPanel:not([data-stale])");
      const settled = [".leftPanel", ".rightPanel"].every((name) =>
        mainPanel?.querySelector(
          isOpen ? `${name}.open-finished` : `${name}:not(.open) .expandButton`
        )
      );
      return settled && !mainPanel.getAnimations().length && mainPanel;
    },
    {},
    open
  );
  return main.evaluate((mainPanel) => {
    const width = (name) =>
      mainPanel.querySelector(name).getBoundingClientRect().width;
    return { left: width(".leftPanel"), right: width(".rightPanel") };
  });
};

// Waits for pdf.js to draw something in each of the page's parts, which are
// equal horizontal bands. pdf.js paints the page white first, and leaves an
// image it can't decode white, so only pixels that aren't white count.
const waitForPdf = (page, parts = 1) =>
  page.waitForFunction(
    (count) => {
      const canvas = document.querySelector(".pdfContainer canvas");
      if (!canvas || !canvas.width || !canvas.height) return false;
      const height = Math.floor(canvas.height / count);
      return Array.from({ length: count }, (_, part) =>
        canvas
          .getContext("2d")
          .getImageData(0, part * height, canvas.width, height)
      ).every(({ data }) => {
        for (let i = 0; i < data.length; i += 4) {
          const isWhite =
            data[i] === 255 && data[i + 1] === 255 && data[i + 2] === 255;
          if (data[i + 3] > 0 && !isWhite) return true;
        }
        return false;
      });
    },
    {},
    parts
  );

// Waits for the mediaelement player to draw these icons on its buttons, such
// as "play". An icon whose shape can't be found still has its <svg>, but
// nothing in it to measure.
const waitForPlayerIcons = (page, icons) =>
  page.waitForFunction(
    (names) =>
      names.every((name) => {
        const use = document.querySelector(
          `.mejs__controls .mejs__icon-${name} use`
        );
        return use && use.getBBox().width > 0;
      }),
    {},
    icons
  );

// pdf-fixture-4-scan.pdf has one image in each third of its page: JPEG 2000,
// CCITT fax and JBIG2.
const waitForScannedPdf = (page) => waitForPdf(page, 3);

module.exports = {
  afterDoubleClickDebounce,
  annotationTargets,
  waitForAnnotationOn,
  doubleClickViewer,
  expectPanelTitle,
  settledPanelWidths,
  viewerUrl,
  waitForOneUp,
  waitForPdf,
  waitForPlayerIcons,
  waitForScannedPdf,
};
