const $ = require("jquery");
import { IIIFEvents } from "../../IIIFEvents";
import { OpenSeadragonExtensionEvents } from "../../extensions/uv-openseadragon-extension/Events";
import { HeaderPanel } from "../uv-shared-module/HeaderPanel";
import OpenSeadragonExtension from "../../extensions/uv-openseadragon-extension/Extension";
import { Bools } from "../../Utils";
import { Config } from "../../extensions/uv-openseadragon-extension/config/Config";

import { createElement } from "react";
import { createRoot, Root } from "react-dom/client";
import PagingHeaderRightOptions from "./PagingHeaderRightOptions";

export class PagingHeaderPanel extends HeaderPanel<
  Config["modules"]["pagingHeaderPanel"]
> {
  pagingRightOptionsRoot: Root;
  galleryOpen: boolean = false;

  constructor($element: JQuery) {
    super($element);
  }

  create(): void {
    this.setConfig("pagingHeaderPanel");

    super.create();

    this.extensionHost.subscribe(IIIFEvents.SETTINGS_CHANGE, () => {
      this.updatePagingToggle();
    });

    this.extensionHost.subscribe(
      OpenSeadragonExtensionEvents.PAGING_TOGGLED,
      () => {
        this.updatePagingToggle();
      }
    );

    this.extensionHost.subscribe(IIIFEvents.LEFTPANEL_EXPAND_FULL_START, () => {
      this.openGallery();
    });

    this.extensionHost.subscribe(
      IIIFEvents.LEFTPANEL_COLLAPSE_FULL_START,
      () => {
        this.closeGallery();
      }
    );

    // React buttons get their own container, before HeaderPanel's
    const $pagingRightOptions = $('<div class="pagingRightOptions"></div>');
    this.$rightOptions.prepend($pagingRightOptions);
    this.pagingRightOptionsRoot = createRoot($pagingRightOptions[0]);
    this.renderPagingRightOptions();
  }

  renderPagingRightOptions(): void {
    if (!this.pagingRightOptionsRoot) return;

    this.pagingRightOptionsRoot.render(
      createElement(PagingHeaderRightOptions, {
        extensionHost: this.extensionHost,
        extension: <OpenSeadragonExtension>this.extension,
        options: this.options,
        content: this.content,
        galleryOpen: this.galleryOpen,
        onPagingChange: (enabled: boolean) => {
          this.updateSettings({ pagingEnabled: enabled });
          this.extensionHost.publish(
            OpenSeadragonExtensionEvents.PAGING_TOGGLED,
            enabled
          );
        },
      })
    );
  }

  openGallery(): void {
    this.galleryOpen = true;
    this.renderPagingRightOptions();
  }

  closeGallery(): void {
    this.galleryOpen = false;
    this.renderPagingRightOptions();
  }

  updatePagingToggle(): void {
    this.renderPagingRightOptions();
  }

  pagingToggleIsVisible(): boolean {
    return (
      Bools.getBool(this.options.pagingToggleEnabled, true) &&
      this.extension.helper.isPagingAvailable()
    );
  }

  resize(): void {
    super.resize();
    this.renderPagingRightOptions();
  }
}
