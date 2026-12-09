import React from "react";
import Button from "../uv-shared-module/Button";
import { IIIFEvents } from "../../IIIFEvents";
import { IIIFExtensionHost } from "../../IIIFExtensionHost";
import OpenSeadragonExtension from "../../extensions/uv-openseadragon-extension/Extension";
import { Config } from "../../extensions/uv-openseadragon-extension/config/Config";
import { OneUp, TwoUp, Gallery } from "../uv-shared-module/Icons";

type PageViewControlsConfig = Config["modules"]["openSeadragonCenterPanel"];

interface Props {
  extensionHost: IIIFExtensionHost;
  extension: OpenSeadragonExtension;
  options: PageViewControlsConfig["options"];
  content: PageViewControlsConfig["content"];
  galleryOpen: boolean;
  onPagingChange: (enabled: boolean) => void;
}

const PageViewControls: React.FC<Props> = ({
  extensionHost,
  extension,
  options,
  content,
  galleryOpen,
  onPagingChange,
}) => {
  const isMobile = extension.isMobileMetric();

  const showPagingToggle =
    options.pagingToggleEnabled !== false &&
    extension.helper.isPagingAvailable() &&
    !isMobile;

  const showGallery =
    options.galleryButtonEnabled !== false &&
    extension.isLeftPanelEnabled() &&
    !isMobile;

  // In gallery view neither paging button is "on"
  const pagingEnabled = extension.isPagingSettingEnabled();
  const oneUpOn = !galleryOpen && !pagingEnabled;
  const twoUpOn = !galleryOpen && pagingEnabled;

  return (
    <>
      {/* JM todo: turn this into an actual toggle (only one icon shows at a time) when moved to bottom right of canvas */}
      {showPagingToggle && (
        <>
          <Button
            className={oneUpOn ? "one-up on" : "one-up"}
            label={content.oneUp}
            aria-pressed={oneUpOn}
            onClick={() => onPagingChange(false)}
            tooltipPlacement = "top"
          >
            <OneUp />
          </Button>
          <Button
            className={twoUpOn ? "two-up on" : "two-up"}
            label={content.twoUp}
            aria-pressed={twoUpOn}
            onClick={() => onPagingChange(true)}
            tooltipPlacement = "top"
          >
            <TwoUp />
          </Button>
        </>
      )}

      {showGallery && (
        <Button
          className={galleryOpen ? "gallery on" : "gallery"}
          label={content.gallery}
          aria-pressed={galleryOpen}
          onClick={() =>
            extensionHost.publish(IIIFEvents.TOGGLE_EXPAND_LEFT_PANEL)
          }
          tooltipPlacement = "top"
        >
          <Gallery />
        </Button>
      )}
    </>
  );
};

export default PageViewControls;
