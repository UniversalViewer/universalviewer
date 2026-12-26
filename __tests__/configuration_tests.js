let puppeteer;
const fs = require("fs");
const path = require("path");
const { BASE_URL } = require("../scripts/tests/testBaseUrl");
const {
  afterDoubleClickDebounce,
  annotationTargets,
  waitForAnnotationOn,
  doubleClickViewer,
  settledPanelWidths,
  viewerUrl,
  waitForOneUp,
  waitForPlayerIcons,
} = require("../scripts/tests/testViewer");
const FIRST_THUMB_SRC =
  "https://iiif.wellcomecollection.org/image/b18035723_0001.JP2/full/90,/0/default.jpg";

// Local paged book of static images; see image_tests.js for its IIIF
// Cookbook recipes.
const IMAGE_BOOK_MANIFEST = `${BASE_URL}/test-fixtures/image-paged-book-manifest.json`;

let browser;
let page;

// Applies custom config through the examples page's Configuration tab:
// the #customConfig JSON is merged into the viewer config by a
// uv.on("configure") handler when the Apply Configurations button
// re-initialises the viewer.
const applyCustomConfig = async (config) => {
  await page.evaluate((cfg) => {
    document.getElementById("customConfig").value = cfg;
    document.getElementById("clearStorageCheckbox").checked = true;
    document.getElementById("setConfigButton").click();
  }, JSON.stringify(config));
};

describe("Configuration options", () => {
  beforeAll(async () => {
    puppeteer = (await import("puppeteer")).default;
    browser = await puppeteer.launch();
    page = await browser.newPage();
  });

  afterAll(async () => {
    await browser.close();
  });

  describe("thumb cache invalidation", () => {
    beforeEach(async () => {
      await page.goto(BASE_URL);
      await page.waitForSelector("#thumb-0 img");
    });

    it("when set to false does not provide timestamp", async () => {
      await applyCustomConfig({
        modules: {
          contentLeftPanel: {
            options: { thumbsCacheInvalidation: { enabled: false } },
          },
        },
      });

      // wait for the viewer to re-render thumbs without the timestamp
      await page.waitForFunction(
        (src) => {
          const img = document.querySelector("#thumb-0 img");
          return img && img.src === src;
        },
        {},
        FIRST_THUMB_SRC
      );

      const imageSrc = await page.$eval("#thumb-0 img", (e) => e.src);
      expect(imageSrc).toEqual(FIRST_THUMB_SRC);
    });

    it("has a configurable parameter type", async () => {
      await applyCustomConfig({
        modules: {
          contentLeftPanel: {
            options: { thumbsCacheInvalidation: { paramType: "#" } },
          },
        },
      });

      // wait for the viewer to re-render thumbs with a #t= timestamp
      await page.waitForFunction(
        (src) => {
          const img = document.querySelector("#thumb-0 img");
          return img && img.src.startsWith(`${src}#t=`);
        },
        {},
        FIRST_THUMB_SRC
      );

      const imageSrc = await page.$eval("#thumb-0 img", (e) => e.src);
      expect(imageSrc).toEqual(
        expect.stringContaining(`${FIRST_THUMB_SRC}#t=`)
      );
    });
  });

  // The examples page turns on doubleClickAnnotationEnabled and adds each
  // published double-click target to #iiif_annotations. Custom config is
  // merged after the page's own, so it can turn the option off again.
  describe("double-click annotation", () => {
    // Changing only the #hash doesn't reload the page, so start each test on
    // a fresh one. The header hides the paging buttons below 1280px.
    beforeEach(async () => {
      await page.close();
      page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800 });
      await page.goto(
        `${BASE_URL}#?manifest=${encodeURIComponent(IMAGE_BOOK_MANIFEST)}`
      );
      await page.waitForSelector("#thumb-0 img");
    });

    // UV defaults doubleClickAnnotationEnabled to false; the examples page
    // turns it on.
    it("starts in one-up and publishes when pagingEnabled is false", async () => {
      await applyCustomConfig({ options: { pagingEnabled: false } });
      await waitForOneUp(page);
      await doubleClickViewer(page);
      await waitForAnnotationOn(page, "p1");

      const targets = await annotationTargets(page);
      expect(targets).toHaveLength(1);
      expect(targets[0]).toMatch(/\/canvas\/p1#xywh=\d+,\d+,1,1$/);
    });

    // Same setup as the test above, which shows it publishes with the option
    // on. Nothing reloads the viewer between the double-click and the check,
    // because a reload drops a pending publish and clears #iiif_annotations.
    it("publishes nothing when doubleClickAnnotationEnabled is false", async () => {
      await applyCustomConfig({
        options: { pagingEnabled: false },
        modules: {
          openSeadragonCenterPanel: {
            options: { doubleClickAnnotationEnabled: false },
          },
        },
      });
      await waitForOneUp(page);
      await doubleClickViewer(page);
      await afterDoubleClickDebounce(page);

      expect(await annotationTargets(page)).toEqual([]);
    });
  });

  describe("side panel widths", () => {
    const LEFT_WIDTHS = { panelCollapsedWidth: 60, panelExpandedWidth: 400 };
    const RIGHT_WIDTHS = { panelCollapsedWidth: 50, panelExpandedWidth: 350 };

    const applyPanelConfig = async (panelOpen) => {
      await page.$eval(".mainPanel", (el) => {
        el.dataset.stale = "";
      });
      await applyCustomConfig({
        modules: {
          contentLeftPanel: { options: { ...LEFT_WIDTHS, panelOpen } },
          moreInfoRightPanel: { options: { ...RIGHT_WIDTHS, panelOpen } },
        },
      });
    };

    // The panels only sit beside the content from 768px up.
    beforeEach(async () => {
      await page.close();
      page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800 });
      await page.goto(viewerUrl(IMAGE_BOOK_MANIFEST));
      await page.waitForSelector("#thumb-0 img");
    });

    it.each([
      ["expanded", true, { left: 400, right: 350 }],
      ["collapsed", false, { left: 60, right: 50 }],
    ])("uses the configured %s widths", async (state, panelOpen, expected) => {
      await applyPanelConfig(panelOpen);

      expect(await settledPanelWidths(page, panelOpen)).toEqual(expected);
    });
  });

  // UV draws the audio and video player's buttons with its own icons unless
  // iconSprite names another file.
  describe("iconSprite", () => {
    const CUSTOM_ICONS = "custom-icons.svg";
    // The test server serves dist/, so this is next to the examples page.
    const customIconsFile = path.resolve(__dirname, "../dist", CUSTOM_ICONS);

    const iconFiles = () =>
      page.$$eval(".mejs__controls use", (uses) => [
        ...new Set(
          uses.map((use) => use.getAttribute("xlink:href").split("#")[0])
        ),
      ]);

    beforeAll(() => {
      fs.copyFileSync(
        require.resolve("mediaelement/build/mejs-controls.svg"),
        customIconsFile
      );
    });

    afterAll(() => {
      fs.rmSync(customIconsFile, { force: true });
    });

    beforeEach(async () => {
      await page.close();
      page = await browser.newPage();
    });

    it.each([
      ["video", `${BASE_URL}/test-fixtures/captioned-video-manifest.json`],
      [
        "audio",
        "https://iiif.io/api/cookbook/recipe/0002-mvm-audio/manifest.json",
      ],
    ])("draws the icons from that file for %s", async (type, manifest) => {
      await page.goto(viewerUrl(manifest));
      await page.waitForSelector(`.mejs__container.mejs__${type}`);
      await waitForPlayerIcons(page, ["play", "mute"]);
      expect(await iconFiles()).toEqual([""]);

      await applyCustomConfig({
        modules: {
          mediaElementCenterPanel: { options: { iconSprite: CUSTOM_ICONS } },
        },
      });

      // Wait for the viewer to create the player again.
      await page.waitForSelector(
        `.mejs__${type} .mejs__controls use[*|href^="${CUSTOM_ICONS}#"]`
      );
      await waitForPlayerIcons(page, ["play", "mute"]);
      expect(await iconFiles()).toEqual([CUSTOM_ICONS]);
    });
  });
});
