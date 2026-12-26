let puppeteer;
const { BASE_URL } = require("../../scripts/tests/testBaseUrl");
const {
  viewerUrl,
  closeAttribution,
  waitUntilStill,
} = require("../../scripts/tests/testViewer");
const { asFirefox, playsHlsNatively } = require("../../scripts/tests/testHls");

// One HLS stream that offers several versions of the media: its primary
// playlist gives two variants, one for small players (640x360, listed first)
// and one for large (1920x1080), and two audio renditions, English (the
// default, carried in each variant) and German (a playlist of its own).
// mediaelement and the AV component play it with UV's hls.js (in Chrome, and
// in Firefox, mocked here in Chrome), which fetches only the variant the
// player is big enough to show, and only the default rendition. In Safari
// the browser's own player chooses, not UV, so it isn't tested here. Every
// playlist plays the same recording in four segments (byte ranges of it),
// tagged with its variant or rendition (?variant=low, ?variant=high,
// ?rendition=de).
const fixture = (name) => `${BASE_URL}/test-fixtures/${name}`;

// The small variant's size: hls.js fetches the smallest variant at least as
// big as the player.
const LOW_SIZE = 640;
// The variants, by their names in the playlists.
const VARIANTS = { low: "small", high: "large" };

// The player is narrower than the small variant, as is the page.
const SMALL = {
  size: "a player smaller than the small variant",
  viewport: { width: 600, height: 450 },
  fetched: "low",
  notFetched: "high",
};
// The player is wider than the small variant.
const LARGE = {
  size: "a player larger than the small variant",
  viewport: { width: 2560, height: 1440 },
  fetched: "high",
  notFetched: "low",
};

const PLAYERS = [
  {
    player: "mediaelement (manifests without ranges)",
    manifest: "hls-variants-manifest.json",
    play: ".mejs__playpause-button button",
    media: ".centerPanel video",
    sizes: [
      SMALL,
      // The player is narrower than the small variant, but the page is
      // wider. UV fits the player in the center panel before hls.js chooses
      // its first variant, so it doesn't choose by the page's width.
      {
        size: "a player smaller than the small variant, in a page wider than it",
        viewport: { width: 700, height: 500 },
        fetched: "low",
        notFetched: "high",
      },
      LARGE,
    ],
  },
  {
    player: "the AV component (manifests with ranges)",
    manifest: "ranges-hls-variants-manifest.json",
    play: ".iiif-av-component .controls-container button:has(.av-icon-play)",
    media: ".iiif-av-component video.anno",
    sizes: [
      SMALL,
      // The player is narrower than the small variant, but the page is
      // wider. The player is hidden until its media is ready, so hls.js
      // starts by the size the AV component expects it to be shown at, but
      // UV's left panel opens after that, making it smaller: hls.js may fetch
      // one segment of the large variant (it buffers only enough to start
      // while the player is hidden), then the small variant once it's shown.
      {
        size: "a player smaller than the small variant, in a page wider than it",
        viewport: { width: 1000, height: 700 },
        fetched: "low",
        notFetched: "high",
        notFetchedSegmentsAllowed: 1,
      },
      LARGE,
    ],
  },
];

const BROWSERS = [
  { browser: "in Chrome", asFirefox: false },
  { browser: "as in Firefox", asFirefox: true },
];

const CASES = PLAYERS.flatMap(({ sizes, ...player }) =>
  sizes.flatMap((size) =>
    BROWSERS.map((browser) => ({ ...player, ...size, ...browser }))
  )
);

describe.each(CASES)(
  "HLS variants and renditions in $player, with $size, $browser",
  (media) => {
    let browser;
    let page;
    // Every URL requested, decoded.
    let requests;

    // The requests for one variant or rendition: its playlist, and its
    // segments.
    const playlistRequests = (name) =>
      requests.filter((url) => url.endsWith(`/hls-variants/${name}.m3u8`));
    const segmentRequests = (name) =>
      requests.filter((url) =>
        url.endsWith(name === "de" ? "?rendition=de" : `?variant=${name}`)
      );

    beforeAll(async () => {
      puppeteer = (await import("puppeteer")).default;
      browser = await puppeteer.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      });

      // Opens the manifest as a new visitor, noting every request, and plays
      // it until it's 0.5 seconds in.
      const context = await browser.createBrowserContext();
      page = await context.newPage();
      await page.setViewport({ ...media.viewport, deviceScaleFactor: 1 });
      requests = [];
      page.on("request", (request) =>
        requests.push(decodeURIComponent(request.url()))
      );
      if (media.asFirefox) {
        await asFirefox(page);
      }
      await page.goto(viewerUrl(fixture(media.manifest)), {
        waitUntil: "domcontentloaded",
      });
      expect(await playsHlsNatively(page)).toBe(!media.asFirefox);
      await page.waitForSelector(media.play, { visible: true });
      await page.$$eval(media.media, (elements) =>
        elements.forEach((element) => (element.muted = true))
      );
      await closeAttribution(page);
      await waitUntilStill(page, media.play);
      await page.click(media.play);
      await page.waitForFunction(
        (selector) =>
          Array.from(document.querySelectorAll(selector)).some(
            (element) => !element.paused && element.currentTime > 0.5
          ),
        { timeout: 20000 },
        media.media
      );
      // hls.js buffers ahead: once it has buffered to the end, it has chosen
      // a variant for every segment.
      await page.waitForFunction(
        (selector) =>
          Array.from(document.querySelectorAll(selector)).some(
            ({ buffered, duration }) =>
              buffered.length > 0 &&
              buffered.end(buffered.length - 1) >= duration - 0.5
          ),
        { timeout: 20000 },
        media.media
      );
    }, 60000);

    afterAll(async () => {
      await browser.close();
    });

    it("has the player's size the case is for", async () => {
      // The one shown: the AV component hides media until it's ready.
      const width = await page.$$eval(media.media, (elements) =>
        Math.max(...elements.map((element) => element.clientWidth))
      );
      if (media.fetched === "high") {
        expect(width).toBeGreaterThan(LOW_SIZE);
      } else {
        expect(width).toBeLessThanOrEqual(LOW_SIZE);
      }
    });

    it(`plays the ${VARIANTS[media.fetched]} variant`, () => {
      expect(playlistRequests(media.fetched)).toHaveLength(1);
      expect(segmentRequests(media.fetched).length).toBeGreaterThan(0);
    });

    if (media.notFetchedSegmentsAllowed) {
      it(`fetches at most ${media.notFetchedSegmentsAllowed} segment of the ${VARIANTS[media.notFetched]} variant`, () => {
        expect(segmentRequests(media.notFetched).length).toBeLessThanOrEqual(
          media.notFetchedSegmentsAllowed
        );
      });
    } else {
      it(`doesn't fetch the ${VARIANTS[media.notFetched]} variant`, () => {
        expect(playlistRequests(media.notFetched)).toEqual([]);
        expect(segmentRequests(media.notFetched)).toEqual([]);
      });
    }

    it("doesn't fetch the audio rendition that isn't the default", () => {
      expect(playlistRequests("de")).toEqual([]);
      expect(segmentRequests("de")).toEqual([]);
    });
  }
);
