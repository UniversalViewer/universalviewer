# Migrating from Universal Viewer 4.x to 5.0

This guide covers changes that require action when upgrading to UV version 5.

## Breaking changes

### Configuration

Previous versions of UV combined the OpenseaDragon canvas and its controls into one module, `OpenSeadragonCenterPanel`.
In UV 5, a new `OpenSeadragonBackgroundPanel` displays the OSD canvas, while the existing `OpenSeadragonCenterPanel` retains the controls.

This means that the configuration for `OpenSeadragonCenterPanel` has now been split out into `OpenSeadragonCenterPanel` and `OpenSeadragonBackgroundPanel`. The following options must now be set in the `OpenSeadragonBackgroundPanel`

```
type OpenSeadragonBackgroundPanelOptions = BackgroundPanelOptions & {
  /** Duration of the animation */
  animationTime: number;
  /** Time taken to blend images */
  blendTime: number;
  /** Determines if panning is constrained */
  constrainDuringPan: boolean;
  /** Default zoom level */
  defaultZoomLevel: number;
  /** Determines if annotation is enabled */
  doubleClickAnnotationEnabled: boolean;
  /** Determines if rendering is immediate */
  immediateRender: boolean;
  /** Maximum pixel ratio for zoom */
  maxZoomPixelRatio: number;
  /** Gap between pages */
  pageGap: number;
  /** Ratio of visibility */
  visibilityRatio: number;
  /** The maximum amount of time in milliseconds an image operation can take */
  tileTimeout: number;
  /** Whether to zoom in to first annotation on load */
  zoomToInitialAnnotation: boolean;
};
```
