# Migrating from Universal Viewer 4.x to 5.0

This guide covers changes that require action when upgrading to UV version 5.

## Breaking changes

### Configuration

#### OpenSeadragonBackgroundPanel

Previous versions of UV combined the OpenSeadragon canvas and its controls into one module, `OpenSeadragonCenterPanel`.
In UV 5, a new `OpenSeadragonBackgroundPanel` displays the OSD canvas, while the existing `OpenSeadragonCenterPanel` retains the controls.

This means that the configuration for `OpenSeadragonCenterPanel` has now been split out into `OpenSeadragonCenterPanel` and `OpenSeadragonBackgroundPanel`. The following options must now be set in the `OpenSeadragonBackgroundPanel` (see [the configuration documentation](./CONFIG.md#openseadragonbackgroundpanel)).

- [animationTime](./CONFIG.md#animationtime)
- [blendTime](./CONFIG.md#blendtime)
- [constrainDuringPan](./CONFIG.md#constrainduringpan)
- [defaultZoomLevel](./CONFIG.md#defaultzoomlevel)
- [doubleClickAnnotationEnabled](./CONFIG.md#doubleclickannotationenabled)
- [immediateRender](./CONFIG.md#immediaterender)
- [maxZoomPixelRatio](./CONFIG.md#maxzoompixelratio)
- [pageGap](./CONFIG.md#pagegap)
- [visibilityRatio](./CONFIG.md#visibilityratio)
- [tileTimeout](./CONFIG.md#tiletimeout)
- [zoomToInitialAnnotation](./CONFIG.md#zoomtoinitialannotation)

#### pagingHeaderPanel

The paging functionality has been moved from the `pagingHeaderPanel` to new `PagingControls` and `PageViewControls` components, contained within the `OpenSeadragonCenterPanel`. Several config options pertaining to the old `pagingHeaderPanel`'s autocomplete, page view, and 'page mode' switch have been removed:

- autoCompleteBoxEnabled
- autocompleteAllowWords
- imageSelectionBoxEnabled
- pageModeEnabled
- modeOptionsEnabled

Other options for functionality that has been carried over are now found in the `OpenSeadragonCenterPanel` config:

- galleryButtonEnabled
- pagingToggleEnabled

### Content

#### OpenSeadragonCenterPanel

`OpenSeadragonCenterPanel` now owns the paging and page view components, and so the following content strings, previously in `pagingHeaderPanel.content`, are set in `openSeadragonCenterPanel.content`:

- firstImage
- lastImage
- of
- gallery
- oneUp
- twoUp

in addition to a new content string

- goToImage
