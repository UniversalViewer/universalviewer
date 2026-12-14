import React from "react";
import Button from "./Button";
import { IIIFEvents } from "../../IIIFEvents";
import { IIIFExtensionHost } from "../../IIIFExtensionHost";
import { IExtension } from "./IExtension";
import { HeaderPanelContent, HeaderPanelOptions } from "../../BaseConfig";
import {
  Bookmark,
  Download,
  ExitFullScreen,
  Feedback,
  FullScreen,
  Help,
  Open,
  Print,
  Settings,
  Share,
} from "./Icons";
import { Documents } from "../../Utils";
import { Events } from "../../../../Events";

interface Props {
  extensionHost: IIIFExtensionHost;
  extension: IExtension;
  options: HeaderPanelOptions;
  content: HeaderPanelContent;
}

const HeaderPanelRightOptions: React.FC<Props> = ({
  extensionHost,
  extension,
  options,
  content,
}) => {
  const locales = extension.data.locales;

  const showLocale =
    options.localeToggleEnabled === true && !!locales && locales.length > 1;
  // const showHelp = !!(options.helpEnabled && options.helpUrl);
  const showHelp = true;
  const showSettings = options.settingsButtonEnabled !== false;
  const showDownload = options.downloadEnabled !== false;
  const showBookmark = options.bookmarkEnabled === true;
  // Only shows when embedded in an iframe: opens the page set in the 'open template'
  const showOpen = options.openEnabled === true && Documents.isInIFrame();
  const showFeedback = options.feedbackEnabled === true;
  const showShare =
    options.shareEnabled !== false && extension.helper.isUIEnabled("share");
  const showEmbed =
    options.embedEnabled === true && extension.helper.isUIEnabled("embed");
  const showFullScreen =
    options.fullscreenEnabled !== false && Documents.supportsFullscreen();
  // For now, only extensions that handle IIIFEvents.PRINT enable this
  const showPrint = options.printEnabled === true && !!content.print;

  const isFullScreen = extension.isFullScreen();

  const alternateLocale = showLocale ? extension.getAlternateLocale() : null;
  const localeCode = alternateLocale?.name.split("-")[0].toUpperCase();

  // The far right button gets its tooltip aligned to the end so it doesn't run off the edge of the viewer
  // visibleButtons must be in the same order as the Button components
  const visibleButtons = [
    showEmbed && "embed",
    showShare && "share",
    showFeedback && "feedback",
    showOpen && "open",
    showBookmark && "bookmark",
    showDownload && "download",
    alternateLocale && "locale",
    showHelp && "help",
    showSettings && "settings",
    showFullScreen && "fullScreen",
    showPrint && "print",
  ].filter(Boolean);
  const alignFor = (name: string) =>
    visibleButtons.at(-1) === name ? "end" : "center";

  return (
    <>
      {showPrint && (
        <Button
          className="print"
          label={content.print!}
          tooltipAlign={alignFor("print")}
          onClick={() => extensionHost.publish(IIIFEvents.PRINT)}
        >
          <Print />
        </Button>
      )}
      {showShare && (
        <Button
          className="share"
          label={content.share}
          tooltipAlign={alignFor("share")}
          onClick={(e) => {
            const el = e.currentTarget;
            extensionHost.publish(IIIFEvents.SHOW_SHARE_DIALOGUE, el);
          }}
        >
          <Share />
        </Button>
      )}
      {showFeedback && (
        <Button
          className="feedback"
          label={content.feedback}
          tooltipAlign={alignFor("feedback")}
          onClick={() => extensionHost.publish(IIIFEvents.FEEDBACK)}
        >
          <Feedback />
        </Button>
      )}
      {showBookmark && (
        <Button
          className="bookmark"
          label={content.bookmark}
          tooltipAlign={alignFor("bookmark")}
          onClick={() => extensionHost.publish(IIIFEvents.BOOKMARK)}
        >
          <Bookmark />
        </Button>
      )}
      {showHelp && (
        <Button
          className="help"
          label={content.help}
          tooltipAlign={alignFor("help")}
          onClick={() =>
            window.open(options.helpUrl, "_blank", "noopener,noreferrer")
          }
        >
          <Help />
        </Button>
      )}
      {showDownload && (
        <Button
          className="download"
          label={content.download}
          tooltipAlign={alignFor("download")}
          onClick={(e) => {
            const el = e.currentTarget;
            extensionHost.publish(IIIFEvents.SHOW_DOWNLOAD_DIALOGUE, el);
          }}
        >
          <Download />
        </Button>
      )}
      {alternateLocale && (
        <Button
          className="localeToggle"
          label={`${alternateLocale.label} (${localeCode})`}
          tooltipAlign={alignFor("locale")}
          lang={alternateLocale.name}
          onClick={() => extension.changeLocale(alternateLocale.name)}
        >
          {localeCode}
        </Button>
      )}

      {showSettings && (
        <Button
          className="settings"
          label={content.settings}
          tooltipAlign={alignFor("settings")}
          onClick={(e) => {
            const el = e.currentTarget;
            extensionHost.publish(IIIFEvents.SHOW_SETTINGS_DIALOGUE, el);
          }}
        >
          <Settings />
        </Button>
      )}
      {showOpen && (
        <Button
          className="open"
          label={content.open}
          tooltipAlign={alignFor("open")}
          onClick={() => extensionHost.publish(IIIFEvents.OPEN)}
        >
          <Open />
        </Button>
      )}
      {showFullScreen && (
        <Button
          className={isFullScreen ? "exitFullscreen" : "fullScreen"}
          label={isFullScreen ? content.exitFullScreen : content.fullScreen}
          tooltipAlign={alignFor("fullScreen")}
          onClick={() => extensionHost.publish(Events.TOGGLE_FULLSCREEN)}
        >
          {isFullScreen ? <ExitFullScreen /> : <FullScreen />}
        </Button>
      )}
    </>
  );
};

export default HeaderPanelRightOptions;
