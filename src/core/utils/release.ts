import type { NotificationId } from './notification';

export const getExtensionVersion = (): string =>
  chrome.runtime.getManifest().version;

export const getReleaseNotificationId = (): NotificationId => {
  const version = getExtensionVersion().split('.').slice(0, 2).join('.');
  return `release/${version}`;
};
