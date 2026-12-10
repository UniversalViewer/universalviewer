let puppeteer;
const { BASE_URL } = require("../scripts/tests/testBaseUrl");
const { viewerUrl } = require("../scripts/tests/testViewer");

// Any manifest will do: UV only needs to load, to add its jQuery plugins.
const IMAGE_BOOK_MANIFEST = `${BASE_URL}/test-fixtures/image-paged-book-manifest.json`;

// UV wraps jQuery's .on (src/content-handlers/iiif/JQueryPlugins.ts): given a
// delay as its last argument, it debounces the handler by that much. The
// onPressed, checkboxButton and onEnter plugins all pass 0, so each press runs
// a tick after the event. These specs check that each element is debounced
// on its own, so a press on one doesn't cancel a press on another.
describe("UV's jQuery plugins", () => {
  let browser;
  let page;

  beforeAll(async () => {
    puppeteer = (await import("puppeteer")).default;
    browser = await puppeteer.launch();
    page = await browser.newPage();
    await page.goto(viewerUrl(IMAGE_BOOK_MANIFEST), {
      waitUntil: "domcontentloaded",
    });
    // The page's $ is UV's jQuery: it holds the handlers UV binds.
    await page.waitForFunction(() => window.$ && window.$.fn.onPressed);
  });

  afterAll(async () => {
    await browser.close();
  });

  // Presses the given buttons (by name) in the same tick, and resolves with
  // the names of those whose onPressed callbacks ran, once they've had time
  // to.
  const pressInOneTick = (names) =>
    page.evaluate(
      (names) =>
        new Promise((resolve) => {
          const ran = [];
          const buttons = {};
          for (const name of new Set(names)) {
            const button = document.createElement("button");
            document.body.append(button);
            window.$(button).onPressed(() => ran.push(name));
            buttons[name] = button;
          }
          names.forEach((name) => buttons[name].click());
          setTimeout(() => {
            Object.values(buttons).forEach((button) => button.remove());
            resolve(ran);
          }, 50);
        }),
      names
    );

  it("runs presses on different elements made in the same tick", async () => {
    expect(await pressInOneTick(["A", "B"])).toEqual(["A", "B"]);
  });

  it("runs repeated presses on the same element in the same tick once", async () => {
    expect(await pressInOneTick(["A", "A"])).toEqual(["A"]);
  });

  // As a person pressing two buttons in quick succession while the page is
  // busy (e.g. loading images): both presses queue up as real input.
  it("runs two presses made while the page is busy", async () => {
    const at = { A: { x: 20, y: 20 }, B: { x: 120, y: 20 } };
    await page.evaluate((at) => {
      window.__ran = [];
      for (const [name, { x, y }] of Object.entries(at)) {
        const button = document.createElement("button");
        button.className = "press-test";
        Object.assign(button.style, {
          position: "fixed",
          left: `${x - 10}px`,
          top: `${y - 10}px`,
          width: "20px",
          height: "20px",
          zIndex: "100000",
        });
        document.body.append(button);
        window.$(button).onPressed(() => window.__ran.push(name));
      }
      // Keeps the page busy for 300ms, starting once this evaluate's done.
      setTimeout(() => {
        const end = performance.now() + 300;
        while (performance.now() < end);
      }, 0);
    }, at);

    // Sent without waiting for each other, so they queue while it's busy.
    const client = await page.createCDPSession();
    const mouse = (type, { x, y }) =>
      client.send("Input.dispatchMouseEvent", {
        type,
        x,
        y,
        button: "left",
        clickCount: 1,
      });
    await Promise.all(
      ["A", "B"].flatMap((name) => [
        mouse("mouseMoved", at[name]),
        mouse("mousePressed", at[name]),
        mouse("mouseReleased", at[name]),
      ])
    );

    await new Promise((resolve) => setTimeout(resolve, 500));
    const ran = await page.evaluate(() => {
      document.querySelectorAll(".press-test").forEach((b) => b.remove());
      return window.__ran;
    });
    expect(ran).toEqual(["A", "B"]);
  });
});
