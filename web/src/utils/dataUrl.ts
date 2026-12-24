export type DataProfile = 'live' | 'test';

export function getSiteProfile(pathname?: string): DataProfile {
  const currentPath =
    pathname ??
    (typeof window !== 'undefined' ? window.location.pathname : '/');
  return /^\/test(?:\/|$)/.test(currentPath) ||
    /^\/(?:zh-Hans|en|de|es|fr|ja|ko|pt-BR|ru|zh-Hant)\/test(?:\/|$)/.test(
      currentPath
    )
    ? 'test'
    : 'live';
}

export function dataUrl(
  version: string,
  path: string,
  profile: DataProfile = getSiteProfile()
) {
  if (!version) throw new Error('Data version is not ready');
  const cacheVersion = /^v[0-9a-f]{24}$/.test(version)
    ? `r-${version}`
    : version === 'dev'
      ? version
      : Number(version).toString(36);
  if (!path.startsWith('/data/')) return path;
  const dataRoot =
    profile === 'test'
      ? `/data/test/${cacheVersion}/`
      : `/data/${cacheVersion}/`;
  return path.replace(/^\/data\//, dataRoot);
}

export function dataMetaUrl(profile: DataProfile = getSiteProfile()) {
  return profile === 'test'
    ? '/data/test/json/meta.json'
    : '/data/json/meta.json';
}
