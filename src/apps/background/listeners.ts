import { refreshAllBadges, refreshBadge } from './badge';
import { ContextMenu, handleContextMenuClick } from './contextmenu';
import * as editorWindow from './editor-window';
import { restoreOpenTabs, restoreTab } from './restore-tabs';

import {
  GetOption, SetOption, GetAllOptions, OpenOptionsPage, OpenDonatePage,
  OpenFeedbackPage, SetStyle, MoveStyle, GetAllStyles, SetAllStyles,
  GetStylesForPage, EnableStyle, DisableStyle, SetActiveProfile,
  SetStyleOption, CreateProfile, RenameProfile, DeleteProfile, DeleteStyle,
  GetImportCss, GetCompiledStyles, GetGoogleWebFontExists, GetGoogleFontFile,
  GetRecentColors, AddRecentColor, OpenEditorWindow, ToggleEditorWindow,
  CloseEditorWindow, GetIsEditorWindowOpen, GetSupportsEditorWindow,
} from './messages';

import { get as getOption, pruneRetired } from './options';
import type {
  TabUpdated, BackgroundPageMessage, BackgroundPageMessageResponse,
} from '@stylebot/types';

import {
  setNotification, getReleaseNotificationId, recordInstallTime,
} from '@stylebot/utils';

/**
 * Registers the background's Chrome listeners. They must be registered
 * synchronously when the service worker starts, for Chrome to wake it for them.
 */
export const initListeners = (): void => {
  chrome.runtime.onInstalled.addListener(({ reason }) => {
    refreshAllBadges();

    if (reason === 'install' || reason === 'update') {
      recordInstallTime();
    }

    if (reason === 'install') {
      setNotification(getReleaseNotificationId(), true);
    }

    if (reason === 'update') {
      pruneRetired();
      restoreOpenTabs();
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;

    const { options, styles } = changes;
    const badgeOptionChanged =
      !!options?.oldValue?.activeStyleBadge !==
      !!options?.newValue?.activeStyleBadge;

    if (styles || badgeOptionChanged) refreshAllBadges();
  });

  chrome.runtime.onStartup.addListener(async () => {
    restoreOpenTabs({});
  });

  chrome.tabs.onRemoved.addListener(tabId => {
    editorWindow.close(tabId);
  });

  chrome.windows.onRemoved.addListener(windowId => {
    editorWindow.forgetWindow(windowId);
  });

  chrome.tabs.onUpdated.addListener((_tabId, { status, url }, tab) => {
    if (url || status === 'complete') refreshBadge(tab);
  });

  chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (
      (changeInfo.status !== 'complete' && !changeInfo.url) ||
      tab.status !== 'complete'
    ) return;

    const option = await getOption('contextMenu');

    if (option) {
      if (tab.active) ContextMenu.update(tab);

      const message: TabUpdated = { name: 'TabUpdated' };
      if (!tab.url?.includes('chrome-extension://')) {
        chrome.tabs.sendMessage(tabId, message);
      }
    }
  });

  chrome.tabs.onActivated.addListener(async activeInfo => {
    await restoreTab(activeInfo.tabId);
    const option = await getOption('contextMenu');

    if (option) {
      const tab = await chrome.tabs.get(activeInfo.tabId).catch(() => undefined);
      if (tab?.active) ContextMenu.update(tab);
    }
  });

  chrome.runtime.onMessage.addListener(
    (
      message: BackgroundPageMessage,
      sender: chrome.runtime.MessageSender,
      sendResponse: (response: BackgroundPageMessageResponse) => void
    ) => {
      switch (message.name) {
        case 'GetOption': GetOption(message, sendResponse); return true;
        case 'SetOption': SetOption(message, sendResponse); return true;
        case 'GetAllOptions': GetAllOptions(sendResponse); return true;
        case 'OpenOptionsPage': OpenOptionsPage(message); break;
        case 'OpenDonatePage': OpenDonatePage(); break;
        case 'OpenFeedbackPage': OpenFeedbackPage(); break;
        case 'SetStyle': SetStyle(message); break;
        case 'MoveStyle': MoveStyle(message); break;
        case 'GetAllStyles': GetAllStyles(sendResponse); return true;
        case 'SetAllStyles': SetAllStyles(message, sendResponse); return true;
        case 'GetStylesForPage': GetStylesForPage(sender, sendResponse); return true;
        case 'EnableStyle': EnableStyle(message); break;
        case 'DisableStyle': DisableStyle(message); break;
        case 'SetActiveProfile': SetActiveProfile(message); break;
        case 'SetStyleOption': SetStyleOption(message); break;
        case 'CreateProfile': CreateProfile(message, sendResponse); return true;
        case 'RenameProfile': RenameProfile(message); break;
        case 'DeleteProfile': DeleteProfile(message); break;
        case 'DeleteStyle': DeleteStyle(message); break;
        case 'GetImportCss': GetImportCss(message, sendResponse); return true;
        case 'GetCompiledStyles': GetCompiledStyles(sendResponse); return true;
        case 'GetGoogleWebFontExists': GetGoogleWebFontExists(message, sendResponse); return true;
        case 'GetGoogleFontFile': GetGoogleFontFile(message, sendResponse); return true;
        case 'GetRecentColors': GetRecentColors(sendResponse); return true;
        case 'AddRecentColor': AddRecentColor(message, sendResponse); return true;
        case 'OpenEditorWindow': OpenEditorWindow(message, sender); break;
        case 'ToggleEditorWindow': ToggleEditorWindow(message, sender); break;
        case 'CloseEditorWindow': CloseEditorWindow(message, sender); break;
        case 'GetIsEditorWindowOpen': GetIsEditorWindowOpen(message, sender, sendResponse); return true;
        case 'GetSupportsEditorWindow': GetSupportsEditorWindow(sendResponse); return true;
        case 'RestoreTab':
          restoreTab(message.tabId).then(() => sendResponse({ ok: true }));
          return true;
      }
      return false;
    }
  );

  chrome.contextMenus.onClicked.addListener(handleContextMenuClick);
};
