import type { StylebotAppearance } from '@stylebot/types';

export type IframeCssUpdatedMessage = {
  type: 'stylebotCodeEditorCssUpdated';
  css: string;
};

export type IframeLoadedMessage = {
  type: 'stylebotCodeEditorLoaded';
};

export type IframeEscapeMessage = {
  type: 'stylebotEscapePressed';
};

export type IframeMessage =
  | IframeCssUpdatedMessage
  | IframeLoadedMessage
  | IframeEscapeMessage;

export type ParentUpdateCssMessage = {
  type: 'stylebotCssUpdate';
  css: string;
  selector?: string;
  focus?: boolean;
};

export type ParentFocusEditorMessage = {
  type: 'stylebotFocusEditor';
};

export type ParentThemeUpdateMessage = {
  type: 'stylebotThemeUpdate';
  theme: Exclude<StylebotAppearance, 'system'>;
  gutter?: string;
};

export type ParentMessage =
  | ParentUpdateCssMessage
  | ParentFocusEditorMessage
  | ParentThemeUpdateMessage;
