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

  const pagingEnabled = extension.isPagingSettingEnabled();
  const ToggleIcon = pagingEnabled ? OneUp : TwoUp;
  const toggleLabel = pagingEnabled ? content.oneUp : content.twoUp;
  const toggleClass = pagingEnabled ? "pagingToggle one-up" : "pagingToggle two-up";

  // The far right button gets its tooltip aligned to the end so it doesn't run under the side panel
  const lastButton = showGallery ? "gallery" : "pagingToggle";
  const alignFor = (name: string) => (lastButton === name ? "end" : "center");

  return (
    <>
      {showPagingToggle && (
          <Button
            className={toggleClass}
            label={toggleLabel}
            onClick={() => onPagingChange(!pagingEnabled)}
            tooltipPlacement = "top"
            tooltipAlign={alignFor("pagingToggle")}
          >
            <ToggleIcon />
          </Button>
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
          tooltipAlign={alignFor("gallery")}
        >
          <Gallery />
        </Button>
      )}
    </>
  );
};

export default PageViewControls;
