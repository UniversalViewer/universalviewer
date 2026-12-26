# Migration guide

What developers who install, configure or build UV need to do, or can stop doing, in each release.

# Upgrading to 4.5: dependency cleanup

UV 4.5 installs far fewer packages, and none of UV's build tools. Most of the peer dependency warnings, deprecation warnings and `npm audit` findings that UV used to bring into your project are gone.

## You can now remove these resolutions and overrides

If you added any of these to your `package.json` (`resolutions` for yarn, `overrides` for npm) to work around UV 4.4.x, you can delete them after upgrading to 4.5.

| Entry | Why it was needed in 4.4.x | Why it's no longer needed |
|---|---|---|
| `svgo` | UV listed its ESM build plugin `esbuild-plugin-svg` as a runtime dependency, which pulls in `svgo@2` | UV's build tools are now dev dependencies, so they aren't installed in your project |
| `filelist/minimatch` | `@iiif/iiif-av-component@1.2.4` → `@iiif/manifold@2.1.1` → `ts-jest` → `ejs` → `jake` → `filelist` | UV no longer depends on `@iiif/iiif-av-component`. Its AV player is now part of UV. |
| `form-data` | `@iiif/iiif-av-component@1.2.4` → `jsdom@20` → `form-data` | Same: `@iiif/iiif-av-component` is gone |

## Warnings you'll no longer see

These install-time warnings came from UV 4.4.x and are gone in 4.5:

- Peer dependency warnings from `@iiif/iiif-av-component`'s `css-loader`, `less-loader`, `style-loader`, `url-loader` and `node-polyfill-webpack-plugin` (wanting `webpack` and `less`)
- `@iiif/manifold > ts-jest` wanting `typescript`
- `esbuild-plugin-less` wanting an older `esbuild`
- `@openseadragon-imaging/openseadragon-viewerinputhook` wanting `openseadragon@2.x`. UV now uses version 3, which supports OpenSeadragon 3 and later.
- `@google/model-viewer` and `@monogrid/gainmap-js` wanting `three`. UV 4.5 uses model-viewer 4.4 and lists the `three` version it needs (`^0.183.0`) as a dependency. npm (version 7 and later) already installed `three` as a peer, so nothing changes there; yarn now installs it too (`three@0.183.2` is about 36 MB unpacked).
- The deprecation warning for `stable`

UV 4.5 also no longer installs `happy-dom`, which `@iiif/iiif-av-component` pulled in. It had critical advisories, including GHSA-96g7-g7g9-jxw8 and GHSA-37j7-fg3j-429f.

## PDF viewer: pdf.js runs with patched version

UV's PDF viewer loads pdf.js 6.5.438 when `usePdfJs` is on, which is the default. UV pre 4.5 version is affected by CVE-2024-4367 (GHSA-wgrm-67xf-hhpq, high): with pdf.js's default settings, opening a malicious PDF can run attacker-controlled JavaScript in the page that hosts UV. UV 4.5 opens PDFs with latest package that includes the advisory's workaround, so you don't need to change anything.

## Still needed in 4.5: `xmldom`

UV 4.5 still includes the ebook (EPUB) viewer. Its EPUB library, `@universalviewer/epubjs`, depends on `xmldom@0.1.31`, which has a critical advisory (GHSA-crh6-fp67-6883) and many high ones. The maintained replacement is `@xmldom/xmldom`. Version 0.8.15 has no known advisories.

UV 4.5's prebuilt `dist/` uses `@xmldom/xmldom` for the EPUB library's XML parser fallback. The ebook components package also ships with part of the old package (its XML serializer) already built in, which no resolution or override can replace. Neither runs in current browsers: the EPUB library only uses them when the browser has no built-in `DOMParser` or `XMLSerializer`, or is Internet Explorer. Your package manager still installs and reports the old `xmldom` package, though. To replace it, add:

**npm** (`package.json`):

```json
"overrides": {
  "xmldom": "npm:@xmldom/xmldom@^0.8.15"
}
```

**yarn 1.22 or later, or yarn 4** (`package.json`):

```json
"resolutions": {
  "xmldom": "npm:@xmldom/xmldom@^0.8.15"
}
```

You can remove this entry in v5, which removes the ebook viewer (see [Upgrading to v5](#upgrading-to-v5)).

---

# Audio and video

Changes to UV's two audio and video players: the AV extension, for manifests with ranges, and the MediaElement extension, for those without. See [Audio and Video](manual/extensions/AV.md) for the details.

## New config options

| Option | Panel | Default | What it does |
|---|---|---|---|
| `captionStyles` | `avCenterPanel`, `mediaElementCenterPanel` | UV's five built-in combinations | The colour combinations offered in the captions menu: a list of `{ label, color, background }`, each a non-empty string, with the colours any CSS colours. Invalid entries are left out with a console warning, and UV's own are used if none are valid. Check your own for contrast: UV's each have at least 7:1 (WCAG AAA). |
| `hideMediaError` | `mediaElementCenterPanel` | `false` | Hides the message shown when nothing can be played, as the existing option of the same name does on `avCenterPanel`. |
| `hideVolumeOnTouchDevices` | `mediaElementCenterPanel` | `false` | Hides the volume slider, which is now always shown, on touch devices. On iOS and iPadOS, which don't let pages set the volume, only the mute button is shown anyway. |

## Captions

- Captions are read from WebVTT (`text/vtt`) and SRT (`text/srt`) files given as:
  - a `supplementing` annotation (IIIF Cookbook recipe 0219, "Using Caption Files with Video Content"), including a `Choice` of languages (recipe 0074, "Using Caption and Subtitle Files in Multiple Languages with Video Content")
  - a `rendering` of the canvas
  - alongside the media in its painting annotation
- Caption files are fetched by the browser, so their server must send CORS headers.
- The viewer's chosen language and colours are stored in `localStorage` under `uv-caption-preferences`, and carry over to other canvases and manifests.

## Streaming (HLS and MPEG-DASH)

- **Bundled, not from a CDN.** UV now includes hls.js and dash.js, and loads each only when media needs it. The MediaElement player used to fetch them from `cdn.jsdelivr.net`, so if your Content Security Policy allows that host only for UV, you can remove it.
- **Your own copy is used first.** If the page that hosts UV has already loaded hls.js or dash.js (as `window.Hls` or `window.dashjs`), UV uses that instead of loading its own; a page's own hls.js is tried first, even in Safari.
- **Fallback order.** When a manifest offers the media in more than one version (e.g. a `Choice` of formats), both players try each in turn until one plays: HLS, then MPEG-DASH (except in Safari), then any other format, then a version with no format, then HLS by the other way (the browser's own player or hls.js).
- **CORS.** Where the only way to play an HLS stream is hls.js (e.g. in Firefox, which has no HLS player of its own), its server must send CORS headers. If it doesn't, the MediaElement player's error message says so.

## Images with audio and video

Both players choose the image shown with audio or video the same way: a `placeholderCanvas` before the media plays (recipe 0013, "Load a Preview Image Before the Main Content"), an `accompanyingCanvas` while it plays (recipe 0014, "Audio Presentation with Accompanying Image"), and otherwise a `thumbnail`. A `posterCanvas`, from drafts of IIIF Presentation 3, is read as a `placeholderCanvas`.

## Your own locale files

The players' and the captions menu's text is translated into every language UV ships (cy-GB, en-GB, fr-FR, pl-PL and sv-SE). If you maintain your own build of UV with your own locale files, add the new keys from `src/locales/en-GB.json` to them: a key a locale file doesn't have appears in the viewer as the key itself, e.g. `$captionsOff` instead of "Off".

## Events

Choosing a canvas in the AV extension that isn't in the current range now moves to a range that contains it, and publishes `IIIFEvents.RANGE_CHANGE`. Pages that listen for range changes will see it.

## If you extend UV's panels

- `BaseExpandPanel.isExpanded` is renamed `isOpenFinished`. It's still `true` only once the opening animation has finished. To tell whether a panel is opening or open, check its `open` class, which `toggle()` sets as soon as it starts.
- `getTargetWidth`, `getTargetLeft`, `getFullTargetWidth` and `getFullTargetLeft` are removed from `BaseExpandPanel`, `LeftPanel` and `RightPanel`.
- Unchanged: the `OPEN_LEFT_PANEL`, `CLOSE_LEFT_PANEL`, `OPEN_RIGHT_PANEL` and `CLOSE_RIGHT_PANEL` events and the `leftPanelOpen` and `rightPanelOpen` settings (all still fire or update when the animation finishes), and the `open`, `open-finished`, `leftPanelOpen` and `rightPanelOpen` classes.

## Bugs fixed

Paths are relative to `src/content-handlers/iiif/`.

| Bug | Player | Cause | Fix |
|---|---|---|---|
| A pause soon after another could cancel the next press of play | AV | A pause within a second of the last one was delayed by 500 ms with a timer nothing kept, so a play pressed in that gap was paused when it fired. | The timer is kept (`pendingPause`) and cancelled by the next play. `modules/iiif-av-component-module/elements/media-element.ts` |
| The clock jumped ahead after buffering, skipping part of the media | AV | The canvas clock is `now − start`. While buffering, the updater returned without moving the start, so all the time spent buffering was added at once afterwards. | While buffering, the start is reset on every tick so the clock holds (`_holdClock`). `modules/iiif-av-component-module/components/canvas-instance.ts` |
| The clock moved on while paused after a seek | AV | The clock advanced on every tick even when paused, so after a seek the display (which rounds up) showed a second past the real position. | The clock only advances while playing, in both normal and auto-advance playback. `canvas-instance.ts` |
| Choosing another track stopped playback | Both | Changing canvas rebuilt the player without carrying over whether it was playing. | Both players note whether they were playing and play again once the new media is ready. `modules/uv-avcenterpanel-module/AVCenterPanel.ts`, `modules/uv-mediaelementcenterpanel-module/MediaElementCenterPanel.ts` |
| Thumbnails were cut off | MediaElement | The thumbnail height adds `thumbsExtraHeight`, which the MediaElement extension's `resourcesLeftPanel` config didn't set, so the height wasn't a number. | `resourcesLeftPanel.options.thumbsExtraHeight` now defaults to `8` in the MediaElement config, as in the other extensions. If you override that config, set it yourself. |
| A clip placed in part of a canvas (`#xywh=`) was shown in the wrong place, in auto-advance playback | AV | Building the auto-advance timeline passed x as the top and y as the left, each as a percentage of the wrong dimension. | x and y are swapped back, against width and height. `canvas-instance.ts` (`createTimeStops`) |
| Fractions of a second were dropped from a clip's times (`#t=`), e.g. a clip from 1.5 seconds into its file started at 1 second | AV | The canvas target's and the media's `#t=` start and end were read with `parseInt`. | They're read with `parseFloat`. (`#xywh=` values are still whole numbers.) `canvas-instance.ts` |
| On small screens, opening one side panel while the other was still opening left both open | All | Panels decided whether to close, and which way to toggle, from `isExpanded`, which only changes when the animation finishes, so an opening panel counted as closed. | Those checks use the `open` class, set as soon as `toggle()` starts. See [If you extend UV's panels](#if-you-extend-uvs-panels). `modules/uv-shared-module/BaseExpandPanel.ts`, `LeftPanel.ts`, `RightPanel.ts` |
| Pressing two buttons in quick succession while the viewer was busy dropped the first press | All | UV's `$.fn.on` override delays a handler when the last argument is a number (`onPressed`, `checkboxButton` and `onEnter` pass `0`), and every binding shared one timer, so a second press anywhere cancelled the first. | Each binding has its own timer. A host page that uses UV's jQuery and passes a number as the last argument to `.on()` now gets a separate delay per binding. `JQueryPlugins.ts` |
| A small video player fetched an HLS stream's largest version, not the one its size needs | Both | hls.js chooses a stream's version by measuring the video. The AV player hides its video until the media is ready, so hls.js had no size to go by and fetched the largest. The MediaElement player started loading before it was fitted to the center panel, so hls.js measured it at the page's width. | While the AV player's video is hidden, hls.js gets the size it will be shown at (as the video's `width` and `height` attributes) and buffers only 1 second ahead; once the video is shown, hls.js measures it and buffers as usual. The MediaElement player is fitted to the center panel before it starts loading. Audio is unaffected. In the AV player, if the layout changes before the video is shown (e.g. the left panel opens), hls.js may fetch one segment of a larger version first. `modules/uv-shared-module/StreamingLibraries.ts`, `canvas-instance.ts`, `MediaElementCenterPanel.ts` |



## IIIF Cookbook Recipes with Regression Coverage

| IIIF Cookbook Recipe | Link |
|---|---|
| Simplest Manifest | [0001](https://iiif.io/api/cookbook/recipe/0001-mvm-image/manifest.json) |
| Simple Audio | [0002](https://iiif.io/api/cookbook/recipe/0002-mvm-audio/manifest.json) |
| Simple Video | [0003](https://iiif.io/api/cookbook/recipe/0003-mvm-video/manifest.json) |
| Book (paged behavior) | [0011](https://iiif.io/api/cookbook/recipe/0011-book-3-behavior/) |
| Load Preview Image Before Main Content | [0013](https://iiif.io/api/cookbook/recipe/0013-placeholderCanvas/manifest.json) |
| Audio with Image | [0014](https://iiif.io/api/cookbook/recipe/0014-accompanyingcanvas/manifest.json) |
| Providing Access to Transcript Files of A/V Content (rendering) | [0017](https://iiif.io/api/cookbook/recipe/0017-transcription-av/manifest.json) |
| Table of Contents for A/V Content | [0026](https://iiif.io/api/cookbook/recipe/0026-toc-opera/manifest.json) |
| Multiple Volumes (nested ranges) | [0031](https://iiif.io/api/cookbook/recipe/0031-bound-multivolume/manifest.json) |
| Table of Contents for Multiple A/V Files on a Single Canvas | [0064](https://iiif.io/api/cookbook/recipe/0064-opera-one-canvas/manifest.json) |
| Caption and Subtitle Files in Multiple Languages with Video Content | [0074](https://iiif.io/api/cookbook/recipe/0074-multiple-language-captions/manifest.json) |
| Using Caption Files with Video Content | [0219](https://iiif.io/api/cookbook/recipe/0219-using-caption-file/manifest.json) |
| Simple 3D | [0608](https://iiif.io/api/cookbook/recipe/0608-mvm-3d/manifest.json) |


---

# Upgrading to v5

## You can now remove these

| Entry | Why it was needed | Why it's no longer needed |
|---|---|---|
| `xmldom` (`"npm:@xmldom/xmldom@^0.8.15"` in `overrides` or `resolutions`) | UV's ebook viewer depended on `@universalviewer/epubjs`, which depends on the old `xmldom` package | v5 removes the ebook viewer, and with it `@universalviewer/uv-ebook-components`, `@universalviewer/epubjs` and `xmldom` |
Removing the ebook viewer also removes these packages from your install, along with their warnings:

- `@types/jszip` and `@types/localforage` (deprecated stub type packages)
- `es5-ext`, whose install script npm 11 asks you to approve
