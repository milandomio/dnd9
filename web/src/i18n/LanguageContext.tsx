import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { DEFAULT_LANG, isSupportedLang, type SupportedLang } from './locale';
import { getSiteProfile } from '../utils/dataUrl';

type LanguageContextValue = {
  lang: SupportedLang;
  hasLangPrefix: boolean;
  stripLangPrefix: (path: string) => string;
  withLangPrefix: (path: string, nextLang: SupportedLang) => string;
};

export function stripLangPrefix(path: string) {
  const parts = path.split('/').filter(Boolean);
  let routeParts = parts;

  if (parts.length > 0 && isSupportedLang(parts[0])) {
    routeParts = parts.slice(1);
    if (routeParts[0] === 'test') routeParts = routeParts.slice(1);
  } else if (parts[0] === 'test') {
    routeParts = parts.slice(1);
    if (isSupportedLang(routeParts[0])) routeParts = routeParts.slice(1);
  }

  const stripped = `/${routeParts.join('/')}`;
  return stripped === '/' || stripped === '' ? '/' : stripped;
}

export function withLangPrefix(
  path: string,
  nextLang: SupportedLang,
  testProfile = getSiteProfile() === 'test'
) {
  const suffixIndex = path.search(/[?#]/);
  const routePath = suffixIndex === -1 ? path : path.slice(0, suffixIndex);
  const queryOrHash = suffixIndex === -1 ? '' : path.slice(suffixIndex);
  const trailingSlash = routePath.length > 1 && routePath.endsWith('/');
  const stripped = stripLangPrefix(routePath);
  const prefix = `/${nextLang}${testProfile ? '/test' : ''}`;
  const prefixed = `${prefix}${stripped === '/' ? '/' : stripped}`;
  const canonicalPath =
    trailingSlash && !prefixed.endsWith('/') ? `${prefixed}/` : prefixed;
  return `${canonicalPath}${queryOrHash}`;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: DEFAULT_LANG,
  hasLangPrefix: false,
  stripLangPrefix,
  withLangPrefix,
});

function initialRenderedLang(routeLang: SupportedLang): SupportedLang {
  if (typeof window === 'undefined') return routeLang;
  const ssrData = (
    window as typeof window & {
      __SSR_DATA__?: { __ssrLang?: string };
    }
  ).__SSR_DATA__;
  return isSupportedLang(ssrData?.__ssrLang) ? ssrData.__ssrLang : routeLang;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const routeSegment = location.pathname.split('/').filter(Boolean)[0];
  const hasLangPrefix = isSupportedLang(routeSegment);
  const routeLang = hasLangPrefix ? routeSegment : DEFAULT_LANG;
  const [lang, setLang] = useState(() => initialRenderedLang(routeLang));

  useEffect(() => {
    setLang(routeLang);
  }, [routeLang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        hasLangPrefix,
        stripLangPrefix,
        withLangPrefix: (path, nextLang) =>
          withLangPrefix(
            path || location.pathname,
            nextLang,
            getSiteProfile(location.pathname) === 'test'
          ),
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
