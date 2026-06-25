// Lightweight localStorage-backed shim for the artifact storage API the
// component expects (`window.storage`). In the hosted artifact environment a
// real implementation is injected; here we provide a browser-local fallback so
// added tickets persist across reloads. If `window.storage` already exists we
// leave it untouched.
export interface ArtifactStorage {
  get(key: string): Promise<{ value: string | null } | null>;
  set(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
}

declare global {
  interface Window {
    storage?: ArtifactStorage;
  }
}

export function installStorageShim() {
  if (typeof window === "undefined" || window.storage) return;
  window.storage = {
    async get(key) {
      try {
        return { value: window.localStorage.getItem(key) };
      } catch {
        return { value: null };
      }
    },
    async set(key, value) {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        /* ignore quota / privacy-mode errors */
      }
    },
    async delete(key) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        /* ignore */
      }
    },
  };
}
