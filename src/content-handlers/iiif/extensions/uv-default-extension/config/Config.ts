import {
  BaseConfig,
  CenterPanelContent,
  CenterPanelOptions,
  DownloadDialogueContent,
  DownloadDialogueOptions,
  ModuleConfig,
  SettingsDialogueContent,
  SettingsDialogueOptions,
  ShareDialogueContent,
  ShareDialogueOptions,
} from "@/content-handlers/iiif/BaseConfig";

type FileLinkCenterPanelOptions = CenterPanelOptions & {};

type FileLinkCenterPanelContent = CenterPanelContent & {};

type FileLinkCenterPanel = {
  options: FileLinkCenterPanelOptions;
  content: FileLinkCenterPanelContent;
};

type DefaultDownloadDialogueOptions = DownloadDialogueOptions & {};

type DefaultDownloadDialogueContent = DownloadDialogueContent & {};

type DefaultDownloadDialogue = ModuleConfig & {
  options: DefaultDownloadDialogueOptions;
  content: DefaultDownloadDialogueContent;
};

type DefaultShareDialogueOptions = ShareDialogueOptions & {};

type DefaultShareDialogueContent = ShareDialogueContent & {};

type DefaultShareDialogue = ModuleConfig & {
  options: DefaultShareDialogueOptions;
  content: DefaultShareDialogueContent;
};

type DefaultSettingsDialogueOptions = SettingsDialogueOptions & {};

type DefaultSettingsDialogueContent = SettingsDialogueContent & {};

type DefaultSettingsDialogue = ModuleConfig & {
  options: DefaultSettingsDialogueOptions;
  content: DefaultSettingsDialogueContent;
};

// Messages shown when the manifest itself can't be loaded, before any other
// extension exists. Keys match LoadErrors.getLoadErrorKey without the "$".
type LoadErrorsContent = {
  collectionInvalid: string;
  manifestForbidden: string;
  manifestIndexNotFound: string;
  manifestInvalid: string;
  manifestLoadError: string;
  manifestNetworkError: string;
  manifestNotFound: string;
  manifestServerError: string;
};

type LoadErrors = {
  content: LoadErrorsContent;
};

type Modules = {
  loadErrors: LoadErrors;
  fileLinkCenterPanel: FileLinkCenterPanel;
  downloadDialogue: DefaultDownloadDialogue;
  shareDialogue: DefaultShareDialogue;
  settingsDialogue: DefaultSettingsDialogue;
};

export type Config = BaseConfig & {
  modules: Modules;
};
