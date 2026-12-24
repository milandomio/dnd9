import { useEffect } from 'react';
import { dataMetaUrl, getSiteProfile } from '../utils/dataUrl';

const LIVE_BUILD_VERSION = import.meta.env.VITE_DATA_VERSION || 'dev';
const TEST_BUILD_VERSION = import.meta.env.VITE_TEST_DATA_VERSION || '';
const LIVE_BUILD_DATA_DATE = import.meta.env.VITE_DATA_DATE || '';
const TEST_BUILD_DATA_DATE = import.meta.env.VITE_TEST_DATA_DATE || '';
const BUILD_SEASON_VERSION = Number(import.meta.env.VITE_SEASON_VERSION || 11);

function getBuildVersion() {
  return getSiteProfile() === 'test' ? TEST_BUILD_VERSION : LIVE_BUILD_VERSION;
}

function getBuildDataDate() {
  return getSiteProfile() === 'test'
    ? TEST_BUILD_DATA_DATE
    : LIVE_BUILD_DATA_DATE;
}
let lastCheckAt = 0;
let checkPromise: Promise<void> | null = null;
let scheduled = false;

async function checkRelease() {
  if (checkPromise) return checkPromise;
  if (Date.now() - lastCheckAt < 60_000) return;
  lastCheckAt = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  checkPromise = fetch(dataMetaUrl(), {
    cache: 'no-store',
    signal: controller.signal,
  })
    .then((response) => {
      if (!response.ok)
        throw new Error(`release manifest request failed: ${response.status}`);
      return response.json() as Promise<{
        version?: string;
        dataDate?: string;
        seasonVersion?: number;
      }>;
    })
    .then((release) => {
      if (release.version && release.version !== getBuildVersion()) {
        window.dispatchEvent(
          new CustomEvent('df5:update-available', { detail: release })
        );
      }
    })
    .catch(() => {})
    .finally(() => {
      clearTimeout(timeout);
      checkPromise = null;
    });
  return checkPromise;
}

function scheduleReleaseCheck() {
  if (import.meta.env.DEV || scheduled || typeof window === 'undefined') return;
  scheduled = true;
  const run = () => {
    scheduled = false;
    void checkRelease();
  };
  const idle = (
    window as Window & { requestIdleCallback?: (cb: () => void) => number }
  ).requestIdleCallback;
  if (idle) idle(run);
  else window.setTimeout(run, 1000);
}

export function DataVersionLoader() {
  useEffect(() => {
    const schedule = () => scheduleReleaseCheck();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') scheduleReleaseCheck();
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    window.addEventListener('online', schedule);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('load', schedule);
      window.removeEventListener('online', schedule);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
  return null;
}

export function useDataVersion(): string {
  return getBuildVersion();
}

export function useDataDate(): string {
  return getBuildDataDate();
}

export function useSeasonVersion(): number {
  return BUILD_SEASON_VERSION;
}
