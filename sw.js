const CACHE = "controle-v335";
const CACHE_PG = CACHE;
const SUPABASE_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap";

const PRECACHE = [
  "./",
  "./index.html",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-rounded-192.png",
  "./icons/icon-rounded-512.png",
  "./manifest.json",
  SUPABASE_LIB,
  FONT_CSS
];

self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(
        PRECACHE.map(async url => {
          try {
            const ctl = new AbortController(),
              t = setTimeout(() => ctl.abort(), 15000);
            const res = await fetch(url, { cache: "reload", signal: ctl.signal });
            clearTimeout(t);
            if (res && (res.ok || res.type === "opaque")) {
              await cache.put(url, res);
              return;
            }
          } catch (e) {}
          try {
            const old = await caches.match(url, { ignoreVary: true });
            if (old) await cache.put(url, old);
          } catch (e) {}
        })
      );
      try {
        const p = await cache.match("./index.html");
        if (p) await guardaArquivos(await p.text(), cache);
      } catch (e) {}
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      if (self.registration.navigationPreload) {
        try {
          await self.registration.navigationPreload.enable();
        } catch (e) {}
      }
      await Promise.all(keys.filter(k => (k.startsWith("controle-") && k !== CACHE) || (k.startsWith("ctrl-img-") && k !== CACHE_IMG)).map(k => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

// Logos do Sofascore e da ESPN e bandeiras das seleções guardadas no aparelho (sobrevive às versões novas do app).
// Abre na hora pela cópia guardada; a cada 3 dias busca de novo em segundo plano.
const CACHE_IMG = "ctrl-img-v4";
const IMG_HOSTS = ["img.sofascore.com", "a.espncdn.com", "flagcdn.com"];
const IMG_VIDA = 3 * 24 * 3600 * 1000;
const chaveTempo = u => "https://ctrl-img-tempo.invalid/" + encodeURIComponent(u);

const IMG_PRAZO = 12000;

async function baixaLogo(req) {
  const pede = async op => {
    const ctl = new AbortController(),
      t = setTimeout(() => ctl.abort(), IMG_PRAZO);
    try {
      const r = await fetch(req.url, { credentials: "omit", referrerPolicy: "no-referrer", signal: ctl.signal, ...op });
      if (r.type === "opaque") return r;
      if (!r.ok) throw r;
      return new Response(await r.blob(), { headers: { "Content-Type": r.headers.get("Content-Type") || "image/png" } });
    } finally {
      clearTimeout(t);
    }
  };
  try {
    return await pede({ mode: "cors" });
  } catch (e) {
    if (e instanceof Response || (e && e.name === "AbortError")) throw e;
    return pede({ mode: "no-cors" });
  }
}

async function guardaLogo(c, url, r) {
  try {
    await c.put(url, r);
    await c.put(chaveTempo(url), new Response(String(Date.now())));
  } catch (e) {}
}

async function logoGuardada(event) {
  const req = event.request;
  const c = await caches.open(CACHE_IMG).catch(() => null);
  const busca = async () => {
    const r = await new Promise(ok => {
      let n = 0,
        ativas = 0,
        t;
      const vai = () => {
        clearTimeout(t);
        n++;
        ativas++;
        if (n < 4) t = setTimeout(vai, 4000);
        baixaLogo(req).then(
          x => {
            clearTimeout(t);
            ok(x);
          },
          () => {
            ativas--;
            if (n < 2) {
              clearTimeout(t);
              t = setTimeout(vai, 500);
            } else if (!ativas) {
              clearTimeout(t);
              ok(null);
            }
          }
        );
      };
      vai();
    });
    if (r && c && r.type !== "opaque") event.waitUntil(guardaLogo(c, req.url, r.clone()));
    return r;
  };
  const guardada = c && (await c.match(req.url, { ignoreVary: true }).catch(() => null));
  if (guardada) {
    const t = await c.match(chaveTempo(req.url)).catch(() => null);
    const quando = t ? Number(await t.text()) : 0;
    if (Date.now() - quando > IMG_VIDA) event.waitUntil(busca());
    return guardada;
  }
  return (await busca()) || Response.error();
}

// O app avisa quando uma logo não abriu: apaga a cópia para buscar de novo da próxima vez
self.addEventListener("message", e => {
  const d = e.data || {};
  if (d.tipo !== "imgErro" || !d.url) return;
  e.waitUntil(caches.open(CACHE_IMG).then(c => Promise.all([c.delete(d.url), c.delete(chaveTempo(d.url))])));
});

function isSupabaseApi(url) {
  return url.hostname === "supabase.co" || url.hostname.endsWith(".supabase.co");
}

const PAGINA = "./index.html",
  VERSAO_KEY = "./__versao";

const SERVIDA = new Map();

async function idDe(texto) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));

  return [...new Uint8Array(b)]
    .slice(0, 8)
    .map(x => x.toString(16).padStart(2, "0"))
    .join("");
}

async function versaoGuardada(c) {
  const v = await c.match(VERSAO_KEY);
  if (v) return v.text();

  const p =
    (await c.match(PAGINA, { ignoreSearch: true, ignoreVary: true })) ||
    (await c.match("./", { ignoreSearch: true, ignoreVary: true }));

  if (!p) return null;
  const id = await idDe(await p.text());
  await c.put(VERSAO_KEY, new Response(id)).catch(() => {});
  return id;
}

async function guardaArquivos(texto, c) {
  const usados = [...texto.matchAll(/(?:href|src)="((?:style\.css|app\.js)\?v=[^"]+)"/g)].map(m => m[1]);

  for (const u of usados) {
    const url = new URL(u, self.registration.scope).href;
    if (await c.match(url)) continue;
    const r = await fetch(url, { cache: "reload" });
    if (!r.ok) throw new Error("arquivo indisponível");
    await c.put(url, r);
  }
}

async function buscaPagina(req, pre) {
  let r = null;

  if (pre) {
    try {
      r = await pre;
    } catch {}
  }

  if (!r) r = await fetch(req || PAGINA, { cache: "no-cache" });
  if (!r || !r.ok) throw new Error("página indisponível");

  const texto = await r.clone().text(),
    id = await idDe(texto),
    c = await caches.open(CACHE_PG);

  let guardou = true;
  try {
    if (id !== (await versaoGuardada(c))) {
      await guardaArquivos(texto, c);
      await c.put(PAGINA, new Response(texto, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
      await c.put(VERSAO_KEY, new Response(id));
    }
  } catch (e) {
    guardou = false;
  }

  return { r, id, guardou };
}

function abrePagina(e, pre) {
  const net = buscaPagina(e.request, pre);
  e.waitUntil(net.catch(() => null));

  e.respondWith(
    (async () => {
      const c = await caches.open(CACHE_PG);
      const id = await versaoGuardada(c);
      const saved =
        (await c.match(PAGINA, { ignoreSearch: true, ignoreVary: true })) ||
        (await c.match("./", { ignoreSearch: true, ignoreVary: true }));
      if (saved) {
        if (e.resultingClientId) SERVIDA.set(e.resultingClientId, id);
        return saved;
      }
      const x = await net;
      if (e.resultingClientId) SERVIDA.set(e.resultingClientId, x.id);
      return x.r;
    })()
  );
}

self.addEventListener("message", e => {
  const d = e.data || {},
    src = e.source;

  if (d.tipo !== "versao" || !src) return;

  e.waitUntil(
    (async () => {
      const c = await caches.open(CACHE_PG);
      const minha = SERVIDA.get(src.id) || null,
        guardada = await versaoGuardada(c);
      let nova = null;
      try {
        const x = await buscaPagina();
        if (x.guardou) nova = x.id;
      } catch {}
      src.postMessage({ tipo: "versao", minha, guardada, nova });
    })()
  );
});

async function staleWhileRevalidate(event) {
  const request = event.request;
  const cache = await caches.open(CACHE);

  const cached =
    (await cache.match(request, { ignoreVary: true })) || (await caches.match(request, { ignoreVary: true }));

  const update = fetch(request)
    .then(async res => {
      if (res && (res.ok || res.type === "opaque")) await cache.put(request, res.clone()).catch(() => {});
      return res;
    })
    .catch(() => null);

  if (cached) {
    event.waitUntil(update);
    return cached;
  }

  const res = await update;
  return res || Response.error();
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  let url;

  try {
    url = new URL(request.url);
  } catch (e) {
    return;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  if (request.destination === "image" && isSupabaseApi(url) && url.pathname.startsWith("/storage/v1/object/public/logos/")) {
    event.respondWith(logoGuardada(event));
    return;
  }
  if (isSupabaseApi(url)) return;
  // Cópia de teste em /teste-ontem/: o app de verdade não mexe nela
  if (url.origin === self.location.origin && url.pathname.indexOf("/teste-ontem/") !== -1) return;

  if (request.mode === "navigate") {
    if (url.origin !== self.location.origin) return;
    abrePagina(event, event.preloadResponse);
    return;
  }

  const sameOrigin = url.origin === self.location.origin;
  const isLib = url.hostname === "cdn.jsdelivr.net" && url.pathname.indexOf("/npm/@supabase/") === 0;
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";

  const isOwnAsset =
    sameOrigin &&
    /\/(manifest\.json|icons\/icon-192\.png|icons\/icon-512\.png|icons\/icon-rounded-192\.png|icons\/icon-rounded-512\.png|index\.html|style\.css|app\.js)$/.test(
      url.pathname
    );

  if (sameOrigin && /\/manifest\.json$/.test(url.pathname)) {
    event.respondWith(fetch(request, { cache: "no-store" }).catch(() => caches.match(request, { ignoreSearch: true })));
    return;
  }

  if (request.destination === "image" && IMG_HOSTS.includes(url.hostname)) {
    event.respondWith(logoGuardada(event));
    return;
  }

  if (isLib || isFont || isOwnAsset) {
    event.respondWith(staleWhileRevalidate(event));
  }
});
