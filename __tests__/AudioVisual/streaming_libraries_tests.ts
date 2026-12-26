import {
  attachDash,
  attachHls,
  capForSize,
  HIDDEN_BUFFER_SECONDS,
} from "../../src/content-handlers/iiif/modules/uv-shared-module/StreamingLibraries";

// How UV plays HLS and MPEG-DASH streams in a media element, with stand-ins
// for hls.js, dash.js and the media element (these tests run outside a
// browser). hls.js and dash.js only fetch renditions the player is big enough
// to show, and each stream can be detached, so the element can try another
// version of the media, or be let go of when the user moves to another
// canvas, without the old stream still loading.
const PAGE = "http://localhost:4444";

// hls.js: records the config it's made with, and what's done to it. Its
// variants, smallest first, and the one it's loading, the largest.
const LEVELS = [
  { width: 640, height: 360 },
  { width: 1920, height: 1080 },
];
class FakeHls {
  static instances: FakeHls[] = [];
  static isSupported = () => true;
  static Events = { ERROR: "hlsError", MANIFEST_PARSED: "hlsManifestParsed" };
  static DefaultConfig = { maxBufferLength: 30, maxMaxBufferLength: 600 };
  handlers: { [event: string]: (event: string, data: any) => void } = {};
  levels = LEVELS;
  autoLevelCapping = -1;
  loadLevel = LEVELS.length - 1;
  nextAutoLevel = -1;
  loadSource = jest.fn();
  attachMedia = jest.fn();
  destroy = jest.fn();
  constructor(public config: any) {
    FakeHls.instances.push(this);
  }
  on(event: string, handler: (event: string, data: any) => void) {
    this.handlers[event] = handler;
  }
}

// dash.js's MediaPlayer.
const dashPlayer = () => ({
  getDebug: () => ({ setLogToBrowserConsole: jest.fn() }),
  on: jest.fn(),
  initialize: jest.fn(),
  setXHRWithCredentialsForType: jest.fn(),
  setLimitBitrateByPortal: jest.fn(),
  setUsePixelRatioInLimitBitrateByPortal: jest.fn(),
  reset: jest.fn(),
});

// A media element that can play HLS itself (as in Chrome or Safari) or not
// (as in Firefox), a video or an audio element, shown (with a size), or hidden,
// with width and height attributes or without.
const mediaElement = (
  nativeHls = false,
  {
    nodeName = "VIDEO",
    hidden = false,
    attributes = {},
  }: {
    nodeName?: "VIDEO" | "AUDIO";
    hidden?: boolean;
    attributes?: { [name: string]: string };
  } = {}
) =>
  ({
    nodeName,
    src: "",
    canPlayType: jest.fn(() => (nativeHls ? "maybe" : "")),
    dispatchEvent: jest.fn(),
    removeAttribute: jest.fn(),
    load: jest.fn(),
    getBoundingClientRect: () =>
      hidden ? { width: 0, height: 0 } : { width: 640, height: 360 },
    getAttribute: (name: string) => attributes[name] ?? null,
  }) as any;

// ResizeObserver: shows the element observed at the size given.
class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  disconnect = jest.fn();
  constructor(public callback: (entries: any[]) => void) {
    FakeResizeObserver.instances.push(this);
  }
  observe() {}
  resize(width: number, height: number) {
    this.callback([{ contentRect: { width, height } }]);
  }
}

let player: ReturnType<typeof dashPlayer>;

beforeEach(() => {
  FakeHls.instances = [];
  FakeResizeObserver.instances = [];
  player = dashPlayer();
  const global = globalThis as any;
  global.window = global;
  global.location = { origin: PAGE, href: `${PAGE}/` };
  global.Hls = FakeHls;
  global.ResizeObserver = FakeResizeObserver;
  global.dashjs = {
    MediaPlayer: Object.assign(() => ({ create: () => player }), {
      events: { ERROR: "error" },
    }),
  };
});

afterEach(() => {
  const global = globalThis as any;
  delete global.Hls;
  delete global.ResizeObserver;
  delete global.dashjs;
  delete global.location;
  delete global.window;
});

describe("attachHls", () => {
  const STREAM = `${PAGE}/stream.m3u8`;

  it("only fetches renditions the player is big enough to show", async () => {
    await attachHls(mediaElement(), STREAM, false, "hls.js");
    expect(FakeHls.instances[0].config).toMatchObject({
      capLevelToPlayerSize: true,
    });
  });

  it("buffers as usual for an element it can measure", async () => {
    await attachHls(mediaElement(), STREAM, false, "hls.js");
    expect(FakeHls.instances[0].config.maxBufferLength).toBeUndefined();
    expect(FakeHls.instances[0].config.maxMaxBufferLength).toBeUndefined();
    expect(FakeResizeObserver.instances).toEqual([]);
  });

  // Browsers never show an audio element without controls (as the AV
  // component's are), so it has no size even while it plays.
  it("buffers as usual for an audio element, which has no size", async () => {
    await attachHls(
      mediaElement(false, { nodeName: "AUDIO", hidden: true }),
      STREAM,
      false,
      "hls.js"
    );
    expect(FakeHls.instances[0].config.maxBufferLength).toBeUndefined();
    expect(FakeHls.instances[0].config.maxMaxBufferLength).toBeUndefined();
    expect(FakeResizeObserver.instances).toEqual([]);
  });

  // The AV component's media elements are hidden until their media is ready,
  // so hls.js can't measure them: it's capped by the size they'll be shown
  // at, and buffers only enough to start, until they're shown.
  describe("for a hidden element", () => {
    const hiddenElement = (width: string, height: string) =>
      mediaElement(false, { hidden: true, attributes: { width, height } });

    it("only fetches the variants the size it will be shown at needs", async () => {
      await attachHls(hiddenElement("583", "397"), STREAM, false, "hls.js");
      const hls = FakeHls.instances[0];
      hls.handlers[FakeHls.Events.MANIFEST_PARSED]("hlsManifestParsed", {});
      expect(hls.autoLevelCapping).toBe(0);
    });

    it("buffers only enough to start", async () => {
      await attachHls(hiddenElement("583", "397"), STREAM, false, "hls.js");
      expect(FakeHls.instances[0].config).toMatchObject({
        maxBufferLength: HIDDEN_BUFFER_SECONDS,
        maxMaxBufferLength: HIDDEN_BUFFER_SECONDS,
      });
    });

    it("buffers as usual once it's shown, on the variant its size needs", async () => {
      await attachHls(hiddenElement("776", "456"), STREAM, false, "hls.js");
      const hls = FakeHls.instances[0];
      // Shown, then measured by hls.js, at a smaller size than expected.
      FakeResizeObserver.instances[0].resize(583, 0);
      expect(hls.config.maxBufferLength).toBe(HIDDEN_BUFFER_SECONDS);
      hls.autoLevelCapping = 0;
      FakeResizeObserver.instances[0].resize(583, 397);
      expect(hls.config).toMatchObject(FakeHls.DefaultConfig);
      expect(hls.nextAutoLevel).toBe(0);
      expect(FakeResizeObserver.instances[0].disconnect).toHaveBeenCalled();
    });

    it("stops watching for it to be shown when detached", async () => {
      const detach = await attachHls(
        hiddenElement("583", "397"),
        STREAM,
        false,
        "hls.js"
      );
      detach();
      expect(FakeResizeObserver.instances[0].disconnect).toHaveBeenCalled();
      expect(FakeHls.instances[0].destroy).toHaveBeenCalled();
    });
  });

  it("plays with hls.js, or natively, as asked", async () => {
    const withHlsJs = mediaElement(true);
    await attachHls(withHlsJs, STREAM, false, "hls.js");
    expect(FakeHls.instances[0].loadSource).toHaveBeenCalledWith(STREAM);
    expect(FakeHls.instances[0].attachMedia).toHaveBeenCalledWith(withHlsJs);

    const natively = mediaElement(true);
    await attachHls(natively, STREAM, false, "native");
    expect(natively.src).toBe(STREAM);
    expect(FakeHls.instances).toHaveLength(1);
  });

  it("stops hls.js loading the stream when detached", async () => {
    const detach = await attachHls(mediaElement(), STREAM, false, "hls.js");
    detach();
    expect(FakeHls.instances[0].destroy).toHaveBeenCalled();
  });

  it("stops the browser loading the stream when detached", async () => {
    const media = mediaElement(true);
    const detach = await attachHls(media, STREAM, false, "native");
    detach();
    expect(media.removeAttribute).toHaveBeenCalledWith("src");
    expect(media.load).toHaveBeenCalled();
  });

  // The players tell the user it can't be played, and why, if it's that the
  // stream's server sends no CORS headers.
  it("reports when the stream can't be loaded, and whether CORS blocked it", async () => {
    const OTHER_SITE = "http://127.0.0.1:4444/stream.m3u8";
    const media = mediaElement();
    await attachHls(media, OTHER_SITE, false, "hls.js");
    FakeHls.instances[0].handlers[FakeHls.Events.ERROR]("hlsError", {
      fatal: true,
      type: "networkError",
      details: "manifestLoadError",
      response: { code: 0 },
    });
    const event = media.dispatchEvent.mock.calls[0][0];
    expect(event.type).toBe("error");
    expect(event.detail).toEqual({ blockedByCors: true });
  });

  it("doesn't report errors hls.js recovers from", async () => {
    const media = mediaElement();
    await attachHls(media, STREAM, false, "hls.js");
    FakeHls.instances[0].handlers[FakeHls.Events.ERROR]("hlsError", {
      fatal: false,
      type: "networkError",
      details: "fragLoadError",
    });
    expect(media.dispatchEvent).not.toHaveBeenCalled();
  });
});

// The variant to cap a hidden element to: the smallest at least as big as
// it will be shown, as hls.js chooses for an element it can measure.
describe("capForSize", () => {
  it("is the smallest variant at least as big as the element", () => {
    expect(capForSize(LEVELS, 583, 397)).toBe(0);
    expect(capForSize(LEVELS, 640, 360)).toBe(0);
    expect(capForSize(LEVELS, 776, 456)).toBe(1);
  });

  it("is the largest variant for an element bigger than every variant", () => {
    expect(capForSize(LEVELS, 2560, 1440)).toBe(1);
  });

  it("is nothing for an element with no size, or a single variant", () => {
    expect(capForSize(LEVELS, 0, 0)).toBeUndefined();
    expect(capForSize([LEVELS[0]], 583, 397)).toBeUndefined();
  });
});

describe("attachDash", () => {
  const STREAM = `${PAGE}/stream.mpd`;

  it("only fetches renditions the player is big enough to show", async () => {
    await attachDash(mediaElement(), STREAM);
    expect(player.setLimitBitrateByPortal).toHaveBeenCalledWith(true);
    // Once initialised: dash.js 2.x throws before then.
    expect(player.initialize.mock.invocationCallOrder[0]).toBeLessThan(
      player.setLimitBitrateByPortal.mock.invocationCallOrder[0]
    );
    // On high-density screens, by the pixels shown rather than the CSS size.
    expect(player.setUsePixelRatioInLimitBitrateByPortal).toHaveBeenCalledWith(
      true
    );
  });

  it("stops dash.js loading the stream when detached", async () => {
    const detach = await attachDash(mediaElement(), STREAM);
    detach();
    expect(player.reset).toHaveBeenCalled();
  });

  // dash.js 2.x reports every error the same way, fatal or not.
  const dashError = (error: object) =>
    player.on.mock.calls.find(([event]) => event === "error")[1](error);

  it("reports when the stream can't be played", async () => {
    const media = mediaElement();
    await attachDash(media, STREAM);
    dashError({ error: "download", event: { id: "manifest" } });
    dashError({ error: "mediasource", event: "Error creating source buffer." });
    dashError({ error: "capability", event: "mediasource" });
    dashError({ error: "manifestError", event: { id: "nostreams" } });
    expect(media.dispatchEvent).toHaveBeenCalledTimes(4);
    expect(media.dispatchEvent.mock.calls[0][0].type).toBe("error");
  });

  it("doesn't report errors dash.js plays on after", async () => {
    const media = mediaElement();
    await attachDash(media, STREAM);
    // A segment that couldn't be fetched, which dash.js skips or refetches.
    dashError({ error: "download", event: { id: "content" } });
    dashError({ error: "cc", event: { id: "parse" } });
    expect(media.dispatchEvent).not.toHaveBeenCalled();
  });
});
