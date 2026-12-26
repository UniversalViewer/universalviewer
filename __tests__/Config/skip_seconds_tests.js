let puppeteer;
const { BASE_URL } = require("../../scripts/tests/testBaseUrl");
const {
  viewerUrl,
  applyConfig,
  closeAttribution,
  waitUntilStill,
} = require("../../scripts/tests/testViewer");
const avConfig = require("../../src/content-handlers/iiif/extensions/uv-av-extension/config/config.json");

// A host's skipSeconds option for the avCenterPanel: how far the AV
// component's fast forward and fast rewind buttons jump, and the number in
// their names, in the user's language. It's a whole number of seconds from 2
// to 30: a number (or a string holding one, as config values are often
// quoted) is rounded and clamped to that range, and anything else is the
// default, the AV extension config's own skipSeconds (see
// __tests__/AudioVisual/skip_seconds_tests.ts). The config is applied through
// the examples page's Configuration tab, which starts the viewer again with
// it, as a host's uv.on("configure") would.
//
// Only the AV component (manifests with ranges) is tested: the mediaelement
// player (manifests without ranges) has no fast forward or fast rewind
// buttons yet, so has nothing for skipSeconds to set.
const MANIFEST = `${BASE_URL}/test-fixtures/ranges-captioned-video-manifest.json`;

const PLAYER = ".iiif-av-component .player:not([style*='none'])";
const FORWARD = "button:has(.av-icon-fast-forward)";
const REWIND = "button:has(.av-icon-fast-rewind)";
const TIME = ".canvas-time";

// The AV extension config's own skipSeconds.
const DEFAULT = avConfig.modules.avCenterPanel.options.skipSeconds;

// The configured value, and the seconds each button should jump for it.
const CASES = [
  ["a whole number", 10, 10],
  ["a quoted number", "15", 15],
  ["a decimal, rounded", 7.5, 8],
  ["a number above 30, clamped", 45, 30],
  ["a number below 2, clamped", 1, 2],
  ["not a number, the default", "abc", DEFAULT],
  ["not set, the default", undefined, DEFAULT],
];

// Each button's name, for a number of seconds, in each language.
const NAMES = {
  en: (seconds) => ({
    rewind: `Back ${seconds} seconds`,
    forward: `Forward ${seconds} seconds`,
  }),
  "cy-GB": (seconds) => ({
    rewind: `Yn ôl ${seconds} eiliad`,
    forward: `Ymlaen ${seconds} eiliad`,
  }),
};

// The time as the player shows it, e.g. "01:00" for 60 seconds.
const shownTime = (seconds) =>
  [Math.floor(seconds / 60), seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");

describe.each(CASES)("skipSeconds as %s (%p)", (_, skipSeconds, seconds) => {
  let browser;
  let context;
  let page;

  beforeAll(async () => {
    puppeteer = (await import("puppeteer")).default;
    browser = await puppeteer.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
  });

  afterAll(async () => {
    await browser.close();
  });

  // Loads the manifest as a new visitor in the given locales, applies the
  // host's config, and returns the player in use once its fast forward
  // button has stopped moving (the AV component lays its players out again
  // as they load, and a click aimed at where the button was can miss it).
  const load = async (locales) => {
    if (context) {
      await context.close();
    }
    context = await browser.createBrowserContext();
    page = await context.newPage();
    await page.goto(viewerUrl(MANIFEST, locales), {
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector(`${PLAYER} ${FORWARD}`, { visible: true });
    await applyConfig(page, {
      modules: { avCenterPanel: { options: { skipSeconds } } },
    });
    // The viewer started again shows the attribution again.
    await closeAttribution(page);
    await page.waitForSelector(`${PLAYER} ${FORWARD}`, { visible: true });
    await waitUntilStill(page, `${PLAYER} ${FORWARD}`);
    return page.$(PLAYER);
  };

  // What screen readers announce an element as.
  const accessibleName = async (element) =>
    (await page.accessibility.snapshot({ root: element })).name;

  // Each button's accessible name and tooltip.
  const names = async (player) => {
    const named = async (selector) => {
      const button = await player.$(selector);
      return {
        name: await accessibleName(button),
        title: await button.evaluate((b) => b.title),
      };
    };
    return { rewind: await named(REWIND), forward: await named(FORWARD) };
  };

  // The current time shown, waiting up to 10s for the one expected: the
  // media can be slow to move there while other tests run.
  const expectTime = async (player, expected) => {
    const time = () => player.$eval(TIME, (el) => el.textContent);
    for (let i = 0; i < 100 && (await time()) !== expected; i++) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    expect(await time()).toBe(expected);
  };

  it.each(Object.keys(NAMES))(
    `names the buttons for ${seconds} seconds, in %s`,
    async (locales) => {
      const expected = NAMES[locales](seconds);
      expect(await names(await load(locales))).toEqual({
        rewind: { name: expected.rewind, title: expected.rewind },
        forward: { name: expected.forward, title: expected.forward },
      });
    },
    60000
  );

  it(`jumps ${seconds} seconds forward and back`, async () => {
    const player = await load();
    await expectTime(player, "00:00");

    await (await player.$(FORWARD)).click();
    await expectTime(player, shownTime(seconds));
    await (await player.$(FORWARD)).click();
    await expectTime(player, shownTime(seconds * 2));

    await (await player.$(REWIND)).click();
    await expectTime(player, shownTime(seconds));
  }, 60000);
});
