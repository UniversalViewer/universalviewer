const $ = require("jquery");
import { IIIFEvents } from "../../IIIFEvents";
import { BaseView } from "./BaseView";
import { Information } from "./Information";
import { InformationAction } from "./InformationAction";
import { InformationArgs } from "./InformationArgs";
import { InformationFactory } from "./InformationFactory";
import { Bools } from "../../Utils";
import { sanitize, isVisible } from "../../../../Utils";
import { BaseConfig } from "../../BaseConfig";

import { createRoot, Root } from "react-dom/client";
import HeaderPanelRightOptions from "./HeaderPanelRightOptions";
import { createElement } from "react";

export class HeaderPanel<
  T extends BaseConfig["modules"]["headerPanel"],
> extends BaseView<T> {
  $centerOptions: JQuery;
  $informationBox: JQuery;
  $options: JQuery;
  $rightOptions: JQuery;
  information: Information;
  $rightOptionsRoot: JQuery;
  rightOptionsRoot: Root;
  $title: JQuery;
  $leftOptions: JQuery;

  constructor($element: JQuery) {
    super($element, false, false);
  }

  create(): void {
    this.setConfig("headerPanel");

    super.create();

    this.extensionHost.subscribe(
      IIIFEvents.SHOW_INFORMATION,
      (args: InformationArgs) => {
        this.showInformation(Array.isArray(args) ? args[0] : args);
      }
    );

    this.extensionHost.subscribe(IIIFEvents.HIDE_INFORMATION, () => {
      this.hideInformation();
    });

    this.$options = $('<div class="options"></div>');
    this.$element.append(this.$options);

    this.$leftOptions = $('<div class="leftOptions"></div>');
    this.$options.append(this.$leftOptions);

    this.$centerOptions = $('<div class="centerOptions"></div>');
    this.$options.append(this.$centerOptions);

    this.$title = $('<h1 class="title"></h1>');
    this.$centerOptions.append(this.$title);

    this.$rightOptions = $('<div class="rightOptions"></div>');
    this.$options.append(this.$rightOptions);

    this.$rightOptionsRoot = $('<div class="rightOptionsReact"></div>');
    this.$rightOptions.append(this.$rightOptionsRoot);
    this.rightOptionsRoot = createRoot(this.$rightOptionsRoot[0]);

    this.$informationBox = $(
      '<div class="informationBox" aria-hidden="true"> \
                                    <div class="message"></div> \
                                    <div class="actions"></div> \
                                    <button type="button" class="close"> \
                                        <span aria-hidden="true">&#215;</span>\
                                    </button> \
                                  </div>'
    );

    this.$element.append(this.$informationBox);

    this.$informationBox.hide();
    var $closeButton = this.$informationBox.find(".close");
    $closeButton.attr("aria-label", this.content.close);
    $closeButton.attr("title", this.content.close);
    $closeButton.on("click", (e) => {
      e.preventDefault();
      this.extensionHost.publish(IIIFEvents.HIDE_INFORMATION);
    });

    this.renderRightOptions();
    this.updateTitle();

    if (!Bools.getBool(this.options.centerOptionsEnabled, true)) {
      this.$centerOptions.hide();
    }
  }

  renderRightOptions(): void {
    if (!this.rightOptionsRoot) return;

    this.rightOptionsRoot.render(
      createElement(HeaderPanelRightOptions, {
        extensionHost: this.extensionHost,
        extension: this.extension,
        options: this.options,
        content: this.content,
      })
    );
  }

  updateTitle(): void {
    const title: string | null = this.extension.helper.getLabel();

    if (Bools.getBool(this.options.titleEnabled, false) && title) {
      const text = sanitize(title);
      this.$title.text(text).attr("title", text);
      this.$title.show();
    } else {
      this.$title.hide();
    }
  }

  showInformation(args: InformationArgs): void {
    const informationFactory: InformationFactory = new InformationFactory(
      this.extension
    );
    this.information = informationFactory.Get(args);
    if (!this.information) return;

    var $message = this.$informationBox.find(".message");
    $message.html(this.information.message).find("a").attr("target", "_top");
    var $actions = this.$informationBox.find(".actions");
    $actions.empty();

    for (let i = 0; i < this.information.actions.length; i++) {
      const action: InformationAction = this.information.actions[i];
      const $action: JQuery = $(
        '<a href="#" class="btn btn-default">' + action.label + "</a>"
      );
      $action.on("click", action.action);
      $actions.append($action);
    }

    this.extensionHost.publish(IIIFEvents.MESSAGE_DISPLAYED, this.information);

    this.$informationBox.attr("aria-hidden", "false");
    this.$informationBox.show();
    this.$element.addClass("showInformation");
    this.extension.resize();
  }

  hideInformation(): void {
    this.$element.removeClass("showInformation");
    this.$informationBox.attr("aria-hidden", "true");
    this.$informationBox.hide();
    this.extension.resize();
  }

  getSettings(): ISettings {
    return this.extension.getSettings();
  }

  updateSettings(settings: ISettings): void {
    this.extension.updateSettings(settings);
    this.extensionHost.publish(IIIFEvents.UPDATE_SETTINGS, settings);
  }

  resize(): void {
    super.resize();

    const headerWidth: number = this.$element.width();
    const center: number = headerWidth / 2;

    // keep the title clear of the left and right options so it stays centred
    const sideWidth: number = Math.max(
      this.$leftOptions.outerWidth(true),
      this.$rightOptions.outerWidth(true)
    );
    this.$title.css("max-width", Math.max(0, headerWidth - 2 * sideWidth - 20));

    const containerWidth: number = this.$centerOptions.outerWidth();
    const pos: number = center - containerWidth / 2;

    this.$centerOptions.css({
      left: pos,
    });

    if (isVisible(this.$informationBox)) {
      const $actions: JQuery = this.$informationBox.find(".actions");
      const $message: JQuery = this.$informationBox.find(".message");
      $message.width(
        Math.floor(this.$element.width()) -
          Math.ceil($message.horizontalMargins()) -
          Math.ceil($actions.outerWidth(true)) -
          Math.ceil(this.$informationBox.find(".close").outerWidth(true)) -
          2
      );
      if (this.information) {
        $message.text(this.information.message);
      }
    }

    this.renderRightOptions();
  }
}
