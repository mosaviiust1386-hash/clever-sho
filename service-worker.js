
const CACHE_NAME = "clever-sho-pwa-v1";

const APP_SHELL = [
  "./",
  "./index.html"
];

const LOCAL_ASSETS = [
  "./CB4E8A43-0361-4D14-B4E2-F7EEF35651EF.jpeg",
  "./40333.jpg"
];

// نصب و ذخیره فایل‌های اصلی
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      // فایل اصلی برنامه باید با موفقیت ذخیره شود
      await cache.addAll(APP_SHELL);

      // فایل‌های تصویری به صورت مستقل ذخیره می‌شوند
      // نبودن یکی از تصاویر مانع نصب Service Worker نمی‌شود
      await Promise.allSettled(
        LOCAL_ASSETS.map(async (url) => {
          try {
            const response = await fetch(url);

            if (response.ok) {
              await cache.put(url, response);
            }
          } catch (error) {
            console.warn("Asset cache failed:", url);
          }
        })
      );

      await self.skipWaiting();
    })()
  );
});

// فعال‌سازی و حذف Cache قدیمی
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();

      await Promise.all(
        cacheNames
          .filter((name) =>
            name.startsWith("clever-sho-pwa-") &&
            name !== CACHE_NAME
          )
          .map((name) => caches.delete(name))
      );

      await self.clients.claim();
    })()
  );
});

// مدیریت درخواست‌ها
self.addEventListener("fetch", (event) => {
  const request = event.request;

  // فقط درخواست‌های GET
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // فایل‌های خارجی اینترنتی را مدیریت یا ذخیره نکن
  if (url.origin !== self.location.origin) return;

  // مدیریت باز شدن صفحات
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);

        try {
          const response = await fetch(request);

          if (response.ok) {
            await cache.put("./", response.clone());
          }

          return response;
        } catch (error) {
          return (
            await cache.match(request) ||
            await cache.match("./") ||
            await cache.match("./index.html") ||
            Response.error()
          );
        }
      })()
    );

    return;
  }

  // سایر فایل‌های داخلی
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);

      if (cached) return cached;

      try {
        const response = await fetch(request);

        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }

        return response;
      } catch (error) {
        return Response.error();
      }
    })()
  );
});
