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
- imageSelectionBoxEnabled
- pageModeEnabled
- modeOptionsEnabled
- helpEnabled
- helpUrl

Other options for functionality that has been carried over are now found in the `OpenSeadragonCenterPanel` config:

- galleryButtonEnabled
- pagingToggleEnabled

#### footerPanel and searchFooterPanel

The footer's buttons have moved to the header panel. Their options are now set in `headerPanel` (or `pdfHeaderPanel` in the PDF extension), not `footerPanel`. Any of these options left in the footer configuration are ignored. See [the configuration documentation](./CONFIG.md#headerpanel).

- bookmarkEnabled
- downloadEnabled
- feedbackEnabled
- fullscreenEnabled
- openEnabled
- printEnabled (OpenSeadragon extension only)
- shareEnabled

Each extension's default configuration now sets all of these options. A header button is only shown when its option is `true`.

The following footer options have been removed:

- embedEnabled: the embed button has been removed, as it opened the same dialogue as the share button. The embed code is in the share dialogue, controlled by `shareDialogue.embedEnabled`.
- minimiseButtons: header buttons always show an icon, with the label as a tooltip.

Options concerning the behaviour of the search input have moved to the `headerPanel` options:

- autocompleteAllowWords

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

#### headerPanel

The following content strings, previously in `footerPanel.content` (or `searchFooterPanel.content` in the OpenSeadragon extension), are now set in `headerPanel.content` (or `pdfHeaderPanel.content` in the PDF extension):

- bookmark
- download
- exitFullScreen
- feedback
- fullScreen
- open
- print (OpenSeadragon extension only)
- share
- searchWithin

The `embed` content string has been removed with the embed button.

### Events

#### print

The print event is now a general UV event, `print`. It was previously the OpenSeadragon extension's `openseadragonExtension.print`.
