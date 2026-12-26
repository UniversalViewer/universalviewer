let puppeteer;
const { BASE_URL } = require("../scripts/tests/testBaseUrl");
const { viewerUrl } = require("../scripts/tests/testViewer");
const enGB = require("../src/locales/en-GB.json");
const deDE = require("../src/locales/de-DE.json");
const imageCollection = require("../src/test-fixtures/image-collection.json");

// The test server (serve dist) answers a missing file with a real HTTP 404
const MISSING_MANIFEST = `${BASE_URL}/test-fixtures/missing-manifest.json`;
// Holds two manifests, so manifest index 5 doesn't exist.
const IMAGE_COLLECTION = `${BASE_URL}/test-fixtures/image-collection.json`;
// m is the manifest index (URLAdapter.getInitialData).
const MISSING_INDEX_URL = `${viewerUrl(IMAGE_COLLECTION)}&m=5`;
// Never served: the offline test fails its request before it is sent.
const OFFLINE_MANIFEST = `${BASE_URL}/test-fixtures/offline-manifest.json`;

let browser;
let page;
let dialogs;

// Waits until the viewer shows a load error or opens a dialog, whichever
// comes first, so a test fails quickly either way.
const waitForLoadErrorOrDialog = () =>
  Promise.race([
    page.waitForSelector(".uv-load-error", { timeout: 15000 }).catch(() => {}),
    new Promise((resolve) => page.once("dialog", resolve)),
  ]);

// Resolves with UV's error event, read from the live object in the page so
// that the original Error keeps its message (JSON drops it). UV.init logs
// each error event: uv.on("error") in Init.ts calls console.error(message).
// The handler also logs the raw Error, which isn't the event.
// Call before navigating.
const nextErrorEvent = () =>
  new Promise((resolve) => {
    page.on("console", async (msg) => {
      if (msg.type() !== "error" || msg.args().length !== 1) {
        return;
      }
      const detail = await msg.args()[0].evaluate((event) => {
        if (!event || event instanceof Error || !("error" in event)) {
          return null;
        }
        const error = event.error;
        return {
          fields: Object.keys(event).sort(),
          message: event.message,
          url: event.url,
          status: event.status,
          index: event.index,
          error: {
            isError: error instanceof Error,
            message: error.message,
            url: error.url,
            status: error.status,
            index: error.index,
          },
        };
      });
      if (detail) {
        resolve(detail);
      }
    });
  });

const withTimeout = (promise, label) =>
  Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(label), 15000)),
  ]);

// Opens url and returns the load-error message the viewer shows, after
// checking that no alert opened instead.
const loadErrorMessageAt = async (url) => {
  await page.goto(url);
  await waitForLoadErrorOrDialog();
  expect(dialogs).toEqual([]);
  return page.$eval(".uv-load-error", (el) => el.textContent.trim());
};

const EVENT_FIELDS = ["error", "index", "message", "status", "url"];

describe("Manifest load errors", () => {
  beforeAll(async () => {
    puppeteer = (await import("puppeteer")).default;
    browser = await puppeteer.launch();
  });

  afterAll(async () => {
    await browser.close();
  });

  beforeEach(async () => {
    page = await browser.newPage();
    dialogs = [];
    page.on("dialog", async (dialog) => {
      dialogs.push(dialog.message());
      await dialog.dismiss();
    });
  });

  afterEach(async () => {
    await page.close();
  });

  it("shows the not-found message in the viewer, not an alert, for a 404", async () => {
    const message = await loadErrorMessageAt(viewerUrl(MISSING_MANIFEST));

    expect(message).toBe(enGB.$manifestNotFound);
  });

  it("shows the message in the requested locale", async () => {
    const message = await loadErrorMessageAt(
      viewerUrl(MISSING_MANIFEST, "de-DE")
    );

    expect(message).toBe(deDE.$manifestNotFound);
    expect(message).not.toBe(enGB.$manifestNotFound);
  });

  it("fires the error event with all five fields for a 404", async () => {
    const errorEvent = nextErrorEvent();
    await page.goto(viewerUrl(MISSING_MANIFEST));
    const detail = await withTimeout(errorEvent, "no error event");

    expect(detail).toEqual({
      fields: EVENT_FIELDS,
      message: enGB.$manifestNotFound,
      url: MISSING_MANIFEST,
      status: 404,
      // Only set for a missing manifest or collection index.
      index: undefined,
      // The Error manifesto rejects with: its message is the HTTP status text.
      error: {
        isError: true,
        message: "Not Found",
        url: MISSING_MANIFEST,
        status: 404,
        index: undefined,
      },
    });
  });

  it("shows the index message when the manifest index isn't in the collection", async () => {
    const message = await loadErrorMessageAt(MISSING_INDEX_URL);

    expect(message).toBe(enGB.$manifestIndexNotFound);
  });

  it("fires the error event with all five fields for a missing index", async () => {
    const errorEvent = nextErrorEvent();
    await page.goto(MISSING_INDEX_URL);
    const detail = await withTimeout(errorEvent, "no error event");

    // manifesto reports the collection's own id (Collection.getManifestByIndex).
    expect(detail).toEqual({
      fields: EVENT_FIELDS,
      message: enGB.$manifestIndexNotFound,
      url: imageCollection.id,
      // Only set for HTTP errors.
      status: undefined,
      index: 5,
      error: {
        isError: true,
        message: "Manifest index not found",
        url: imageCollection.id,
        status: undefined,
        index: 5,
      },
    });
  });

  describe("when the connection drops as the manifest is requested", () => {
    // From the manifest request on, every request fails, including the
    // files UV loads only when needed: the default extension and the locale
    // file that hold the translated messages.
    beforeEach(async () => {
      let offline = false;
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        if (request.url() === OFFLINE_MANIFEST) {
          offline = true;
        }
        if (offline) {
          request.abort("internetdisconnected");
        } else {
          request.continue();
        }
      });
    });

    it("still shows the network message, in English", async () => {
      const message = await loadErrorMessageAt(viewerUrl(OFFLINE_MANIFEST));

      expect(message).toBe(enGB.$manifestNetworkError);
    });

    it("still fires the error event", async () => {
      const errorEvent = nextErrorEvent();
      await page.goto(viewerUrl(OFFLINE_MANIFEST));
      const detail = await withTimeout(errorEvent, "no error event");

      expect(detail).toEqual(
        expect.objectContaining({
          message: enGB.$manifestNetworkError,
          url: OFFLINE_MANIFEST,
        })
      );
    });
  });
});
