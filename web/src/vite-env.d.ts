/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

interface ImportMetaEnv {
  readonly VITE_DATA_VERSION: string;
  readonly VITE_DATA_DATE: string;
  readonly VITE_TEST_DATA_VERSION: string;
  readonly VITE_TEST_DATA_DATE: string;
  readonly VITE_SEASON_VERSION: string;
}
