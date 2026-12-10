export type ImageLoadStatus = 'pending' | 'loaded' | 'failed';

const statusCache = new Map<string, 'loaded' | 'failed'>();
const inFlightCache = new Map<string, Promise<'loaded' | 'failed'>>();

export function getImageStatus(url: string): ImageLoadStatus {
  if (!url) return 'failed';
  return statusCache.get(url) ?? 'pending';
}

export function areImagesReady(urls: string[]): boolean {
  const unique = Array.from(new Set(urls.filter(Boolean)));
  return unique.every((url) => statusCache.has(url));
}

export function preloadImage(
  url: string,
  timeoutMs = 8000
): Promise<'loaded' | 'failed'> {
  if (!url) return Promise.resolve('failed');

  const cached = statusCache.get(url);
  if (cached) return Promise.resolve(cached);

  const existing = inFlightCache.get(url);
  if (existing) return existing;

  const promise = new Promise<'loaded' | 'failed'>((resolve) => {
    if (typeof window === 'undefined') {
      statusCache.set(url, 'loaded');
      resolve('loaded');
      return;
    }

    let settled = false;
    const finish = (status: 'loaded' | 'failed') => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      statusCache.set(url, status);
      inFlightCache.delete(url);
      resolve(status);
    };

    const timer = window.setTimeout(() => {
      finish('failed');
    }, timeoutMs);

    const img = new Image();
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .catch(() => undefined)
          .finally(() => finish('loaded'));
      } else {
        finish('loaded');
      }
    };

    img.onerror = () => {
      finish('failed');
    };

    img.src = url;
  });

  inFlightCache.set(url, promise);
  return promise;
}

export async function preloadImages(
  urls: string[],
  timeoutMs = 8000
): Promise<void> {
  const unique = Array.from(new Set(urls.filter(Boolean)));
  if (unique.length === 0) return;
  await Promise.all(unique.map((u) => preloadImage(u, timeoutMs)));
}

export function backgroundPreload(urls: string[]): void {
  const unique = Array.from(new Set(urls.filter(Boolean)));
  unique.forEach((url) => {
    if (!statusCache.has(url)) {
      void preloadImage(url, 8000);
    }
  });
}
