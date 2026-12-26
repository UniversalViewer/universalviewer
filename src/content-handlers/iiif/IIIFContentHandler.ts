const $ = require("jquery");
require("jsviews")($);
import jQueryPlugins from "./JQueryPlugins";
jQueryPlugins($);
import {
  ExtensionLoader,
  IExtension,
} from "./modules/uv-shared-module/IExtension";
import { IIIFExtensionHost } from "./IIIFExtensionHost";
import { IUVData } from "@/IUVData";
import { EventHandlerWithName, PubSub } from "./PubSub";
import {
  RenderingFormat,
  MediaType,
  ExternalResourceType,
} from "@iiif/vocabulary/dist-commonjs/";
import { Helper, loadManifest, IManifoldOptions } from "@iiif/manifold";
import { Annotation, AnnotationBody, Canvas } from "manifesto.js";
import "../../uv.css";
import "./themes/theme.less";
import { IContentHandler } from "@/IContentHandler";
import { IUVOptions } from "@/UniversalViewer";
import { IIIFData } from "./IIIFData";
import { defaultLocale } from "../../Utils";
import { getLoadErrorKey, LOAD_ERROR_FALLBACK_MESSAGES } from "./LoadErrors";
import BaseContentHandler, { EventListener } from "../../BaseContentHandler";
import { Events } from "../../Events";
import { UVAdapter } from "@/UVAdapter";

interface IExtensionRegistry {
  [key: string]: ExtensionLoader;
}

// use static paths (not based on variable) so webpack can use publicPath: "auto"
const Extension: IExtensionRegistry = {
  AV: {
    name: "uv-av-extension",
    loader: () =>
      /* webpackMode: "lazy" */ import(
        "./extensions/uv-av-extension/Extension"
      ),
  },
  ALEPH: {
    name: "uv-aleph-extension",
    loader: () =>
      /* webpackMode: "lazy" */ import(
        "./extensions/uv-aleph-extension/Extension"
      ),
  },
  DEFAULT: {
    name: "uv-default-extension",
    loader: () =>
      /* webpackMode: "lazy" */ import(
        "./extensions/uv-default-extension/Extension"
      ),
  },
  EBOOK: {
    name: "uv-ebook-extension",
    loader: () =>
      /* webpackMode: "lazy" */ import(
        "./extensions/uv-ebook-extension/Extension"
      ),
  },
  MEDIAELEMENT: {
    name: "uv-mediaelement-extension",
    loader: () =>
      /* webpackMode: "lazy" */ import(
        "./extensions/uv-mediaelement-extension/Extension"
      ),
  },
  MODELVIEWER: {
    name: "uv-model-viewer-extension",
    loader: () =>
      /* webpackMode: "lazy" */ import(
        "./extensions/uv-model-viewer-extension/Extension"
      ),
  },
  OSD: {
    name: "uv-openseadragon-extension",
    loader: () =>
      /* webpackMode: "lazy" */ import(
        "./extensions/uv-openseadragon-extension/Extension"
      ),
  },
  PDF: {
    name: "uv-pdf-extension",
    loader: () =>
      /* webpackMode: "lazy" */ import(
        "./extensions/uv-pdf-extension/Extension"
      ),
  },
  SLIDEATLAS: {
    name: "uv-openseadragon-extension",
    loader: () =>
      /* webpackMode: "lazy" */ import(
        "./extensions/uv-openseadragon-extension/Extension"
      ),
  },
};

export default class IIIFContentHandler
  extends BaseContentHandler<IIIFData>
  implements IIIFExtensionHost, IContentHandler<IIIFData>
{
  private _extensionRegistry: IExtensionRegistry;
  private _pubsub: PubSub;
  public extension: IExtension | undefined;
  public isFullScreen: boolean = false;
  public disposed = false;
  private extra = { initial: false };

  constructor(
    public options: IUVOptions,
    public adapter?: UVAdapter,
    eventListeners?: EventListener[]
  ) {
    super(options, adapter, eventListeners);
    // console.log("create IIIFContentHandler");
    this.extra.initial = true;
    this._pubsub = new PubSub();
    this._init();
    this.resize();
    this.extra.initial = false;
  }

  protected _init(): boolean {
    this._extensionRegistry = {};
    this._extensionRegistry[ExternalResourceType.CANVAS] = Extension.OSD;
    this._extensionRegistry[ExternalResourceType.DOCUMENT] = Extension.PDF;
    this._extensionRegistry[ExternalResourceType.IMAGE] = Extension.OSD;
    this._extensionRegistry[ExternalResourceType.MOVING_IMAGE] =
      Extension.MEDIAELEMENT;
    this._extensionRegistry[ExternalResourceType.PHYSICAL_OBJECT] =
      Extension.MODELVIEWER;
    this._extensionRegistry[ExternalResourceType.SOUND] =
      Extension.MEDIAELEMENT;
    this._extensionRegistry[MediaType.AUDIO_MP4] = Extension.AV;
    this._extensionRegistry[MediaType.AUDIO_OGG] = Extension.AV;
    this._extensionRegistry[MediaType.DICOM] = Extension.ALEPH;
    this._extensionRegistry[MediaType.DRACO] = Extension.MODELVIEWER;
    this._extensionRegistry[MediaType.EPUB] = Extension.EBOOK;
    this._extensionRegistry[MediaType.GIRDER] = Extension.SLIDEATLAS;
    this._extensionRegistry[MediaType.GLB] = Extension.MODELVIEWER;
    this._extensionRegistry[MediaType.GLTF] = Extension.MODELVIEWER;
    this._extensionRegistry[MediaType.JPG] = Extension.OSD;
    this._extensionRegistry[MediaType.MP3] = Extension.AV;
    this._extensionRegistry[MediaType.MPEG] = Extension.AV;
    this._extensionRegistry[MediaType.MPEG_DASH] = Extension.AV;
    this._extensionRegistry[MediaType.OPF] = Extension.EBOOK;
    this._extensionRegistry[MediaType.PDF] = Extension.PDF;
    this._extensionRegistry[MediaType.PNG] = Extension.OSD;
    this._extensionRegistry[MediaType.USDZ] = Extension.MODELVIEWER;
    this._extensionRegistry[MediaType.VIDEO_MP4] = Extension.AV;
    this._extensionRegistry[MediaType.VIDEO_OGG] = Extension.AV;
    this._extensionRegistry[MediaType.WAV] = Extension.AV;
    this._extensionRegistry[MediaType.WEBM] = Extension.AV;
    this._extensionRegistry[RenderingFormat.PDF] = Extension.PDF;

    this.on(
      Events.CREATED,
      (_obj) => {
        this.hideSpinner();
      },
      false
    );

    this.on(
      Events.RELOAD,
      (data) => {
        data.isReload = true;
        this.set(data);
      },
      false
    );

    this.extra.initial = true;
    this.set(this.options.data);
    this.extra.initial = false;

    return true;
  }

  private async _getExtensionByType(
    type: ExtensionLoader,
    format?: string
  ): Promise<any> {
    const m = await type.loader();
    const extension: IExtension = new m.default();
    extension.format = format;
    extension.type = type;
    return extension;
  }

  private _getExtensionByFormat(format: string): any {
    if (!this._extensionRegistry[format]) {
      return this._getExtensionByType(Extension.DEFAULT, format);
    }

    return this._getExtensionByType(this._extensionRegistry[format], format);
  }

  public set(data: IUVData<any>, initial?: boolean): void {
    if (initial) {
      this.extra.initial = true;
    }
    // if this is the first set
    if (!this.extension) {
      if (!data.iiifManifestId) {
        console.warn(`iiifManifestId is required.`);
        return;
      }

      this._reload(data);
    } else {
      // changing any of these data properties forces the UV to reload.
      const newData: IUVData<any> = Object.assign(
        {},
        this.extension.data,
        data
      );
      if (
        newData.isReload ||
        newData.iiifManifestId !== this.extension.data.iiifManifestId ||
        newData.manifestIndex !== this.extension.data.manifestIndex ||
        newData.collectionIndex !== this.extension.data.collectionIndex
      ) {
        this.extension.data = newData;
        this.showSpinner();
        this._reload(this.extension.data);
      } else {
        // no need to reload, just update.
        this.extension.data = newData;
        this.extension.render();
      }
    }

    this.extra.initial = false;
  }

  // public get<T>(key: string): T | undefined {
  //   if (this.extension) {
  //     return this.extension.data[key];
  //   }
  //   return undefined;
  // }

  public publish(event: string, args?: any, extra?: any): void {
    this._pubsub.publish(event, args, { ...this.extra, ...extra });
  }

  public subscribe(event: string, handler: any) {
    this._pubsub.subscribe(event, handler);

    return () => {
      this._pubsub.unsubscribe(event, handler);
    };
  }

  public subscribeAll(handler: EventHandlerWithName) {
    this._pubsub.subscribeAll(handler);

    return () => {
      this._pubsub.unsubscribeAll();
    };
  }

  public dispose() {
    super.dispose();
    this._pubsub.dispose();
    this.extension?.dispose();
    this.disposed = true;
  }

  private async _loadAndApplyConfigToExtension(
    that: IIIFContentHandler,
    data: IUVData<any>,
    extension: any
  ): Promise<void> {
    // import the config file
    if (!data.locales) {
      data.locales = [];
      data.locales.push(defaultLocale);
    }
    const config = await extension.loadConfig(
      data.locales[0].name,
      extension?.type.name
    );

    data.config = await that.configure(config);
  }

  private async _reload(data: IUVData<any>): Promise<void> {
    this._pubsub.dispose(); // remove any existing event listeners

    data.target = ""; // clear target

    this.subscribe(Events.RELOAD, (data?: IUVData<any>) => {
      this.fire(Events.RELOAD, data);
    });

    const $elem: JQuery = $(this.options.target);

    // empty the containing element
    $elem.empty();

    const that = this;

    let helper: Helper;

    try {
      helper = await loadManifest({
        manifestUri: data.iiifManifestId,
        collectionIndex: data.collectionIndex, // this has to be undefined by default otherwise it's assumed that the first manifest is within a collection
        manifestIndex: data.manifestIndex || 0,
        canvasId: data.canvasId,
        canvasIndex: data.canvasIndex || 0,
        rangeId: data.rangeId,
        locale: data.locales ? data.locales[0].name : undefined,
      } as IManifoldOptions);

      let trackingLabel: string | null = helper.getTrackingLabel();

      if (trackingLabel) {
        trackingLabel +=
          ", URI: " + (window.location !== window.parent.location)
            ? document.referrer
            : document.location;
        window.trackingLabel = trackingLabel;
      }

      const canvas: Canvas | undefined = helper.getCurrentCanvas();

      if (!canvas) {
        that._error(`Canvas ${data.canvasIndex} not found.`);
        return;
      }

      let extension: IExtension | undefined;

      const content: Annotation[] = canvas.getContent();
      let format: string | undefined;

      if (content.length) {
        const annotation: Annotation = content[0];
        const body: AnnotationBody[] = annotation.getBody();

        if (body && body.length) {
          format = body[0].getFormat() as string;

          if (format) {
            extension = await that._getExtensionByFormat(format);

            if (!extension) {
              // try type
              const type: ExternalResourceType | null = body[0].getType();

              if (type) {
                extension = await that._getExtensionByFormat(type);
              }
            }
          } else {
            const type: ExternalResourceType | null = body[0].getType();

            if (type) {
              extension = await that._getExtensionByFormat(type);
            }
          }
        }
      } else {
        const canvasType: ExternalResourceType | null = canvas.getType();

        if (canvasType) {
          // try using canvasType
          extension = await that._getExtensionByFormat(canvasType);
        }

        // if there isn't an extension for the canvasType, try the format
        if (!extension) {
          const format: any = canvas.getProperty("format");
          extension = await that._getExtensionByFormat(format);
        }
      }

      await this._loadAndApplyConfigToExtension(that, data, extension);

      // if using uv-av-extension and there is no structure,
      // or the preferMediaElementExtension config is set
      // fall back to uv-mediaelement-extension
      const hasRanges: boolean = helper.getRanges().length > 0;

      if (
        extension!.type === Extension.AV &&
        (!hasRanges || data.config.options.preferMediaElementExtension)
      ) {
        extension = await that._getExtensionByType(
          Extension.MEDIAELEMENT,
          format
        );
        await this._loadAndApplyConfigToExtension(that, data, extension);
      }

      // if there still isn't a matching extension, use the default extension.
      if (!extension) {
        extension = await that._getExtensionByFormat(Extension.DEFAULT.name);
        await this._loadAndApplyConfigToExtension(that, data, extension);
      }

      that._createExtension(extension, data, helper);
    } catch (e) {
      this.hideSpinner();
      console.error(e);
      await this._showLoadError(e, data);
    }
  }

  // Shows why the manifest couldn't be loaded. No extension exists yet, so
  // the translated message comes from the default extension's config.
  private async _showLoadError(
    err: unknown,
    data: IUVData<any>
  ): Promise<void> {
    const key: string = getLoadErrorKey(err);
    let message: string;

    try {
      message = await this._getLoadErrorMessage(key, data);
    } catch (e) {
      // The extension or locale file couldn't load either (for example the
      // connection has dropped), so use the built-in English.
      console.error(e);
      message = LOAD_ERROR_FALLBACK_MESSAGES[key];
    }

    $(this.options.target).append(
      $('<div class="uv-load-error" role="alert"></div>').text(message)
    );

    // Host pages get the details manifold gives (see its README).
    const error = err as any;
    this.fire(Events.ERROR, {
      message,
      url: error?.url,
      status: error?.status,
      index: error?.index,
      error: err,
    });
  }

  // The translated message for key, from the default extension's config with
  // any host page overrides applied.
  private async _getLoadErrorMessage(
    key: string,
    data: IUVData<any>
  ): Promise<string> {
    const locale: string = data.locales
      ? data.locales[0].name
      : defaultLocale.name;
    const extension = await this._getExtensionByType(Extension.DEFAULT);
    const config = await this.configure(
      await extension.loadConfig(locale, Extension.DEFAULT.name)
    );
    return config.modules.loadErrors.content[key.slice(1)];
  }

  private _error(message: string): void {
    this.fire(Events.ERROR, message);
  }

  private _createExtension(
    extension: any,
    data: IUVData<any>,
    helper: Helper
  ): void {
    this.extension = extension;
    if (this.extension) {
      this.extension.extensionHost = this;
      this.extension.data = data;
      this.extension.helper = helper;
      this.extension.create();
    }
  }

  public exitFullScreen(): void {
    if (this.extension) {
      this.extension.exitFullScreen();
    }
  }

  public resize(): void {
    if (this.extension && !this.disposed) {
      this.extension.resize();
    }
  }
}
