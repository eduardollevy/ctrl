/* Service worker do Ctrl
   Guarda no aparelho o necessário para o app abrir sem internet.
   - Página (navegação): abre na hora com a cópia guardada, sem esperar a internet;
     a versão nova é buscada por trás e o app troca para ela quando não estiver em uso.
   - Biblioteca do Supabase, fonte e ícones: usa a cópia guardada e atualiza por trás.
     Ao trocar de versão, o que não der para baixar (internet fraca) vem da cópia anterior,
     então a abertura nunca fica esperando a internet.
   - Chamadas para *.supabase.co nunca são guardadas nem interceptadas. */
 
const CACHE = "controle-v8";
const CACHE_PG = CACHE; // o prefixo "controle-" fica igual para apagar as cópias antigas
const SUPABASE_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap";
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
 
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // um item por vez: se algum falhar (ex.: internet fraca ou CDN fora do ar), usa a cópia da versão anterior
    await Promise.all(PRECACHE.map(async (url) => {
      try{
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
        const res = await fetch(url, { cache: "reload", signal: ctl.signal });
        clearTimeout(t);
        if(res && (res.ok || res.type === "opaque")){ await cache.put(url, res); return; }
      }catch(e){}
      try{ const old = await caches.match(url, { ignoreVary: true }); if(old) await cache.put(url, old); }catch(e){}
    }));
    await self.skipWaiting();
  })());
});
 
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // o navegador já começa a buscar a página enquanto o service worker acorda
    if(self.registration.navigationPreload){ try{ await self.registration.navigationPreload.enable(); }catch(e){} }
    await Promise.all(keys.filter(k => k.startsWith("controle-") && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
 
function isSupabaseApi(url){
  return url.hostname === "supabase.co" || url.hostname.endsWith(".supabase.co");
}
 
/* página guardada e a "impressão digital" dela, para o app saber se existe versão nova */
const PAGINA = "./index.html", VERSAO_KEY = "./__versao";
const SERVIDA = new Map(); // qual versão cada janela aberta recebeu
async function idDe(texto) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return [...new Uint8Array(b)].slice(0, 8).map(x => x.toString(16).padStart(2, "0")).join("");
}
async function versaoGuardada(c) {
  const v = await c.match(VERSAO_KEY); if (v) return v.text();
  const p = await c.match(PAGINA, { ignoreSearch: true, ignoreVary: true }) || await c.match("./", { ignoreSearch: true, ignoreVary: true });
  if (!p) return null;
  const id = await idDe(await p.text()); await c.put(VERSAO_KEY, new Response(id)); return id;
}
// busca a página na internet; se mudou, guarda a nova. devolve a resposta e a versão mais nova
async function buscaPagina(req, pre) {
  let r = null;
  if (pre) { try { r = await pre; } catch { } }
  if (!r) r = await fetch(req || PAGINA, { cache: "no-cache" });
  if (!r || !r.ok) throw new Error("página indisponível");
  const texto = await r.clone().text(), id = await idDe(texto), c = await caches.open(CACHE_PG);
  if (id !== await versaoGuardada(c)) {
    await c.put(PAGINA, new Response(texto, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
    await c.put(VERSAO_KEY, new Response(id));
  }
  return { r, id };
}
// abre na hora com a cópia guardada, sem esperar a internet (internet fraca, como no metrô, segurava a abertura);
// a versão nova é buscada por trás e o próprio app troca para ela quando não estiver em uso.
// sem cópia guardada (primeira vez), usa a internet
function abrePagina(e, pre) {
  const net = buscaPagina(e.request, pre);
  e.waitUntil(net.catch(() => null));
  e.respondWith((async () => {
    const c = await caches.open(CACHE_PG);
    const id = await versaoGuardada(c);
    const saved = await c.match(PAGINA, { ignoreSearch: true, ignoreVary: true }) || await c.match("./", { ignoreSearch: true, ignoreVary: true });
    if (saved) { if (e.resultingClientId) SERVIDA.set(e.resultingClientId, id); return saved; }
    const x = await net; if (e.resultingClientId) SERVIDA.set(e.resultingClientId, x.id); return x.r;
  })());
}
// o app pergunta: qual versão eu recebi e qual é a mais nova na internet
self.addEventListener("message", e => {
  const d = e.data || {}, src = e.source;
  if (d.tipo !== "versao" || !src) return;
  e.waitUntil((async () => {
    const c = await caches.open(CACHE_PG);
    const minha = SERVIDA.get(src.id) || null, guardada = await versaoGuardada(c);
    let nova = null;
    try { nova = (await buscaPagina()).id; } catch { }
    src.postMessage({ tipo: "versao", minha, guardada, nova });
  })());
});
 
async function staleWhileRevalidate(event){
  const request = event.request;
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreVary: true }) || await caches.match(request, { ignoreVary: true });
  const update = fetch(request).then(async (res) => {
    if(res && (res.ok || res.type === "opaque")) await cache.put(request, res.clone());
    return res;
  }).catch(() => null);
  if(cached){
    event.waitUntil(update);
    return cached;
  }
  const res = await update;
  return res || Response.error();
}
 
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if(request.method !== "GET") return;
  let url;
  try{ url = new URL(request.url); }catch(e){ return; }
  if(url.protocol !== "http:" && url.protocol !== "https:") return;
 
  // dados e login: sempre direto na internet, sem interceptar
  if(isSupabaseApi(url)) return;
 
  if (request.mode === "navigate" && new URL(request.url).pathname.endsWith("/confirmado.html")) return; // página de e-mail confirmado: sempre direto da internet
  if(request.mode === "navigate"){
    if(url.origin !== self.location.origin) return;
    abrePagina(event, event.preloadResponse);
    return;
  }
 
  const sameOrigin = url.origin === self.location.origin;
  const isLib = url.hostname === "cdn.jsdelivr.net" && url.pathname.indexOf("/npm/@supabase/") === 0;
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  const isOwnAsset = sameOrigin && /\/(manifest\.json|icons\/icon-192\.png|icons\/icon-512\.png|icons\/icon-rounded-192\.png|icons\/icon-rounded-512\.png|index\.html)$/.test(url.pathname);
 
  // manifesto (nome e ícone do app instalado): sempre o mais novo da internet
  if(sameOrigin && /\/manifest\.json$/.test(url.pathname)){
    event.respondWith(fetch(request, { cache: "no-store" }).catch(() => caches.match(request, { ignoreSearch: true })));
    return;
  }

  if(isLib || isFont || isOwnAsset){
    event.respondWith(staleWhileRevalidate(event));
  }
});
