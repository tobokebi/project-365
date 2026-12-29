import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const read = (path) => readFileSync(resolve(root, path), "utf8");
const exists = (path) => existsSync(resolve(root, path));
const manifest = JSON.parse(read("public/manifest.webmanifest"));
const serviceWorker = read("public/sw.js");
const offlinePage = read("public/offline.html");
const offlineStore = read("src/lib/offline-workspace.ts");

assert.equal(manifest.name, "Project 365", "Manifest name should identify the app.");
assert.equal(manifest.display, "standalone", "PWA should request standalone display mode.");
assert.ok(manifest.start_url.startsWith(manifest.scope), "Start URL must be inside the manifest scope.");
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2, "Manifest should include at least two app icons.");

for (const icon of manifest.icons) {
  assert.ok(icon.src.startsWith("/") && !icon.src.startsWith("//"), `Icon must be a same-origin path: ${icon.src}`);
  assert.ok(exists(`public${icon.src}`), `Manifest icon is missing: ${icon.src}`);
  assert.ok(icon.sizes && icon.type, `Manifest icon needs sizes and type: ${icon.src}`);
}

for (const shortcut of manifest.shortcuts ?? []) {
  assert.ok(shortcut.url.startsWith(manifest.scope), `Shortcut must stay inside app scope: ${shortcut.url}`);
  assert.ok(shortcut.name, "Every shortcut needs a name.");
  for (const icon of shortcut.icons ?? []) {
    assert.ok(exists(`public${icon.src}`), `Shortcut icon is missing: ${icon.src}`);
  }
}

assert.ok(exists("public/offline.html"), "Offline fallback page is missing.");
assert.match(offlinePage, /<meta[^>]+name=["']viewport["']/i, "Offline page needs a responsive viewport.");
assert.match(offlinePage, /href=["']\/dashboard["']/i, "Offline page should offer a dashboard retry.");

assert.match(serviceWorker, /request\.method !== ["']GET["']/, "Service worker must ignore non-GET requests.");
assert.match(serviceWorker, /url\.origin !== self\.location\.origin/, "Service worker must ignore cross-origin requests.");
assert.match(serviceWorker, /url\.pathname\.startsWith\(["']\/api\/["']\)/, "Service worker must not cache API responses.");
assert.match(serviceWorker, /url\.pathname\.startsWith\(["']\/auth\/["']\)/, "Service worker must not cache auth responses.");
assert.match(serviceWorker, /request\.mode === ["']navigate["']/, "Navigation requests need explicit offline handling.");
assert.match(serviceWorker, /cache\.match\(OFFLINE_URL\)/, "Navigation failures need an offline fallback.");
assert.match(serviceWorker, /APP_ROUTES/, "Workspace routes need an explicit offline app-shell allowlist.");
assert.ok(serviceWorker.includes("cache.put(shellRequest, response.clone())"), "Successful workspace navigations should cache their app shell.");
assert.ok(serviceWorker.includes("cache.match(shellRequest, { ignoreVary: true })"), "Offline navigation should restore a cached workspace app shell.");
assert.ok(offlineStore.includes("indexedDB.open("), "Workspace data must use IndexedDB for durable offline storage.");
assert.match(offlineStore, /syncOfflineWorkspace/, "Offline workspace changes need a sync queue.");
assert.match(offlineStore, /syncedRevision/, "Offline sync must track revisions to avoid dropping newer edits.");

assert.match(serviceWorker, /self\.skipWaiting\(\)/, "New workers should activate without waiting for old tabs.");
assert.match(serviceWorker, /self\.clients\.claim\(\)/, "Active worker should claim open clients.");

const nextConfig = read("next.config.ts");
assert.ok(nextConfig.includes('source: "/sw.js"'), "Service worker route should have explicit cache headers.");
assert.match(nextConfig, /no-cache, no-store, must-revalidate/, "Service worker script must not be served from a stale HTTP cache.");
assert.ok(nextConfig.includes('source: "/manifest.webmanifest"'), "Manifest route should have explicit cache headers.");

const registration = read("src/components/pwa-register.tsx");
assert.match(registration, /navigator\.serviceWorker\s*\.register\(["']\/sw\.js["']/, "Client should register the root service worker.");
assert.match(registration, /controllerchange/, "Client should detect service-worker controller changes.");
assert.match(registration, /window\.location\.reload\(\)/, "Update prompt should reload when accepted.");

console.log("PWA checks passed: manifest, icons, shortcuts, offline page, cache boundaries, and update flow.");
