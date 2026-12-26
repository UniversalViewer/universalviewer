let puppeteer;
const axe = require("axe-core");
const { BASE_URL } = require("../scripts/tests/testBaseUrl");
const { viewerUrl } = require("../scripts/tests/testViewer");

// Checks that UV's controls have enough contrast in every theme. The minimums
// are WCAG's, as explained by MDN:
// https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Understanding_WCAG/Perceivable/Color_contrast
//
// - Text: 7:1, or 4.5:1 if it's large (24px, or about 18.7px and bold). This is
//   the AAA level. axe works out which one applies.
// - Icons: 3:1. This is the AA level, as AAA doesn't cover them.
// - Highlighted text: 7:1 for the text on its highlight. WCAG has no minimum for
//   the highlight against its box, so this borrows the 3:1 for icons.
// - Checkboxes and radio buttons: white inside when they aren't selected. This is
//   UV's own choice, as browsers otherwise draw them dark in dark mode, even on a
//   white dialog.
//
// Disabled controls are exempt, so don't list them below.
const MINIMUM_ICON_CONTRAST = 3;
const MINIMUM_HIGHLIGHTED_TEXT_CONTRAST = 7;
const MINIMUM_HIGHLIGHT_CONTRAST = 3;

const emulateColorScheme = (page, value) =>
  page.emulateMediaFeatures([{ name: "prefers-color-scheme", value }]);

// Each theme sets up a page before UV loads. Add one here to test every element
// below in it.
const THEMES = {
  light: (page) => emulateColorScheme(page, "light"),
  dark: (page) => emulateColorScheme(page, "dark"),
};

// An icon's selector must match the icon itself, not the button around it.
const SETTINGS = {
  name: "settings icon",
  selector: ".headerPanel .settings i",
  type: "icon",
};
const PAGING = [
  { name: "page box", selector: ".headerPanel .search input", type: "text" },
  { name: "page total", selector: ".headerPanel .total", type: "text" },
  { name: "Go button", selector: ".headerPanel .go", type: "text" },
  { name: "next icon", selector: ".headerPanel .next i", type: "icon" },
  { name: "last icon", selector: ".headerPanel .last i", type: "icon" },
];

// UV asks for a locked image with a HEAD request before showing it. Answering
// 401, as a server would, makes UV open its sign-in dialog.
const lockImages = async (page) => {
  await page.setRequestInterception(true);
  page.on("request", (request) =>
    request.method() === "HEAD"
      ? request.respond({ status: 401 })
      : request.continue()
  );
};

const IMAGES_MANIFEST = `${BASE_URL}/test-fixtures/image-paged-book-manifest.json`;
const PDF_MANIFEST = `${BASE_URL}/test-fixtures/pdf-multipage-manifest.json`;

// Add an element to a viewer's list to test it in every theme. A viewer can have
// a prepare function, which runs before UV loads, and an openWith selector for a
// button to click once it has.
const VIEWERS = {
  images: {
    manifest: IMAGES_MANIFEST,
    elements: [...PAGING, SETTINGS],
  },
  // UV hides the page controls for a PDF with one page.
  "a PDF": {
    manifest: PDF_MANIFEST,
    elements: [...PAGING, SETTINGS],
  },
  // The same manifest as av_tests.js, as no local AV fixture has a table of
  // contents, which is what makes UV open its AV viewer.
  "audio and video": {
    manifest:
      "https://iiif.io/api/cookbook/recipe/0064-opera-one-canvas/manifest.json",
    elements: [
      { name: "current time", selector: ".canvas-time", type: "text" },
      { name: "total time", selector: ".canvas-duration", type: "text" },
      { name: "play icon", selector: ".av-icon-play", type: "icon" },
      { name: "mute icon", selector: ".volume-mute i", type: "icon" },
      SETTINGS,
    ],
  },
  "the sign-in dialog": {
    manifest: `${BASE_URL}/test-fixtures/image-login-manifest.json`,
    prepare: lockImages,
    elements: [
      {
        name: "Login button",
        selector: ".overlay.auth .confirm",
        type: "text",
      },
    ],
  },
  // With images, the link includes the position, so UV rewrites it as the image
  // settles. That clears the highlight, so this uses a PDF.
  "the Share dialog": {
    manifest: PDF_MANIFEST,
    openWith: ".footerPanel .share",
    elements: [
      {
        name: "highlighted link",
        selector: ".overlay.share #urlInput",
        type: "highlight",
      },
    ],
  },
  "the Settings dialog": {
    manifest: IMAGES_MANIFEST,
    openWith: ".headerPanel .settings",
    elements: [
      {
        name: "checkbox",
        selector: ".overlay.settings .reducedAnimation input",
        type: "unselected",
      },
    ],
  },
  "the image choice dialog": {
    manifest: `${BASE_URL}/test-fixtures/image-choice-manifest.json`,
    openWith: ".centerPanel .choiceSwitch",
    elements: [
      {
        name: "radio button",
        selector: ".overlay.choiceSwitch input:not(:checked)",
        type: "unselected",
      },
    ],
  },
};

// Waits for the element that's on screen, as some selectors also match a hidden
// one. Text must have been filled in too.
const waitForElement = (page, { selector, type }) =>
  page.waitForFunction(
    (sel, hasText) =>
      [...document.querySelectorAll(sel)].find(
        (el) =>
          el.checkVisibility() &&
          (!hasText || (el.value || el.textContent).trim())
      ),
    {},
    selector,
    type === "text" || type === "highlight"
  );

const expectTextContrast = async (page, element) => {
  await page.evaluate(axe.source);
  // axe has the minimums built in. color-contrast-enhanced requires 7:1 (4.5:1
  // for large text), but passes anything below 4.5:1 (3:1 for large text),
  // leaving it for color-contrast to report. So both rules are needed.
  const { passes, violations, incomplete } = await page.evaluate(
    (el) =>
      window.axe.run(el, {
        runOnly: ["color-contrast", "color-contrast-enhanced"],
      }),
    element
  );
  const nodes = (results) => results.flatMap((result) => result.nodes);

  expect(
    nodes([...violations, ...incomplete]).map((node) => node.failureSummary)
  ).toEqual([]);
  // No violations could also mean that axe didn't check the element, so make sure
  // that both rules measured a contrast ratio.
  const ratios = nodes(passes).map((node) => node.any[0].data.contrastRatio);
  expect(ratios).toEqual([expect.any(Number), expect.any(Number)]);
};

// The colors in a screenshot of an element, or of the clip area within it, as
// [red, green, blue], most common first.
const screenshotColors = async (page, element, clip) => {
  const screenshot = await element.screenshot({ encoding: "base64", clip });
  return page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);

    const counts = new Map();
    for (let i = 0; i < data.length; i += 4) {
      const color = data.slice(i, i + 3).join();
      counts.set(color, (counts.get(color) ?? 0) + 1);
    }
    return [...counts]
      .sort(([, a], [, b]) => b - a)
      .map(([color]) => color.split(",").map(Number));
  }, screenshot);
};

// WCAG's formulas for the luminance of a color and the contrast between two.
const luminance = (color) => {
  const [red, green, blue] = color.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};
const contrastRatio = (...colors) => {
  const [darker, lighter] = colors.map(luminance).sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
};

// axe doesn't check icons, so this compares the lightest and darkest colors in a
// screenshot of one. An icon that isn't drawn is 1:1.
const expectIconContrast = async (page, element) => {
  const colors = (await screenshotColors(page, element)).sort(
    (a, b) => luminance(a) - luminance(b)
  );
  expect(contrastRatio(colors[0], colors.at(-1))).toBeGreaterThanOrEqual(
    MINIMUM_ICON_CONTRAST
  );
};

// axe doesn't check highlights either. UV selects all of a Share box's text when
// it gets focus, and the text is longer than the box, so a screenshot of the
// inside of the box has only the highlight and the text.
const expectHighlightContrast = async (page, element) => {
  await element.focus();
  const { isSelected, isFilled, box, inside } = await element.evaluate((el) => {
    const style = getComputedStyle(el);
    const left = parseFloat(style.paddingLeft);
    const top = parseFloat(style.paddingTop);
    return {
      isSelected:
        el.selectionStart === 0 && el.selectionEnd === el.value.length,
      isFilled: el.scrollWidth > el.clientWidth,
      box: style.backgroundColor.match(/\d+/g).map(Number),
      inside: {
        x: el.clientLeft + left,
        y: el.clientTop + top,
        width: el.clientWidth - left - parseFloat(style.paddingRight),
        height: el.clientHeight - top - parseFloat(style.paddingBottom),
      },
    };
  });
  expect({ isSelected, isFilled }).toEqual({
    isSelected: true,
    isFilled: true,
  });

  const [highlight, ...others] = await screenshotColors(page, element, inside);
  // Smoothing blends the edges of the text into the highlight, so the text's own
  // color is the one with the most contrast.
  const textContrast = Math.max(
    ...others.map((color) => contrastRatio(highlight, color))
  );
  expect(textContrast).toBeGreaterThanOrEqual(
    MINIMUM_HIGHLIGHTED_TEXT_CONTRAST
  );
  expect(contrastRatio(highlight, box)).toBeGreaterThanOrEqual(
    MINIMUM_HIGHLIGHT_CONTRAST
  );
};

// Looks at the middle of the checkbox or radio button, to leave out its border.
const expectWhiteInside = async (page, element) => {
  expect(await element.evaluate((el) => el.checked)).toBe(false);
  const { width, height } = await element.boundingBox();
  const colors = await screenshotColors(page, element, {
    x: width / 4,
    y: height / 4,
    width: width / 2,
    height: height / 2,
  });
  expect(colors).toEqual([[255, 255, 255]]);
};

const EXPECTATIONS = {
  text: expectTextContrast,
  icon: expectIconContrast,
  highlight: expectHighlightContrast,
  unselected: expectWhiteInside,
};

describe("Contrast", () => {
  let browser;

  beforeAll(async () => {
    puppeteer = (await import("puppeteer")).default;
    browser = await puppeteer.launch();
  });

  afterAll(async () => {
    await browser?.close();
  });

  describe.each(Object.entries(THEMES))("in the %s theme", (_theme, setUp) => {
    describe.each(Object.entries(VIEWERS))(
      "with %s",
      (_viewer, { manifest, prepare, openWith, elements }) => {
        let page;

        beforeAll(async () => {
          page = await browser.newPage();
          // Wide enough for UV to show all of its controls.
          await page.setViewport({ width: 1400, height: 900 });
          await setUp(page);
          await prepare?.(page);
          await page.goto(viewerUrl(manifest), {
            waitUntil: "domcontentloaded",
          });
          if (openWith) {
            const button = await waitForElement(page, { selector: openWith });
            await button.click();
          }
        });

        afterAll(async () => {
          await page?.close();
        });

        it.each(elements)("$name", async (element) => {
          await EXPECTATIONS[element.type](
            page,
            await waitForElement(page, element)
          );
        });
      }
    );
  });
});
