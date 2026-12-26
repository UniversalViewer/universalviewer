import { getHls } from "../iiif-av-component-module/helpers/get-hls";
import { hlsMimeTypes } from "../iiif-av-component-module/helpers/hls-media-types";
import { isSafari } from "../iiif-av-component-module/helpers/is-safari";
import {
  HlsErrorData,
  HlsWay,
  hlsWays,
  isBlockedByCors,
  MediaSupport,
  MediaVia,
} from "../iiif-av-component-module/helpers/media-attempts";

// hls.js and dash.js play HLS and MPEG-DASH in browsers without native support
// for them. Each is loaded only when it's needed, from UV's own files (never a
// CDN), as the global the players use (window.Hls, window.dashjs), unless the
// page has provided its own.

// Whether window.Hls is UV's own, rather than the page's.
let uvLoadedHls = false;

export const loadHls = async (): Promise<any> => {
  if (!getHls()) {
    const { default: Hls } = await import(
      /* webpackChunkName: "hls" */ "hls.js"
    );
    (window as any).Hls = Hls;
    uvLoadedHls = true;
  }
  return getHls();
};

// What the browser can do with streams (see mediaAttempts): play HLS itself
// (e.g. Chrome, Safari), or with hls.js (with Media Source Extensions able to
// play MP4, as hls.js's own isSupported() checks), or with an hls.js the page
// has provided, and whether it's Safari.
export const mediaSupport = (): MediaSupport => {
  const video = document.createElement("video");
  const Hls = getHls();
  const MediaSource = (window as any).ManagedMediaSource || window.MediaSource;
  return {
    nativeHls: hlsMimeTypes.some((type: string) =>
      /maybe|probably/i.test(video.canPlayType(type))
    ),
    hlsJs: Hls
      ? Hls.isSupported()
      : !!MediaSource &&
        MediaSource.isTypeSupported(
          'video/mp4; codecs="avc1.42E01E,mp4a.40.2"'
        ),
    pageHlsJs: !!Hls && !uvLoadedHls && Hls.isSupported(),
    safari: isSafari(),
  };
};

export const loadDash = async (): Promise<any> => {
  if (typeof (window as any).dashjs === "undefined") {
    await import(
      /* webpackChunkName: "dashjs" */ "dashjs/dist/dash.mediaplayer.min"
    );
  }
  return (window as any).dashjs;
};

// Tells the players that a stream can't be played (e.g. a playlist that
// can't be loaded), as the media element's own error event would: hls.js and
// dash.js report their failures themselves, not through the media element.
// The players then try the next version of the media, or tell the user,
// unless configured not to (hideMediaError). blockedByCors says whether it
// was that the stream's server sends no CORS headers.
const reportStreamError = (
  media: HTMLMediaElement,
  blockedByCors = false
): void => {
  media.dispatchEvent(new CustomEvent("error", { detail: { blockedByCors } }));
};

// Logs a request to play media that the browser rejected, for developers.
// An AbortError or NotSupportedError usually follows a version being
// switched or failing, which the players handle (they try the next version,
// or tell the user); a NotAllowedError means the browser's autoplay policy
// blocked it.
export const logPlayRejection = (err: unknown): void => {
  console.log("UV: the media couldn't start playing", err);
};

// Stops a stream loading in a media element, so the element can play another
// version of the media, or be let go of.
export type Detach = () => void;

// Plays a source with the media element itself (the browser's own player).
const attachSource = (media: HTMLMediaElement, source: string): Detach => {
  media.src = source;
  return () => {
    media.removeAttribute("src");
    media.load();
  };
};

// How much media hls.js buffers ahead, in seconds, while its media element is
// hidden: enough to start (for loadedmetadata), little enough that a variant
// chosen by an estimated size costs at most about one segment.
export const HIDDEN_BUFFER_SECONDS = 1;

// The variant hls.js should cap a hidden media element to: by its width and
// height attributes (the size it will be shown at, as the AV component
// estimates it), the smallest variant at least as big, or the largest, as
// hls.js chooses for an element it can measure. Undefined without a size.
export const capForSize = (
  levels: { width: number; height: number }[],
  width: number,
  height: number
): number | undefined => {
  const size = Math.max(width, height);
  if (!size || levels.length < 2) {
    return undefined;
  }
  const fits = levels.findIndex(
    (level) => level.width >= size || level.height >= size
  );
  return fits >= 0 ? fits : levels.length - 1;
};

// Calls shown once a hidden media element is shown (has a size). Returns a
// function that stops waiting.
const whenShown = (media: HTMLMediaElement, shown: () => void) => {
  const observer = new ResizeObserver((entries) => {
    const { width, height } = entries[entries.length - 1].contentRect;
    if (width > 0 && height > 0) {
      observer.disconnect();
      shown();
    }
  });
  observer.observe(media);
  return () => observer.disconnect();
};

// Plays an HLS stream in a media element: with the browser's own HLS player
// ("native") or hls.js, as asked; by default the first way hlsWays gives.
// hls.js only fetches renditions the player is big enough to show, measuring
// the element. It can't measure a hidden element (as the AV component's are
// until their media is ready), and would fetch the largest. So while it's
// hidden, hls.js is capped by the size it will be shown at (its width and
// height attributes) and buffers only enough to start; once it's shown,
// hls.js measures it, and buffers as usual.
// withCredentials sends cookies with its requests (for adaptive auth).
export const attachHls = async (
  media: HTMLMediaElement,
  source: string,
  withCredentials = false,
  via?: HlsWay
): Promise<Detach> => {
  const way = via || hlsWays(mediaSupport())[0] || "hls.js";
  if (way === "native") {
    return attachSource(media, source);
  }
  const Hls = await loadHls();
  // Only a video is shown: browsers never show an audio element without
  // controls (as the AV component's are), and it has no size to cap by.
  const hidden =
    media.nodeName === "VIDEO" && media.getBoundingClientRect().width === 0;
  const hls = new Hls({
    capLevelToPlayerSize: true,
    ...(hidden
      ? {
          maxBufferLength: HIDDEN_BUFFER_SECONDS,
          maxMaxBufferLength: HIDDEN_BUFFER_SECONDS,
        }
      : {}),
    ...(withCredentials
      ? {
          xhrSetup: (xhr: XMLHttpRequest) => {
            xhr.withCredentials = true;
          },
        }
      : {}),
  });
  hls.on(Hls.Events.ERROR, (_event: string, data: HlsErrorData) => {
    if (data.fatal) {
      reportStreamError(
        media,
        isBlockedByCors(data, source, window.location.href)
      );
    }
  });
  hls.loadSource(source);
  hls.attachMedia(media);
  if (!hidden) {
    return () => hls.destroy();
  }
  hls.on(Hls.Events.MANIFEST_PARSED, () => {
    const cap = capForSize(
      hls.levels,
      Number(media.getAttribute("width")) || 0,
      Number(media.getAttribute("height")) || 0
    );
    if (cap !== undefined) {
      hls.autoLevelCapping = cap;
    }
  });
  // After attachMedia, which starts hls.js's own watch on the element's size,
  // so once it's shown hls.js caps to its real size before buffering more.
  const stopWaiting = whenShown(media, () => {
    // hls.js has capped to the element's real size by now, but would load one
    // more segment of the variant it's on; this switches at once.
    if (hls.autoLevelCapping >= 0 && hls.loadLevel > hls.autoLevelCapping) {
      hls.nextAutoLevel = hls.autoLevelCapping;
    }
    hls.config.maxBufferLength = Hls.DefaultConfig.maxBufferLength;
    hls.config.maxMaxBufferLength = Hls.DefaultConfig.maxMaxBufferLength;
  });
  return () => {
    stopWaiting();
    hls.destroy();
  };
};

// dash.js 2.x's error event, which it fires for every error, fatal or not.
interface DashErrorData {
  error: string;
  event?: { id?: string } | string;
}

// Whether dash.js can't play the stream at all: its manifest can't be
// fetched or used, or the browser can't play it. Not, say, a segment that
// couldn't be fetched (as when dash.js aborts one to switch rendition), which
// it plays on after.
const isFatalDashError = ({ error, event }: DashErrorData): boolean =>
  error === "capability" ||
  error === "mediasource" ||
  error === "manifestError" ||
  (error === "download" &&
    typeof event === "object" &&
    event.id === "manifest");

// Has a dash.js player only fetch renditions the player is big enough to
// show (by the screen's pixels, on high-density screens). Called once it's
// initialised: dash.js 2.x makes the part these set as it does.
export const limitDashToPlayerSize = (player: any): void => {
  player.setLimitBitrateByPortal(true);
  player.setUsePixelRatioInLimitBitrateByPortal(true);
};

// Plays an MPEG-DASH stream in a media element, with dash.js, limited to the
// player's size (see limitDashToPlayerSize). withCredentials sends cookies
// with its manifest requests (for adaptive auth).
export const attachDash = async (
  media: HTMLMediaElement,
  source: string,
  withCredentials = false
): Promise<Detach> => {
  const dashjs = await loadDash();
  const player = dashjs.MediaPlayer().create();
  player.getDebug().setLogToBrowserConsole(false);
  player.on(dashjs.MediaPlayer.events.ERROR, (data: DashErrorData) => {
    if (isFatalDashError(data)) {
      reportStreamError(media);
    }
  });
  if (withCredentials) {
    player.setXHRWithCredentialsForType("MPD", true);
  }
  player.initialize(media, source, false);
  limitDashToPlayerSize(player);
  return () => player.reset();
};

// A version of the media, and how it's played (see mediaAttempts).
export interface MediaVersion {
  source: string;
  via: MediaVia;
}

// Plays one version of the media in a media element.
const attachVersion = (
  media: HTMLMediaElement,
  { source, via }: MediaVersion,
  withCredentials: boolean
): Promise<Detach> => {
  if (via === "native" || via === "hls.js") {
    return attachHls(media, source, withCredentials, via);
  }
  if (via === "dash") {
    return attachDash(media, source, withCredentials);
  }
  return Promise.resolve(attachSource(media, source));
};

// Plays the versions of the media in a media element, in turn: when one
// can't be played (the element, or hls.js or dash.js, reports an error), the
// next is tried in the same element, so its listeners and place in the
// player are kept, and it carries on playing if it was asked to. Only when
// none can be played is `onUnplayable` called, with whether the last failed
// because its server sends no CORS headers. Returns a detach that stops
// whichever is loading, for when the element is let go of.
export const playVersionsInTurn = (
  media: HTMLMediaElement,
  versions: MediaVersion[],
  withCredentials: boolean,
  onUnplayable: (blockedByCors: boolean) => void
): Detach => {
  let index = -1;
  let detach: Detach | null = null;
  let playRequested = false;
  let stopped = false;

  const next = async (): Promise<void> => {
    if (detach) {
      detach();
      detach = null;
    }
    index++;
    if (stopped || index >= versions.length) {
      return;
    }
    detach = await attachVersion(media, versions[index], withCredentials);
    if (playRequested) {
      media.play().catch(logPlayRejection);
    }
  };

  media.addEventListener("play", () => (playRequested = true));
  media.addEventListener("pause", () => {
    // Paused by the user or the player, not by a version failing.
    if (!media.error) {
      playRequested = false;
    }
  });
  media.addEventListener("error", (event: Event) => {
    const streamError = event instanceof CustomEvent;
    // Errors from the element itself once its source has gone (as when a
    // version is detached) aren't the current version failing.
    if (stopped || (!streamError && (!media.error || !media.currentSrc))) {
      return;
    }
    if (index + 1 < versions.length) {
      next();
      return;
    }
    stopped = true;
    onUnplayable(streamError && !!(event as CustomEvent).detail?.blockedByCors);
  });

  if (!versions.length) {
    setTimeout(() => onUnplayable(false), 0);
  } else {
    next();
  }

  return () => {
    stopped = true;
    if (detach) {
      detach();
      detach = null;
    }
  };
};
