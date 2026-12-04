/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "22a88a1eddfbee198e565c5760faa5c4"
  }, {
    "url": "pwa-512x512.png",
    "revision": "7e98764330ac77ac183c69ec705e2f2b"
  }, {
    "url": "pwa-192x192.png",
    "revision": "d78fd552e0926f0e86fa82aa35b6c1eb"
  }, {
    "url": "index.html",
    "revision": "8b63d24fc0e492ee44c2b1f7ffd515de"
  }, {
    "url": "icon.svg",
    "revision": "ed69cc597db82e0f118a402d41271f7e"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "70beb08cd522ecf55ffce8076fefad57"
  }, {
    "url": "assets/web-O5jNmQxu.js",
    "revision": null
  }, {
    "url": "assets/web-DYHW0SPa.js",
    "revision": null
  }, {
    "url": "assets/web-DCzpjt4F.js",
    "revision": null
  }, {
    "url": "assets/vendor-icons-CsGSqBT4.js",
    "revision": null
  }, {
    "url": "assets/vendor-firebase-CBSPAzMn.js",
    "revision": null
  }, {
    "url": "assets/vendor-charts-C_uWyTJ7.js",
    "revision": null
  }, {
    "url": "assets/rolldown-runtime-BLXQ4ufn.js",
    "revision": null
  }, {
    "url": "assets/index-zcGgk-nd.js",
    "revision": null
  }, {
    "url": "assets/index-cr-cc_iA.css",
    "revision": null
  }, {
    "url": "assets/SettingsView-2eZvFhEc.js",
    "revision": null
  }, {
    "url": "assets/ProgressView-CqThb4eE.js",
    "revision": null
  }, {
    "url": "assets/FinanceView-BFoYOEMQ.js",
    "revision": null
  }, {
    "url": "assets/DailyLogView-Gd8ML3cZ.js",
    "revision": null
  }, {
    "url": "assets/AIAdvisorView-EXcbViIy.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "70beb08cd522ecf55ffce8076fefad57"
  }, {
    "url": "icon.svg",
    "revision": "ed69cc597db82e0f118a402d41271f7e"
  }, {
    "url": "pwa-192x192.png",
    "revision": "d78fd552e0926f0e86fa82aa35b6c1eb"
  }, {
    "url": "pwa-512x512.png",
    "revision": "7e98764330ac77ac183c69ec705e2f2b"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "22a88a1eddfbee198e565c5760faa5c4"
  }, {
    "url": "manifest.webmanifest",
    "revision": "d1e7781bf20255f7615d1cf3db6c9b26"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//, /^\/privacy\/?$/, /^\/terms\/?$/, /^\/account-deletion\/?$/]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
