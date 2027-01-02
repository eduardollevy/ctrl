function cfTela({ titulo, texto, marca = "ok", botoes = [["Entrar"]] }) {
  const ruim = marca === "bad";
  const tela = document.createElement("div");
  tela.className = ruim ? "cf cf-bad" : "cf";
  tela.style.setProperty("--cf-acc", "#0a56f5");
  tela.innerHTML = `<div class="cf-ic"><img src="icons/icon-rounded-192.png?v=3" alt="Ctrl"><span class="cf-ok"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${ruim ? '<path d="M7 7l10 10M17 7L7 17"/>' : '<path d="M5 12.5l4.5 4.5L19 7.5"/>'}</svg></span></div><h1>${titulo}</h1><p>${texto}</p>${botoes.map(([t], i) => `<button type="button" class="${i ? "cf-sec" : ""}" data-i="${i}">${t}</button>`).join("")}`;
  tela.addEventListener("click", e => {
    const b = e.target.closest("[data-i]");
    if (!b) return;
    const fn = botoes[+b.dataset.i][1];
    if (!fn || fn() !== false) tela.remove();
  });
  document.body.appendChild(tela);
  return tela;
}

(function () {
  const q = new URLSearchParams(location.search);
  if (!q.has("confirmado")) return;
  const h = new URLSearchParams(location.hash.slice(1));
  const erro = h.get("error_description") || q.get("error_description");
  history.replaceState(null, "", location.pathname);
  cfTela(
    erro
      ? { titulo: "Esse link não vale mais", texto: "Ele já foi usado ou passou de uma hora. Tente entrar: se ainda faltar confirmar, mandamos outro e-mail.", marca: "bad" }
      : h.has("message")
        ? { titulo: "Falta só um passo", texto: "Agora toque no botão do e-mail que mandamos para o seu outro endereço." }
        : { titulo: "E-mail confirmado", texto: "Tudo certo! Agora é só entrar com seu e-mail e senha." }
  );
})();

const CONFIRMAR = (() => {
  const q = new URLSearchParams(location.search),
    token_hash = q.get("confirmar");
  return token_hash && { token_hash, app: q.has("app") };
})();

const NO_APP = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

const DESTINO = () => location.origin + location.pathname + "?confirmado" + (NO_APP() ? "&app=1" : "");

async function confirmaLink(auth) {
  if (!CONFIRMAR) return;
  let erro;
  try {
    erro = (await auth.verifyOtp({ token_hash: CONFIRMAR.token_hash, type: "signup" })).error;
  } catch (e) {
    erro = e;
  }
  if (erro) {
    console.warn(erro);
    if (navigator.onLine === false || /fetch|network/i.test(String(erro.message)))
      return cfTela({ titulo: "Sem internet", texto: "Conecte e toque de novo no botão do e-mail.", marca: "bad", botoes: [["Entendi"]] });
    const { data } = await auth.getSession();
    if (!data.session) {
      history.replaceState(null, "", location.pathname);
      return cfTela({ titulo: "Esse link não vale mais", texto: "Ele já foi usado ou passou de uma hora. Tente entrar: se ainda faltar confirmar, mandamos outro e-mail.", marca: "bad" });
    }
  }
  history.replaceState(null, "", location.pathname);
  if (!CONFIRMAR.app || NO_APP()) {
    const tela = cfTela({ titulo: "E-mail confirmado", texto: "Tudo certo! Sua conta está pronta.", botoes: [["Continuar"]] });
    setTimeout(() => tela.remove(), 2500);
    return;
  }
  const iphone = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  cfTela({
    titulo: "E-mail confirmado",
    texto: "Agora é só voltar para o app Ctrl. Sua conta abre sozinha.",
    botoes: [
      ...(iphone
        ? [
            [
              "Abrir o app",
              () => {
                location.href = "webapp://" + location.host + location.pathname;
                return false;
              }
            ]
          ]
        : []),
      ["Continuar no navegador"]
    ]
  });
}

(function () {
  "use strict";

  function toggleTheme() {
    var order = ["system", "light", "dark"];
    var cur = window.__themeMode ? window.__themeMode() : "system";
    var next = order[(order.indexOf(cur) + 1) % order.length];
    setThemeMode(next);
    showToast("Tema: " + { system: "Sistema", light: "Claro", dark: "Escuro" }[next]);
  }

  function setThemeMode(m) {
    if (window.__setThemeMode) window.__setThemeMode(m);
    updateThemeColor();
    syncThemeSeg();
  }

  function syncThemeSeg() {
    var cur = window.__themeMode ? window.__themeMode() : "system";
    document.querySelectorAll("#config-theme-seg button").forEach(function (b) {
      b.classList.toggle("active", b.dataset.mode === cur);
    });
  }

  function updateThemeColor() {
    var m = document.querySelector('meta[name="theme-color"]');
    if (m)
      m.setAttribute(
        "content",
        document.documentElement.getAttribute("data-theme") === "light" ? "#F7F7F9" : "#000000"
      );
  }

  updateThemeColor();

  function toggleFullscreen() {
    const el = document.documentElement;
    const isFs = document.fullscreenElement || document.webkitFullscreenElement;
    if (!isFs) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) req.call(el).catch(() => {});
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document);
    }
  }

  function syncFullscreenIcon() {
    const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    document.documentElement.classList.toggle("is-fullscreen", isFs);
  }

  document.addEventListener("fullscreenchange", syncFullscreenIcon);
  document.addEventListener("webkitfullscreenchange", syncFullscreenIcon);

  function isMobileDevice() {
    var isTouch = window.matchMedia && window.matchMedia("(hover:none) and (pointer:coarse)").matches;
    var fsSupported = !!(
      document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen
    );
    return isTouch || !fsSupported;
  }

  const SUPABASE_URL = "https://ccxiuaqirickchmrowrz.supabase.co";

  const SUPABASE_ANON_KEY =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNjeGl1YXFpcmlja2NobXJvd3J6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYxMDg2NTQsImV4cCI6MjEwMTY4NDY1NH0.TiInMdno4_yvWK-c8mg6DY7IymPaJKrtN1CwS-8dm8U";

  let authLockChain = Promise.resolve();

  function simpleAuthLock(name, acquireTimeout, fn) {
    const run = () => Promise.resolve().then(fn);
    const result = authLockChain.then(run, run);
    authLockChain = result.then(
      () => {},
      () => {}
    );
    return result;
  }

  const SUPABASE_LIB = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
  let supabase = null;
  let libFailed = false;

  function loadSupabaseLib() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = SUPABASE_LIB;
      s.onload = res;
      s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  function marcarAuth(c, m) {
    const a = c.auth,
      re = new RegExp("\\+" + m + "@", "i");
    const com = e => (typeof e === "string" && e.includes("@") && !re.test(e) ? e.trim().replace(/@([^@]*)$/, "+" + m + "@$1") : e);
    const sem = u => (u && typeof u.email === "string" ? { ...u, email: u.email.replace(re, "@") } : u);
    const ses = s => (s && s.user ? { ...s, user: sem(s.user) } : s);
    const meu = u => !u || re.test(u.email || "");
    const dat = r => (r && r.data ? { ...r, data: { ...r.data, ...(r.data.user ? { user: sem(r.data.user) } : {}), ...(r.data.session ? { session: ses(r.data.session) } : {}) } } : r);
    const f = k => a[k].bind(a);
    const entrar = f("signInWithPassword"),
      criar = f("signUp"),
      trocar = f("resetPasswordForEmail"),
      repetir = f("resend"),
      mudar = f("updateUser"),
      sessao = f("getSession"),
      usuario = f("getUser"),
      ouvir = f("onAuthStateChange");
    a.signInWithPassword = o => entrar({ ...o, email: com(o.email) }).then(dat);
    a.signUp = o => criar({ ...o, email: com(o.email) }).then(dat);
    a.resetPasswordForEmail = (e, o) => trocar(com(e), o);
    a.resend = o => repetir({ ...o, email: com(o.email) });
    a.updateUser = (o, x) => mudar(o && o.email ? { ...o, email: com(o.email) } : o, x).then(dat);
    a.getSession = async () => {
      const r = await sessao();
      const s = r && r.data && r.data.session;
      if (s && !meu(s.user)) {
        await a.signOut({ scope: "local" });
        return { data: { session: null }, error: null };
      }
      return dat(r);
    };
    a.getUser = async t => {
      const r = await usuario(t);
      return r && r.data && r.data.user && !meu(r.data.user) ? { data: { user: null }, error: null } : dat(r);
    };
    a.onAuthStateChange = cb => ouvir((ev, s) => cb(ev, s && s.user && !meu(s.user) ? null : ses(s)));
    return c;
  }

  function initSupabase() {
    if (supabase || !(window.supabase && window.supabase.createClient)) return supabase;
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        storage: window.localStorage,
        lock: simpleAuthLock
      }
    });
    marcarAuth(supabase, "ctrl");
    bindAuthEvents();
    confirmaLink(supabase.auth);
    return supabase;
  }

  let currentUser = null;
  let realtimeChannel = null;
  let sessionReady = false;
  let manualSignOut = false;

  try {
    window.localStorage.removeItem("controle_apostas_last_activity");
  } catch (e) {}

  function isPasswordRecoveryUrl() {
    try {
      const hash = window.location.hash || "";
      const search = window.location.search || "";
      return /type=recovery/.test(hash) || /type=recovery/.test(search);
    } catch (e) {
      return false;
    }
  }

  let passwordRecoveryPending = isPasswordRecoveryUrl();
  const STORAGE_KEY = "controle_apostas_state_v2";

  const DEFAULT_CHAMPIONSHIPS = [
    "Brasileirão Betano",
    "Premier League",
    "LaLiga",
    "Bundesliga",
    "Serie A",
    "Ligue 1",
    "Copa Betano do Brasil"
  ];

  const DEFAULT_CLUBS = [
    "Köln",
    "Union Berlin",
    "Mainz 05",
    "Milan",
    "Monaco",
    "Roma",
    "Angers",
    "Arsenal",
    "Aston Villa",
    "Atalanta",
    "Athletic Club",
    "Athletico",
    "Atlético Madrid",
    "Atlético Mineiro",
    "Auxerre",
    "Bahia",
    "Bayer Leverkusen",
    "Bologna",
    "Borussia Dortmund",
    "Borussia M'gladbach",
    "Botafogo",
    "Bournemouth",
    "Brentford",
    "Brighton & Hove Albion",
    "Cagliari",
    "Celta Vigo",
    "Chapecoense",
    "Chelsea",
    "Como",
    "Corinthians",
    "Coritiba",
    "Coventry City",
    "Cruzeiro",
    "Crystal Palace",
    "Deportivo Alavés",
    "Deportivo de A Coruña",
    "Eintracht Frankfurt",
    "Elche",
    "Espanyol",
    "Everton",
    "Augsburg",
    "Barcelona",
    "Bayern München",
    "Schalke 04",
    "Fiorentina",
    "Flamengo",
    "Fluminense",
    "Frosinone",
    "Fulham",
    "Genoa",
    "Getafe",
    "Grêmio",
    "Hamburger SV",
    "Hull City",
    "Inter",
    "Internacional",
    "Ipswich Town",
    "Juventus",
    "Lazio",
    "Le Havre",
    "Le Mans",
    "Lecce",
    "Leeds United",
    "Levante",
    "Lille",
    "Liverpool",
    "Lorient",
    "Manchester City",
    "Manchester United",
    "Mirassol",
    "Monza",
    "Málaga",
    "Newcastle United",
    "Nice",
    "Nottingham Forest",
    "Olympique Lyonnais",
    "Olympique de Marseille",
    "Osasuna",
    "Palmeiras",
    "Paris FC",
    "Paris Saint-Germain",
    "Parma",
    "RB Leipzig",
    "Lens",
    "Strasbourg",
    "Rayo Vallecano",
    "Real Betis",
    "Real Madrid",
    "Real Racing Club",
    "Real Sociedad",
    "Red Bull Bragantino",
    "Remo",
    "Freiburg",
    "Paderborn",
    "Napoli",
    "Elversberg",
    "Werder Bremen",
    "Santos",
    "Sassuolo",
    "Sevilla",
    "Stade Brestois",
    "Stade Rennais",
    "Sunderland",
    "São Paulo",
    "Hoffenheim",
    "Torino",
    "Tottenham Hotspur",
    "Toulouse",
    "Troyes",
    "Udinese",
    "Valencia",
    "Vasco da Gama",
    "Venezia",
    "Stuttgart",
    "Villarreal",
    "Vitória"
  ];

  const SUPERIORIDADE_OPTIONS = [
    "Live!",
    "Mandante HT",
    "Mandante FT",
    "Mandante HT / FT",
    "Visitante HT",
    "Visitante FT",
    "Visitante HT / FT",
    "Mandante HT / Visitante FT",
    "Visitante HT / Mandante FT"
  ];

  const APOSTA_OPTIONS = [
    "Mandante | AH 0.0",
    "Visitante | AH 0.0",
    "Mandante | AH -0.5",
    "Visitante | AH -0.5",
    "Mandante | AH +0.5",
    "Visitante | AH +0.5",
    "Mandante | AH 0.0 (1º Tempo)",
    "Visitante | AH 0.0 (1º Tempo)",
    "Mandante | AH -0.5 (1º Tempo)",
    "Visitante | AH -0.5 (1º Tempo)",
    "Mandante | AH +0.5 (1º Tempo)",
    "Visitante | AH +0.5 (1º Tempo)"
  ];

  const PLACAR_OPTIONS = ["0 x 0", "1 x 0", "0 x 1", "2 x 0", "0 x 2", "1 x 1", "2 x 1", "1 x 2", "2 x 2"];
  const LEITURA_OPTIONS = ["Leitura pró favorito", "Favorito sob risco", "Leitura dinâmica"];

  const LEITURA_TAG_CLASS = {
    "Leitura pró favorito": "tag-blue",
    "Favorito sob risco": "tag-red",
    "Leitura dinâmica": "tag-yellow"
  };

  function leituraOptionsHtml(selected) {
    const blank = `<option value="" ${!selected ? "selected" : ""}>Selecione</option>`;
    return (
      blank +
      LEITURA_OPTIONS.map(
        o => `<option value="${escapeHtml(o)}" ${o === selected ? "selected" : ""}>${escapeHtml(o)}</option>`
      ).join("")
    );
  }

  const DOW = ["Seg.", "Ter.", "Qua.", "Qui.", "Sex.", "Sáb.", "Dom."];

  const MONTHS = [
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro"
  ];

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function defaultState() {
    return {
      bankrollInicial: 0,
      stakeUnit: 0,
      bets: [],
      analyses: [],
      movs: [],
      championships: [],
      tags: [],
      comps: [],
      methods: [],
      teams: [],
      clubs: []
    };
  }

  let state = null;
  let currentTab = "jogos";

  try {
    var __lastTab = sessionStorage.getItem("lastTab");
    void __lastTab;
  } catch (e) {}

  let calMonth = (function () {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), 1);
  })();

  let calView = "brl";
  let entradasFilterDate = null;
  let analisesFilterDate = null;
  let analisesShowAll = false;
  let entradasCalendarOpen = false;
  let entradasCalendarViewY = null;
  let entradasCalendarViewM = null;
  let analisesCalendarOpen = false;
  let analisesCalendarViewY = null;
  let analisesCalendarViewM = null;
  let rowDatePicker = null;
  let clubSearch = "";
  let champSearch = "";
  let entradasTeamSearch = "";
  let entradasSearchDebounce = null;
  let entradasMandante = false;
  let entradasVisitante = false;
  let analisesTeamSearch = "";
  let analisesSearchDebounce = null;
  let analisesMandante = false;
  let analisesVisitante = false;
  let rankingScope = "month";
  let undoStack = [];
  let applyingRemote = false;

  function ovList(k) {
    const o = window.CTRL_OVERRIDES || {};
    return Array.isArray(o[k]) ? o[k].filter(x => x && x.match) : [];
  }

  function compOverride(slug, name) {
    return ovList("comps").find(o => o.match === slug || o.match === name || (o.name && o.name === name)) || null;
  }

  function renameTeamIn(s, from, to) {
    if (!from || !to || from === to) return;
    const cur = s.teams.find(t => t.name === from);
    const dup = s.teams.find(t => t.name === to && (!cur || !t.eid || !cur.eid || t.eid === cur.eid));
    if (cur && dup && cur !== dup) {
      if (!dup.eid) dup.eid = cur.eid;
      s.teams = s.teams.filter(t => t !== cur);
    } else if (cur) cur.name = to;
    s.comps.forEach(c => Array.isArray(c.teams) && (c.teams = [...new Set(c.teams.map(n => (n === from ? to : n)))]));
    (s.analyses || []).concat(s.bets || []).forEach(r => {
      if (r.home === from) r.home = to;
      if (r.away === from) r.away = to;
    });
    if (Array.isArray(s.clubs)) s.clubs = s.clubs.map(n => (n === from ? to : n));
  }

  // Troca os nomes antigos das competições pelos do Sofascore, também nas análises e entradas
  function sofaCompNames(s) {
    if (typeof SOFA_COMP === "undefined") return;
    (s.comps || []).forEach(c => {
      const n = c.slug && SOFA_COMP[c.slug];
      if (!n || c.name === n) return;
      const from = c.name;
      c.name = n;
      (s.analyses || []).concat(s.bets || []).forEach(r => r.champ === from && (r.champ = n));
    });
  }

  function applyOverrides(s) {
    try {
      sofaCompNames(s);
    } catch (e) {}
    ovList("teams").forEach(o => {
      const m = String(o.match);
      const t = s.teams.find(x => x.eid === m || x.name === m) || (o.name ? s.teams.find(x => x.name === o.name) : null);
      if (!t) return;
      if (o.name && t.name !== o.name) renameTeamIn(s, t.name, o.name);
      const t2 = s.teams.find(x => x.name === (o.name || t.name));
      if (t2 && o.logo) t2.logo = o.logo;
    });
    ovList("comps").forEach(o => {
      const c = s.comps.find(x => x.slug === o.match || x.name === o.match) || (o.name ? s.comps.find(x => x.name === o.name) : null);
      if (!c) return;
      if (o.name && c.name !== o.name) {
        const from = c.name;
        c.name = o.name;
        (s.analyses || []).concat(s.bets || []).forEach(r => r.champ === from && (r.champ = o.name));
      }
      if (o.logo) c.logo = o.logo;
    });
    return s;
  }

  const COR_TAG = { "#2457e6": "#0a56f5", "#1e3a8a": "#264d9e", "#4f46e5": "#4548dd", "#2f95d6": "#5da3ec", "#0891b2": "#2093b8", "#7c3aed": "#5d36e9", "#9333ea": "#7a3cf0", "#a78bfa": "#ac9df0", "#c026d3": "#b73dba", "#db2777": "#d83a96", "#d63b3b": "#e01f2b", "#9f1239": "#900d2c", "#f87171": "#f47b73", "#ea580c": "#fb7a0c", "#d97706": "#ec8f05", "#c8930c": "#eebb00" };
  function migrateV2(s) {
    ["tags", "comps", "teams", "methods"].forEach(k => {
      if (!Array.isArray(s[k])) s[k] = [];
    });
    // Conta nova começa sem nenhuma tag: o app não cria tags sozinho.
    // (Só converte a "leitura" antiga de análises que já usavam essas tags.)
    if (!s.tagsInit) {
      const base = [
        ["lt1", "Leitura pró favorito", "#0a56f5"],
        ["lt2", "Favorito sob risco", "#e01f2b"],
        ["lt3", "Leitura dinâmica", "#eebb00"]
      ];
      (s.analyses || []).forEach(r => {
        if (!r.tag && !(r.tags && r.tags.length) && r.leitura) {
          const b = base.find(x => x[1] === r.leitura);
          if (!b) return;
          if (!s.tags.some(t => t.id === b[0])) s.tags.push({ id: b[0], name: b[1], color: b[2] });
          r.tag = b[0];
        }
      });
      s.tagsInit = true;
    }
    s.tags.forEach(t => COR_TAG[t.color] && (t.color = COR_TAG[t.color]));
    s.teams = s.teams.filter(t => !isTbd(t.name));
    s.comps.forEach(c => Array.isArray(c.teams) && (c.teams = c.teams.filter(n => !isTbd(n))));
    (s.analyses || []).forEach(r => {
      if (!Array.isArray(r.tags)) r.tags = r.tag ? [r.tag] : [];
      delete r.tag;
    });
    applyOverrides(s);
    return s;
  }

  function repairOrphanChecks(s) {
    migrateV2(s);
    if (!s || !Array.isArray(s.analyses) || !Array.isArray(s.bets)) return s;
    const betIds = new Set(s.bets.map(b => b.id));
    s.bets.forEach(b => {
      if (typeof b.pick === "string" && b.pick !== b.pick.trim()) b.pick = b.pick.trim();
    });
    s.analyses.forEach(a => {
      if (a.linkedBetId && !betIds.has(a.linkedBetId)) {
        a.checked = false;
        a.linkedBetId = null;
      }
    });
    return s;
  }

  const OFFLINE_CACHE_KEY = "controle_offline_cache_v1";
  let cacheRev = 0;

  function isOnline() {
    return navigator.onLine !== false;
  }

  function isNetworkError(e) {
    if (!isOnline()) return true;
    const msg = e ? String(e.message || e.name || e) : "";
    return (
      (e && e.name === "AuthRetryableFetchError") ||
      /failed to fetch|load failed|networkerror|network request failed|fetch failed|timeout|offline/i.test(msg)
    );
  }

  function readCache() {
    try {
      const raw = window.localStorage.getItem(OFFLINE_CACHE_KEY);
      if (!raw) return null;
      const c = JSON.parse(raw);
      return c && c.userId && c.data ? c : null;
    } catch (e) {
      return null;
    }
  }

  // baseAt: data (updated_at) da versão do banco de onde esta cópia saiu. Serve para nunca
  // sobrescrever o banco com uma cópia velha de um aparelho que ficou dias sem abrir.
  function writeCache(data, dirty, baseAt) {
    if (!currentUser || !currentUser.id) return;
    cacheRev++;
    const old = readCache();
    const base = baseAt !== undefined ? baseAt : old && old.userId === currentUser.id ? old.baseAt || null : null;
    try {
      window.localStorage.setItem(
        OFFLINE_CACHE_KEY,
        JSON.stringify({
          userId: currentUser.id,
          email: currentUser.email || "",
          data: data,
          savedAt: new Date().toISOString(),
          baseAt: base,
          dirty: !!dirty
        })
      );
    } catch (e) {
      console.error("Falha ao guardar cópia no aparelho:", e);
    }
    updateNetBanner();
  }

  function markCacheClean(baseAt) {
    const c = readCache();
    if (!c) return;
    c.dirty = false;
    if (baseAt) c.baseAt = baseAt;
    try {
      window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(c));
    } catch (e) {}
    updateNetBanner();
  }

  function clearCache() {
    try {
      window.localStorage.removeItem(OFFLINE_CACHE_KEY);
    } catch (e) {}
    updateNetBanner();
  }

  function cacheIsDirty() {
    const c = readCache();
    return !!(c && c.dirty && currentUser && c.userId === currentUser.id);
  }

  function stateFromCache(c) {
    return repairOrphanChecks(Object.assign(defaultState(), c.data));
  }

  const PEND_KEY = "controle_pending_v1";

  let PENDING = new Set(
    (() => {
      try {
        return JSON.parse(window.localStorage.getItem(PEND_KEY) || "[]");
      } catch (e) {
        return [];
      }
    })()
  );

  let netOff = !isOnline();
  let netOffT = null;

  const CLOUD_OFF =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m2 2 20 20"/><path d="M5.8 5.8A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.3-.2"/><path d="M21.5 16.5A4.5 4.5 0 0 0 17.5 10h-1.8A7 7 0 0 0 10 5.1"/></svg>';

  function savePending() {
    try {
      window.localStorage.setItem(PEND_KEY, JSON.stringify([...PENDING]));
    } catch (e) {}
  }

  function offNow() {
    return !isOnline() || netOff;
  }

  function isPending(id) {
    return PENDING.has(id) && netOff;
  }

  function pendIco(id) {
    return isPending(id) ? `<span class="pend" aria-label="salvo no aparelho">${CLOUD_OFF}</span>` : "";
  }

  function markChangedPending() {
    const c = readCache();
    const prev = (c && c.data) || {};
    const before = {};
    (prev.bets || []).concat(prev.analyses || []).forEach(x => {
      if (x && x.id) before[x.id] = JSON.stringify(x);
    });
    let n = 0;
    (state.bets || []).concat(state.analyses || []).forEach(x => {
      if (x && x.id && before[x.id] !== JSON.stringify(x) && !PENDING.has(x.id)) {
        PENDING.add(x.id);
        n++;
      }
    });
    if (n) savePending();
  }

  function setNetOff(v) {
    if (netOff === v) return;
    netOff = v;
    if (currentUser && state) renderTabs();
  }

  function updateNetBanner() {
    if (!cacheIsDirty() && PENDING.size) {
      PENDING.clear();
      savePending();
      if (currentUser && state) renderTabs();
    }
  }

  async function loadState() {
    try {
      if (!supabase) throw new Error("offline");
      const { data, error } = await supabase
        .from("app_state")
        .select("data,updated_at")
        .eq("user_id", currentUser.id)
        .maybeSingle();
      if (error) throw error;
      const s = data && data.data ? repairOrphanChecks(Object.assign(defaultState(), data.data)) : defaultState();
      writeCache(s, false, (data && data.updated_at) || null);
      return s;
    } catch (e) {
      const c = readCache();
      if (c && currentUser && c.userId === currentUser.id) return stateFromCache(c);
      if (!isNetworkError(e)) {
        console.error("Falha ao carregar:", e);
        showToast("Erro ao carregar dados");
      }
    }
    return defaultState();
  }

  async function ensureSession() {
    if (!supabase || !isOnline()) return false;
    try {
      const { data, error } = await supabase.auth.getSession();
      const session = data && data.session;
      if (session && session.user) {
        if (currentUser && currentUser.id && session.user.id !== currentUser.id) return false;
        currentUser = session.user;
        if (!sessionReady) {
          sessionReady = true;
          subscribeRealtime();
        }
        return true;
      }
      if (error && isNetworkError(error)) return false;
      if (readCache()) ficaComCopia();
      else requireLogin("Sua sessão expirou. Entre novamente para sincronizar.");
      return false;
    } catch (e) {
      return false;
    }
  }

  let pushing = null;

  function pushCache() {
    if (pushing) return pushing;
    const run = async () => {
      try {
        for (let i = 0; i < 5; i++) {
          const c = readCache();
          if (!c || !c.dirty) return true;
          if (!currentUser || c.userId !== currentUser.id) return false;
          if (!supabase || !isOnline()) return false;
          if (!sessionReady && !(await ensureSession())) return false;
          const rev = cacheRev;
          // Antes de gravar: se o banco mudou depois da versão de onde esta cópia saiu (outro aparelho salvou),
          // não sobrescreve. Guarda esta cópia à parte (ctrl_resgate) e fica com a versão do banco.
          const cur = await supabase.from("app_state").select("data,updated_at").eq("user_id", c.userId).maybeSingle();
          if (cur.error) throw cur.error;
          const srv = cur.data;
          const t = x => (x ? new Date(x).getTime() : 0);
          const ref = c.baseAt || c.savedAt;
          if (srv && srv.updated_at && t(srv.updated_at) > t(ref) + 1000) {
            await supabase
              .from("ctrl_resgate")
              .insert({ origem: "Conflito: cópia do aparelho que não foi gravada", salvo_em: c.savedAt || "", aparelho: navigator.userAgent.slice(0, 200), dados: c.data })
              .then(
                () => {},
                () => {}
              );
            applyingRemote = true;
            state = repairOrphanChecks(Object.assign(defaultState(), srv.data || {}));
            writeCache(state, false, srv.updated_at);
            applyingRemote = false;
            renderTabs();
            showToast("Este aparelho estava com dados antigos. Mantive a versão mais nova.");
            return true;
          }
          const sentAt = c.savedAt || new Date().toISOString();
          const { error } = await supabase
            .from("app_state")
            .upsert({ user_id: c.userId, data: c.data, updated_at: sentAt }, { onConflict: "user_id" });
          if (error) throw error;
          lastLocalChangeAt = Date.now();
          if (rev === cacheRev) {
            markCacheClean(sentAt);
            return true;
          }
          // Mudou de novo enquanto gravava: a próxima volta parte da versão que acabou de subir
          const c2 = readCache();
          if (c2) {
            c2.baseAt = sentAt;
            try {
              window.localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(c2));
            } catch (e) {}
          }
        }
        return !cacheIsDirty();
      } catch (e) {
        if (isNetworkError(e)) console.warn("Sem conexão, alteração fica pendente no aparelho.");
        else {
          console.error("Falha ao salvar:", e);
          showToast("Erro ao salvar. Verifique a conexão");
        }
        return false;
      }
    };
    pushing = run().finally(() => {
      pushing = null;
      updateNetBanner();
    });
    return pushing;
  }

  async function pullLatest() {
    if (!supabase || !currentUser || !sessionReady || !isOnline()) return;
    if (cacheIsDirty()) {
      await pushCache();
      return;
    }
    try {
      const { data, error } = await supabase
        .from("app_state")
        .select("data,updated_at")
        .eq("user_id", currentUser.id)
        .maybeSingle();
      if (error) throw error;
      if (cacheIsDirty() || !data || !data.data) return;
      const incoming = repairOrphanChecks(Object.assign(defaultState(), data.data));
      const changed = JSON.stringify(incoming) !== JSON.stringify(state);
      state = incoming;
      writeCache(state, false, data.updated_at || null);
      if (changed) renderTabs();
    } catch (e) {
      if (!isNetworkError(e)) console.error("Falha ao atualizar:", e);
    }
  }

  async function syncAfterLogin() {
    sessionReady = true;
    const c = readCache();
    if (c && c.userId !== currentUser.id) {
      clearCache();
    }
    if (c && c.userId === currentUser.id && c.dirty) {
      state = stateFromCache(c);
      await pushCache();
    } else {
      state = await loadState();
    }
  }

  function onConnectivityChange() {
    updateNetBanner();
    if (!isOnline()) return;
    if (!supabase) {
      if (libFailed) window.location.reload();
      return;
    }
    if (!currentUser) return;
    (async () => {
      if (precisaEntrar) return void recuperaSessao();
      if (!sessionReady && !(await ensureSession())) return;
      if (cacheIsDirty()) await pushCache();
      else await pullLatest();
    })();
  }

  window.addEventListener("online", () => {
    clearTimeout(netOffT);
    setNetOff(false);
    onConnectivityChange();
  });

  window.addEventListener("offline", () => {
    clearTimeout(netOffT);
    netOffT = setTimeout(() => {
      if (!isOnline()) setNetOff(true);
    }, 4000);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") onConnectivityChange();
  });

  let saveTimer = null;
  let lastLocalChangeAt = 0;

  function persist() {
    if (applyingRemote) return;
    lastLocalChangeAt = Date.now();
    showSavePill();
    if (offNow()) markChangedPending();
    writeCache(state, true);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      pushCache();
    }, 350);
  }

  function subscribeRealtime() {
    if (!supabase || !currentUser) return;
    if (realtimeChannel) supabase.removeChannel(realtimeChannel);
    realtimeChannel = supabase
      .channel("app_state_changes_" + currentUser.id)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "app_state", filter: `user_id=eq.${currentUser.id}` },
        payload => {
          if (cacheIsDirty()) return;
          const isLikelyOwnEcho = Date.now() - lastLocalChangeAt < 2500;
          const incoming = repairOrphanChecks(Object.assign(defaultState(), payload.new.data));
          applyingRemote = true;
          state = incoming;
          writeCache(state, false, payload.new.updated_at || null);
          if (!isLikelyOwnEcho) renderTabs();
          applyingRemote = false;
        }
      )
      .subscribe();
  }

  function showAuthScreen(mode, message) {
    document.getElementById("auth-screen").style.display = "flex";
    document.documentElement.classList.add("auth-open");
    toTop();
    document.getElementById("app").style.display = "none";
    setAuthMode(mode || "login");
    if (message) document.getElementById("auth-error").textContent = message;
    const vb = document.getElementById("auth-back");
    if (vb) vb.style.display = "none";
  }

  function hideAuthScreen() {
    document.getElementById("auth-screen").style.display = "none";
    document.documentElement.classList.remove("auth-open");
    document.getElementById("app").style.display = "";
  }

  let authMode = "login";

  function setAuthMode(mode) {
    authMode = mode;
    document.getElementById("auth-error").textContent = "";
    document.getElementById("auth-error").style.color = "";
    const emailInp = document.getElementById("auth-email");
    const passInp = document.getElementById("auth-password");
    const passConfirmInp = document.getElementById("auth-password-confirm");
    const subtitleEl = document.getElementById("auth-subtitle");
    const forgotWrap = document.getElementById("auth-forgot-wrap");
    const forgotBtn = document.getElementById("auth-forgot-btn");
    const switchWrap = document.getElementById("auth-switch-text").closest(".auth-switch");
    emailInp.style.display = "";
    emailInp.required = true;
    passInp.style.display = "";
    passInp.required = true;
    passInp.placeholder = "";
    document.getElementById("auth-password-label").textContent = "Senha";
    passConfirmInp.style.display = "none";
    passConfirmInp.required = false;
    passConfirmInp.value = "";
    subtitleEl.style.display = "none";
    forgotWrap.style.display = mode === "signup" ? "none" : "";
    forgotBtn.textContent = mode === "login" ? "Esqueci minha senha" : "Voltar ao login";
    switchWrap.style.display = mode === "forgot" || mode === "reset" ? "none" : "";
    if (mode === "login") {
      document.getElementById("auth-title").textContent = "Entrar";
      document.getElementById("auth-submit").textContent = "Entrar";
    } else if (mode === "signup") {
      document.getElementById("auth-title").textContent = "Criar conta";
      document.getElementById("auth-submit").textContent = "Criar conta";
    } else if (mode === "forgot") {
      document.getElementById("auth-title").textContent = "Recuperar senha";
      document.getElementById("auth-submit").textContent = "Enviar link";
      passInp.style.display = "none";
      passInp.required = false;
      subtitleEl.style.display = "";
      subtitleEl.textContent = "Informe o e-mail da sua conta. Enviaremos um link para criar uma nova senha.";
    } else if (mode === "reset") {
      document.getElementById("auth-title").textContent = "Nova senha";
      document.getElementById("auth-submit").textContent = "Salvar nova senha";
      emailInp.style.display = "none";
      emailInp.required = false;
      document.getElementById("auth-password-label").textContent = "Nova senha";
      passConfirmInp.style.display = "";
      passConfirmInp.required = true;
      subtitleEl.style.display = "";
      subtitleEl.textContent = "Escolha uma nova senha para a sua conta.";
    }
    document.getElementById("auth-switch-text").textContent = mode === "login" ? "Não tem conta?" : "Já tem conta?";
    document.getElementById("auth-switch-btn").textContent = mode === "login" ? "Criar conta" : "Entrar";
  }

  const AUTH_RETRY_EMAIL_KEY = "controle_apostas_auth_retry_email";

  async function handleAuthSubmit() {
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const passwordConfirm = document.getElementById("auth-password-confirm").value;
    const errEl = document.getElementById("auth-error");
    errEl.textContent = "";
    errEl.style.color = "";
    const btn = document.getElementById("auth-submit");
    if (!supabase || !isOnline()) {
      errEl.textContent =
        authMode === "forgot" || authMode === "reset"
          ? "Sem internet. Conecte-se para trocar a senha."
          : "Sem internet. Conecte-se para entrar.";
      return;
    }
    if (authMode === "forgot") {
      if (!email) {
        errEl.textContent = "Informe seu e-mail.";
        return;
      }
      btn.disabled = true;
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + window.location.pathname
        });
        if (error) throw error;
        errEl.style.color = "var(--pos-text)";
        errEl.textContent =
          "Se esse e-mail tiver conta no Ctrl, você vai receber um link para criar a senha nova. Olhe também o spam.";
      } catch (e) {
        errEl.textContent = traduzErroAuth(e.message);
      } finally {
        btn.disabled = false;
      }
      return;
    }
    if (authMode === "reset") {
      if (!password || password.length < 6) {
        errEl.textContent = "A nova senha precisa ter pelo menos 6 caracteres.";
        return;
      }
      if (password !== passwordConfirm) {
        errEl.textContent = "As senhas não coincidem.";
        return;
      }
      btn.disabled = true;
      try {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        passwordRecoveryPending = false;
        try {
          history.replaceState(null, "", window.location.pathname);
        } catch (e) {}
        const { data: userData } = await supabase.auth.getUser();
        currentUser = userData && userData.user;
        document.getElementById("auth-password").value = "";
        document.getElementById("auth-password-confirm").value = "";
        hideAuthScreen();
        showToast("Senha atualizada");
        await syncAfterLogin();
        renderShell();
        subscribeRealtime();
      } catch (e) {
        errEl.textContent = traduzErroAuth(e.message);
        btn.disabled = false;
      }
      return;
    }
    if (!email || !password) {
      errEl.textContent = "Preencha e-mail e senha.";
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      errEl.textContent = "Confira o e-mail.";
      return;
    }
    if (password.length < 6) {
      errEl.textContent = "A senha precisa ter pelo menos 6 caracteres.";
      return;
    }
    btn.disabled = true;
    errEl.style.color = "";
    let settled = false;
    const watchdog = setTimeout(() => {
      if (settled) return;
      try {
        sessionStorage.setItem(AUTH_RETRY_EMAIL_KEY, email);
      } catch (e) {}
      window.location.reload();
    }, 6000);
    try {
      if (authMode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        settled = true;
        clearTimeout(watchdog);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: DESTINO() }
        });
        settled = true;
        clearTimeout(watchdog);
        if (error) throw error;
        btn.disabled = false;
        const u = data && data.user;
        if (u && Array.isArray(u.identities) && !u.identities.length) mailTemConta(email);
        else if (!data.session) {
          setAuthMode("login");
          confirmaJanela(email, password, true);
        }
        return;
      }
    } catch (e) {
      settled = true;
      clearTimeout(watchdog);
      errEl.style.color = "";
      btn.disabled = false;
      if (/not confirmed/i.test(e.message)) {
        confirmaJanela(email, password);
        const b = document.querySelector("[data-de-novo]");
        b.disabled = false;
        b.click();
        return;
      }
      if (authMode === "signup" && /after \d+ seconds/i.test(e.message)) return confirmaJanela(email, password, true);
      errEl.textContent = traduzErroAuth(e.message);
    }
  }

  function mailJanela(o) {
    const ov = document.createElement("div");
    ov.className = "mail-ov";
    ov.innerHTML = `<div class="mail-box" role="dialog" aria-modal="true" aria-labelledby="mail-t">
      <div class="mail-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${o.icone}</svg></div>
      <h2 id="mail-t">${o.titulo}</h2>
      <p>${o.antes}<span class="mail-to">${escapeHtml(o.email)}</span>${o.depois}</p>
      ${o.dica ? `<p class="mail-tip">${o.dica}</p>` : ""}
      <button class="btn p" type="button" data-mail="login">${o.botao}</button>
      ${o.senha ? `<button class="mail-alt" type="button" data-mail="forgot">Esqueci minha senha</button>` : ""}
    </div>`;
    const fechar = modo => {
      if (ov.classList.contains("out")) return;
      ov.classList.add("out");
      document.removeEventListener("keydown", tecla, true);
      setTimeout(() => {
        ov.remove();
        setAuthMode(modo);
        document.getElementById(modo === "login" ? "auth-password" : "auth-email").focus();
      }, 200);
    };
    const tecla = e => {
      if (e.key !== "Escape" && (e.key !== "Enter" || e.target.closest("[data-mail]"))) return;
      e.preventDefault();
      e.stopPropagation();
      fechar("login");
    };
    ov.addEventListener("click", e => {
      const b = e.target.closest("[data-mail]");
      if (b) fechar(b.dataset.mail);
    });
    document.addEventListener("keydown", tecla, true);
    document.body.appendChild(ov);
    setTimeout(() => ov.querySelector("[data-mail]").focus(), 60);
  }

  const MAIL_IC = d => `<div class="mail-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg></div>`;
  const MAIL_ENV = '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>';

  function mailCaixa(html) {
    const ov = document.createElement("div");
    ov.className = "mail-ov";
    ov.innerHTML = `<div class="mail-box" role="dialog" aria-modal="true" aria-labelledby="mail-t">${html}</div>`;
    const fechar = depois => {
      if (ov.classList.contains("out")) return;
      ov.classList.add("out");
      document.removeEventListener("keydown", tecla, true);
      setTimeout(() => {
        ov.remove();
        if (depois) depois();
      }, 200);
    };
    const tecla = e => {
      if (e.key !== "Escape" || ov !== [...document.querySelectorAll(".mail-ov")].pop()) return;
      e.preventDefault();
      e.stopPropagation();
      fechar();
    };
    document.addEventListener("keydown", tecla, true);
    document.body.appendChild(ov);
    return { ov, q: s => ov.querySelector(s), fechar };
  }

  function confirmaJanela(email, senha, nova) {
    const j = mailCaixa(`${MAIL_IC(MAIL_ENV)}
      <h2 id="mail-t">Confirme seu e-mail</h2>
      <p>${nova ? "Falta só um passo. Você vai receber um e-mail em" : "Falta confirmar sua conta. Você vai receber um e-mail em"}<span class="mail-to">${escapeHtml(email)}</span>Toque no botão que está nele e pronto: sua conta abre sozinha.</p>
      <div class="mail-f">
        <p class="mail-msg" role="alert"></p>
        <button class="btn p" type="button" data-ja>Já confirmei</button>
      </div>
      <p class="mail-tip">Não chegou? Espere um minuto e olhe também o spam ou lixo eletrônico.</p>
      <div class="mail-lk"><button type="button" data-de-novo></button><button type="button" data-ajuda>Fale conosco</button></div>
      <button class="mail-sair" type="button" data-sair>Usar outro e-mail</button>`);
    const novo = j.q("[data-de-novo]"),
      ja = j.q("[data-ja]");
    const msg = (t, bom) => {
      j.q(".mail-msg").textContent = t;
      j.q(".mail-msg").classList.toggle("ok", !!bom);
    };
    const semNet = m => navigator.onLine === false || /fetch|network/i.test(m);
    let falta = 60,
      passou = 0,
      vendo = false;
    const conta = () => {
      novo.disabled = falta > 0;
      novo.textContent = falta > 0 ? `Reenviar em ${falta}s` : "Reenviar e-mail";
    };
    const tenta = async toque => {
      if (vendo || !j.ov.isConnected) return;
      vendo = true;
      if (toque) {
        ja.disabled = true;
        msg("");
      }
      try {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
        j.fechar();
      } catch (err) {
        const m = String(err.message);
        if (toque)
          msg(
            semNet(m)
              ? "Sem internet. Conecte e tente de novo."
              : /not confirmed/i.test(m)
                ? "Ainda falta confirmar. Abra o e-mail e toque no botão que está nele."
                : /rate|too many|seconds/i.test(m)
                  ? "Muitas tentativas. Espere um minuto e tente de novo."
                  : "Não deu para entrar agora. Tente de novo ou fale conosco."
          );
      } finally {
        vendo = false;
        ja.disabled = false;
      }
    };
    const volta = () => document.visibilityState === "visible" && tenta();
    document.addEventListener("visibilitychange", volta);
    const relogio = setInterval(() => {
      if (!j.ov.isConnected) {
        clearInterval(relogio);
        document.removeEventListener("visibilitychange", volta);
        return;
      }
      passou++;
      if (passou % 15 === 0 && passou <= 900) volta();
      if (falta > 0) {
        falta--;
        conta();
      }
    }, 1000);
    conta();
    ja.onclick = () => tenta(true);
    novo.onclick = async () => {
      falta = 60;
      conta();
      msg("");
      try {
        const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: DESTINO() } });
        if (error) throw error;
        msg("Mandamos outro e-mail. Use sempre o último.", true);
      } catch (err) {
        console.warn(err);
        const m = String(err.message);
        falta = +(/after (\d+) seconds/i.exec(m) || [0, 0])[1];
        conta();
        msg(
          semNet(m)
            ? "Sem internet. Conecte e tente de novo."
            : falta
              ? "Acabamos de mandar um e-mail. Espere um pouco antes de pedir outro."
              : "Não deu para mandar o e-mail agora. Tente mais tarde ou fale conosco."
        );
      }
    };
    j.q("[data-ajuda]").onclick = () => contatoJanela(j.q(".mail-msg:not(.ok)")?.textContent || "E-mail de confirmação", email);
    j.q("[data-sair]").onclick = () => j.fechar();
  }

  function mailTela(html) {
    const ov = openSheet("Fale conosco", `<div class="mail-tela">${html}</div>`);
    return { ov, q: x => ov.querySelector(x), fechar: () => closeSheet(ov) };
  }

  function contatoJanela(erro, email, tela) {
    let tipo = erro ? "problema" : "duvida";
    const TIPOS = [
      ["duvida", "Dúvida"],
      ["problema", "Problema"],
      ["sugestao", "Sugestão"]
    ];
    const j = (tela ? mailTela : mailCaixa)(`${tela ? "" : `<h2 id="mail-t">Fale conosco</h2>`}
      <p>Escreva sua mensagem. A resposta chega no seu e-mail.</p>
      <form class="mail-f" novalidate>
        <div class="mail-tp" role="radiogroup" aria-label="Assunto">${TIPOS.map(([k, t]) => `<button type="button" role="radio" aria-checked="${k === tipo}" class="${k === tipo ? "on" : ""}" data-tipo="${k}">${t}</button>`).join("")}</div>
        <label>Seu e-mail<input name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="200" value="${escapeHtml(email || (currentUser && currentUser.email) || "")}"></label>
        <label>Mensagem<textarea name="mensagem" rows="4" maxlength="3000"></textarea></label>
        ${erro ? `<p class="mail-tip">O erro que apareceu na tela vai junto.</p>` : ""}
        <p class="mail-msg" role="alert"></p>
        <button class="btn p" type="submit">Enviar</button>
      </form>
      ${tela ? "" : `<button class="mail-sair" type="button" data-sair>Voltar</button>`}`);
    if (!tela) j.ov.classList.add("mail-cheia");
    const f = j.q("form"),
      ok = j.q("[type=submit]");
    const msg = t => {
      j.q(".mail-msg").textContent = t;
    };
    f.addEventListener("input", () => msg(""));
    f.addEventListener("click", e => {
      const b = e.target.closest("[data-tipo]");
      if (!b) return;
      tipo = b.dataset.tipo;
      f.querySelectorAll("[data-tipo]").forEach(x => {
        x.classList.toggle("on", x === b);
        x.setAttribute("aria-checked", x === b);
      });
    });
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const de = f.email.value.trim(),
        mensagem = f.mensagem.value.trim();
      if (!/^\S+@\S+\.\S+$/.test(de)) return msg("Confira o e-mail.");
      if (!mensagem) return msg("Escreva a mensagem.");
      ok.disabled = true;
      msg("");
      try {
        const r = await fetch(SUPABASE_URL + "/functions/v1/contato", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ app: "ctrl", tipo, email: de, mensagem, erro, aparelho: navigator.userAgent })
        });
        if (!r.ok) throw r.status;
        const cx = j.q(".mail-box, .mail-tela");
        cx.classList.add("fim");
        cx.innerHTML = `${MAIL_IC('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}<h2 id="mail-t">Mensagem enviada</h2><p>A resposta vai chegar em<span class="mail-to">${escapeHtml(de)}</span></p><button class="btn p" type="button">Pronto</button>`;
        cx.querySelector("button").onclick = () => j.fechar();
        cx.querySelector("button").focus();
      } catch (err) {
        console.warn(err);
        ok.disabled = false;
        msg(
          err === 429
            ? "Você já mandou várias mensagens. Tente de novo mais tarde."
            : err === 400
              ? "Confira o e-mail e a mensagem."
              : navigator.onLine === false
                ? "Sem internet. Conecte e tente de novo."
                : "Não deu para enviar agora. Tente de novo em alguns minutos."
        );
      }
    });
    if (!tela) j.q("[data-sair]").onclick = () => j.fechar();
    setTimeout(() => (f.email.value ? f.mensagem : f.email).focus(), 60);
  }

  const IV = {
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M12 8v8M8 12h8"/></svg>',
    dotsV: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
    dotsH: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    inst: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="M8 21h8M12 7.5v6M9.5 11l2.5 2.5 2.5-2.5"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'
  };
  const IV_APP = '<img src="icons/icon-rounded-192.png?v=3" alt="">';
  const ivUrl = bar => `<div class="iv-url"><span class="iv-addr">eduardollevy.com.br/ctrl</span>${bar || ""}</div>`;
  const ivTela = (c, h) => `<div class="iv-${c}">${h}</div>`;
  const ivHome = () => `<div class="iv-home">${[0, 1, 2, 3, 4, 5, 6].map(i => (i === 5 ? `<span class="iv-app on">${IV_APP}<em>Ctrl</em></span>` : `<span class="iv-app"><i></i><em></em></span>`)).join("")}</div>`;
  const ivMenu = (rows, hot) => `<div class="iv-menu">${rows.map((r, i) => `<span class="${i === hot ? "on" : ""}">${r[1] || ""}<b>${r[0]}</b></span>`).join("")}</div>`;
  const ivDlg = `<div class="iv-dlg"><b>Instalar app?</b><span class="iv-dl-app">${IV_APP}Ctrl</span><div class="iv-dl-f"><span>Cancelar</span><span class="on">Instalar</span></div></div>`;
  const IV_PAGE = '<div class="iv-page"></div>';

  const INSTALL = {
    iphone: [
      ["Abra no Safari", "O iPhone só instala pelo Safari. Se o Ctrl estiver aberto em outro navegador, copie o endereço e cole no Safari.", ivTela("ph", ivUrl() + IV_PAGE)],
      ["Toque em compartilhar", "É o quadrado com uma seta para cima, na barra do Safari. Se ele não aparecer, toque antes nos três pontinhos.", ivTela("ph", `${IV_PAGE}<div class="iv-bar"><span>${IV.back}</span><span class="on">${IV.share}</span><span>${IV.dotsH}</span></div>`)],
      ["Adicionar à Tela de Início", "Role a lista de opções para baixo até achar essa e toque nela.", ivTela("ph", ivMenu([["Adicionar aos Favoritos"], ["Adicionar à Tela de Início", IV.plus], ["Imprimir"]], 1))],
      ["Toque em adicionar", "Fica no canto de cima, à direita. O nome Ctrl já vem preenchido.", ivTela("ph", `<div class="iv-top"><span>Cancelar</span><span class="on">Adicionar</span></div><span class="iv-dl-app big">${IV_APP}Ctrl</span>`)],
      ["Pronto", "O Ctrl aparece na tela de início. Abra sempre por ele: o app abre em tela cheia, sem a barra do Safari.", ivTela("ph", ivHome())]
    ],
    android: [
      ["Abra no Chrome", "Outros navegadores também instalam, mas os nomes das opções podem mudar um pouco.", ivTela("ph", ivUrl() + IV_PAGE)],
      ["Toque nos três pontos", "Ficam no canto de cima, à direita, do lado do endereço.", ivTela("ph", ivUrl(`<span class="iv-ub on">${IV.dotsV}</span>`) + IV_PAGE)],
      ["Instalar app", "Em alguns celulares a opção se chama \"Adicionar à tela inicial\". As duas servem.", ivTela("ph", ivMenu([["Histórico"], ["Instalar app", IV.inst], ["Configurações"]], 1))],
      ["Confirme em instalar", "O celular pergunta se você quer instalar. Toque em \"Instalar\".", ivTela("ph", ivDlg)],
      ["Pronto", "O Ctrl aparece junto com os seus apps. Abra sempre por ele.", ivTela("ph", ivHome())]
    ],
    pc: [
      ["Abra no Chrome ou no Edge", "Esses dois instalam o Ctrl como programa no computador.", ivTela("pc", ivUrl() + IV_PAGE)],
      ["Clique em instalar", "É o ícone de uma tela com uma seta, no fim da barra de endereço. Se não aparecer, procure \"Instalar\" no menu dos três pontos.", ivTela("pc", ivUrl(`<span class="iv-ub on">${IV.inst}</span>`) + IV_PAGE)],
      ["Confirme em instalar", "O navegador pergunta se você quer instalar. Clique em \"Instalar\".", ivTela("pc", ivDlg)],
      ["Pronto", "O Ctrl abre na própria janela, como um programa, e ganha um atalho para abrir direto.", ivTela("pc", `<div class="iv-wt">${IV_APP}Ctrl</div>${IV_PAGE}`)]
    ]
  };

  let INSTALL_EV = null;
  addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    INSTALL_EV = e;
  });
  addEventListener("appinstalled", () => {
    INSTALL_EV = null;
  });

  function openInstall() {
    const ua = navigator.userAgent,
      KS = [
        ["iphone", "iPhone"],
        ["android", "Android"],
        ["pc", "Computador"]
      ];
    let k = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1) ? "iphone" : /android/i.test(ua) ? "android" : "pc";
    const onde = () => KS.findIndex(x => x[0] === k);
    const passos = () =>
      INSTALL[k].map(([t, d, ill], j) => `<div class="in-card" style="--i:${j}"><div class="in-ill">${ill}</div><div class="in-txt"><span class="in-n num">${j + 1}</span><div><b>${t}</b><p>${d}</p></div></div></div>`).join("") +
      (INSTALL_EV && k !== "iphone" ? `<button class="btn p in-go" type="button" data-in-go>Instalar agora</button>` : "");
    const html = `<div class="in-seg" role="radiogroup" aria-label="Aparelho"><i class="in-lens" style="transform:translateX(${onde() * 100}%)"></i>${KS.map(([v, t]) => `<button type="button" role="radio" aria-checked="${v === k}" class="${v === k ? "on" : ""}" data-in-k="${v}">${t}</button>`).join("")}</div><div class="in-steps in" style="--dir:1">${passos()}</div>`;
    const w = openSheet("Instalar o app", `<div class="in-box">${html}</div>`);
    w.addEventListener("click", async e => {
      const b = e.target.closest("[data-in-k]");
      if (b && b.dataset.inK !== k) {
        const de = onde(),
          box = w.querySelector(".in-steps");
        k = b.dataset.inK;
        w.querySelector(".in-lens").style.transform = `translateX(${onde() * 100}%)`;
        w.querySelectorAll("[data-in-k]").forEach(x => {
          x.classList.toggle("on", x === b);
          x.setAttribute("aria-checked", x === b);
        });
        box.style.setProperty("--dir", onde() > de ? 1 : -1);
        box.classList.remove("in");
        box.classList.add("out");
        setTimeout(() => {
          box.innerHTML = passos();
          box.classList.remove("out");
          void box.offsetWidth;
          box.classList.add("in");
        }, 180);
      }
      if (e.target.closest("[data-in-go]") && INSTALL_EV) {
        const ev = INSTALL_EV;
        INSTALL_EV = null;
        ev.prompt();
        await ev.userChoice.catch(() => null);
        w.querySelector(".in-go")?.remove();
      }
    });
  }

  function mailTemConta(email) {
    mailJanela({
      icone: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5"/>',
      titulo: "Esse e-mail já tem conta",
      antes: "Já existe uma conta com",
      email,
      depois: "Entre com a sua senha para continuar.",
      botao: "Entrar",
      senha: true
    });
  }

  function traduzErroAuth(msg) {
    if (navigator.onLine === false || /fetch|network/i.test(msg)) return "Sem internet. Conecte e tente de novo.";
    if (/invalid login credentials/i.test(msg))
      return "E-mail ou senha errados. Cada app tem a própria conta: se você ainda não tem uma no Ctrl, toque em \"Criar conta\".";
    if (/already registered|already exists/i.test(msg)) return "Esse e-mail já tem conta. É só entrar.";
    if (/invalid.*email|email.*invalid/i.test(msg)) return "Esse e-mail não existe ou está escrito errado. Confira e tente de novo.";
    if (/email rate limit/i.test(msg)) return "Muita gente criou conta agora há pouco. Tente de novo em uma hora ou fale conosco.";
    if (/rate limit|seconds|too many/i.test(msg)) return "Muitas tentativas. Espere um minuto e tente de novo.";
    if (/same.*password|different from the old/i.test(msg)) return "A senha nova precisa ser diferente da atual.";
    if (/password.*least|weak/i.test(msg)) return "Senha muito fraca. Use pelo menos 6 caracteres, com letras e números.";
    if (/session|jwt|token|expired/i.test(msg)) return "Esse link venceu. Peça outro em \"Esqueci minha senha\".";
    return "Algo deu errado do nosso lado. Tente de novo ou fale conosco.";
  }

  async function signOut() {
    if (cacheIsDirty()) {
      clearTimeout(saveTimer);
      const ok = await pushCache();
      if (!ok) {
        showToast("Sem internet. Conecte-se para sair sem perder alterações", 3500);
        return;
      }
    }
    manualSignOut = true;
    clearCache();
    if (supabase) {
      try {
        await supabase.auth.signOut({ scope: "local" });
      } catch (e) {}
    }
    if (currentUser) handleSignedOut();
  }

  function requireLogin(message) {
    sessionReady = false;
    currentUser = null;
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
    const c = readCache();
    if (c && !c.dirty) clearCache();
    showAuthScreen("login", message);
    updateNetBanner();
  }

  let precisaEntrar = false,
    entrarT = 0;

  function marcaEntrar(on) {
    if (precisaEntrar === on) return;
    precisaEntrar = on;
    document.body.classList.toggle("relog", on);
    clearInterval(entrarT);
    if (on) entrarT = setInterval(() => isOnline() && document.visibilityState === "visible" && recuperaSessao(), 60000);
    if (currentTab === "config") renderConfig();
  }

  function ficaComCopia() {
    sessionReady = false;
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
    marcaEntrar(isOnline());
    updateNetBanner();
  }

  let recuperando = false;
  async function recuperaSessao() {
    if (recuperando || !supabase || !isOnline()) return false;
    recuperando = true;
    let s = null;
    try {
      const r = await withTimeout(supabase.auth.getSession(), 8000);
      s = r && r.data && r.data.session;
    } catch (e) {}
    recuperando = false;
    if (!s || !s.user || (currentUser && currentUser.id && s.user.id !== currentUser.id)) return false;
    currentUser = s.user;
    sessionReady = true;
    marcaEntrar(false);
    subscribeRealtime();
    if (cacheIsDirty()) pushCache();
    else pullLatest();
    return true;
  }

  document.addEventListener("click", e => {
    if (e.target.closest && e.target.closest("#auth-back")) hideAuthScreen();
  });

  async function entrarDeNovo() {
    if (await recuperaSessao()) return;
    const c = readCache();
    showAuthScreen("login");
    if (c && c.email) document.getElementById("auth-email").value = c.email;
    document.getElementById("auth-back").style.display = "";
  }

  function handleSignedOut() {
    manualSignOut = false;
    sessionReady = false;
    currentUser = null;
    if (realtimeChannel && supabase) {
      supabase.removeChannel(realtimeChannel);
      realtimeChannel = null;
    }
    const c = readCache();
    if (c && !c.dirty) clearCache();
    showAuthScreen("login");
    updateNetBanner();
  }

  function showSavePill() {
    const el = document.getElementById("save-pill");
    if (!el) return;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 1200);
  }

  function showToast(msg, ms, action) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = "";
    const txt = document.createElement("span");
    txt.textContent = msg;
    el.appendChild(txt);
    if (action && action.label) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "toast-action";
      b.textContent = action.label;
      b.addEventListener("click", () => {
        clearTimeout(el._t);
        el.classList.remove("show");
        action.onClick && action.onClick();
      });
      el.appendChild(b);
    }
    el.classList.toggle("has-action", !!(action && action.label));
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), ms || (action ? 4500 : 1800));
  }

  function notifyUndoable(msg) {
    showToast(msg, 4500, { label: "Desfazer", onClick: undo });
  }

  function showConfirmModal({
    title,
    message,
    confirmLabel = "Confirmar",
    confirmClass = "btn-danger",
    onConfirm,
    onCancel
  }) {
    const existing = document.getElementById("confirm-overlay");
    if (existing) existing.remove();
    const overlay = document.createElement("div");
    overlay.className = "confirm-overlay";
    overlay.id = "confirm-overlay";
    overlay.innerHTML = `
    <div class="confirm-card">
      <div class="confirm-title">${escapeHtml(title)}</div>
      <div class="confirm-msg">${escapeHtml(message)}</div>
      <div class="confirm-actions">
        <button class="btn btn-ghost btn-sm" id="confirm-cancel-btn">Cancelar</button>
        <button class="btn ${confirmClass} btn-sm" id="confirm-ok-btn">${escapeHtml(confirmLabel)}</button>
      </div>
    </div>
  `;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("show"));
    const close = () => {
      overlay.classList.remove("show");
      setTimeout(() => overlay.remove(), 150);
      document.removeEventListener("keydown", onKeydown);
    };
    const dismiss = () => {
      close();
      if (onCancel) onCancel();
    };
    const onKeydown = e => {
      if (e.key === "Escape") dismiss();
    };
    document.addEventListener("keydown", onKeydown);
    overlay.addEventListener("click", e => {
      if (e.target === overlay) dismiss();
    });
    overlay.querySelector("#confirm-cancel-btn").addEventListener("click", dismiss);
    overlay.querySelector("#confirm-ok-btn").addEventListener("click", () => {
      close();
      onConfirm();
    });
  }

  function snapshotForUndo() {
    undoStack.push(JSON.stringify(state));
    if (undoStack.length > 25) undoStack.shift();
  }

  function undo() {
    if (undoStack.length === 0) {
      showToast("Nada para desfazer");
      return;
    }
    const snap = undoStack.pop();
    state = JSON.parse(snap);
    persist();
    renderTabs();
    if (window.__onUndo) window.__onUndo();
    showToast("Ação desfeita");
  }

  document.addEventListener("keydown", e => {
    const key = (e.key || "").toLowerCase();
    if ((e.ctrlKey || e.metaKey) && key === "z" && !e.shiftKey) {
      const tag = ((document.activeElement && document.activeElement.tagName) || "").toLowerCase();
      const isEditable = tag === "input" || tag === "select" || tag === "textarea";
      if (!isEditable) {
        e.preventDefault();
        undo();
      }
      return;
    }
    if (e.key === "Escape") {
      handleEscapeKey();
      return;
    }
    if (e.key === "Enter") {
      if (!e.defaultPrevented) handleEnterKey(e);
    }
  });

  function handleEscapeKey() {
    if (closeTopLayer()) return;
    if (entradasCalendarOpen) {
      entradasCalendarOpen = false;
      if (currentTab === "entradas" && document.getElementById("entradas-date-btn")) renderEntradas();
    }
    if (analisesCalendarOpen) {
      analisesCalendarOpen = false;
      if (currentTab === "analises" && document.getElementById("analises-date-btn")) renderAnalises();
    }
    if (rowDatePicker) {
      const scope = rowDatePicker.scope;
      rowDatePicker = null;
      if (scope === "entradas" && currentTab === "entradas" && document.getElementById("bets-tbody")) renderEntradas();
      if (scope === "analises" && currentTab === "analises" && document.getElementById("an-tbody")) renderAnalises();
    }
    const navEl = document.getElementById("tabs");
    if (navEl && navEl.classList.contains("tabs-open")) navEl.classList.remove("tabs-open");
    const active = document.activeElement;
    if (active && (active.tagName === "INPUT" || active.tagName === "SELECT" || active.tagName === "TEXTAREA")) {
      active.blur();
    }
  }

  function handleEnterKey(e) {
    const active = document.activeElement;
    if (!active) return;
    const tag = active.tagName;
    if (tag !== "INPUT" && tag !== "SELECT") return;
    e.preventDefault();
    active.blur();
  }

  function fmtBRL(n) {
    if (n === null || n === undefined || isNaN(n)) n = 0;
    return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function fmtBRLCalMobile(n) {
    if (n === null || n === undefined || isNaN(n)) n = 0;
    return Math.round(n).toLocaleString("pt-BR");
  }

  function isMobileViewport() {
    return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(max-width:640px)").matches;
  }

  function isNarrowScreen() {
    return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(max-width:700px)").matches;
  }

  function parseBRL(str) {
    if (str === undefined || str === null) return 0;
    let s = String(str)
      .trim()
      .replace(/R\$\s?/gi, "")
      .replace(/[^\d,.-]/g, "");
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    const n = Number(s);
    return isNaN(n) ? 0 : n;
  }

  function fmtPct(n) {
    if (n === null || n === undefined || isNaN(n)) n = 0;
    return (n * 100).toFixed(1) + "%";
  }

  function fmtNum(n, d) {
    if (n === null || n === undefined || isNaN(n)) n = 0;
    return n.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function fmtOdd(n) {
    if (n === null || n === undefined || isNaN(n)) n = 0;
    return Number(n).toFixed(2);
  }

  function isOpenBet(b) {
    return !!b && (b.retorno === "" || b.retorno === null) && Number(b.stake) > 0;
  }

  function betCalc(b) {
    const stake = Number(b.stake) || 0;
    const open = isOpenBet(b);
    const retornoTotal = open ? 0 : Number(b.retorno) || 0;
    const profit = stake > 0 && !open ? retornoTotal - stake : 0;
    const autoOdd = stake > 0 && !open && profit > 0;
    let odd = null;
    if (autoOdd) odd = retornoTotal / stake;
    else if (b.oddManual !== undefined && b.oddManual !== null && b.oddManual !== "") odd = Number(b.oddManual);
    const profitUnits = stake > 0 && state.stakeUnit > 0 ? profit / state.stakeUnit : 0;
    return { odd, autoOdd, profit, profitUnits, open };
  }

  function movNet(beforeIso) {
    return (state.movs || [])
      .filter(m => !beforeIso || (m.date || "") < beforeIso)
      .reduce((s, m) => s + (m.tipo === "saq" ? -1 : 1) * (Number(m.valor) || 0), 0);
  }

  function computeStats() {
    let profitTotal = 0,
      unitsTotal = 0,
      oddSum = 0,
      oddCount = 0,
      apostado = 0,
      wins = 0,
      losses = 0,
      pushes = 0,
      emJogo = 0,
      nOpen = 0;
    state.bets.forEach(b => {
      const c = betCalc(b);
      if (c.open) {
        emJogo += Number(b.stake) || 0;
        nOpen++;
        return;
      }
      profitTotal += c.profit;
      unitsTotal += c.profitUnits;
      apostado += Number(b.stake) || 0;
      if (c.odd !== null) {
        oddSum += c.odd;
        oddCount++;
      }
      if (Number(b.stake) > 0) {
        if (c.profit > 0) wins++;
        else if (c.profit < 0) losses++;
        else pushes++;
      }
    });
    const mov = movNet();
    // Sem investimento inicial e sem depósitos, não há investimento atual
    const atual = state.bankrollInicial > 0 || mov ? state.bankrollInicial + profitTotal + mov : 0;
    const roi = apostado > 0 ? profitTotal / apostado : 0;
    const taxaAcerto = wins + losses > 0 ? wins / (wins + losses) : 0;
    return {
      inicio: state.bankrollInicial,
      atual,
      oddMedia: oddCount ? oddSum / oddCount : 0,
      stake: state.stakeUnit,
      lucroUnidades: unitsTotal,
      lucroReais: profitTotal,
      apostado,
      roi,
      taxaAcerto,
      wins,
      losses,
      pushes,
      emJogo,
      nOpen,
      mov
    };
  }

  function dailyProfit(iso) {
    return state.bets.filter(b => b.date === iso).reduce((s, b) => s + betCalc(b).profit, 0);
  }

  function bankrollBeforeDate(iso) {
    const profitAntes = state.bets.filter(b => b.date < iso).reduce((s, b) => s + betCalc(b).profit, 0);
    const mv = movNet(iso);
    return state.bankrollInicial > 0 || mv ? state.bankrollInicial + profitAntes + mv : 0;
  }

  function monthStats(y, m) {
    const prefix = `${y}-${pad2(m + 1)}-`;
    let profit = 0,
      count = 0;
    state.bets.forEach(b => {
      if (b.date && b.date.startsWith(prefix)) {
        profit += betCalc(b).profit;
        count++;
      }
    });
    const banca = bankrollBeforeDate(isoDate(y, m, 1));
    const pct = banca > 0 ? profit / banca : 0;
    return { profit, pct, count };
  }

  function monthlyPerformance() {
    const map = {};
    state.bets.forEach(b => {
      if (!b.date) return;
      const key = b.date.slice(0, 7);
      map[key] = (map[key] || 0) + betCalc(b).profit;
    });
    const keys = Object.keys(map).sort();
    return keys.map(key => {
      const [y, m] = key.split("-").map(Number);
      return { key, label: `${MONTHS[m - 1].slice(0, 3)}./${String(y).slice(2)}`, profit: map[key] };
    });
  }

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function teamInPick(pickText) {
    if (!pickText) return null;
    const text = pickText.toLowerCase();
    const sorted = [...state.clubs].sort((a, b) => b.length - a.length);
    for (const c of sorted) {
      const re = new RegExp(`(^|[^a-zà-ÿ0-9])${escapeRegex(c.toLowerCase())}([^a-zà-ÿ0-9]|$)`, "i");
      if (re.test(text)) return c;
    }
    return null;
  }

  function pickTeam(b) {
    if (!b || !b.pick) return null;
    if (b.pick.includes("Mandante")) return b.home || null;
    if (b.pick.includes("Visitante")) return b.away || null;
    return null;
  }

  function teamRanking(scope) {
    const map = {};
    const y = calMonth.getFullYear(),
      m = calMonth.getMonth();
    const prefix = `${y}-${pad2(m + 1)}-`;
    state.bets.forEach(b => {
      if (scope === "month" && !(b.date && b.date.startsWith(prefix))) return;
      const team = pickTeam(b);
      if (!team) return;
      map[team] = (map[team] || 0) + betCalc(b).profit;
    });
    const arr = Object.entries(map).map(([team, profit]) => ({ team, profit }));
    const sortedDesc = [...arr].sort((a, b) => b.profit - a.profit);
    const top10 = sortedDesc.filter(x => x.profit > 0).slice(0, 10);
    const bottom10 = sortedDesc
      .filter(x => x.profit < 0)
      .slice(-10)
      .reverse();
    return { top10, bottom10 };
  }

  function resolveRegistered(list, value) {
    const v = (value || "").trim();
    if (v === "") return "";
    const match = list.find(x => x.toLowerCase() === v.toLowerCase());
    return match || null;
  }

  function validateTeamFields(data) {
    if (data.champ) {
      const matched = resolveRegistered(state.championships, data.champ);
      if (matched === null)
        return { ok: false, field: "champ", msg: `O campeonato "${data.champ}" não está cadastrado` };
      data.champ = matched;
    }
    if (data.home) {
      const matched = resolveRegistered(state.clubs, data.home);
      if (matched === null) return { ok: false, field: "home", msg: `O clube "${data.home}" não está cadastrado` };
      data.home = matched;
    }
    if (data.away) {
      const matched = resolveRegistered(state.clubs, data.away);
      if (matched === null) return { ok: false, field: "away", msg: `O clube "${data.away}" não está cadastrado` };
      data.away = matched;
    }
    return { ok: true };
  }

  function pad2(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  function isoDate(y, m, d) {
    return `${y}-${pad2(m + 1)}-${pad2(d)}`;
  }

  function todayIso() {
    const t = new Date();
    return isoDate(t.getFullYear(), t.getMonth(), t.getDate());
  }

  function buildCalendarCells(year, month) {
    const firstDow = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d, iso: isoDate(year, month, d) });
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }

  function renderMiniCalendarHtml(idPrefix, viewY, viewM, selectedIso) {
    const cells = buildCalendarCells(viewY, viewM);
    const todayStr = todayIso();
    let dowRow = DOW.map(d => `<div class="mini-cal-dow">${d}</div>`).join("");
    let dayCells = cells
      .map(c => {
        if (!c) return `<div class="mini-cal-day mini-cal-day-muted">.</div>`;
        const isSel = c.iso === selectedIso;
        const isToday = c.iso === todayStr;
        return `<button type="button" class="mini-cal-day ${isSel ? "mini-cal-day-selected" : ""} ${isToday ? "mini-cal-day-today" : ""}" data-iso="${c.iso}">${c.day}</button>`;
      })
      .join("");
    return `
    <div class="mini-cal-popover" id="${idPrefix}-popover">
      <div class="mini-cal-header">
        <button type="button" class="mini-cal-nav" id="${idPrefix}-prev" title="Mês anterior" aria-label="Mês anterior"><svg class="ui-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg></button>
        <span class="mini-cal-label">${MONTHS[viewM]} de ${viewY}</span>
        <button type="button" class="mini-cal-nav" id="${idPrefix}-next" title="Próximo mês" aria-label="Próximo mês"><svg class="ui-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></button>
      </div>
      <div class="mini-cal-grid">${dowRow}${dayCells}</div>
      <div class="mini-cal-footer"><button type="button" class="mini-cal-today-link" id="${idPrefix}-today">Hoje</button></div>
    </div>
  `;
  }

  function fmtDateShort(iso) {
    if (!iso) return "--/--";
    const parts = iso.split("-");
    if (parts.length < 3) return "--/--";
    return `${parts[2]}/${parts[1]}`;
  }

  function renderDateCellHtml(scope, idHint, fieldName, dateValue, inputId) {
    const isOpen = !!(rowDatePicker && rowDatePicker.scope === scope && rowDatePicker.id === idHint);
    const idPrefix = `${scope}-rc-${idHint}`;
    const fullDate = dateValue ? dateValue.split("-").reverse().join("/") : "";
    return `
    <div class="date-cell-wrap">
      <input type="hidden" ${inputId ? `id="${inputId}"` : ""} data-field="${fieldName}" value="${dateValue || ""}">
      <button type="button" class="date-cell-btn" data-date-scope="${scope}" data-date-id="${idHint}" title="${fullDate || "Escolher data"}" aria-label="Data: ${fullDate || "não definida"}">${fmtDateShort(dateValue)}</button>
      ${isOpen ? renderMiniCalendarHtml(idPrefix, rowDatePicker.viewY, rowDatePicker.viewM, dateValue) : ""}
    </div>
  `;
  }

  function pickRowDate(scope, iso, idHint) {
    rowDatePicker = null;
    let hidden = null;
    if (scope === "entradas") {
      hidden =
        idHint === "new"
          ? document.getElementById("new-date")
          : document.querySelector(`#bets-tbody tr[data-id="${CSS.escape(idHint)}"] input[data-field="date"]`);
    } else {
      hidden =
        idHint === "new"
          ? document.getElementById("an-data")
          : document.querySelector(`#an-tbody tr[data-id="${CSS.escape(idHint)}"] input[data-field="date"]`);
    }
    if (hidden) {
      hidden.value = iso;
      hidden.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (scope === "entradas") renderEntradas();
    else renderAnalises();
  }

  function wireRowDatePickers(scope, rerenderFn) {
    const tableEl = document.getElementById(scope === "entradas" ? "entradas-table" : "analises-table");
    const wrapEl = tableEl ? tableEl.closest(".table-wrap") : null;
    if (wrapEl) wrapEl.classList.toggle("rowcal-open", !!(rowDatePicker && rowDatePicker.scope === scope));
    document.querySelectorAll(`.date-cell-btn[data-date-scope="${scope}"]`).forEach(btn => {
      btn.addEventListener("click", e => {
        e.stopPropagation();
        const idHint = btn.dataset.dateId;
        if (rowDatePicker && rowDatePicker.scope === scope && rowDatePicker.id === idHint) {
          rowDatePicker = null;
        } else {
          const wrap = btn.closest(".date-cell-wrap");
          const hidden = wrap ? wrap.querySelector('input[type="hidden"]') : null;
          const base = (hidden && hidden.value) || todayIso();
          const [y, m] = base.split("-").map(Number);
          rowDatePicker = { scope, id: idHint, viewY: y, viewM: m - 1 };
        }
        rerenderFn();
      });
    });
    if (!(rowDatePicker && rowDatePicker.scope === scope)) return;
    const idPrefix = `${scope}-rc-${rowDatePicker.id}`;
    const popover = document.getElementById(`${idPrefix}-popover`);
    if (!popover) return;
    popover.addEventListener("click", e => e.stopPropagation());
    const prevBtn = document.getElementById(`${idPrefix}-prev`);
    const nextBtn = document.getElementById(`${idPrefix}-next`);
    const todayBtn = document.getElementById(`${idPrefix}-today`);
    if (prevBtn)
      prevBtn.addEventListener("click", () => {
        rowDatePicker.viewM--;
        if (rowDatePicker.viewM < 0) {
          rowDatePicker.viewM = 11;
          rowDatePicker.viewY--;
        }
        rerenderFn();
      });
    if (nextBtn)
      nextBtn.addEventListener("click", () => {
        rowDatePicker.viewM++;
        if (rowDatePicker.viewM > 11) {
          rowDatePicker.viewM = 0;
          rowDatePicker.viewY++;
        }
        rerenderFn();
      });
    if (todayBtn) todayBtn.addEventListener("click", () => pickRowDate(scope, todayIso(), rowDatePicker.id));
    document.querySelectorAll(`#${idPrefix}-popover .mini-cal-day[data-iso]`).forEach(dayBtn => {
      dayBtn.addEventListener("click", () => pickRowDate(scope, dayBtn.dataset.iso, rowDatePicker.id));
    });
  }

  function optionsHtml(options, selected) {
    const blank = `<option value="" ${!selected ? "selected" : ""}>Selecione</option>`;
    return blank + options.map(o => `<option ${o === selected ? "selected" : ""}>${o}</option>`).join("");
  }

  function placarOptionsHtml(selected) {
    const sel = selected || PLACAR_OPTIONS[0];
    return PLACAR_OPTIONS.map(o => `<option value="${o}" ${o === sel ? "selected" : ""}>${o}</option>`).join("");
  }

  function superioridadeLabel(optionValue, home, away) {
    const h = (home || "").trim() || "Mandante";
    const a = (away || "").trim() || "Visitante";
    return optionValue.replace(/Mandante/g, h).replace(/Visitante/g, a);
  }

  function superioridadeOptionsHtml(selected, home, away) {
    const blank = `<option value="" ${!selected ? "selected" : ""}>Selecione</option>`;
    return (
      blank +
      SUPERIORIDADE_OPTIONS.map(o => {
        const label = superioridadeLabel(o, home, away);
        return `<option value="${escapeHtml(o)}" ${o === selected ? "selected" : ""}>${escapeHtml(label)}</option>`;
      }).join("")
    );
  }

  function refreshSupSelect(selectEl, home, away) {
    if (!selectEl) return;
    const current = selectEl.value;
    selectEl.innerHTML = superioridadeOptionsHtml(current, home, away);
    selectEl.title = current ? superioridadeLabel(current, home, away) : "";
  }

  function apostaLabel(optionValue, home, away) {
    const h = (home || "").trim() || "Mandante";
    const a = (away || "").trim() || "Visitante";
    return optionValue.replace(/Mandante/g, h).replace(/Visitante/g, a);
  }

  function apostaOptionsHtml(selected, home, away) {
    const blank = `<option value="" ${!selected ? "selected" : ""}>Selecione</option>`;
    const divisor = `<option disabled>──────────</option>`;
    return (
      blank +
      APOSTA_OPTIONS.map((o, i) => {
        const label = apostaLabel(o, home, away);
        const opt = `<option value="${escapeHtml(o)}" ${o === selected ? "selected" : ""}>${escapeHtml(label)}</option>`;
        return i === 6 ? divisor + opt : opt;
      }).join("")
    );
  }

  function refreshApostaSelect(selectEl, home, away) {
    if (!selectEl) return;
    const current = selectEl.value;
    selectEl.innerHTML = apostaOptionsHtml(current, home, away);
    selectEl.title = current ? apostaLabel(current, home, away) : "";
  }

  function dateDescCompare(a, b) {
    const da = a.date || "";
    const db = b.date || "";
    if (da === db) return 0;
    return da > db ? -1 : 1;
  }

  function dateTimeDescCompare(a, b) {
    const ka = (a.date || "") + "T" + (a.hora || "00:00");
    const kb = (b.date || "") + "T" + (b.hora || "00:00");
    if (ka === kb) return 0;
    return ka > kb ? -1 : 1;
  }

  function sortByDateDescInPlace(arr, useHora) {
    arr.sort(useHora ? dateTimeDescCompare : dateDescCompare);
    return arr;
  }

  function sortRowsByDate(list, filterActive, useHora) {
    const sorted = [...list].sort(useHora ? dateTimeDescCompare : dateDescCompare);
    return filterActive ? sorted.reverse() : sorted;
  }

  function dateDescHourAscCompare(a, b) {
    const da = a.date || "",
      db = b.date || "";
    if (da !== db) return da > db ? -1 : 1;
    const ha = a.hora || "00:00",
      hb = b.hora || "00:00";
    if (ha === hb) return 0;
    return ha < hb ? -1 : 1;
  }

  const BUSCA_SIN = "copadomundo:worldcup,mundial:worldcup,mundialdeclubes:clubworldcup,ligadoscampeoes:championsleague,champions:championsleague,ligaeuropa:europaleague,ligadaeuropa:europaleague,ligaconferencia:conferenceleague,conferencia:conference,eurocopa:euro,eurocopa:europeanchampionship,ligadasnacoes:nationsleague,supercopa:supercup,supercopa:supercopa,copadorei:copadelrey,copadaliga:leaguecup,copadainglaterra:facup,copadeportugal:tacadeportugal,copadaitalia:coppaitalia,copadafranca:coupedefrance,copadaalemanha:dfbpokal,eliminatorias:qualifying,eliminatorias:qualifiers,repescagem:womensworldcupqualification,repescagemfeminina:womensworldcupqualification,repescagemcopadomundofeminina:womensworldcupqualification,repescagemdacopadomundofeminina:womensworldcupqualification,repescagemdacopafeminina:womensworldcupqualification,repescagemmundialfeminino:womensworldcupqualification,qualificacao:qualification,amistoso:friendly,amistosos:friendlies,feminino:women,feminina:women,sub17:u17,sub20:u20,sub23:u23,munique:munich,munique:munchen,milao:milan,napoles:napoli,turim:torino,turim:turin,florenca:fiorentina,genova:genoa,veneza:venezia,lisboa:lisbon,londres:london,sevilha:sevilla,madri:madrid,colonia:koln,colonia:cologne,hamburgo:hamburg,marselha:marseille,lion:lyon,atenas:athens,istambul:istanbul,moscou:moscow,praga:prague,praga:praha,viena:wien,viena:vienna,bruxelas:brussels,bruxelas:bruxelles,amsterda:amsterdam,copenhague:kobenhavn,copenhague:copenhagen,estocolmo:stockholm,varsovia:warszawa,varsovia:warsaw,belgrado:beograd,edimburgo:edinburgh,salonica:thessaloniki,pireu:piraeus,basileia:basel,genebra:geneve,zurique:zurich,bruges:brugge,antuerpia:antwerp,gotemburgo:goteborg,estrelavermelha:crvenazvezda,estrelavermelha:redstar,pequim:beijing,xangai:shanghai,toquio:tokyo,cidadedomexico:mexicocity,novayork:newyork,newyork:ny,interdemilao:inter";
  let BUSCA_PARES = null;
  const BUSCA_MEM = new Map();
  const buscaNorm = x => {
    const k = String(x || "");
    let v = BUSCA_MEM.get(k);
    if (v === undefined) {
      if (BUSCA_MEM.size > 20000) BUSCA_MEM.clear();
      v = k
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      BUSCA_MEM.set(k, v);
    }
    return v;
  };
  let BUSCA_Q = null,
    BUSCA_V = [];
  function buscaVariantes(q) {
    if (!BUSCA_PARES) {
      BUSCA_PARES = BUSCA_SIN.split(",").map(x => x.split(":"));
      const grp = {};
      BANDEIRA_TXT.split(",").forEach(x => {
        const [n, c] = x.split(":");
        (grp[c] = grp[c] || []).push(buscaNorm(n));
      });
      Object.values(grp).forEach(l => l.forEach(a => l.forEach(b => a !== b && BUSCA_PARES.push([a, b]))));
    }
    const v = new Set([q]);
    BUSCA_PARES.forEach(([a, b]) => {
      [[a, b], [b, a]].forEach(([x, y]) => {
        if (q.includes(x)) v.add(q.replace(x, y));
        else if (q.length >= 3 && x.startsWith(q)) v.add(y);
      });
    });
    return [...v];
  }
  function buscaBate(texto, q) {
    const nq = buscaNorm(q);
    if (!nq) return true;
    const t = buscaNorm(texto);
    if (BUSCA_Q !== nq) {
      BUSCA_V = buscaVariantes(nq);
      BUSCA_Q = nq;
    }
    return BUSCA_V.some(x => t.includes(x));
  }

  function applyTeamSearch(list, term, mandante, visitante) {
    const q = (term || "").trim().toLowerCase();
    if (!q) return list;
    return list.filter(item => {
      const home = (item.home || "").toLowerCase();
      const away = (item.away || "").toLowerCase();
      if (mandante && !visitante) return buscaBate(home, q);
      if (visitante && !mandante) return buscaBate(away, q);
      return buscaBate(home, q) || buscaBate(away, q);
    });
  }

  function attachRestrictedTeamInput(inputEl, getList, label) {
    if (!inputEl || inputEl.dataset.restrictedBound) return;
    inputEl.dataset.restrictedBound = "1";
    inputEl.addEventListener("keydown", e => {
      if (e.key === "Enter") inputEl.blur();
    });
    inputEl.addEventListener("blur", () => {
      const raw = inputEl.value.trim();
      if (raw === "") {
        inputEl.value = "";
        return;
      }
      const list = getList();
      const matched = resolveRegistered(list, raw);
      if (matched === null) {
        offerRegisterUnlisted(raw, list, label, (confirmed, normalized) => {
          if (confirmed) {
            inputEl.value = normalized;
            inputEl.title = normalized;
            inputEl.dispatchEvent(new Event("input", { bubbles: true }));
          } else {
            inputEl.value = "";
            inputEl.focus();
          }
        });
      } else {
        inputEl.value = matched;
      }
    });
  }

  function ensureListed(list, value) {
    if (!value) return true;
    const v = value.trim();
    if (!v) return true;
    const exists = list.some(x => x.toLowerCase() === v.toLowerCase());
    if (exists) return false;
    list.push(v);
    list.sort((a, b) => a.localeCompare(b, "pt-BR"));
    return true;
  }

  function offerRegisterUnlisted(rawValue, list, kind, onDecision) {
    const label = kind === "campeonato" ? "campeonato" : "clube";
    const artigo = kind === "campeonato" ? "o campeonato" : "o clube";
    showConfirmModal({
      title: `Cadastrar novo ${label}?`,
      message: `"${rawValue}" ainda não está cadastrado. Deseja cadastrar ${artigo} agora?`,
      confirmLabel: "Cadastrar",
      confirmClass: "btn-primary",
      onConfirm: () => {
        ensureListed(list, rawValue);
        const normalized = rawValue.trim();
        showToast(`"${normalized}" cadastrado`);
        onDecision(true, normalized);
      },
      onCancel: () => onDecision(false, null)
    });
  }

  const ICN = {
    campo: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M12 5v14M2.5 9.5h3v5h-3M21.5 9.5h-3v5h3"/><circle cx="12" cy="12" r="2.4"/>',
    hist: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7.5V12l3.2 2"/>',
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"/>',
    swap: '<path d="M7 4v16"/><path d="m3 8 4-4 4 4"/><path d="M17 20V4"/><path d="m21 16-4 4-4-4"/>',
    bola: '<circle cx="12" cy="12" r="9.6" stroke-width="1.7"/><path d="M10.28 18.45L13.17 21.35M10.35 14.73L12.41 9.27M7.75 15.35L4.47 10.82M12.02 16.91L17.68 15.77M8.25 17.6L4.72 17.99M10.6 2.68L12.79 5.64M10.86 7.08L5.39 8.24M15.11 8.68L18.63 13.15M14.87 6.37L19.1 5.8" stroke-width="1.1"/><path d="M7.16 14.54L7.29 17.83L10.95 19.19L12.99 16.71L10.7 13.8zM12.25 4.81L9.89 7.29L12.06 10.2L15.72 9.46L15.84 6.17zM2.33 12.07L5.06 11.63L6.36 8.03L5.18 6.23L4.74 5.61zM21.67 11.73L18.01 12.37L16.71 15.97L18.26 17.77L19.28 18.37z" fill="currentColor" stroke-width=".3"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    sliders: '<path d="M14 17H5"/><path d="M19 7h-9"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    send: '<path d="M22 2 11 13"/><path d="M22 2 15 22 11 13 2 9z"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    trash:
      '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    wallet:
      '<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><circle cx="16" cy="14" r="1.5"/>',
    trophy:
      '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    in: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5M15 12H3"/>',
    expand:
      '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    cam: '<path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z"/><circle cx="12" cy="13" r="3.2"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    chart: '<path d="M4 20h16"/><rect x="5" y="11" width="3.4" height="6" rx="1"/><rect x="10.3" y="6" width="3.4" height="11" rx="1"/><rect x="15.6" y="13" width="3.4" height="4" rx="1"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    inst: '<rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="M8 21h8M12 7.5v6M9.5 11l2.5 2.5 2.5-2.5"/>',
    msg: '<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.7A8.4 8.4 0 1 1 21 11.5z"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M9.5 4v16"/>',
    tv: '<rect x="2.5" y="6.5" width="19" height="13" rx="3"/><path d="m8 2.5 4 4 4-4"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    share: '<path d="M12 3v12M8 7l4-4 4 4"/><path d="M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/>',
    eyeoff: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>'
  };

  function icon(n, s) {
    s = s || 22;
    return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICN[n]}</svg>`;
  }

  function byId(id) {
    return document.getElementById(id);
  }

  const MV = (() => {
    const OUT = "cubic-bezier(.22,1,.36,1)",
      IO = "ease-in-out",
      POP = "cubic-bezier(.34,1.36,.64,1)",
      calm = matchMedia("(prefers-reduced-motion: reduce)"),
      live = new WeakMap(),
      ready = () => !calm.matches && !document.hidden && !!Element.prototype.animate,
      all = (host, sel) => (host && sel ? [...host.querySelectorAll(sel)].filter(e => !e.closest(".mv-g")) : []);
    const an = (el, frames, ms, ease = OUT, o) => {
      if (!el || !ready()) return null;
      const a = el.animate(frames, { duration: ms, easing: ease, fill: "backwards", ...o });
      (live.get(el) || live.set(el, new Set()).get(el)).add(a);
      a.onfinish = a.oncancel = () => live.get(el)?.delete(a);
      return a;
    };
    const stop = el => [...(live.get(el) || [])].forEach(a => a.cancel());
    const snap = el => {
      const r = el.getBoundingClientRect();
      if (r.top > innerHeight + 300 || r.bottom < -300)
        return { el, x: r.left, y: r.top, w: r.width, h: r.height, html: "", txt: el.textContent, o: 1 };
      const c = getComputedStyle(el);
      return {
        el,
        x: r.left,
        y: r.top,
        w: r.width,
        h: r.height,
        html: el.innerHTML,
        txt: el.textContent,
        font: c.font,
        color: c.color,
        o: live.get(el)?.size ? +c.opacity : 1
      };
    };
    const ghost = (host, s, frames, ms, ease = IO) => {
      if (!host || !ready() || !s.w) return;
      const g = s.el.cloneNode(false);
      g.innerHTML = s.html;
      g.removeAttribute("id");
      g.querySelectorAll("[id]").forEach(e => e.removeAttribute("id"));
      g.classList.add("mv-g");
      g.setAttribute("aria-hidden", "true");
      g.inert = true;
      Object.assign(g.style, {
        position: "absolute",
        inset: "0 auto auto 0",
        width: s.w + "px",
        height: s.h + "px",
        minWidth: 0,
        margin: 0,
        font: s.font,
        color: s.color,
        pointerEvents: "none",
        zIndex: 4,
        translate: "none",
        animation: "none",
        transition: "none",
        ...s.css
      });
      host.appendChild(g);
      const r = g.getBoundingClientRect();
      if (!s.fill) {
        g.style.left = s.x - r.left + "px";
        g.style.top = s.y - r.top + "px";
      }
      const a = g.animate(frames, { duration: ms, easing: ease, fill: "both" });
      a.onfinish = a.oncancel = () => g.remove();
    };
    const num = t => parseFloat(t.replace(/[^\d,-]/g, "").replace(",", ".")) || 0;
    const digits = (el, from, ms, up) => {
      const to = el.textContent;
      if (from === to || el.childElementCount || !ready() || !el.getClientRects().length) return;
      const y = (up ?? num(to) >= num(from)) ? 0.55 : -0.55,
        df = from.length - to.length;
      let k = 0,
        end = null,
        pre = 0;
      while (pre < to.length && to[pre] === from[pre] && !/\d/.test(to[pre])) pre++;
      el.textContent = "";
      const id = (el._mv = {});
      [...to].forEach((ch, i) => {
        const o = document.createElement("span"),
          n = document.createElement("span"),
          old = i < pre ? ch : i + df >= pre ? from[i + df] : undefined;
        o.className = "mv-d";
        n.textContent = ch;
        o.appendChild(n);
        el.appendChild(o);
        if (old === ch) return;
        const d = Math.min(k++, 5) * ms * 0.06;
        end = n.animate(
          [
            { opacity: 0, transform: `translateY(${y}em) scale(.85)` },
            { opacity: 1, transform: "none" }
          ],
          { duration: ms * 0.8, delay: d, easing: POP, fill: "backwards" }
        );
        if (old === undefined) return;
        o.dataset.g = old;
        o.animate(
          [
            { opacity: 1, transform: "none" },
            { opacity: 0, transform: `translateY(${-y}em) scale(.85)` }
          ],
          { duration: ms * 0.5, delay: d, easing: IO, fill: "both", pseudoElement: "::after" }
        );
      });
      const done = () => {
        if (el._mv === id && el.textContent === to) el.textContent = to;
      };
      end ? (end.onfinish = done) : done();
    };
    const swap = (host, s, el, ms, dx = 0) => {
      const y = dx ? 0 : 5;
      ghost(
        host,
        s,
        [
          { opacity: s.o, transform: "none", filter: "blur(0)" },
          { opacity: 0, transform: `translate(${-dx}px,${-y}px)`, filter: "blur(2px)" }
        ],
        ms
      );
      an(
        el,
        [
          { opacity: 0, transform: `translate(${dx}px,${y}px)`, filter: "blur(2px)" },
          { opacity: 1, transform: "none", filter: "blur(0)" }
        ],
        ms,
        IO,
        { delay: ms * 0.4 }
      );
    };
    const pop = (host, s, el, ms) => {
      if (s)
        ghost(
          host,
          s,
          [
            { opacity: s.o, scale: 1, filter: "blur(0)" },
            { opacity: 0, scale: 0.5, filter: "blur(2px)" }
          ],
          ms * 0.7
        );
      an(
        el,
        [
          { opacity: 0, scale: 0.5, filter: "blur(2px)" },
          { opacity: 1, scale: 1, filter: "blur(0)" }
        ],
        ms,
        IO,
        { delay: s ? ms * 0.2 : 0 }
      );
    };
    const trace = (el, ms, delay = 60) =>
      all(el, "path,polyline").forEach(p => {
        if (!ready() || !p.getTotalLength) return;
        const L = Math.ceil(p.getTotalLength()) + 1;
        p.style.strokeDasharray = L;
        const a = an(p, [{ strokeDashoffset: L }, { strokeDashoffset: 0 }], ms, OUT, { delay });
        a.onfinish = () => (p.style.strokeDasharray = "");
      });
    const glide = (from, el, ms = 250, ease = OUT) => {
      if (!from || !el) return;
      const r = el.getBoundingClientRect(),
        x = from.x - r.left,
        y = from.y - r.top;
      if (Math.abs(x) + Math.abs(y) + Math.abs(from.w - r.width) < 1) return;
      stop(el);
      an(
        el,
        [
          { translate: `${x}px ${y}px`, width: from.w + "px", height: from.h + "px" },
          { translate: "0px 0px", width: r.width + "px", height: r.height + "px" }
        ],
        ms,
        ease
      );
    };
    const lens = (from, to, ms = 250) => {
      const old = from && from.querySelector(":scope > .mv-l");
      if (!to || from === to) return;
      const s = old && snap(old),
        i = old || document.createElement("mv-l");
      i.className = "mv-l";
      i.setAttribute("aria-hidden", "true");
      to.prepend(i);
      if (s) glide(s, i, ms);
    };
    const size = (el, h0, ms) => {
      const h1 = el.offsetHeight;
      if (Math.abs(h0 - h1) < 2 || !ready()) return;
      const ov = el.style.overflow;
      el.style.overflow = "hidden";
      const a = an(el, [{ height: h0 + "px" }, { height: h1 + "px" }], ms);
      a.onfinish = a.oncancel = () => (el.style.overflow = ov);
    };
    const keyed = (host, sel, id, n) => {
      const m = new Map(),
        seen = {};
      all(host, sel)
        .slice(0, n)
        .forEach((el, i) => {
          const b = id ? id(el, i) : i,
            c = (seen[b] = (seen[b] || 0) + 1);
          m.set(c > 1 ? b + "#" + c : b, el);
        });
      return m;
    };
    const near = s => s.y < innerHeight + 200 && s.y + s.h > -200 && s.w > 0;
    const run = (host, o, change) => {
      if (!host || !ready() || !host.getClientRects().length) return change();
      const {
          ms = 250,
          step = 0,
          tms = 150,
          nms = ms,
          ims = 200,
          id,
          tid,
          up,
          first,
          dx = 0,
          enter = "translateY(8px)",
          leave = "scale(.97)",
          ease = OUT
        } = o,
        lim = o.max || 400,
        take = (sel, key) => {
          const m = keyed(host, sel, key, lim);
          m.forEach((el, k) => m.set(k, snap(el)));
          return m;
        },
        paint = el => {
          const c = getComputedStyle(el);
          return {
            backgroundColor: c.backgroundColor,
            color: c.color,
            borderColor: c.borderColor,
            boxShadow: c.boxShadow
          };
        },
        both = fn => ({ k: fn(o.k, id), t: fn(o.t, tid), n: fn(o.n, tid), i: fn(o.i, tid), w: fn(o.w, tid) }),
        tints = () => {
          const m = keyed(host, o.c, o.cid || tid, lim);
          m.forEach((el, k) => m.set(k, [el, paint(el)]));
          return m;
        },
        A = both(take),
        C = tints(),
        h0 = o.h ? host.querySelector(o.h)?.offsetHeight : 0,
        r = change(),
        box = o.box ? document.querySelector(o.box) || host : host,
        B = both((sel, key) => keyed(host, sel, key, lim));
      A.k.forEach((s, k) => s.w || A.k.delete(k));
      B.k.forEach((el, k) => el.getClientRects().length || B.k.delete(k));
      tints().forEach(([el, to], k) => {
        const from = C.get(k)?.[1];
        if (from && Object.keys(to).some(p => from[p] !== to[p])) an(el, [from, to], o.cms || 200, IO);
      });
      B.k.forEach(el => A.k.size && stop(el));
      const now = new Map();
      B.k.forEach((el, k) => {
        const q = el.getBoundingClientRect();
        now.set(k, { y: q.top, x: q.left, w: q.width, h: q.height });
      });
      const kept = [...A.k.keys()].some(k => B.k.has(k)),
        wait = o.wait ?? (A.k.size ? (kept ? ms * 0.15 : 60) : 0);
      let e = 0,
        moved = 0;
      B.k.forEach((el, k) => {
        const a = A.k.get(k),
          b = now.get(k);
        if (!near(b) && !(a && near(a))) return;
        if (!a) {
          if (A.k.size || o.fresh)
            an(
              el,
              [
                { opacity: 0, transform: enter },
                { opacity: 1, transform: "none" }
              ],
              ms,
              OUT,
              { delay: wait + Math.min(e++, 12) * step }
            );
          return;
        }
        const x = a.x - b.x,
          d = a.y - b.y + (o.mid ? (a.h - b.h) / 2 : 0),
          y = first === k ? Math.max(-innerHeight * 0.7, Math.min(innerHeight * 0.7, d)) : d;
        if (Math.abs(x) + Math.abs(y) < 1) {
          if (a.o < 0.98) an(el, [{ opacity: a.o }, { opacity: 1 }], ms * 0.6);
          return;
        }
        if (o.mid && Math.abs(x) > b.w / 2) {
          ghost(box, a, [{ opacity: a.o }, { opacity: 0 }], 150);
          an(el, [{ opacity: 0 }, { opacity: 1 }], ms, OUT, { delay: wait });
          return;
        }
        const far = Math.abs(y) > innerHeight,
          top = first !== undefined && first === k;
        if (moved++ > (o.moves ?? 60)) return;
        if (top) el.style.zIndex = 5;
        const m = far
          ? an(el, [{ opacity: 0 }, { opacity: 1 }], ms)
          : an(
              el,
              [
                { translate: `${x}px ${y}px`, opacity: a.o },
                { translate: "0px 0px", opacity: 1 }
              ],
              ms,
              ease
            );
        if (top && m) m.onfinish = m.oncancel = () => (el.style.zIndex = "");
      });
      let gone = 0;
      A.k.forEach((s, k) => {
        if (B.k.has(k) || !near(s) || gone++ > (o.out ?? 20)) return;
        ghost(
          box,
          s,
          [
            { opacity: s.o, transform: "none" },
            { opacity: 0, transform: leave }
          ],
          kept ? Math.min(150, ms * 0.6) : 100
        );
      });
      B.t.forEach((el, k) => {
        const s = A.t.get(k);
        if (s && s.txt !== el.textContent && !(EH_MIN.test(s.txt) && EH_MIN.test(el.textContent))) swap(box, s, el, tms, dx);
      });
      B.i.forEach((el, k) => {
        const s = A.i.get(k);
        if (s && s.html !== el.innerHTML) pop(box, s, el, ims);
      });
      B.n.forEach((el, k) => {
        const s = A.n.get(k);
        if (!s || s.txt === el.textContent) return;
        /\d/.test(s.txt) && /\d/.test(el.textContent) ? digits(el, s.txt, nms, up) : swap(box, s, el, tms);
      });
      B.w.forEach((el, k) => {
        const s = A.w.get(k);
        if (s) an(el, [{ width: s.w + "px" }, { width: el.getBoundingClientRect().width + "px" }], o.wms || ms);
      });
      if (o.h && h0) size(host.querySelector(o.h), h0, ms);
      return r;
    };
    const slide = (host, sel, change, ms = 250, ring) => {
      const el = host && ready() ? host.querySelector(sel) : null,
        s = el && el.getClientRects().length ? el.getBoundingClientRect() : null,
        from = s && { x: s.left, y: s.top, w: s.width, h: s.height },
        r = change(),
        to = from && host.querySelector(sel);
      if (!to || !to.getClientRects().length) return r;
      const b = to.getBoundingClientRect();
      if (Math.abs(b.left - from.x) + Math.abs(b.top - from.y) < 2) return r;
      to.classList.add("mv-still");
      const c = getComputedStyle(to),
        p = to.parentElement,
        i = document.createElement("mv-l");
      i.className = "mv-l";
      i.setAttribute("aria-hidden", "true");
      if (!ring) i.style.background = c.background;
      const bw = parseFloat(c.borderTopWidth) || 0;
      i.style.boxShadow = c.boxShadow;
      if (bw) Object.assign(i.style, { border: c.border, inset: -bw + "px" });
      to.prepend(i);
      to.classList.add("mv-on", ...(ring ? ["mv-ring"] : []));
      p.classList.add("mv-iso");
      glide(from, i, ms);
      setTimeout(() => {
        i.remove();
        to.classList.remove("mv-on", "mv-ring");
        void to.offsetWidth;
        to.classList.remove("mv-still");
        if (!p.querySelector(".mv-on")) p.classList.remove("mv-iso");
      }, ms);
      return r;
    };
    const rows = (host, sel, id, change, ms, ease) => {
      if (!ready() || !host.getClientRects().length) return change();
      const zero = { height: "0px", minHeight: 0, paddingTop: 0, paddingBottom: 0 },
        list = () => all(host, sel).map(el => ({ el, k: id(el), h: el.offsetHeight })),
        A = list(),
        r = change(),
        B = list(),
        move = (el, from, to) => {
          const ov = el.style.overflow;
          el.style.overflow = "hidden";
          const a = an(el, [from, to], ms, ease, { fill: "both" });
          a.onfinish = a.oncancel = () => {
            a.onfinish = a.oncancel = null;
            a.cancel();
            el.style.overflow = ov;
            if (el.classList.contains("mv-g")) el.remove();
          };
        },
        size = (el, h) => {
          const c = getComputedStyle(el);
          return { height: h + "px", minHeight: 0, paddingTop: c.paddingTop, paddingBottom: c.paddingBottom };
        };
      B.forEach(b => {
        const a = A.find(q => q.k === b.k);
        if (a && Math.abs(a.h - b.h) < 1) return;
        const to = size(b.el, b.h);
        move(b.el, a ? { ...to, height: a.h + "px" } : zero, to);
        if (!a) an(b.el, [{ opacity: 0 }, { opacity: 1 }], ms * 0.6, IO, { delay: ms * 0.4 });
      });
      A.forEach((a, i) => {
        if (B.some(b => b.k === a.k)) return;
        const prev = B.find(b => b.k === A[i - 1]?.k);
        if (!prev) return;
        a.el.removeAttribute("id");
        a.el.querySelectorAll("[id]").forEach(e => e.removeAttribute("id"));
        a.el.classList.add("mv-g");
        a.el.inert = true;
        prev.el.after(a.el);
        move(a.el, size(a.el, a.h), zero);
        an(a.el, [{ opacity: 1 }, { opacity: 0 }], ms * 0.45, IO, { fill: "both" });
      });
      return r;
    };
    const fold = (el, open, ms = 250, x) => {
      if (!el || !ready() || !el.getClientRects().length) return Promise.resolve();
      const c = getComputedStyle(el),
        p = x
          ? ["width", "paddingLeft", "paddingRight", "marginLeft", "marginRight"]
          : ["height", "paddingTop", "paddingBottom", "marginTop", "marginBottom"],
        par = el.parentElement,
        gap = parseFloat(getComputedStyle(par)[x ? "columnGap" : "rowGap"]) || 0,
        full = { opacity: 1 },
        zero = { opacity: 0 };
      p.forEach(k => {
        full[k] = c[k];
        zero[k] = "0px";
      });
      full[p[0]] = (x ? el.offsetWidth : el.offsetHeight) + "px";
      if (gap && par.childElementCount > 1) zero[p[3]] = -gap + "px";
      Object.assign(full, { minHeight: 0, minWidth: 0 });
      Object.assign(zero, { minHeight: 0, minWidth: 0 });
      el.style.overflow = "hidden";
      el.style.boxSizing = "border-box";
      if (x) el.style.flexShrink = 0;
      const a = el.animate(open ? [zero, full] : [full, zero], {
        duration: ms,
        easing: OUT,
        fill: open ? "backwards" : "both"
      });
      return a.finished
        .catch(() => {})
        .then(() => {
          if (!open) return;
          el.style.overflow = "";
          el.style.boxSizing = "";
        });
    };
    const text = (el, to, ms = 150, dx = 0) => {
      if (!el || el.textContent === to) return;
      const s = ready() && el.getClientRects().length ? snap(el) : null;
      el.textContent = to;
      if (s) swap(el.parentElement, s, el, ms, dx);
    };
    const icon = (el, html, ms = 200) => {
      const old = el.firstElementChild,
        s = old && ready() && el.getClientRects().length ? snap(old) : null;
      el.innerHTML = html;
      if (s) pop(el, s, el.firstElementChild, ms);
    };
    const count = (el, to, ms = 200, up) => {
      if (!el) return;
      const from = el.textContent;
      el.textContent = to;
      digits(el, from, ms, up);
    };
    return {
      OUT,
      IO,
      POP,
      ready,
      an,
      stop,
      snap,
      ghost,
      digits,
      swap,
      pop,
      trace,
      glide,
      lens,
      size,
      run,
      slide,
      rows,
      fold,
      text,
      icon,
      count
    };
  })();

  const MVJ = {
    k: ".agbody .jgr, .agbody .jgh, .agbody .jgdiv, .agbody .aglh, .agbody .jgfimh, .agbody .agr, .agbody .empty, .agbar, .agweek, .top-srch",
    id: x => {
      if (x.dataset.jd || x.dataset.id) return "j" + (x.dataset.jd || x.dataset.id);
      const c = x.querySelector("[data-cmp]"),
        b = x.closest(".agbody"),
        d = c && b && b.querySelector(".jgdiv");
      const fav = d && x.compareDocumentPosition(d) & 4;
      return x.className.split(" ")[0] + (fav ? "f" : "") + (c ? c.dataset.cmp : x.matches(".agbar,.agweek,.top-srch,.empty") ? "" : x.textContent);
    },
    max: 160
  };
  const MVB = { k: ":scope > *", id: x => x.className.split(" ")[0] };

  function pageY() {
    return window.pageYOffset || document.body.scrollTop || 0;
  }

  let dedos = 0,
    tocouEm = 0,
    rolouEm = 0;
  const aposToque = new Map();
  let dedoT = null;
  const mexendo = () => dedos > 0 || performance.now() - rolouEm < 350;
  const solta = () => {
    clearTimeout(dedoT);
    if (!aposToque.size) return;
    if (dedos && performance.now() - tocouEm > 6000) dedos = 0;
    if (mexendo()) {
      dedoT = setTimeout(solta, 150);
      return;
    }
    const fs = [...aposToque.values()];
    aposToque.clear();
    requestAnimationFrame(() => fs.forEach(f => f()));
  };
  const soltou = e => {
    dedos = e && e.touches ? e.touches.length : 0;
    if (!dedos) solta();
  };
  document.addEventListener(
    "touchstart",
    e => {
      dedos = e.touches.length;
      tocouEm = performance.now();
      const t = e.target;
      if (t && t.addEventListener) ["touchend", "touchcancel"].forEach(n => t.addEventListener(n, soltou, { once: true, passive: true }));
    },
    { capture: true, passive: true }
  );
  document.addEventListener("touchend", soltou, { capture: true, passive: true });
  document.addEventListener("touchcancel", soltou, { capture: true, passive: true });
  document.addEventListener(
    "scroll",
    () => {
      rolouEm = performance.now();
    },
    { capture: true, passive: true }
  );

  function semDedo(f, k) {
    if (!mexendo()) return f();
    aposToque.set(k || f, f);
    clearTimeout(dedoT);
    dedoT = setTimeout(solta, 150);
  }

  // Volta a tela para o topo na hora, sem passar pelo conteúdo; a troca do conteúdo já tem a própria animação
  function toTop() {
    if (mexendo()) return semDedo(toTop, "toTop");
    window.scrollTo(0, 0);
    document.body.scrollTop = 0;
  }

  const CVB_SC = new WeakSet();
  function fixaBlocos(sc) {
    if (!sc) return;
    const fixa = () => {
      const bs = sc.querySelectorAll(".cvb");
      if (!bs.length) return;
      const r = sc.getBoundingClientRect(),
        lim = r.bottom + r.height / 4;
      bs.forEach(b => b.getBoundingClientRect().top < lim && b.classList.remove("cvb"));
    };
    fixa();
    if (CVB_SC.has(sc)) return;
    CVB_SC.add(sc);
    let raf = 0;
    sc.addEventListener(
      "scroll",
      () => {
        if (!raf)
          raf = requestAnimationFrame(() => {
            raf = 0;
            fixa();
          });
      },
      { passive: true }
    );
  }

  function sobeTela(sc) {
    if (!sc) return;
    if (sc.scrollTop > sc.clientHeight) sc.scrollTop = sc.clientHeight;
    fixaBlocos(sc);
    sc.scrollTo({ top: 0, behavior: "smooth" });
  }

  const deskMQ = window.matchMedia("(min-width:900px)");

  function isDesk() {
    return deskMQ.matches;
  }

  const wheelSuave = new WeakMap();
  const wheelCalmo = window.matchMedia("(prefers-reduced-motion: reduce)");
  let wheelUlt = 0,
    wheelDir = 0,
    wheelAcel = 1;

  function wheelAnda(el, y) {
    const s = wheelSuave.get(el);
    if (!s || s.raf) return;
    let t0 = performance.now();
    const passo = t => {
      const cur = y ? el.scrollTop : el.scrollLeft;
      if (Math.abs(cur - s.fix) > 1.5) {
        s.raf = 0;
        wheelSuave.delete(el);
        return;
      }
      const max = y ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
      s.tgt = Math.max(0, Math.min(max, s.tgt));
      const dt = Math.min(40, t - t0);
      t0 = t;
      s.pos += (s.tgt - s.pos) * (1 - Math.exp(-dt / 105));
      if (Math.abs(s.tgt - s.pos) < 1) s.pos = s.tgt;
      if (y) el.scrollTop = s.pos;
      else el.scrollLeft = s.pos;
      s.fix = y ? el.scrollTop : el.scrollLeft;
      if (s.pos === s.tgt) {
        s.raf = 0;
        wheelSuave.delete(el);
        return;
      }
      s.raf = requestAnimationFrame(passo);
    };
    s.raf = requestAnimationFrame(passo);
  }

  addEventListener(
    "wheel",
    e => {
      if (e.ctrlKey || e.defaultPrevented) return;
      const y = Math.abs(e.deltaY) >= Math.abs(e.deltaX),
        d0 = y ? e.deltaY : e.deltaX;
      if (!d0) return;
      e.preventDefault();
      const se = document.scrollingElement;
      for (let el = e.target instanceof Element ? e.target : null; el; el = el.parentElement) {
        const max = y ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
        if (max > 1 && (el === se || /auto|scroll|overlay/.test(y ? getComputedStyle(el).overflowY : getComputedStyle(el).overflowX))) {
          const s = wheelSuave.get(el),
            cur = y ? el.scrollTop : el.scrollLeft,
            alvo = s ? s.tgt : cur;
          if ((d0 < 0 && alvo > 0.5) || (d0 > 0 && alvo < max - 0.5)) {
            const k = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? (y ? el.clientHeight : el.clientWidth) * 0.87 : 1,
              wd = Math.abs(y ? e.wheelDeltaY || e.wheelDelta || 0 : e.wheelDeltaX || 0),
              roda = e.deltaMode !== 0 || (wd >= 120 && wd % 120 === 0);
            let d = d0 * k;
            if (!roda || wheelCalmo.matches) {
              if (s && s.raf) cancelAnimationFrame(s.raf);
              wheelSuave.delete(el);
              if (y) el.scrollTop = cur + d;
              else el.scrollLeft = cur + d;
              return;
            }
            const agora = performance.now(),
              dir = Math.sign(d);
            wheelAcel = dir === wheelDir && agora - wheelUlt < 90 ? Math.min(2.4, wheelAcel * 1.18) : 1;
            wheelUlt = agora;
            wheelDir = dir;
            d *= wheelAcel;
            if (s) s.tgt = Math.max(0, Math.min(max, s.tgt + d));
            else wheelSuave.set(el, { pos: cur, fix: cur, tgt: Math.max(0, Math.min(max, cur + d)), raf: 0 });
            wheelAnda(el, y);
            return;
          }
        }
        if (el === se || el.matches(".full,.ovl,.confirm-overlay,.pfcrop")) break;
      }
    },
    { passive: false }
  );

  const MS3 = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
  const WDAY = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const LEIT_TAG = { "Leitura pró favorito": "t-blue", "Favorito sob risco": "t-red", "Leitura dinâmica": "t-yel" };

  const TABS = [
    ["jogos", "Jogos", "bola"],
    ["tv", "Programação", "tv"],
    ["analises", "Agenda", "cal"],
    ["entradas", "Entradas", "star"],
    ["dashboard", "Painel", "chart"],
    ["config", "Ajustes", "sliders"]
  ];

  function apostOn() {
    return !!(state && state.punter);
  }

  const TROCA = { ms: 420, ease: "cubic-bezier(.45,0,.2,1)", wait: 170, enter: "none", leave: "none" };
  let trocaModo = false;

  function syncNav() {
    const want = tabsNow().map(t => t[0]);
    const nav = byId("nav"),
      top = byId("topTabs"),
      sb = document.querySelector(".sb-nav");
    const tem = el => (el ? [...el.querySelectorAll("[data-t]")].map(b => b.dataset.t).join(",") : "");
    if (tem(top) === want.join(",") && tem(nav) === want.filter(t => t !== "tv").join(",")) return;
    if (top) top.innerHTML = `<span class="ind" id="topInd"></span>${tabsNow().map(t => `<button class="it" data-t="${t[0]}" type="button">${t[1]}</button>`).join("")}`;
    const troca = (host, k, put) => (trocaModo ? MV.run(host, { k, id: x => x.closest("[data-t]").dataset.t, ...TROCA }, put) : put()),
      cls = t => (t[0] === currentTab ? " on" : "");
    if (nav) troca(nav, ".bn svg", () => (nav.innerHTML = `<span class="nav-ind" id="navInd"></span>${tabsNow().filter(t => t[0] !== "tv").map(t => `<button class="bn${cls(t)}" data-t="${t[0]}" type="button" aria-label="${t[1]}">${icon(t[2], 25)}</button>`).join("")}`));
    if (sb) troca(sb, ".it", () => (sb.innerHTML = tabsNow().map(t => `<button class="it sbb${cls(t)}" data-t="${t[0]}" data-tip="${t[0]}" type="button" aria-label="${t[1]}">${icon(t[2], 22)}<span class="t">${t[1]}</span></button>`).join("")));
    indReady = false;
  }

  function tabsNow() {
    return TABS.filter(t => apostOn() || (t[0] !== "entradas" && t[0] !== "dashboard"));
  }

  function sBRL(n) {
    return (n > 0 ? "+" : "") + fmtBRL(n);
  }

  function sPct(n) {
    return (n > 0 ? "+" : "") + fmtPct(n);
  }

  function dotCls(n) {
    return n > 0 ? "up" : n < 0 ? "dn" : "";
  }

  function lab(o, h, a) {
    return String(o || "")
      .replace(/Mandante/g, (h || "").trim() || "Mandante")
      .replace(/Visitante/g, (a || "").trim() || "Visitante");
  }

  function addDaysIso(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return isoDate(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function fmtDay(d) {
    const x = new Date(d + "T12:00");
    return x.getDate() + " de " + MONTHS[x.getMonth()];
  }

  function dayLabel(d) {
    if (!d) return "Sem data";
    const t = todayIso();
    if (d === t) return "Hoje | " + fmtDay(d);
    if (d === addDaysIso(-1)) return "Ontem | " + fmtDay(d);
    if (d === addDaysIso(1)) return "Amanhã | " + fmtDay(d);
    const x = new Date(d + "T12:00"),
      w = WDAY[x.getDay()];
    return w[0].toUpperCase() + w.slice(1) + " | " + fmtDay(d);
  }

  function shortDate(d) {
    if (!d) return "";
    if (d === todayIso()) return "Hoje, " + d.slice(8) + "/" + d.slice(5, 7);
    return d.slice(8) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4);
  }

  function moneyTxt(n) {
    return fmtNum(Number(n) || 0, 2);
  }

  let indReady = false,
    lastAnimTab = null,
    fabShown = false;

  function renderShell() {
    try {
      if (syncTeamsSofa() && supabase) persist();
    } catch (e) {}
    const app = byId("app");
    app.innerHTML = `
 <header class="dtop" id="dtop"><div class="lg"><span class="ball" style="width:24px;height:24px"></span>Ctrl</div><div id="topTabs"><span class="ind" id="topInd"></span>${tabsNow().map(t => `<button class="it" data-t="${t[0]}" type="button">${t[1]}</button>`).join("")}</div><div class="dtop-r">${isMobileDevice() ? "" : `<button class="ib flat" id="fs-btn" type="button" title="Tela cheia" aria-label="Tela cheia">${icon("expand", 20)}</button>`}</div></header>
 ${sideHtml()}
 <div class="shell">
  <section class="view" id="view-dashboard"></section>
  <section class="view" id="view-entradas"></section>
  <section class="view" id="view-analises"></section>
  <section class="view" id="view-jogos"></section>
  <section class="view" id="view-tv"></section>
  <section class="view" id="view-config"></section>
 </div>
 <div class="fadeb"></div>
 <nav class="nav" id="nav" aria-label="Navegação principal"><span class="nav-ind" id="navInd"></span>${tabsNow().filter(t => t[0] !== "tv").map(t => `<button class="bn" data-t="${t[0]}" type="button" aria-label="${t[1]}">${icon(t[2], 25)}</button>`).join("")}</nav>
 <div id="layer"></div>`;
    byId("layer").addEventListener("touchmove", bordaMove, { passive: true, capture: true });
    indReady = false;
    lastAnimTab = null;
    fabShown = false;
    byId("topTabs").addEventListener("click", e => {
      const b = e.target.closest(".it");
      if (b) goTab(b.dataset.t);
    });
    byId("nav").addEventListener("click", e => {
      if (performance.now() < navDrag.suppress) return;
      const b = e.target.closest(".bn");
      if (b) goTab(b.dataset.t);
    });
    if (byId("fs-btn")) byId("fs-btn").addEventListener("click", toggleFullscreen);
    setupNavDrag();
    bindSide();
    renderTabs();
    setTimeout(() => {
      loadJogos(true)
        .catch(() => {})
        .then(() => syncComps().catch(() => (syncing = false)));
    }, 1500);
  }

  let sideCollapsed = (() => {
    try {
      return localStorage.getItem("ctrl.side") !== "0";
    } catch (e) {
      return true;
    }
  })();
  let sidePeekT = 0,
    sideNoPeek = false,
    sideTipT = 0,
    sideTipFor = null,
    sideG = 0;

  function sideHtml() {
    const d = new Date().getDate();
    return `<aside class="sb${sideCollapsed ? " col" : ""}" id="sb" aria-label="barra lateral"><span class="sb-ind" id="sbInd"></span><div class="sb-lg"><span class="sb-mk" id="sb-open" data-tip="abrir"><span class="ball sb-ball"></span><span class="sb-ex">${icon("panel", 20)}</span></span><span class="t">Ctrl</span><button class="sb-tg" id="sb-tg" data-tip="toggle" type="button" aria-label="recolher barra lateral">${icon("panel", 20)}</button></div><nav class="sb-nav">${tabsNow().map(t => `<button class="it sbb" data-t="${t[0]}" data-tip="${t[0]}" type="button" aria-label="${t[1]}">${icon(t[2], 22)}<span class="t">${t[1]}</span></button>`).join("")}</nav></aside>`;
  }

  function sidePill() {
    const sb = byId("sb"),
      p = byId("sbInd");
    if (!sb || !p) return;
    const on = sb.querySelector(".sbb.on");
    if (!on || !on.offsetWidth) return p.classList.remove("on");
    const first = !p.classList.contains("on");
    if (first) p.style.transition = "none";
    p.style.top = on.offsetTop + "px";
    p.style.left = on.offsetLeft + "px";
    p.style.width = on.offsetWidth + "px";
    p.style.height = on.offsetHeight + "px";
    p.classList.add("on");
    if (first) {
      void p.offsetWidth;
      p.style.transition = "";
    }
  }

  function setSide(c) {
    const sb = byId("sb");
    sideCollapsed = c;
    try {
      localStorage.setItem("ctrl.side", c ? "1" : "0");
    } catch (e) {}
    sb.classList.remove("peek");
    sb.classList.toggle("col", c);
    document.documentElement.classList.toggle("sbcol", c);
    hideSideTip();
    setTimeout(sidePill, 20);
    setTimeout(sidePill, 420);
  }

  function hojeBt() {
    const n = new Date();
    return `<button class="ib hjb" type="button" data-irhoje aria-label="Voltar para hoje, dia ${n.getDate()}"><em>${WDAY[n.getDay()].slice(0, 3)}.</em><b class="num">${n.getDate()}</b></button>`;
  }

  function goToday() {
    const t = todayIso(),
      n = new Date();
    if (currentTab === "config") return goTab("jogos");
    if (currentTab === "jogos" && (jgDay !== t || jgSearch.trim())) {
      buscaFx = !!jgSearch.trim();
      jgSearch = "";
      jgSearchOpen = false;
      jgGo(t);
      buscaFx = false;
    } else if (currentTab === "tv" && tvDay !== t) tvGo(t);
    else if (currentTab === "analises" && agDay !== t) agGo(t);
    else if (currentTab === "entradas" && entradasFilterDate !== t) {
      entradasFilterDate = t;
      renderEntradas();
      toTop();
    } else if (currentTab === "dashboard" && !mesAtual()) {
      dashFx = calMonth > n ? "prev" : "next";
      calMonth = new Date(n.getFullYear(), n.getMonth(), 1);
      renderDashboard();
      toTop();
    } else sobeTela(document.body.scrollTop ? document.body : document.scrollingElement);
  }

  function mesAtual() {
    const n = new Date();
    return calMonth.getFullYear() === n.getFullYear() && calMonth.getMonth() === n.getMonth();
  }

  document.addEventListener("click", e => {
    if (e.target.closest && e.target.closest("[data-irhoje]")) goToday();
  });

  function pisoVista() {
    return todayIso() >= "2027-01-01" ? "2027-01-01" : "2026-12-31";
  }
  let pisoAntes = "";
  function viraDia() {
    const piso = pisoVista();
    if (piso !== pisoAntes) {
      const virou = !!pisoAntes;
      pisoAntes = piso;
      JOGOS = JOGOS.filter(aVista);
      if (virou && jgDay && jgDay < piso) jgDay = todayIso();
      if (virou && agDay && agDay < piso) agDay = todayIso();
    }
    const b = document.querySelector(".view.on .hjb b");
    if (b && b.textContent !== String(new Date().getDate())) renderTabs();
  }

  function sideTipHtml(k) {
    const K = (...x) => `<span class="ks">${x.map(y => `<kbd>${y}</kbd>`).join("")}</span>`;
    const n = new Date();
    return {
      dashboard: "Painel " + K("g", "p"),
      analises: "Agenda " + K("g", "a"),
      entradas: "Entradas " + K("g", "e"),
      config: "Ajustes " + K("g", "j"),
      today: `Ir para hoje <em>${WDAY[n.getDay()].slice(0, 3)}., ${pad2(n.getDate())}/${pad2(n.getMonth() + 1)}</em> ` + K("t"),
      abrir: "Abrir barra lateral " + K("ctrl", "\\"),
      toggle: "Recolher barra lateral " + K("ctrl", "\\")
    }[k];
  }

  function hideSideTip() {
    clearTimeout(sideTipT);
    sideTipFor = null;
    const t = byId("sb-tip");
    if (t) t.classList.remove("on");
  }

  function showSideTip(el) {
    if (!matchMedia("(hover: hover)").matches) return;
    const sb = byId("sb"),
      k = el.dataset.tip,
      folded = sideCollapsed && !sb.classList.contains("peek");
    if (k === "toggle" ? folded : !folded) return;
    let tip = byId("sb-tip");
    if (!tip) {
      tip = document.createElement("div");
      tip.id = "sb-tip";
      tip.className = "stip";
      document.body.appendChild(tip);
    }
    clearTimeout(sideTipT);
    sideTipFor = el;
    sideTipT = setTimeout(
      () => {
        if (sideTipFor !== el) return;
        tip.innerHTML = sideTipHtml(k);
        const r = el.getBoundingClientRect();
        if (k === "toggle") {
          tip.style.left = r.left + r.width / 2 - tip.offsetWidth / 2 + "px";
          tip.style.top = r.bottom + 8 + "px";
        } else {
          tip.style.left = r.right + 10 + "px";
          tip.style.top = r.top + r.height / 2 - 15 + "px";
        }
        tip.classList.add("on");
      },
      tip.classList.contains("on") ? 0 : 220
    );
  }

  function bindSide() {
    const sb = byId("sb");
    if (!sb) return;
    if (window.ResizeObserver) new ResizeObserver(() => sidePill()).observe(sb);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sidePill);
    sb.addEventListener("transitionend", e => {
      if (e.target === sb) sidePill();
    });
    document.documentElement.classList.toggle("sbcol", sideCollapsed);
    setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove("notr"))), 300);
    sb.addEventListener("click", e => {
      hideSideTip();
      const t = e.target.closest("[data-t]");
      if (t) return goTab(t.dataset.t);
      if (e.target.closest("#sb-tg")) {
        if (!sb.classList.contains("peek") && !sideCollapsed) sideNoPeek = true;
        return setSide(sb.classList.contains("peek") ? false : !sideCollapsed);
      }
      if (e.target.closest("#sb-open") && sideCollapsed && !sb.classList.contains("peek")) setSide(false);
    });
    sb.addEventListener("mouseenter", () => {
      if (!sideCollapsed || sideNoPeek || !matchMedia("(hover: hover)").matches) return;
      clearTimeout(sidePeekT);
      sidePeekT = setTimeout(() => {
        hideSideTip();
        sb.classList.add("peek");
        setTimeout(sidePill, 20);
      }, 280);
    });
    sb.addEventListener("mouseleave", () => {
      clearTimeout(sidePeekT);
      sideNoPeek = false;
      if (sb.classList.contains("peek")) {
        sb.classList.remove("peek");
        setTimeout(sidePill, 20);
      }
    });
    sb.addEventListener("mouseover", e => {
      const el = e.target.closest("[data-tip]");
      if (el && el !== sideTipFor) showSideTip(el);
    });
    sb.addEventListener("mouseout", e => {
      const el = e.target.closest("[data-tip]");
      if (el && !el.contains(e.relatedTarget)) hideSideTip();
    });
  }

  document.addEventListener("keydown", e => {
    if (!isDesk() || e.repeat || !byId("sb")) return;
    const a = document.activeElement;
    if (a && a.matches && a.matches("input, textarea, select, [contenteditable]")) return;
    if (document.querySelector("#layer > *")) return;
    if ((e.ctrlKey || e.metaKey) && e.key === "\\") {
      e.preventDefault();
      setSide(!sideCollapsed);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = String(e.key || "").toLowerCase();
    if (sideG && Date.now() - sideG < 1200) {
      sideG = 0;
      const m = { p: "dashboard", a: "analises", o: "jogos", e: "entradas", j: "config" }[k];
      if (m) goTab(m);
      return;
    }
    if (k === "g") sideG = Date.now();
    else if (k === "t") goToday();
  });

  // Ao trocar de aba, a busca aberta é limpa e a tela volta ao normal
  function clearSearches() {
    jgSearch = "";
    jgSearchOpen = false;
    agSearch = "";
    agSearchOpen = false;
    entradasTeamSearch = "";
    entradasSearchOpen = false;
  }
  function fechaBusca(fx) {
    if (!jgSearchOpen && !agSearchOpen && !entradasSearchOpen) return;
    const texto = jgSearch || agSearch || entradasTeamSearch,
      f = { jogos: renderJogos, analises: renderAnalises, entradas: renderEntradas }[currentTab];
    [jgDeb, analisesSearchDebounce, entradasSearchDebounce].forEach(clearTimeout);
    if (digitando()) document.activeElement.blur();
    clearSearches();
    if (!f) return;
    buscaFx = fx;
    f();
    buscaFx = false;
    if (texto) toTop();
  }
  const naBusca = t => !!(t && t.closest && t.closest(".top-srch, #jg-s, #an-s, #ent-s, #ent-mand, #ent-vis"));
  let buscaDedo = false;
  document.addEventListener("pointerdown", e => (buscaDedo = naBusca(e.target)), true);
  document.addEventListener(
    "click",
    e => {
      if (buscaDedo || naBusca(e.target)) return;
      setTimeout(() => fechaBusca(!byId("layer") || !byId("layer").children.length), 0);
    },
    true
  );
  document.addEventListener("visibilitychange", () => document.hidden && fechaBusca(false));
  if (byId("app")) byId("app").addEventListener("click", () => {});

  // Tela que cabe inteira acima da barra de baixo não rola nem estica.
  // A área dos dias (Agenda e Jogos) vai até a barra, para o gesto de deslizar funcionar na tela toda.
  let fitT = 0;
  const fitRO = window.ResizeObserver ? new ResizeObserver(() => fitView()) : null,
    fitVistos = new WeakSet();
  function topoPreso() {
    if (!document.documentElement.classList.contains("nos") || pageY() <= 0) return;
    if (document.activeElement && document.activeElement.matches("input, textarea")) return;
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = document.body.scrollTop = 0;
  }
  window.addEventListener("scroll", () => requestAnimationFrame(topoPreso), { capture: true, passive: true });
  ["touchstart", "touchend"].forEach(n => document.addEventListener(n, topoPreso, { capture: true, passive: true }));
  function fitView() {
    cancelAnimationFrame(fitT);
    fitT = requestAnimationFrame(() => {
      const root = document.documentElement;
      const v = byId("view-" + currentTab);
      if (v && fitRO && !fitVistos.has(v)) {
        fitVistos.add(v);
        fitRO.observe(v);
      }
      if (!v || isDesk()) {
        root.classList.remove("nos");
        if (v) v.querySelectorAll(".agbody").forEach(b => (b.style.minHeight = ""));
        return;
      }
      const nav = byId("nav"),
        navTop = nav && nav.offsetHeight ? nav.getBoundingClientRect().top : innerHeight;
      const body = v.querySelector(".agbody");
      if (body) body.style.minHeight = "";
      const sc = document.scrollingElement && document.scrollingElement.scrollTop ? document.scrollingElement : document.body;
      const pad = parseFloat(getComputedStyle(v).paddingBottom) || 0;
      const bottom = v.getBoundingClientRect().bottom - pad + (sc.scrollTop || 0);
      const fits = bottom <= navTop + 1;
      root.classList.toggle("nos", fits);
      if (fits) {
        sc.scrollTop = 0;
        topoPreso();
        if (body) body.style.minHeight = Math.max(0, Math.floor(navTop - body.getBoundingClientRect().top)) + "px";
        [80, 300, 700].forEach(t => setTimeout(topoPreso, t));
      }
    });
  }

  // Análise e entrada só rolam quando o conteúdo passa da tela (por exemplo, muitos gols)
  let fitLayerT = 0;
  function fitLayer() {
    cancelAnimationFrame(fitLayerT);
    fitLayerT = requestAnimationFrame(() =>
      document.querySelectorAll("#layer .full.two .body").forEach(b => {
        b.classList.remove("scrl");
        b.classList.toggle("scrl", b.scrollHeight > b.clientHeight + 2);
      })
    );
  }

  if (window.MutationObserver && document.getElementById("app"))
    new MutationObserver(() => {
      fitView();
      if (document.querySelector("#layer .full.two")) fitLayer();
    }).observe(document.getElementById("app"), { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "open"] });
  window.addEventListener("resize", fitView);

  function goTab(t) {
    if (!tabsNow().some(x => x[0] === t)) return;
    if (t === currentTab) {
      if (t === "config" || (t === "entradas" && !entradasFilterDate)) return sobeTela(document.body.scrollTop ? document.body : document.scrollingElement);
      return goToday();
    }
    clearSearches();
    jgDay = tvDay = null;
    agDay = todayIso();
    entradasFilterDate = analisesFilterDate = null;
    currentTab = t;
    renderTabs();
    toTop();
  }

  function renderTabs() {
    if (!byId("nav")) return;
    syncNav();
    if (!tabsNow().some(x => x[0] === currentTab)) currentTab = "jogos";
    try {
      sessionStorage.setItem("lastTab", currentTab);
    } catch (e) {}
    // Na barra de baixo (celular) a Programação não tem botão: ela abre pela aba Jogos, que fica marcada
    document.querySelectorAll(".bn,.it").forEach(b => b.classList.toggle("on", b.dataset.t === currentTab || (currentTab === "tv" && b.classList.contains("bn") && b.dataset.t === "jogos")));
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("on", v.id === "view-" + currentTab));
    if (currentTab === "dashboard") renderDashboard();
    if (currentTab === "entradas") renderEntradas();
    if (currentTab === "analises") renderAnalises();
    if (currentTab === "jogos") renderJogos();
    if (currentTab === "tv") renderTv();
    if (currentTab === "config") renderConfig();
    if (currentTab !== lastAnimTab) {
      lastAnimTab = currentTab;
      enterAnim();
    }
    placeInd();
    sidePill();
  }

  function placeInd() {
    const first = !indReady,
      nv = byId("navInd"),
      ti = byId("topInd");
    if (!nv) return;
    if (first) {
      nv.classList.add("na");
      ti.classList.add("na");
    }
    const a = document.querySelector("#nav .bn.on"),
      t = document.querySelector("#topTabs .it.on");
    if (t) {
      ti.style.left = t.offsetLeft + "px";
      ti.style.width = t.offsetWidth + "px";
    }
    if (a) {
      nv.style.left = a.offsetLeft + "px";
      nv.style.width = a.offsetWidth + "px";
    }
    if (first && ((a && a.offsetWidth) || (t && t.offsetWidth))) {
      void nv.offsetWidth;
      indReady = true;
      requestAnimationFrame(() => {
        nv.classList.remove("na");
        ti.classList.remove("na");
      });
    }
  }

  window.addEventListener("resize", () => {
    indReady = false;
    placeInd();
  });

  deskMQ.addEventListener &&
    deskMQ.addEventListener("change", () => {
      indReady = false;
      if (byId("nav")) renderTabs();
    });

  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(() => {
      indReady = false;
      placeInd();
    });

  function stagger(els) {
    els.slice(0, 18).forEach((el, i) => {
      el.style.setProperty("--i", i);
      el.classList.remove("rise");
      void el.offsetWidth;
      el.classList.add("rise");
    });
  }

  function enterAnim() {
    const v = byId("view-" + currentTab);
    if (!v) return;
    let els = [];
    [...v.children].forEach(c => {
      if (c.classList.contains("lst")) {
        const tr = c.querySelectorAll("tbody tr");
        els.push(...(tr.length ? tr : c.children));
      } else els.push(c);
    });
    stagger(els);
  }

  const navDrag = { g: null, suppress: 0 };

  function setupNavDrag() {
    const nav = byId("nav");
    nav.addEventListener("pointerdown", e => {
      const bn = nav.querySelector(".bn");
      if (e.button > 0 || e.target.closest(".bplus") || (bn && e.clientY > bn.getBoundingClientRect().bottom)) {
        navDrag.g = null;
        return;
      }
      navDrag.g = {
        id: e.pointerId,
        x0: e.clientX,
        x: e.clientX,
        t: performance.now(),
        v: 0,
        drag: false,
        r: nav.getBoundingClientRect(),
        hot: null
      };
    });
    nav.addEventListener("pointermove", e => {
      const g = navDrag.g;
      if (!g || e.pointerId !== g.id) return;
      const now = performance.now(),
        dx = e.clientX - g.x;
      g.v = g.v * 0.6 + (dx / Math.max(1, now - g.t)) * 0.4;
      g.x = e.clientX;
      g.t = now;
      const pill = byId("navInd"),
        list = [...nav.querySelectorAll(".bn")],
        on = nav.querySelector(".bn.on") || list[0];
      if (!g.drag) {
        if (Math.abs(e.clientX - g.x0) < 6) return;
        g.drag = true;
        try {
          nav.setPointerCapture(e.pointerId);
        } catch (_) {}
        nav.classList.add("dragging");
      }
      const w = on.offsetWidth,
        first = list[0].offsetLeft,
        last = list[list.length - 1].offsetLeft + list[list.length - 1].offsetWidth - w;
      const left = Math.min(last, Math.max(first, e.clientX - g.r.left - w / 2));
      pill.style.left = left + "px";
      pill.style.width = w + "px";
      pill.style.transform = `scale(${1.12 + Math.min(0.22, Math.abs(g.v) * 0.12)},1.14)`;
      const cx = left + w / 2;
      let near = list[0],
        bd = 1e9;
      list.forEach(b => {
        const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - cx);
        if (d < bd) {
          bd = d;
          near = b;
        }
      });
      if (near !== g.hot) {
        g.hot && g.hot.classList.remove("hot");
        near.classList.add("hot");
        g.hot = near;
        if (navigator.vibrate)
          try {
            navigator.vibrate(6);
          } catch (_) {}
      }
    });
    const end = e => {
      const g = navDrag.g;
      navDrag.g = null;
      if (!g || !g.drag) return;
      const t = e && e.type === "pointerup" ? g.hot : null;
      nav.classList.remove("dragging");
      byId("navInd").style.transform = "";
      nav.querySelectorAll(".bn.hot").forEach(b => b.classList.remove("hot"));
      navDrag.suppress = performance.now() + 400;
      if (t && t.dataset.t !== currentTab) goTab(t.dataset.t);
      else placeInd();
    };
    nav.addEventListener("pointerup", end);
    nav.addEventListener("pointercancel", end);
  }

  const digitando = () => {
    const a = document.activeElement;
    return !!(a && a.id && a.closest(".srch"));
  };
  function remenda(el, html, gols) {
    const t = document.createElement("template");
    t.innerHTML = html;
    if (gols) putGoals(t.content, gols);
    const novo = t.content,
      antes = el.remendo;
    el.remendo = novo;
    if (antes && el.childNodes.length === antes.childNodes.length) casaNos(el, antes, novo);
    else el.replaceChildren(document.importNode(novo, true));
  }
  function casaNos(vivo, antes, novo) {
    if (antes.isEqualNode(novo)) return;
    if (vivo.childNodes.length !== antes.childNodes.length) return vivo.replaceChildren(...document.importNode(novo, true).childNodes);
    const V = [...vivo.childNodes],
      A = [...antes.childNodes],
      N = [...novo.childNodes],
      par = (a, n) => a.nodeName === n.nodeName && (a.nodeType !== 1 || a.classList[0] === n.classList[0]),
      lim = Math.min(A.length, N.length);
    let i = 0,
      f = 0;
    while (i < lim && par(A[i], N[i])) i++;
    while (f < lim - i && par(A[A.length - 1 - f], N[N.length - 1 - f])) f++;
    const troca = (v, a, n) => {
      if (a.isEqualNode(n)) return;
      if (n.nodeType !== 1) return void (v.nodeValue = n.nodeValue);
      if (v.nodeName !== n.nodeName || n.nodeName === "IMG" || n.matches(".crest")) return v.replaceWith(document.importNode(n, true));
      [...a.attributes].forEach(x => n.hasAttribute(x.name) || v.removeAttribute(x.name));
      [...n.attributes].forEach(x => a.getAttribute(x.name) !== x.value && v.setAttribute(x.name, x.value));
      casaNos(v, a, n);
    };
    for (let k = 0; k < i; k++) troca(V[k], A[k], N[k]);
    for (let k = 1; k <= f; k++) troca(V[V.length - k], A[A.length - k], N[N.length - k]);
    const fim = vivo.childNodes[V.length - f] || null;
    V.slice(i, V.length - f).forEach(x => x.remove());
    N.slice(i, N.length - f).forEach(x => vivo.insertBefore(document.importNode(x, true), fim));
  }
  function poeHtml(el, html) {
    const a = document.activeElement,
      s = digitando() && el.contains(a) ? a.closest(".srch") : null;
    const t = document.createElement("template");
    if (s && s.parentNode === el) t.innerHTML = html;
    const n = s && t.content.getElementById(a.id),
      ns = n && n.closest(".srch");
    if (!ns || ns.parentNode !== t.content) {
      el.innerHTML = html;
      return;
    }
    if (a.value !== n.value) a.value = n.value;
    while (s.previousSibling) s.previousSibling.remove();
    while (s.nextSibling) s.nextSibling.remove();
    let depois = false;
    [...t.content.childNodes].forEach(c => {
      if (c === ns) depois = true;
      else if (depois) el.appendChild(c);
      else el.insertBefore(c, s);
    });
  }
  function keepFocus(fn) {
    const a = document.activeElement,
      id = a && a.id,
      s = a && typeof a.selectionStart === "number" ? a.selectionStart : null;
    fn();
    if (id && byId(id) && byId(id) !== a) {
      const n = byId(id);
      n.focus();
      if (s !== null)
        try {
          n.setSelectionRange(s, s);
        } catch (e) {}
    }
  }

  let dashFx = null,
    rkMore = false;

  function segKnob(id, prev) {
    const s = byId(id);
    if (!s) return;
    const k = s.querySelector(".k"),
      on = s.querySelector("button.on");
    if (!k || !on) return;
    k.style.transition = "none";
    if (prev && prev.w) {
      k.style.left = prev.l;
      k.style.width = prev.w;
      void k.offsetWidth;
      k.style.transition = "";
    }
    k.style.left = on.offsetLeft + "px";
    k.style.width = on.offsetWidth + "px";
    if (!(prev && prev.w)) {
      void k.offsetWidth;
      k.style.transition = "";
    }
  }

  function segPrev(id) {
    const s = byId(id),
      k = s && s.querySelector(".k");
    return k ? { l: k.style.left, w: k.style.width } : null;
  }

  function propBar(s) {
    if (!(s.wins + s.pushes + s.losses)) return "";
    return `<span class="propbar" aria-hidden="true"><i style="flex:${s.wins};background:var(--posf)"></i><i style="flex:${s.pushes};background:var(--zero)"></i><i style="flex:${s.losses};background:var(--negf)"></i></span>`;
  }

  function renderDashboard() {
    const el = byId("view-dashboard");
    if (!el) return;
    const prevV = segPrev("seg-v"),
      prevR = segPrev("seg-rk"),
      fx = dashFx;
    dashFx = null;
    const s = computeStats(),
      y = calMonth.getFullYear(),
      m = calMonth.getMonth(),
      ms = monthStats(y, m),
      D = isDesk(),
      today = todayIso();
    const main = calView === "brl" ? sBRL(ms.profit) : sPct(ms.pct),
      side = calView === "brl" ? sPct(ms.pct) : sBRL(ms.profit);
    const inds = [
      ["Investimento inicial", s.inicio, "brl"],
      [
        "Investimento atual",
        s.atual,
        "brl",
        s.mov ? `inclui <span class="nw">${s.mov > 0 ? "+" : ""}${fmtBRL(s.mov)}</span> de depósitos e saques` : ""
      ],
      ["Odd média", s.oddMedia, "odd"],
      ["Stake (unidade)", s.stake, "brl"],
      ["L/P (unidades)", s.lucroUnidades, "n2"],
      ["L/P (R$)", s.lucroReais, "brl"],
      ["ROI", s.roi, "pct"],
      [
        "Taxa de acerto",
        s.taxaAcerto,
        "pct",
        `<span class="nw">${s.wins} ${s.wins === 1 ? "ganha" : "ganhas"}</span> | <span class="nw">${s.pushes} ${s.pushes === 1 ? "devolvida" : "devolvidas"}</span> | <span class="nw">${s.losses} ${s.losses === 1 ? "perdida" : "perdidas"}</span>` +
          propBar(s)
      ]
    ];
    const first = (new Date(y, m, 1).getDay() + 6) % 7,
      dim = new Date(y, m + 1, 0).getDate();
    let cells = DOW.map(d => `<div class="cd">${D ? d : d[0]}</div>`).join("") + "<div></div>".repeat(first);
    for (let d = 1; d <= dim; d++) {
      const ds = isoDate(y, m, d);
      const dayB = state.bets.filter(b => b.date === ds);
      const has = dayB.length > 0;
      const anyOpen = dayB.some(isOpenBet),
        allOpen = has && dayB.every(isOpenBet);
      const p = dailyProfit(ds);
      let c = "cc",
        v = "";
      if (has && !allOpen) {
        c += p > 0 ? " p" : p < 0 ? " n" : " e";
        const bk = bankrollBeforeDate(ds);
        const val = calView === "brl" ? (p > 0 ? "+" : "") + fmtBRLCalMobile(p) : sPct(bk > 0 ? p / bk : 0);
        v = `<small class="cv">${val}</small>`;
      }
      if (ds === today) c += " t";
      cells += has
        ? `<button class="${c}" data-d="${ds}" type="button" aria-label="Ver entradas do dia ${d}">${anyOpen ? '<i class="ring"></i>' : ""}<span>${d}</span>${v}</button>`
        : `<div class="${c}${ds > today ? " fut" : ""}"><span>${d}</span></div>`;
    }
    const { top10, bottom10 } = teamRanking(rankingScope);
    const lim = D || rkMore ? 10 : 5;
    const rmx = Math.max(1, ...top10.map(x => x.profit), ...bottom10.map(x => -x.profit));
    const rk = (l, c) =>
      l.length
        ? `<div class="card grp">${l
            .slice(0, lim)
            .map(
              (r, i) =>
                `<div class="row rkr"><span class="mut num" style="width:20px;font-weight:600;font-size:14px">${i + 1}</span><span class="grow"><span class="rt" style="font-weight:500">${escapeHtml(r.team)}</span><span class="rbar"><i style="width:${Math.round((Math.abs(r.profit) / rmx) * 100)}%;background:var(--${c === "up" ? "pos" : "neg"});animation-delay:${i * 40}ms"></i></span></span><span class="rv num"><span class="dot ${c}"></span>${sBRL(r.profit)}</span></div>`
            )
            .join(
              ""
            )}${!D && l.length > 5 ? `<button class="rkmore" type="button">${rkMore ? "Ver menos" : "Ver mais"}</button>` : ""}</div>`
        : `<div class="card grp"><p class="mut" style="padding:16px;margin:0">Nenhum clube nesse período.</p></div>`;
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(y, m - i, 1);
      months.push({ l: MS3[d.getMonth()], p: monthStats(d.getFullYear(), d.getMonth()).profit, cur: i === 0 });
    }
    const mx = Math.max(1, ...months.map(x => Math.abs(x.p)));
    const chart = months
      .map((x, i) => {
        const hp = Math.max(3, Math.round((Math.abs(x.p) / mx) * 78));
        const col = `var(--${x.p >= 0 ? "posf" : "negf"})`;
        const bar = pos => `<div class="bd" style="background:${col};height:${hp}%;${pos};--i:${i}"></div>`;
        const lb = pos => `<span class="num mut bl" style="${pos}">${fmtNum(x.p, 0)}</span>`;
        return `<div class="cbd${x.cur ? " cur" : ""}"><div class="h1">${x.p > 0 ? bar("bottom:0") + lb(`bottom:calc(${hp}% + 5px)`) : ""}</div><div class="ax"></div><div class="h2">${x.p < 0 ? bar("top:0") + lb(`top:calc(${hp}% + 5px)`) : ""}</div><span class="mut cm">${x.l}</span></div>`;
      })
      .join("");
    const head = `<div class="top"><h1 class="ttl">Painel</h1>${hojeBt()}</div><div class="agbar pbar"><b class="agdt msl">${MONTHS[m]} <span>${y}</span></b><div class="agnv"><button class="ib flat" id="cal-prev" type="button" aria-label="Mês anterior">${icon("left", 18)}</button><button class="ib flat" id="cal-next" type="button" aria-label="Próximo mês">${icon("right", 18)}</button></div></div>`;
    const mainCls = dotCls(ms.profit);
    const isCur = y === new Date().getFullYear() && m === new Date().getMonth();
    const result = `<div class="card pres"><div class="ptop"><p class="lbl">Resultado do mês</p><div class="seg" id="seg-v" role="group" aria-label="Ver em"><span class="k"></span><button id="v-brl" type="button" class="${calView === "brl" ? "on" : ""}">R$</button><button id="v-pct" type="button" class="${calView === "pct" ? "on" : ""}">%</button></div></div><span class="pval num ${mainCls}" id="pval"></span><span class="badge num cv ${mainCls}">${side}</span>${s.nOpen ? `<p class="emj"><span class="nw"><b class="num">${fmtBRL(s.emJogo)}</b> em jogo</span> | <span class="nw">${s.nOpen} ${s.nOpen > 1 ? "entradas em aberto" : "entrada em aberto"}</span></p>` : ""}<div class="spk${fx === "vals" || fx === "rank" || fx === "mais" ? " still" : ""}" id="spk"></div><div class="spcap"><span>Investimento no mês</span><span>dia ${isCur ? new Date().getDate() : dim}</span></div></div>`;
    const cal = `<div class="card pcal"><div class="cg msl" id="cal-grid">${cells}</div></div>`;
    const tiles = `<div class="tiles">${inds.map((c, i) => `<div class="card tile"><p class="lbl">${c[0]}</p><span class="num" data-n="${c[1]}" data-f="${c[2]}" data-k="t${i}">${NUMF[c[2]](c[1])}</span>${c[3] ? `<span class="sm">${c[3]}</span>` : ""}</div>`).join("")}</div>`;
    const rkHead = `<div class="sec"><p class="lbl">Ranking de clubes</p><div class="seg" id="seg-rk"><span class="k"></span><button id="rk-month" type="button" class="${rankingScope === "month" ? "on" : ""}">Mês</button><button id="rk-all" type="button" class="${rankingScope === "all" ? "on" : ""}">Total</button></div></div>`;
    const rkBody = `<div class="rkg"><div><p class="lbl sub">Mais lucrativos</p>${rk(top10, "up")}</div><div><p class="lbl sub">Menos lucrativos</p>${rk(bottom10, "dn")}</div></div>`;
    const chartCard = `<div class="card chw"><p class="lbl">Desempenho mensal</p><div class="chd">${chart}</div></div>`;
    const calHead = `<div class="sec calh"><p class="lbl">Calendário de resultados</p></div>`;
    if (D)
      el.innerHTML =
        head +
        `<div class="pg2"><div class="col">${result}<div>${calHead}${cal}</div></div><div class="col">${tiles}${chartCard}</div></div>` +
        rkHead +
        rkBody;
    else
      el.innerHTML =
        head +
        result +
        `<div class="dmb">${tiles}</div>` +
        calHead +
        cal +
        rkHead +
        rkBody +
        `<div class="sec"><p class="lbl">Desempenho mensal</p></div><div class="dmb">${chartCard.replace('<p class="lbl">Desempenho mensal</p>', "")}</div>`;
    el.classList.toggle("go", fx !== "vals" && fx !== "mais");
    if (fx === "prev" || fx === "next")
      el.querySelectorAll(".msl").forEach(x => x.classList.add(fx === "next" ? "slL" : "slR"));
    if (fx === "vals") el.querySelectorAll(".cv").forEach(x => x.classList.add("fl"));
    if (fx === "rank") el.querySelectorAll(".rkg").forEach(x => x.classList.add(rankingScope === "all" ? "slL" : "slR"));
    segKnob("seg-v", fx ? prevV : null);
    segKnob("seg-rk", fx ? prevR : null);
    odo(byId("pval"), main);
    const sk = byId("spk");
    if (sk) sk.innerHTML = sparkSVG(y, m, sk.clientWidth || 340, ms.profit);
    runNums(el);
    bindCalSwipe(y, m);
    byId("cal-prev").onclick = () => {
      calMonth = new Date(y, m - 1, 1);
      dashFx = "prev";
      renderDashboard();
    };
    byId("cal-next").onclick = () => {
      calMonth = new Date(y, m + 1, 1);
      dashFx = "next";
      renderDashboard();
    };
    byId("v-brl").onclick = () => {
      if (calView === "brl") return;
      calView = "brl";
      dashFx = "vals";
      renderDashboard();
    };
    byId("v-pct").onclick = () => {
      if (calView === "pct") return;
      calView = "pct";
      dashFx = "vals";
      renderDashboard();
    };
    byId("rk-month").onclick = () => {
      if (rankingScope === "month") return;
      rankingScope = "month";
      dashFx = "rank";
      renderDashboard();
    };
    byId("rk-all").onclick = () => {
      if (rankingScope === "all") return;
      rankingScope = "all";
      dashFx = "rank";
      renderDashboard();
    };
    el.querySelectorAll(".rkmore").forEach(
      b =>
        (b.onclick = () => {
          rkMore = !rkMore;
          dashFx = "mais";
          MV.run(
            el,
            {
              k: ".rkr, .rkmore, .rkg .lbl, .rkg ~ *",
              id: x => {
                const c = x.closest(".rkg > div");
                return (c ? [...c.parentElement.children].indexOf(c) : "d") + (x.querySelector(".rt")?.textContent || x.className + (c ? "" : [...x.parentElement.children].indexOf(x)));
              },
              ms: 280,
              step: rkMore ? 40 : 0
            },
            renderDashboard
          );
        })
    );
    byId("cal-grid").onclick = e => {
      if (calSwipeBlock > performance.now()) return;
      const c = e.target.closest("[data-d]");
      if (!c) return;
      entradasFilterDate = c.dataset.d;
      currentTab = "entradas";
      renderTabs();
      toTop();
    };
  }

  const NUMF = { brl: n => fmtBRL(n), odd: n => fmtOdd(n), n2: n => (Number(n) || 0).toFixed(2), pct: n => fmtPct(n) };
  const lastNums = {};
  let odoLast = "";

  function runNums(root) {
    root.querySelectorAll("[data-n]").forEach(el => {
      const to = Number(el.dataset.n) || 0,
        f = NUMF[el.dataset.f],
        k = el.dataset.k;
      const from = lastNums[k] === undefined ? 0 : lastNums[k];
      lastNums[k] = to;
      if (from === to) {
        el.textContent = f(to);
        return;
      }
      const t0 = performance.now(),
        dur = 500;
      const step = now => {
        const p = Math.min(1, (now - t0) / dur),
          e = 1 - Math.pow(1 - p, 3);
        el.textContent = f(from + (to - from) * e);
        if (p < 1) requestAnimationFrame(step);
      };
      el.textContent = f(from);
      requestAnimationFrame(step);
    });
  }

  function odo(el, str) {
    if (!el) return;
    const roll = str !== odoLast;
    odoLast = str;
    el.innerHTML = [...str]
      .map(ch =>
        /\d/.test(ch)
          ? `<span class="od"><span class="st">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<span>${n}</span>`).join("")}</span></span>`
          : `<span class="odc">${ch === " " ? "&nbsp;" : escapeHtml(ch)}</span>`
      )
      .join("");
    const ds = [...str].filter(c => /\d/.test(c));
    const sts = el.querySelectorAll(".st");
    if (!roll) {
      sts.forEach((s, i) => {
        s.style.transition = "none";
        s.style.transform = `translateY(-${ds[i] * 1.08}em)`;
      });
      return;
    }
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        sts.forEach((s, i) => {
          s.style.transitionDelay = i * 20 + "ms";
          s.style.transform = `translateY(-${ds[i] * 1.08}em)`;
        })
      )
    );
  }

  function sparkSVG(y, m, W, prof) {
    const dim = new Date(y, m + 1, 0).getDate(),
      t = new Date();
    const cur = y === t.getFullYear() && m === t.getMonth();
    const fut = new Date(y, m, 1) > t;
    const last = cur ? t.getDate() : fut ? 0 : dim;
    let c = 0;
    const pts = [0];
    for (let d = 1; d <= last; d++) {
      c += dailyProfit(isoDate(y, m, d));
      pts.push(c);
    }
    if (pts.length < 2) return "";
    const H = 60,
      mn = Math.min(0, ...pts),
      mx = Math.max(0, ...pts),
      rg = mx - mn || 1;
    const X = i => (i / dim) * (W - 6) + 1,
      Y = v => H - 3 - ((v - mn) / rg) * (H - 8);
    let p = "";
    pts.forEach((v, i) => {
      p += (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1);
    });
    const ex = X(pts.length - 1),
      ey = Y(pts[pts.length - 1]);
    const col = prof < 0 ? "var(--negf)" : "var(--posf)";
    return `<svg viewBox="0 0 ${W} 64" aria-hidden="true"><line class="zero" x1="0" x2="${W}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}"/><path class="ln" pathLength="1" d="${p}" stroke="${col}"/><circle class="halo" cx="${ex}" cy="${ey}" r="4" fill="${col}"/><circle class="end" cx="${ex}" cy="${ey}" r="4" fill="${col}"/></svg>`;
  }

  let calSwipeBlock = 0;

  function bindCalSwipe(y, m) {
    const w = document.querySelector("#view-dashboard .pcal"),
      cg = byId("cal-grid");
    if (!w || !cg) return;
    let g = null;
    w.onpointerdown = e => {
      if (e.pointerType === "mouse") return;
      g = { x0: e.clientX, y0: e.clientY, dx: 0, on: false, id: e.pointerId };
    };
    w.onpointermove = e => {
      if (!g || e.pointerId !== g.id) return;
      g.dx = e.clientX - g.x0;
      const dy = e.clientY - g.y0;
      if (!g.on) {
        if (Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(dy) * 1.3) {
          g.on = true;
          try {
            w.setPointerCapture(e.pointerId);
          } catch (_) {}
        } else return;
      }
      cg.style.transition = "none";
      cg.style.transform = `translateX(${g.dx}px)`;
      cg.style.opacity = String(1 - Math.min(0.7, Math.abs(g.dx) / 320));
    };
    const end = () => {
      if (!g) return;
      const was = g.on,
        dx = g.dx;
      g = null;
      if (!was) return;
      calSwipeBlock = performance.now() + 350;
      if (Math.abs(dx) > 60) {
        cg.style.transition = "transform .2s ease-in,opacity .2s";
        cg.style.transform = `translateX(${dx > 0 ? 110 : -110}%)`;
        cg.style.opacity = "0";
        setTimeout(() => {
          calMonth = new Date(y, m + (dx > 0 ? -1 : 1), 1);
          dashFx = dx > 0 ? "prev" : "next";
          renderDashboard();
          const ng = byId("cal-grid");
          if (ng) {
            ng.classList.remove("slL", "slR");
            ng.classList.add(dx > 0 ? "cal-in-r" : "cal-in-l");
          }
        }, 190);
      } else {
        cg.style.transition = "transform .5s var(--spring),opacity .3s";
        cg.style.transform = "";
        cg.style.opacity = "";
      }
    };
    w.onpointerup = end;
    w.onpointercancel = () => {
      if (g) g.dx = 0;
      end();
    };
  }

  let entradasSearchOpen = false,
    analisesSearchOpen = false;

  function filterBar(p, date, mand, vis, search) {
    return `<div class="fbar">${date ? `<button class="pill sq on" id="${p}-clear" type="button" aria-label="Limpar data">${date.slice(8, 10) + "/" + date.slice(5, 7)}${icon("x", 14)}</button>` : `<button class="pill sq" id="${p}-date" type="button" aria-label="Filtrar por data">${icon("cal", 18)}</button>`}<button class="pill${mand ? " on" : ""}" id="${p}-mand" type="button">Mandante</button><button class="pill${vis ? " on" : ""}" id="${p}-vis" type="button">Visitante</button></div>`;
  }

  function searchBox(p, open, val) {
    return open
      ? `<div class="srch top-srch">${icon("search", 18)}<input id="${p}-q" placeholder="Buscar clube" autocomplete="off" aria-label="Buscar clube" value="${escapeHtml(val)}"></div>`
      : "";
  }

  let buscaFx = false,
    fvDeb = null;
  function renderEntradas() {
    const el = byId("view-entradas");
    if (!el) return;
    keepFocus(() => {
      const s = computeStats(),
        D = isDesk();
      let list = entradasFilterDate ? state.bets.filter(b => b.date === entradasFilterDate) : state.bets;
      list = applyTeamSearch(list, entradasTeamSearch, entradasMandante, entradasVisitante);
      const groups = {};
      list.forEach(b => {
        const k = b.date || "";
        (groups[k] = groups[k] || []).push(b);
      });
      const days = Object.keys(groups).sort().reverse();
      const empty = `<div class="empty">${entradasFilterDate || entradasTeamSearch ? "Nenhuma entrada encontrada para essa busca." : "Nenhuma entrada registrada ainda."}</div>`;
      let body;
      if (!days.length) body = empty;
      else
        body = days
          .map(d => {
            const dp = groups[d].reduce((a, b) => a + betCalc(b).profit, 0);
            return `<div class="aglh${d === todayIso() ? " dhoje" : ""}"><b>${dayLabel(d)}</b><span class="num ${dotCls(dp)}">${sBRL(dp)}</span></div><div class="aglist">${groups[d].map(betRow).join("")}</div>`;
          })
          .join("");
      const put = () => poeHtml(el, `
 <div class="top"><h1 class="ttl">Entradas</h1>${hojeBt()}<button class="ib" id="ent-s" type="button" aria-label="Buscar clube">${icon("search", 20)}</button></div>
 ${searchBox("ent", entradasSearchOpen, entradasTeamSearch)}
 ${filterBar("ent", entradasFilterDate, entradasMandante, entradasVisitante, entradasTeamSearch)}
 <div class="bk${s.nOpen ? " b3" : ""}"><div class="card"><p class="lbl">Investimento atual</p><span class="num">${fmtBRL(s.atual)}</span></div>${s.nOpen ? `<div class="card"><p class="lbl">Em jogo</p><span class="num">${fmtBRL(s.emJogo)}</span></div>` : ""}<div class="card"><p class="lbl">${s.nOpen ? "Investido" : "Total investido"}</p><span class="num">${fmtBRL(s.apostado)}</span></div></div>
 <div class="lst" id="ent-list">${body}</div>`);
      if (buscaFx) MV.run(el, { ...MVB, c: "#ent-s" }, put);
      else if (digitando()) put();
      else
        MV.run(
          el,
          {
            k: "#ent-list .aglh, #ent-list .er, #ent-list .empty",
            id: x => x.dataset.id || "d" + (x.querySelector("b")?.textContent || ""),
            c: ".fbar .pill",
            cid: x => x.id.replace("clear", "date"),
            max: 160
          },
          put
        );
      byId("ent-s").onclick = () => {
        buscaFx = true;
        entradasSearchOpen = !entradasSearchOpen;
        if (!entradasSearchOpen) entradasTeamSearch = "";
        renderEntradas();
        buscaFx = false;
        if (entradasSearchOpen) byId("ent-q").focus();
      };
      if (byId("ent-q"))
        byId("ent-q").oninput = e => {
          entradasTeamSearch = e.target.value;
          clearTimeout(entradasSearchDebounce);
          entradasSearchDebounce = setTimeout(renderEntradas, 120);
        };
      if (byId("ent-date"))
        byId("ent-date").onclick = () =>
          pickDate(
            entradasFilterDate || todayIso(),
            d => {
              entradasFilterDate = d;
                    renderEntradas();
            }
          );
      byId("ent-mand").onclick = () => {
        entradasMandante = !entradasMandante;
        renderEntradas();
      };
      byId("ent-vis").onclick = () => {
        entradasVisitante = !entradasVisitante;
        renderEntradas();
      };
      if (byId("ent-clear"))
        byId("ent-clear").onclick = () => {
          entradasFilterDate = null;
            renderEntradas();
        };
      byId("ent-list").onclick = e => {
        const r = e.target.closest("[data-id]");
        if (!r) return;
        const b = state.bets.find(x => x.id === r.dataset.id);
        if (!b) return;
        const rs = e.target.closest("[data-rs]");
        if (rs) {
          settleBet(b, rs.dataset.rs);
          return;
        }
        openBet(b);
      };
      byId("ent-list").onkeydown = e => {
        if (e.key !== "Enter" || !e.target.matches("div.row.er")) return;
        const b = state.bets.find(x => x.id === e.target.dataset.id);
        if (b) openBet(b);
      };
    });
  }

  function resBtns() {
    return `<span class="rsv"><button type="button" class="w" data-rs="w">Ganhou</button><button type="button" data-rs="v">Devolvida</button><button type="button" class="l" data-rs="l">Perdeu</button></span>`;
  }

  function settleBet(b, k) {
    const st = Number(b.stake) || 0;
    if (k === "w") {
      const o = Number(b.oddManual);
      if (!(o > 1)) {
        openBet(b);
        return;
      }
      snapshotForUndo();
      b.retorno = Math.round(st * o * 100) / 100;
      b.oddManual = "";
    } else {
      snapshotForUndo();
      b.retorno = k === "v" ? st : 0;
    }
    persist();
    renderTabs();
    notifyUndoable(k === "w" ? "Entrada ganha" : k === "v" ? "Entrada devolvida" : "Entrada perdida");
  }


  let abriuEm = -1e9;
  const telaTopo = () => [...byId("layer").children].filter(x => !x.classList.contains("out")).pop();
  window.addEventListener(
    "click",
    e => {
      if (!e.isTrusted || performance.now() - abriuEm > (isDesk() ? 250 : 500)) return;
      const v = e.target.closest && e.target.closest("[data-close]"),
        t = telaTopo();
      if (v && t && t.contains(v)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true
  );
  function openFull(html) {
    abriuEm = performance.now();
    const el = document.createElement("div");
    el.className = "full";
    el.innerHTML = `<div class="fbox">${html}</div><i class="borda" aria-hidden="true"></i>`;
    byId("layer").appendChild(el);
    el.querySelectorAll(".body").forEach(x => (x.scrollTop = 0));
    document.documentElement.classList.add("ov-open", "fopen");
    el.addEventListener("click", e => {
      if (e.target !== el || !isDesk()) return;
      const x = el.querySelector("[data-close]");
      x ? x.click() : closeFull(el);
    });
    return el;
  }

  document.addEventListener(
    "click",
    e => {
      if (isDesk() && e.target.closest && e.target.closest(".sb [data-t]")) [...document.querySelectorAll("#layer .ovl:not(.out) [data-x],#layer .full:not(.out) [data-close]")].reverse().forEach(b => b.click());
    },
    true
  );

  function closeFull(el) {
    if (el.classList.contains("out")) return;
    el.classList.add("out");
    if (!document.querySelector("#layer .full:not(.out)")) document.documentElement.classList.remove("fopen");
    setTimeout(
      () => {
        el.remove();
        if (!byId("layer").children.length) document.documentElement.classList.remove("ov-open");
        healSoon(150);
      },
      isDesk() ? 220 : 400
    );
  }

  function certo(b) {
    if (!b) return;
    const s = MV.snap(b),
      css = { inset: 0, width: "auto", height: "auto", display: "grid", placeItems: "center", whiteSpace: "nowrap" };
    b.style.width = b.offsetWidth + "px";
    void b.offsetWidth;
    b.classList.add("done");
    b.innerHTML = icon("check", 24);
    MV.ghost(b, { ...s, el: document.createElement("span"), fill: true, css }, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.6 }], 140);
    MV.trace(b.firstElementChild, 300, 80);
  }

  function saveDone(el, fn) {
    certo(el.querySelector("#f-save"));
    setTimeout(() => {
      closeFull(el);
      fn();
    }, 420);
  }

  function saveSheet(sh, b, fn) {
    certo(b);
    setTimeout(() => {
      closeSheet(sh);
      setTimeout(fn, 200);
    }, 420);
  }

  function openSheet(title, inner) {
    const o = document.createElement("div");
    o.className = "ovl";
    o.innerHTML = `<div class="sheet" role="dialog" aria-label="${escapeHtml(title)}"><div class="hd"><button class="ib" data-x type="button" aria-label="Voltar">${icon("left", 22)}</button><h2>${escapeHtml(title)}</h2></div>${inner}<i class="borda" aria-hidden="true"></i></div>`;
    byId("layer").appendChild(o);
    document.documentElement.classList.add("ov-open");
    o.addEventListener("click", e => {
      if (e.target === o || e.target.closest("[data-x]")) closeSheet(o);
    });
    return o;
  }

  function closeSheet(o) {
    if (o.classList.contains("out")) return;
    o.classList.add("out");
    setTimeout(() => {
      o.remove();
      if (!byId("layer").children.length) document.documentElement.classList.remove("ov-open");
    }, o.classList.contains("ios") ? 320 : o.classList.contains("pop") ? 220 : o.classList.contains("topsh") ? 500 : 300);
  }

  function puxaFecha(o) {
    const sh = o.querySelector(".sheet"),
      ls = o.querySelector(".aglist");
    let y0 = null,
      dy = 0;
    sh.addEventListener("touchstart", e => (y0 = e.target.closest(".aglist") && ls.scrollTop > 0 ? null : e.touches[0].clientY), { passive: true });
    sh.addEventListener(
      "touchmove",
      e => {
        if (y0 === null || deskMQ.matches) return;
        dy = Math.max(0, e.touches[0].clientY - y0);
        if (dy && e.cancelable) e.preventDefault();
        sh.style.transition = "none";
        sh.style.transform = dy ? `translateY(${dy}px)` : "";
      },
      { passive: false }
    );
    const solta = () => {
      if (y0 === null) return;
      y0 = null;
      sh.style.transition = "";
      if (dy > 110) closeSheet(o);
      else sh.style.transform = "";
      dy = 0;
    };
    sh.addEventListener("touchend", solta);
    sh.addEventListener("touchcancel", solta);
  }

  function closeTopLayer() {
    const l = byId("layer");
    if (!l || !l.lastElementChild) return false;
    const t = l.lastElementChild;
    if (t.classList.contains("ovl")) closeSheet(t);
    else closeFull(t);
    return true;
  }

  function pickList(title, opts, cur, cb, o) {
    o = o || {};
    const sh = openSheet(
      title,
      `${o.search ? `<div class="srch">${icon("search", 18)}<input placeholder="Buscar" autocomplete="off" aria-label="Buscar"></div>` : ""}<div class="ls"></div>`
    );
    const ls = sh.querySelector(".ls"),
      inp = sh.querySelector(".srch input");
    const draw = q => {
      q = (q || "").trim().toLowerCase();
      const items = opts.filter(
        x =>
          !q || buscaBate(String(o.label ? o.label(x) : x), q)
      );
      let h = "";
      if (o.kind && q && !opts.some(x => x.toLowerCase() === q))
        h += `<button class="si" type="button" data-new="1" data-v="${escapeHtml(inp.value.trim())}" style="color:var(--ic)">${icon("plus", 20)}Cadastrar "${escapeHtml(inp.value.trim())}"</button>`;
      h += items
        .map(
          (x, i) =>
            (o.head && i === 0 && !q ? `<div class="pkh">${escapeHtml(o.head)}</div>` : "") +
            (o.divider && i === o.divider && !q ? (o.dividerLabel ? `<div class="pkh">${escapeHtml(o.dividerLabel)}</div>` : `<div class="si dis"></div>`) : "") +
            `<button class="si${x === cur ? " on" : ""}" type="button" data-v="${escapeHtml(x)}">${o.icon ? o.icon(x) : ""}<span class="grow">${escapeHtml(o.label ? o.label(x) : x)}</span>${x === cur ? icon("check", 20) : ""}</button>`
        )
        .join("");
      ls.innerHTML = h || `<div class="empty">Nada encontrado.</div>`;
    };
    draw("");
    if (inp) {
      inp.oninput = () => {
        clearTimeout(fvDeb);
        fvDeb = setTimeout(() => sh.isConnected && draw(inp.value), 120);
      };
      if (isDesk()) setTimeout(() => inp.focus(), 60);
    }
    ls.addEventListener("click", e => {
      const b = e.target.closest("[data-v]");
      if (!b) return;
      let v = b.dataset.v;
      if (b.dataset.new) {
        const list = o.kind === "campeonato" ? state.championships : state.clubs;
        ensureListed(list, v);
        persist();
        showToast(`"${v}" cadastrado`);
      }
      cb(v);
      closeSheet(sh);
    });
  }

  let toqueEl = null;
  document.addEventListener("pointerdown", e => (toqueEl = e.target), true);

  function dataNativa(cur, cb) {
    document.querySelectorAll(".natdt").forEach(x => x.remove());
    const i = document.createElement("input");
    i.type = "date";
    i.className = "natdt";
    i.value = cur || todayIso();
    const bt = toqueEl && toqueEl.closest && toqueEl.closest("button,[role=button],.hj");
    if (isDesk() && bt) {
      const r = bt.getBoundingClientRect();
      i.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;transform:none`;
    }
    i.setAttribute("aria-label", "Calendário");
    document.body.appendChild(i);
    const tira = () => setTimeout(() => i.isConnected && i.remove(), 400);
    i.addEventListener("change", () => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(i.value)) cb(i.value);
      tira();
    });
    i.addEventListener("blur", tira);
    i.focus({ preventScroll: true });
    try {
      if (i.showPicker) i.showPicker();
    } catch (e) {}
  }

  const mouseMQ = window.matchMedia("(hover:hover) and (pointer:fine)");
  let menuAberto = null;

  function abreMenu(ancora, cls, html, tecla) {
    if (menuAberto) menuAberto.fecha(true);
    const o = document.createElement("div");
    o.className = "mnf";
    o.innerHTML = `<div class="mnp ${cls}">${html}</div>`;
    document.body.appendChild(o);
    const p = o.firstElementChild,
      m = {
        p,
        fecha(ja) {
          if (menuAberto !== m) return;
          menuAberto = null;
          document.removeEventListener("keydown", tc, true);
          window.removeEventListener("resize", some);
          o.classList.add("out");
          setTimeout(() => o.remove(), ja ? 0 : 180);
        }
      },
      some = () => m.fecha(true),
      tc = e => {
        if (e.key === "Escape" || e.key === "Tab") m.fecha();
        else if (e.ctrlKey || e.metaKey || !tecla(e, m)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      },
      vivo = ancora && ancora.isConnected && ancora.getClientRects().length,
      a = vivo ? ancora.getBoundingClientRect() : { left: innerWidth / 2, right: innerWidth / 2, top: innerHeight / 3, bottom: innerHeight / 3, width: 0 },
      pai = vivo && ancora.parentElement.getBoundingClientRect(),
      meio = pai ? (pai.left + pai.right) / 2 + 1 : 0,
      M = 12,
      G = 6;
    if (cls === "mns") p.style.minWidth = Math.min(Math.max(a.width, 200), 420) + "px";
    const alto = Math.min(p.offsetHeight, 440),
      baixo = innerHeight - a.bottom - G - M,
      cima = a.top - G - M,
      sobe = baixo < alto && cima > baixo,
      w = p.offsetWidth,
      dir = a.left + w > innerWidth - M || (vivo && a.width < w && (a.left + a.right) / 2 > meio),
      h = Math.min(alto, Math.max(sobe ? cima : baixo, 160)),
      x = Math.max(M, Math.min(dir ? a.right - w : a.left, innerWidth - M - w)),
      y = Math.max(M, Math.min(sobe ? a.top - G - h : a.bottom + G, innerHeight - M - h));
    p.style.cssText += `;left:${x}px;top:${y}px;max-height:${h}px;transform-origin:${dir ? "right" : "left"} ${sobe ? "bottom" : "top"}`;
    o.addEventListener("pointerdown", e => e.stopPropagation());
    o.addEventListener("click", e => {
      e.stopPropagation();
      if (e.target === o) m.fecha();
    });
    o.addEventListener("contextmenu", e => e.preventDefault());
    document.addEventListener("keydown", tc, true);
    window.addEventListener("resize", some);
    menuAberto = m;
    return m;
  }

  function menuSelecao(s) {
    const ops = [...s.options].filter(x => !x.disabled),
      item = x => {
        const i = ops.indexOf(x);
        return i < 0 ? "" : `<button class="mni${x.selected ? " on" : ""}" type="button" role="option" aria-selected="${x.selected}" tabindex="-1" data-i="${i}">${x.selected ? icon("check", 17) : "<i></i>"}<span>${escapeHtml(x.textContent)}</span></button>`;
      },
      html = [...s.children].map(x => (x.tagName === "OPTGROUP" ? `<div class="mnh">${escapeHtml(x.label)}</div>${[...x.children].map(item).join("")}` : item(x))).join(""),
      chave = s.dataset.ns,
      dono = s.closest("label") || s;
    let foco = ops.findIndex(x => x.selected),
      txt = "",
      txtT = 0;
    const m = abreMenu(dono, "mns", `<div class="mnl" role="listbox" aria-label="${escapeHtml(s.getAttribute("aria-label") || "")}">${html}</div>`, (e, mn) => {
      const n = ops.length;
      if (e.key === "ArrowDown") vai(Math.min(n - 1, foco + 1));
      else if (e.key === "ArrowUp") vai(Math.max(0, foco - 1));
      else if (e.key === "Home") vai(0);
      else if (e.key === "End") vai(n - 1);
      else if (e.key === "Enter" || (e.key === " " && !txt)) foco >= 0 ? escolhe(foco) : mn.fecha();
      else if (e.key.length === 1) {
        clearTimeout(txtT);
        txtT = setTimeout(() => (txt = ""), 700);
        txt += e.key;
        const i = ops.findIndex(x => semAcento(x.textContent).startsWith(semAcento(txt)));
        if (i >= 0) vai(i);
      } else return false;
      return true;
    });
    const lista = m.p.firstElementChild,
      bs = [...m.p.querySelectorAll(".mni")],
      vai = i => {
        foco = i;
        bs.forEach((b, k) => b.classList.toggle("fo", k === i));
        bs[i].scrollIntoView({ block: "nearest" });
      },
      escolhe = i => {
        const v = ops[i].value,
          alvo = s.isConnected ? s : [...document.querySelectorAll(`.nsel[data-ns="${chave}"]`)].pop();
        m.fecha();
        if (!alvo || alvo.value === v) return;
        alvo.value = v;
        alvo.dispatchEvent(new Event("change", { bubbles: true }));
      };
    if (foco > 0) lista.scrollTop = bs[foco].offsetTop - lista.clientHeight / 2 + bs[foco].offsetHeight / 2;
    lista.addEventListener("pointermove", e => {
      const b = e.target.closest(".mni");
      if (b && Number(b.dataset.i) !== foco) {
        foco = Number(b.dataset.i);
        bs.forEach(x => x.classList.toggle("fo", x === b));
      }
    });
    lista.addEventListener("click", e => {
      const b = e.target.closest(".mni");
      if (b) escolhe(Number(b.dataset.i));
    });
  }
  const semAcento = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  document.addEventListener(
    "mousedown",
    e => {
      const s = e.target.closest && e.target.closest("select");
      if (!s || !mouseMQ.matches) return;
      e.preventDefault();
      if (e.button === 0 && !s.disabled) menuSelecao(s);
    },
    true
  );
  document.addEventListener(
    "keydown",
    e => {
      const s = e.target.closest && e.target.closest("select");
      if (!s || menuAberto || !mouseMQ.matches || !["Enter", " ", "ArrowDown", "ArrowUp", "F4"].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      menuSelecao(s);
    },
    true
  );

  function calendario(cur, cb) {
    let dia = cur || todayIso(),
      mes = dia.slice(0, 7);
    const mudaMes = n => {
        const d = new Date(mes + "-15T12:00");
        d.setMonth(d.getMonth() + n);
        mes = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
        pinta(n);
      },
      anda = n => {
        dia = addDays(dia, n);
        const de = mes;
        mes = dia.slice(0, 7);
        pinta(mes === de ? 0 : n);
      },
      grade = () => {
        const ini = new Date(mes + "-01T12:00"),
          vazio = (ini.getDay() + 6) % 7,
          n = new Date(ini.getFullYear(), ini.getMonth() + 1, 0).getDate();
        return `<div class="cldh"><b>${MONTHS[ini.getMonth()].replace(/^./, x => x.toUpperCase())} de ${ini.getFullYear()}</b><button type="button" class="ib flat" data-cm="-1" aria-label="Mês anterior">${icon("left", 20)}</button><button type="button" class="ib flat" data-cm="1" aria-label="Próximo mês">${icon("right", 20)}</button></div><div class="cldg cldw">${DOW.map(x => `<span>${x}</span>`).join("")}</div><div class="cldg cldd">${"<span></span>".repeat(vazio)}${[...Array(n)]
          .map((_, i) => {
            const d = mes + "-" + String(i + 1).padStart(2, "0");
            return `<button type="button" class="num${d === dia ? " on" : ""}${d === todayIso() ? " hoje" : ""}" data-cd="${d}">${i + 1}</button>`;
          })
          .join("")}${"<span></span>".repeat(42 - vazio - n)}</div>`;
      },
      bt = toqueEl && toqueEl.closest && toqueEl.closest("button,[role=button],.hj"),
      m = abreMenu(bt, "cld", grade(), e => {
        const p = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        if (p) anda(p);
        else if (e.key === "PageUp" || e.key === "PageDown") mudaMes(e.key === "PageUp" ? -1 : 1);
        else if (e.key === "Enter") pega(dia);
        else return false;
        return true;
      }),
      pega = d => {
        m.fecha();
        cb(d);
      },
      pinta = n => {
        m.p.innerHTML = grade();
        if (n) m.p.querySelector(".cldd").classList.add(n > 0 ? "slL" : "slR");
      };
    m.p.setAttribute("role", "group");
    m.p.setAttribute("aria-label", "Calendário");
    m.p.addEventListener("click", e => {
      const s = e.target.closest("[data-cm]"),
        d = e.target.closest("[data-cd]");
      if (s) mudaMes(Number(s.dataset.cm));
      if (d) pega(d.dataset.cd);
    });
  }

  function pickDate(cur, cb) {
    return mouseMQ.matches ? calendario(cur, cb) : dataNativa(cur, cb);
  }

  function topBar(mid, right) {
    return `<div class="top ftop bk"><button class="ib" data-close type="button" aria-label="Voltar">${icon("left", 22)}</button>${mid}${right || ""}</div>`;
  }

  function formShell(title, saveLbl, edit, delLbl) {
    return `<div class="body"><div class="wrap">${topBar(`<h1 class="ttl">${title}</h1>`)}<div class="fg" id="f-grid"></div></div></div>
 <div class="foot"><button class="btn p" id="f-save" type="button">${saveLbl}</button>${edit ? `<button class="btn r" id="f-del" type="button">${icon("trash", 18)}${delLbl}</button>` : ""}</div>`;
  }

  function fixGrid(g) {
    let c = 0;
    [...g.children].forEach(x => {
      if (x.classList.contains("fw")) {
        c = 0;
        return;
      }
      x.classList.toggle("l", c === 0);
      c = 1 - c;
    });
  }

  function nsel(k, grupos, cur, rot) {
    const op = x => `<option value="${escapeHtml(x[0])}"${x[0] === cur ? " selected" : ""}>${escapeHtml(x[1])}</option>`;
    const g = grupos.filter(x => x[1].length);
    return `<select class="nsel" data-ns="${k}" aria-label="${escapeHtml(rot)}">${g.some(x => x[1].some(y => y[0] === cur)) ? "" : `<option value="" selected disabled>Escolher</option>`}${g.map(x => (x[0] ? `<optgroup label="${escapeHtml(x[0])}">${x[1].map(op).join("")}</optgroup>` : x[1].map(op).join(""))).join("")}</select>`;
  }

  function scell(k, key, v, ph, grupos, cur) {
    return `<label class="fc fw nsw" data-k="${key}"><span class="fk">${k}</span><span class="fv${v ? "" : " ph"}">${escapeHtml(v || ph)}</span>${nsel(key, grupos, cur, k)}</label>`;
  }

  function finp(k, id, v, ph, mode, full, ro) {
    return `<label class="fc${full ? " fw" : ""}${ro ? " ro" : ""}"><span class="fk">${k}</span><input class="fv num" id="${id}" inputmode="${mode}" autocomplete="off" placeholder="${ph}" value="${escapeHtml(v)}"${ro ? ' readonly tabindex="-1"' : ""}></label>`;
  }

  function markMiss(el, miss) {
    el.querySelectorAll("#f-grid .fc, .anh [data-k]").forEach(c => {
      const inp = c.querySelector("input");
      const k = c.dataset.k || (inp && inp.id);
      c.classList.toggle("miss", miss.includes(k));
    });
  }

  function shakeBtn(b) {
    b.classList.remove("shake");
    void b.offsetWidth;
    b.classList.add("shake");
  }

  function fshow(k, html, full) {
    return `<div class="fc ro${full ? " fw" : ""}"><span class="fk">${k}</span><span class="fv">${html}</span></div>`;
  }

  function openBet(b, j, src) {
    const edit = !!b;
    if (!b && !j && !src) return;
    const d = b
      ? { ...b }
      : {
          ...(src ? { jogo: src.jogo || "", date: src.date || todayIso(), hora: src.hora || "", champ: src.champ || "", home: src.home || "", away: src.away || "", sofa: src.sofa || "" } : jogoBase(j)),
          placar: PLACAR_OPTIONS[0],
          pick: "",
          stake: state.stakeUnit,
          retorno: "",
          oddManual: ""
        };
    if (!d.placar) d.placar = PLACAR_OPTIONS[0];
    let stakeTxt = moneyTxt(d.stake),
      retTxt = d.retorno === "" || d.retorno === null || d.retorno === undefined ? "" : moneyTxt(d.retorno),
      oddTxt =
        d.oddManual !== undefined && d.oddManual !== null && d.oddManual !== "" ? Number(d.oddManual).toFixed(2) : "";
    const el = openFull(
      formShell(
        edit || src ? "" : "Nova entrada",
        edit ? "Salvar" : "Adicionar entrada",
        edit,
        "Excluir entrada"
      )
    );
    el.classList.add("two");
    el.querySelector(".ftop").insertAdjacentHTML("afterend", `<div id="an-h"></div>`);
    inBlock(el);
    el.querySelector("#an-f").closest(".anh").remove();
    el.classList.add("ent");
    const lado = document.createElement("div");
    lado.className = "enl";
    el.querySelector(".blk").prepend(lado);
    lado.append(el.querySelector("#an-h"));
    lado.insertAdjacentHTML("beforeend", `<div class="pxin" id="en-v"></div><div id="en-t"></div>`);
    peAoLado(el);
    let tgOpen = false;
    const info = anim => {
      const jv = jogoOfRow(d);
      remenda(el.querySelector("#en-v"), jv ? seguro(() => venueHtml(venueDb(jv) || VENUES[jv.id], jv)) + seguro(() => tvHtml(jv.id)) : "");
      remenda(el.querySelector("#en-t"), an ? tagsHtml(an, tgOpen, anim) : "");
    };
    const an = edit ? state.analyses.find(r => r.linkedBetId === b.id) : src || null;
    let LV = null,
      GL = null;
    const head = () => {
      const hd = el.querySelector("#an-h");
      const hh = evHead({
        ...linkInfo(d),
        date: d.date,
        kick: horaRow(d, d.hora || (an && an.hora) || ""),
        time: LV && LV.time ? LV.time : horaRow(d, d.hora || (an && an.hora) || ""),
        home: d.home,
        away: d.away,
        gl: LV && LV.gl,
        placar: LV ? LV.placar : "",
        pen: LV ? LV.pen : "",
        rh: LV ? LV.rh : 0,
        ra: LV ? LV.ra : 0,
        champ: d.champ,
        tag: an ? tagOf(an) : null,
        extra: seguro(() => legsHtml(jogoOfRow(d)))
      });
      MV.run(hd, { n: ".ang", nms: 450, up: true }, () => remenda(hd, hh, GL));
      hd.classList.toggle("jdlive", !!(LV && LV.live));
    };
    head();
    info();
    liveInto(el, d, (lv, gl) => {
      LV = lv;
      GL = gl;
      head();
    });
    lado.addEventListener("click", ev => {
      const t = ev.target.closest("[data-tg]"),
        abre = ev.target.closest("[data-tgopen]");
      if (t) return trocaTag(an, t.dataset.tg), info();
      if (abre || (tgOpen && !ev.target.closest(".jtpop"))) {
        tgOpen = !!abre && !tgOpen;
        info(tgOpen);
      }
      if (ev.target.closest("[data-tgnew]")) editTag(null, () => info());
    });
    el.querySelector("#an-h").addEventListener("click", ev => {
      const k = ev.target.closest("[data-rs]");
      if (!k) return;
      if (k.dataset.rs === "w" && !(Number(b.oddManual) > 1)) return showToast("Informe a odd para marcar como ganha");
      closeFull(el);
      settleBet(b, k.dataset.rs);
    });
    const calcNow = () =>
      betCalc({ stake: parseBRL(stakeTxt), retorno: retTxt.trim() === "" ? "" : parseBRL(retTxt), oddManual: oddTxt });
    const oddCell = () => {
      const c = calcNow();
      return c.autoOdd
        ? fshow("Odd", `<span class="num">${fmtOdd(c.odd)}</span>`)
        : finp("Odd", "f-odd", oddTxt, "0,00", "decimal");
    };
    const resCell = () => {
      const c = calcNow();
      const has = retTxt.trim() !== "";
      return fshow(
        "Resultado",
        has
          ? `<span class="num"><span class="dot ${dotCls(c.profit)}"></span>${sBRL(c.profit)}</span>`
          : `<span class="mut num">R$ 0,00</span>`
      );
    };
    const grid = () => {
      const g = el.querySelector("#f-grid");
      const placar = scell("Placar na entrada", "placar", d.placar, "", [["", PLACAR_OPTIONS.map(x => [x, x])]], d.placar),
        mercado = scell("Mercado", "pick", d.pick ? apostaLabel(d.pick, d.home, d.away).replace("AH ", "AH\u00a0") : "", "Escolher", [["Jogo todo", false], ["1º tempo", true]].map(g => [g[0], methods().filter(m => isHT(m) === g[1]).map(m => [m, apostaLabel(m, d.home, d.away).replace(/\s*\(1º Tempo\)\s*$/, "")])]), d.pick);
      g.innerHTML =
        (deskMQ.matches ? mercado + placar : placar + mercado) +
        finp("Stake", "f-stake", stakeTxt, "R$ 0,00", "decimal") +
        finp("Retorno", "f-ret", retTxt, "R$ 0,00", "decimal") +
        `<div id="f-odd-w" style="display:contents">${oddCell()}</div><div id="f-res-w" style="display:contents">${resCell()}</div>`;
      fixGrid2(g);
      bindInputs();
      head();
      if (tried) markMiss(el, missNow());
    };
    let tried = false;
    const missNow = () =>
      [!(parseBRL(stakeTxt) > 0) && "f-stake"].filter(Boolean);
    const fixGrid2 = g => {
      let c = 0;
      g.querySelectorAll(".fc").forEach(x => {
        if (x.classList.contains("fw")) {
          c = 0;
          return;
        }
        x.classList.toggle("l", c === 0);
        c = 1 - c;
      });
    };
    const refreshCalc = () => {
      const g = el.querySelector("#f-grid");
      const a = document.activeElement && document.activeElement.id;
      el.querySelector("#f-odd-w").innerHTML = oddCell();
      el.querySelector("#f-res-w").innerHTML = resCell();
      fixGrid2(g);
      const oi = el.querySelector("#f-odd");
      if (oi) {
        oi.oninput = e => {
          oddTxt = e.target.value;
          el.querySelector("#f-res-w").innerHTML = resCell();
          fixGrid2(g);
        };
        if (a === "f-odd") oi.focus();
      }
    };
    const bindInputs = () => {
      el.querySelector("#f-stake").oninput = e => {
        stakeTxt = e.target.value;
        refreshCalc();
        if (tried) markMiss(el, missNow());
      };
      el.querySelector("#f-ret").oninput = e => {
        retTxt = e.target.value;
        refreshCalc();
      };
      const oi = el.querySelector("#f-odd");
      if (oi)
        oi.oninput = e => {
          oddTxt = e.target.value;
          el.querySelector("#f-res-w").innerHTML = resCell();
          fixGrid2(el.querySelector("#f-grid"));
        };
    };
    grid();
    const muda = () => (el.isConnected ? grid() : deskMQ.removeEventListener("change", muda));
    deskMQ.addEventListener("change", muda);
    el.addEventListener("change", e => {
      const s = e.target.closest("#f-grid .nsel");
      if (!s) return;
      d[s.dataset.ns] = s.value;
      grid();
    });
    el.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) {
        if (el._back) el._back();
        closeFull(el);
      }
    });
    el.querySelector("#f-save").onclick = () => {
      d.stake = parseBRL(stakeTxt);
      d.retorno = retTxt.trim() === "" ? "" : parseBRL(retTxt);
      const c = betCalc(d);
      d.oddManual = c.autoOdd ? (b ? b.oddManual || "" : "") : oddTxt.trim() === "" ? "" : parseBRL(oddTxt);
      if (!d.home || !d.away || d.stake <= 0) {
        tried = true;
        markMiss(el, missNow());
        shakeBtn(el.querySelector("#f-save"));
        return;
      }
      if (edit) {
        snapshotForUndo();
        Object.assign(b, d);
        sortByDateDescInPlace(state.bets);
        persist();
      } else {
        const nb = { id: uid(), ...d };
        state.bets.unshift(nb);
        sortByDateDescInPlace(state.bets);
        if (src && state.analyses.includes(src)) {
          src.linkedBetId = nb.id;
          src.checked = true;
        }
        persist();
      }
      saveDone(el, () => renderTabs());
    };
    if (edit)
      el.querySelector("#f-del").onclick = () => {
        snapshotForUndo();
        state.bets = state.bets.filter(x => x.id !== b.id);
        const la = state.analyses.find(a => a.linkedBetId === b.id);
        if (la) {
          la.checked = false;
          la.linkedBetId = null;
        }
        persist();
        closeFull(el);
        renderTabs();
        notifyUndoable("Entrada excluída");
      };
  }

  function anRes(r) {
    if (!apostOn() || !r.linkedBetId) return "";
    const b = state.bets.find(x => x.id === r.linkedBetId);
    if (!b) return "";
    const c = betCalc(b);
    if (c.open) return `<span class="opn">em aberto</span>`;
    return `<span class="ares num" style="color:var(--${c.profit > 0 ? "pos" : c.profit < 0 ? "neg" : "muted"})">${sBRL(c.profit)}</span>`;
  }

  const TAG_COLORS = [
    ["azul", "#0a56f5"],
    ["azul-escuro", "#264d9e"],
    ["celeste", "#5da3ec"],
    ["ciano", "#2093b8"],
    ["roxo", "#7a3cf0"],
    ["lilás", "#ac9df0"],
    ["magenta", "#b73dba"],
    ["rosa", "#d83a96"],
    ["vermelho", "#e01f2b"],
    ["vinho", "#900d2c"],
    ["coral", "#f47b73"],
    ["laranja", "#fb7a0c"],
    ["âmbar", "#ec8f05"],
    ["amarelo", "#eebb00"],
    ["areia", "#d6b98c"],
    ["marrom", "#8a5a3c"],
    ["café", "#5b3a29"],
    ["grafite", "#374151"],
    ["cinza", "#9aa0ab"],
    ["prata", "#cbd5e1"],
    ["preto", "#111827"]
  ];
  const DUR = 120;

  function endOf(r) {
    const s = minOf(r.hora);
    if (!r.fim) return Math.min(s + DUR, 24 * 60);
    let e = minOf(r.fim);
    if (e <= s) e = 24 * 60;
    return e;
  }
  let agView = null,
    agDay = null,
    agTag = "",
    agSearch = "",
    agSearchOpen = false,
    agAnim = null,
    agPrevView = null,
    agPrevDay = null;
  const AG_VIEWS = ["semana", "dia", "lista"];

  function agGo(day, view) {
    const od = agDay;
    if (view && view !== agView) {
      const V = isDesk() ? AG_VIEWS : ["dia", "lista"];
      agAnim = V.indexOf(view) > V.indexOf(agView) ? "vr" : "vl";
      agView = view;
      toTop();
    }
    if (day && day !== od) {
      agDay = day;
      agAnim = "d";
      toTop();
    }
    renderAnalises();
  }

  const selRO = window.ResizeObserver ? new ResizeObserver(() => selSync()) : null;
  function agPlaceSel(el, d, anim) {
    const wk = el.querySelector(".agweek"),
      sel = el.querySelector(".agsel");
    if (!wk || !sel) return;
    sel.dataset.d = d;
    if (selRO && !wk.dataset.ro) {
      wk.dataset.ro = "1";
      selRO.observe(wk);
      wk.querySelectorAll(".agd").forEach(x => selRO.observe(x.querySelector(".w") || x));
    }
    const b = wk.querySelector(`[data-day="${d}"] b`);
    if (!b || !b.offsetWidth) return;
    const r = b.getBoundingClientRect(),
      w = wk.getBoundingClientRect(),
      tr = `translate(${r.left - w.left}px,${r.top - w.top}px)`;
    const alvo = [tr, r.width, r.height].join();
    if (sel.classList.contains("on") && sel.dataset.alvo === alvo) return;
    sel.dataset.alvo = alvo;
    if (!anim) sel.style.transition = "none";
    sel.style.transform = tr;
    sel.style.width = r.width + "px";
    sel.style.height = r.height + "px";
    sel.classList.add("on");
    if (!anim) {
      void sel.offsetWidth;
      sel.style.transition = "";
    }
  }

  function agMotion(el) {
    const k = el.querySelector(".k3");
    if (k) {
      const V = isDesk() ? AG_VIEWS : ["dia", "lista"];
      const pi = Math.max(0, V.indexOf(agPrevView || agView)),
        ni = Math.max(0, V.indexOf(agView));
      k.style.transition = "none";
      k.style.setProperty("--i", pi);
      void k.offsetWidth;
      k.style.transition = "";
      k.style.setProperty("--i", ni);
    }
    const same = agPrevDay && weekStart(agPrevDay) === weekStart(agDay) && agPrevDay !== agDay;
    if (same) {
      agPlaceSel(el, agPrevDay, false);
      requestAnimationFrame(() => agPlaceSel(el, agDay, true));
    } else agPlaceSel(el, agDay, false);
    const a = agAnim,
      body = el.querySelector(".agbody");
    if (a === "d") diaFx(el, agPrevDay, agDay);
    else if (a && body) {
      limpaFx(body);
      body.classList.add(a === "vr" ? "slL" : "slR");
      [...body.querySelectorAll(LINHAS)].slice(0, 24).forEach((x, i) => {
        x.style.setProperty("--pi", i);
        x.classList.add("pin2");
      });
    }
    agAnim = null;
    agPrevView = agView;
    agPrevDay = agDay;
  }

  function selSync() {
    document.querySelectorAll(".agweek .agsel").forEach(x => {
      const el = x.closest(".view");
      if (el && x.dataset.d) agPlaceSel(el, x.dataset.d, false);
    });
  }
  window.addEventListener("resize", selSync);
  if (document.fonts) {
    document.fonts.ready && document.fonts.ready.then(selSync);
    document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", selSync);
  }

  function tagIds(r) {
    if (!r) return [];
    if (Array.isArray(r.tags)) return r.tags;
    return r.tag ? [r.tag] : [];
  }

  function tagsOf(r) {
    return tagIds(r)
      .map(id => (state.tags || []).find(t => t.id === id))
      .filter(Boolean);
  }

  const TAG_MAX = 3;
  function comTag(r, id) {
    const l = tagsOf(r).map(t => t.id);
    return l.includes(id) ? l.filter(x => x !== id) : l.length < TAG_MAX ? [...l, id] : l;
  }

  function tagBt(r, t, at) {
    const l = tagsOf(r),
      on = l.includes(t),
      cheia = !on && l.length >= TAG_MAX;
    return `<button class="jtp${on ? " on" : ""}" type="button" ${at}="${t.id}" aria-pressed="${on}"${cheia ? ' disabled title="Máximo de 3 tags por partida"' : ""}${kst(t)}>${TAG_SVG(14)}<span>${escapeHtml(t.name)}</span></button>`;
  }

  function tagOf(r) {
    return tagsOf(r)[0] || null;
  }

  function tagIcos(r, s) {
    return tagsOf(r)
      .map(t => tagIco(t, s))
      .join("");
  }

  function tagsFull(r, s) {
    const l = tagsOf(r);
    return l.length ? `<span class="tgs">${l.map(t => tagFull(t, s)).join("")}</span>` : "";
  }

  function kst(t) {
    return t ? ` style="--k:${t.color}"` : "";
  }

  // Barra da tag: com mais de uma tag, divide a barra em partes iguais, uma cor por tag
  function kbar(r) {
    const l = tagsOf(r);
    if (!l.length) return "";
    if (l.length === 1) return ` style="--k:${l[0].color};--kv:linear-gradient(${l[0].color},${l[0].color});--kh:linear-gradient(${l[0].color},${l[0].color})"`;
    const st = l.map((t, i) => `${t.color} ${((i * 100) / l.length).toFixed(2)}% ${(((i + 1) * 100) / l.length).toFixed(2)}%`).join(",");
    return ` style="--k:${l[0].color};--kv:linear-gradient(to bottom,${st});--kh:linear-gradient(to right,${st})"`;
  }

  const TAG_SVG = s => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="M2.5 4.2A1.7 1.7 0 0 1 4.2 2.5h7.1c.45 0 .88.18 1.2.5l8.5 8.5a1.7 1.7 0 0 1 0 2.4l-7.1 7.1a1.7 1.7 0 0 1-2.4 0L3 12.5a1.7 1.7 0 0 1-.5-1.2z" fill="var(--k)"/><circle cx="7.4" cy="7.4" r="1.7" fill="var(--tgh, #fff)"/></svg>`;

  function tagIco(t, s) {
    return t ? `<span class="tgi"${kst(t)} data-ttip="${escapeHtml(t.name)}" aria-label="Tag: ${escapeHtml(t.name)}">${TAG_SVG(s || 16)}</span>` : "";
  }

  function tagFull(t, s) {
    return t ? `<span class="tgf"${kst(t)}>${TAG_SVG(s || 18)}<span>${escapeHtml(t.name)}</span></span>` : "";
  }

  function tagDot(t) {
    return tagIco(t, 16);
  }

  function methods() {
    return Array.isArray(state.methods) && (state.methods.length || state.methodsSet) ? state.methods : APOSTA_OPTIONS;
  }

  function isTbd(n) {
    return /^\s*(tbd|tba|tbc|a definir|to be (determined|confirmed))\b|\b(tbd|tba)\b|^(winner|loser|vencedor|perdedor)\b|^(primeiro|segundo) do grupo\b|\S ou \S/i.test(String(n || ""));
  }

  const SRX = () => `<button class="srx" type="button" aria-label="Limpar busca" tabindex="-1">${icon("x", 16)}</button>`;
  let srxRaf = 0;
  const srxFill = () => {
    srxRaf = 0;
    document.querySelectorAll(".srch").forEach(b => {
      if (!b.querySelector(".srx") && b.querySelector("input")) b.insertAdjacentHTML("beforeend", SRX());
    });
  };
  new MutationObserver(() => srxRaf || (srxRaf = requestAnimationFrame(srxFill))).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("pointerdown", e => e.target.closest && e.target.closest(".srx") && e.preventDefault(), true);
  document.addEventListener(
    "click",
    e => {
      const x = e.target.closest && e.target.closest(".srx");
      if (!x) return;
      e.preventDefault();
      e.stopPropagation();
      const i = x.parentElement.querySelector("input");
      if (!i) return;
      const id = i.id;
      i.value = "";
      i.dispatchEvent(new Event("input", { bubbles: true }));
      setTimeout(() => {
        const n = (id && byId(id)) || i;
        if (n && n.isConnected) n.focus();
      }, 160);
    },
    true
  );

  document.addEventListener("focusin", e => {
    const i = e.target;
    if (!i || i.tagName !== "INPUT" || !/^(text|search|tel|number|)$/.test(i.type || "") || i.id === "cs-q" || i.id === "cp-q" || i.id === "an-q") return;
    if (i.closest(".srch")) return;
    setTimeout(() => {
      try {
        i.select();
      } catch (x) {}
    }, 0);
  });

  const toqueMQ = window.matchMedia("(hover:none) and (pointer:coarse)");
  document.addEventListener("dragstart", e => {
    if (toqueMQ.matches && e.target && e.target.tagName === "IMG") e.preventDefault();
  });
  document.addEventListener("contextmenu", e => {
    if (toqueMQ.matches && e.target && !e.target.closest(".shci") && (e.target.tagName === "IMG" || !e.target.closest("input, textarea, [contenteditable]"))) e.preventDefault();
  });

  let tipEl = null;
  document.addEventListener("mouseover", e => {
    const x = e.target.closest && e.target.closest("[data-ttip]");
    if (!x) {
      if (tipEl) tipEl.classList.remove("on");
      return;
    }
    if (!tipEl) {
      tipEl = document.createElement("div");
      tipEl.className = "tipx";
      document.body.appendChild(tipEl);
    }
    tipEl.textContent = x.dataset.ttip;
    const r = x.getBoundingClientRect();
    tipEl.style.left = r.left + r.width / 2 + "px";
    tipEl.style.top = r.top - 8 + "px";
    tipEl.classList.add("on");
  });

  function teamOf(name) {
    const l = state.teams || [];
    return l.find(t => t.name === name && t.eid && TIMES[t.eid]) || l.find(t => t.name === name) || null;
  }

  function compOf(name) {
    return (state.comps || []).find(c => c.name === name) || null;
  }

  // Competição pelo nome (ou pelo código da liga) para mostrar a logo em qualquer lugar,
  // mesmo quando ela não está entre as competições salvas: procura nas ligas dos jogos, nos nomes do Sofascore e na lista da ESPN
  function compLook(name, sl) {
    const c = compOf(name);
    if (c && c.logo) return c;
    if (!sl && name) {
      const k = String(name).trim().toLowerCase();
      const eq = x => String(x || "").trim().toLowerCase() === k;
      sl = (c && c.slug) || (Object.keys(SOFA_COMP).find(x => eq(SOFA_COMP[x])) || "") || ((LIGAS.find(l => eq(l.nome)) || {}).slug || "") || ((ESPN_LEAGUES.find(e => eq(e[1]) || eq(e[4])) || [])[0] || "");
    }
    if (!sl) return c;
    const r = compRowOf(sl);
    return r && r.logo ? Object.assign({}, c || {}, r) : c;
  }

  const CREST_S = 24,
    CREST_L = 40;

  // Escudos escuros que somem no modo escuro: ganham contorno claro só eles. Para incluir outro, é só pôr o nome aqui.
  const CREST_DK = ["juventus", "preston north end", "preston", "oud-heverlee leuven", "oud heverlee leuven", "oh leuven", "tottenham", "tottenham hotspur"];
  const dkc = n => (CREST_DK.includes(String(n || "").trim().toLowerCase()) ? " dk" : "");

  var BANDEIRA_TXT = "Afeganistão:af,África do Sul:za,Albânia:al,Alemanha:de,Andorra:ad,Angola:ao,Antígua e Barbuda:ag,Arábia Saudita:sa,Argélia:dz,Argentina:ar,Armênia:am,Aruba:aw,Austrália:au,Áustria:at,Azerbaijão:az,Bahamas:bs,Bahrein:bh,Bangladesh:bd,Barbados:bb,Bélgica:be,Belize:bz,Benin:bj,Bermudas:bm,Bielorrússia:by,Bolívia:bo,Bósnia e Herzegovina:ba,Botsuana:bw,Brasil:br,Brunei:bn,Bulgária:bg,Burkina Faso:bf,Burundi:bi,Butão:bt,Cabo Verde:cv,Camarões:cm,Camboja:kh,Canadá:ca,Catar:qa,Cazaquistão:kz,Chade:td,Chile:cl,China:cn,Chipre:cy,Colômbia:co,Comores:km,Congo:cg,RD Congo:cd,Coreia do Norte:kp,Coreia do Sul:kr,Costa do Marfim:ci,Costa Rica:cr,Croácia:hr,Cuba:cu,Curaçao:cw,Dinamarca:dk,Djibuti:dj,Dominica:dm,Egito:eg,El Salvador:sv,Emirados Árabes Unidos:ae,Equador:ec,Eritreia:er,Escócia:gb-sct,Eslováquia:sk,Eslovênia:si,Espanha:es,Estados Unidos:us,Estônia:ee,Essuatíni:sz,Etiópia:et,Fiji:fj,Filipinas:ph,Finlândia:fi,França:fr,Gabão:ga,Gâmbia:gm,Gana:gh,Geórgia:ge,Gibraltar:gi,Grécia:gr,Guatemala:gt,Guiana:gy,Guiné:gn,Guiné Equatorial:gq,Guiné-Bissau:gw,Haiti:ht,Holanda:nl,Honduras:hn,Hong Kong:hk,Hungria:hu,Iêmen:ye,Ilhas Faroé:fo,Ilhas Salomão:sb,Índia:in,Indonésia:id,Inglaterra:gb-eng,Irã:ir,Iraque:iq,Irlanda:ie,Irlanda do Norte:gb-nir,Islândia:is,Israel:il,Itália:it,Jamaica:jm,Japão:jp,Jordânia:jo,Kosovo:xk,Kuwait:kw,Laos:la,Lesoto:ls,Letônia:lv,Líbano:lb,Libéria:lr,Líbia:ly,Liechtenstein:li,Lituânia:lt,Luxemburgo:lu,Macedônia do Norte:mk,Madagascar:mg,Malásia:my,Malawi:mw,Maldivas:mv,Mali:ml,Malta:mt,Marrocos:ma,Martinica:mq,Maurício:mu,Mauritânia:mr,México:mx,Mianmar:mm,Moçambique:mz,Moldávia:md,Mongólia:mn,Montenegro:me,Namíbia:na,Nepal:np,Nicarágua:ni,Níger:ne,Nigéria:ng,Noruega:no,Nova Caledônia:nc,Nova Zelândia:nz,Omã:om,País de Gales:gb-wls,Palestina:ps,Panamá:pa,Papua-Nova Guiné:pg,Paquistão:pk,Paraguai:py,Peru:pe,Polônia:pl,Porto Rico:pr,Portugal:pt,Quênia:ke,Quirguistão:kg,República Centro-Africana:cf,República Dominicana:do,República Tcheca:cz,Romênia:ro,Ruanda:rw,Rússia:ru,San Marino:sm,Santa Lúcia:lc,São Cristóvão e Névis:kn,São Tomé e Príncipe:st,São Vicente e Granadinas:vc,Senegal:sn,Serra Leoa:sl,Sérvia:rs,Singapura:sg,Síria:sy,Somália:so,Sri Lanka:lk,Sudão:sd,Sudão do Sul:ss,Suécia:se,Suíça:ch,Suriname:sr,Tailândia:th,Taiti:pf,Taiwan:tw,Tajiquistão:tj,Tanzânia:tz,Timor-Leste:tl,Togo:tg,Tonga:to,Trinidad e Tobago:tt,Tunísia:tn,Turcomenistão:tm,Turquia:tr,Ucrânia:ua,Uganda:ug,Uruguai:uy,Uzbequistão:uz,Vanuatu:vu,Venezuela:ve,Vietnã:vn,Zâmbia:zm,Zimbábue:zw,Afghanistan:af,Albania:al,Algeria:dz,Armenia:am,Australia:au,Austria:at,Azerbaijan:az,Bahrain:bh,Belarus:by,Belgium:be,Bolivia:bo,Bosnia and Herzegovina:ba,Bosnia-Herzegovina:ba,Botswana:bw,Brazil:br,Bulgaria:bg,Cameroon:cm,Canada:ca,Cape Verde:cv,Cape Verde Islands:cv,China PR:cn,Colombia:co,Comoros:km,DR Congo:cd,Congo DR:cd,Croatia:hr,Curacao:cw,Cyprus:cy,Czech Republic:cz,Czechia:cz,Denmark:dk,Dominican Republic:do,Ecuador:ec,Egypt:eg,England:gb-eng,Equatorial Guinea:gq,Estonia:ee,Ethiopia:et,Faroe Islands:fo,Finland:fi,France:fr,Gabon:ga,Gambia:gm,The Gambia:gm,Georgia:ge,Germany:de,Ghana:gh,Greece:gr,Guinea:gn,Guinea-Bissau:gw,Hungary:hu,Iceland:is,India:in,Indonesia:id,Iran:ir,Iraq:iq,Ireland:ie,Republic of Ireland:ie,Italy:it,Ivory Coast:ci,Côte d'Ivoire:ci,Cote d'Ivoire:ci,Japan:jp,Jordan:jo,Kazakhstan:kz,Kenya:ke,Kyrgyzstan:kg,Latvia:lv,Lebanon:lb,Liberia:lr,Libya:ly,Lithuania:lt,Luxembourg:lu,Malaysia:my,Mauritania:mr,Mexico:mx,Moldova:md,Morocco:ma,Mozambique:mz,Namibia:na,Netherlands:nl,Holland:nl,New Caledonia:nc,New Zealand:nz,Nicaragua:ni,Niger:ne,Nigeria:ng,North Korea:kp,Korea DPR:kp,North Macedonia:mk,Northern Ireland:gb-nir,Norway:no,Oman:om,Pakistan:pk,Palestine:ps,Panama:pa,Papua New Guinea:pg,Paraguay:py,Philippines:ph,Poland:pl,Puerto Rico:pr,Qatar:qa,Romania:ro,Russia:ru,Rwanda:rw,Saudi Arabia:sa,Scotland:gb-sct,Serbia:rs,Sierra Leone:sl,Singapore:sg,Slovakia:sk,Slovenia:si,Solomon Islands:sb,Somalia:so,South Africa:za,South Korea:kr,Korea Republic:kr,Spain:es,Sudan:sd,Sweden:se,Switzerland:ch,Syria:sy,Tahiti:pf,Tajikistan:tj,Tanzania:tz,Thailand:th,Trinidad and Tobago:tt,Tunisia:tn,Turkey:tr,Türkiye:tr,Turkiye:tr,Turkmenistan:tm,Ukraine:ua,United Arab Emirates:ae,UAE:ae,USA:us,United States:us,Uruguay:uy,Uzbekistan:uz,Vietnam:vn,Wales:gb-wls,Yemen:ye,Zambia:zm,Zimbabwe:zw,Czech Rep.:cz,Korea:kr,Côte d’Ivoire:ci,Bosnia & Herzegovina:ba,Trinidad & Tobago:tt,St. Kitts and Nevis:kn,St. Lucia:lc,St. Vincent and the Grenadines:vc,Antigua and Barbuda:ag,Bermuda:bm,Guyana:gy,Martinique:mq,Maldives:mv,Myanmar:mm,Cambodia:kh,Mongolia:mn,Chinese Taipei:tw,Mauritius:mu,Eswatini:sz,Lesotho:ls,Chad:td,Eritrea:er,Djibouti:dj,Central African Republic:cf,South Sudan:ss,Sao Tome and Principe:st,Bhutan:bt",
    BANDEIRA = null;
  function ehSelecoes(names) {
    const l = (names || []).filter(n => n && !isTbd(n));
    return l.length > 0 && l.filter(n => bandeira(n)).length / l.length >= 0.6;
  }

  const CLUBE_365 = /^365\d{4,}$/;
  const ehClube = (n, eid) => (eid && TIMES[eid] ? [TIMES[eid]] : eid ? [{ espn_id: eid }] : Object.values(TIMES).filter(t => t.nome === n)).some(t => CLUBE_365.test(t.espn_id) || !!t.estadio);
  function bandeira(name, eid) {
    if (!BANDEIRA_TXT) return "";
    if (!BANDEIRA) BANDEIRA = Object.fromEntries(BANDEIRA_TXT.split(",").map(x => x.split(":")));
    const k = String(name || "").replace(/\s*\((F|W)\)\s*$/i, "").replace(/\s+(Women|Feminino|W)$/i, "").replace(/\s+(Sub|U)-?\d{2}$/i, "").trim();
    return BANDEIRA[k] && !ehClube(name, eid) ? SUPABASE_URL + "/storage/v1/object/public/logos/bandeira/" + BANDEIRA[k] : "";
  }
  function vagaTimes(n) {
    if (!/\S ou \S/.test(n || "")) return [];
    const f = /\(F\)\s*$/.test(n) ? " (F)" : "";
    return String(n).replace(/\s*\(F\)\s*$/, "").split(" ou ").map(x => Object.values(TIMES).find(t => t.nome === x.trim() + f)).filter(Boolean).map(t => [t.espn_id, t.nome, t.logo]);
  }
  function timesDoJogo(j) {
    return [[j.mandante_id, j.mandante, j.mandante_logo], [j.visitante_id, j.visitante, j.visitante_logo]]
      .flatMap(x => (isTbd(x[1]) ? vagaTimes(x[1]) : [x]))
      .filter(([id, n]) => id && n && !timeSaiu(id, j))
      .map(([id, n, lg]) => ({ id: String(id), n, lg }));
  }
  function naVaga(j, eid) {
    return [j.mandante, j.visitante].some(n => vagaTimes(n).some(x => String(x[0]) === eid));
  }
  function imgLogo(src, fb, alt, cls) {
    return `<img${cls ? ` class="${cls}"` : ""} src="${escapeHtml(src)}" alt="" decoding="sync" referrerpolicy="no-referrer"${alt ? ` data-alt="${escapeHtml(alt)}"` : ""} data-fb="${encodeURIComponent(fb)}" onerror="ctrlImgErr(this)">`;
  }
  const ESCUDO_TEMA = /\/public\/logos\/team\/(1984)\/image$/;
  const imgClara = src => `<img class="lgl" src="${escapeHtml(src)}" alt="" decoding="sync" referrerpolicy="no-referrer" onerror="ctrlLgErr(this)">`;
  function crestVaga(name, s) {
    if (!isTbd(name)) return "";
    const p = String(name).split(" ou ").map(n => bandeira(n));
    if (p.length !== 2 || !p[0] || !p[1]) return `<span class="crest ckv" style="--s:${s}px"></span>`;
    return `<span class="crest flg meio" style="--s:${s}px">${p.map(f => imgLogo(f, "")).join("")}</span>`;
  }
  function crestFlag(name, s, eid) {
    const vg = crestVaga(name, s);
    if (vg) return vg;
    const f = bandeira(name, eid);
    if (!f) return "";
    const fb = `<b>${escapeHtml(initialsOf(name || "?"))}</b>`;
    return `<span class="crest flg" style="--s:${s}px">${imgLogo(f, fb)}</span>`;
  }

  let LOGO_IDX = null,
    LOGO_IDX_K = "";
  function logoDe(name, eid) {
    eid = String(eid || "");
    const ts = state.teams || [];
    if (eid) {
      const m = TIMES[eid];
      if (m && m.logo) return m.logo;
      const t = ts.find(x => x.eid === eid && x.logo);
      if (t) return t.logo;
    }
    const t = teamOf(name);
    if (t && t.logo) return t.logo;
    if (!eid && t && t.eid && TIMES[t.eid] && TIMES[t.eid].logo) return TIMES[t.eid].logo;
    const k = Object.keys(TIMES).length + ":" + JOGOS.length + ":" + ts.length;
    if (!LOGO_IDX || LOGO_IDX_K !== k) {
      LOGO_IDX_K = k;
      LOGO_IDX = new Map();
      const add = (n, l) => {
        const nk = normTeam(n);
        if (!nk || !l) return;
        if (!LOGO_IDX.has(nk)) LOGO_IDX.set(nk, l);
        else if (LOGO_IDX.get(nk) !== l) LOGO_IDX.set(nk, "");
      };
      Object.values(TIMES).forEach(m => add(m.nome, m.logo));
      JOGOS.forEach(j => {
        add(j.mandante, jlogo(j.mandante_id, j.mandante_logo));
        add(j.visitante, jlogo(j.visitante_id, j.visitante_logo));
      });
      JOGOS.forEach(j => {
        if (j.mandante_id && j.mandante_logo) LOGO_IDX.set("#" + j.mandante_id, j.mandante_logo);
        if (j.visitante_id && j.visitante_logo) LOGO_IDX.set("#" + j.visitante_id, j.visitante_logo);
      });
      ts.forEach(x => add(x.name, x.logo));
    }
    return (eid && LOGO_IDX.get("#" + eid)) || LOGO_IDX.get(normTeam(name)) || "";
  }

  function crest(name, s, exact, eid, logo) {
    s = exact ? s : (s || 0) > 30 ? CREST_L : CREST_S;
    const fl = crestFlag(name, s, eid);
    if (fl) return fl;
    const lg = logo || logoDe(name, eid);
    const src = lg ? lsrc(lg) : "";
    const fb = `<b>${escapeHtml(initialsOf(name || "?"))}</b>`;
    const claro = ESCUDO_TEMA.test(src) ? src : "";
    return `<span class="crest${dkc(name)}" style="--s:${s}px">${src ? (claro ? imgLogo(src + "/dark", fb, "", "lgd") + imgClara(claro) : imgLogo(src, fb)) : fb}</span>`;
  }

  function lsrc(l) {
    return /^https?:|^logos\//.test(l) ? l : "img/" + l;
  }

  // Logo da ESPN da competição, usada quando a principal (Sofascore) não carrega no aparelho
  function compAlt(c, src) {
    const e = c && c.slug && ESPN_LEAGUES.find(x => x[0] === c.slug);
    const alt = e && e[3] ? leagueLogo(e[3]) : "";
    return alt && alt !== src ? alt : "";
  }

  window.ctrlImgErr = function (img) {
    const box = img.parentNode;
    if (!box) return;
    if (!box.ctrlLogo) box.ctrlLogo = { u: img.src, h: box.innerHTML };
    try {
      const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
      if (sw && img.src) sw.postMessage({ tipo: "imgErro", url: img.src });
    } catch (e) {}
    const orig = /\/public\/logos\/((?:team|unique-tournament)\/\d+\/image(?:\/dark)?)$/.exec(img.src || "");
    if (orig) {
      img.src = "https://img.sofascore.com/api/v1/" + orig[1].replace(/^(team\/\d+\/image)\/dark$/, "$1");
      return;
    }
    const alt = img.getAttribute("data-alt");
    if (alt) {
      img.removeAttribute("data-alt");
      img.src = alt;
      return;
    }
    semLogo(img, box);
  };
  function semLogo(img, box) {
    if (!box.ctrlLogo) box.ctrlLogo = { u: img.src, h: box.innerHTML };
    box.innerHTML = decodeURIComponent(img.getAttribute("data-fb") || "");
    img.onerror = null;
    img.removeAttribute("src");
    esperaLogo(box.ctrlLogo.u, box);
  }
  const FALTA = new Map(),
    LOGO_ESPERA = [2000, 6000, 15000, 30000, 60000];
  function esperaLogo(u, box) {
    if (!FALTA.has(u)) FALTA.set(u, { l: new Set(), n: 0, t: 0 });
    const f = FALTA.get(u);
    f.l.add(box);
    if (!f.t) agendaLogo(u, f);
  }
  function agendaLogo(u, f) {
    f.t = setTimeout(() => tentaLogo(u), LOGO_ESPERA[Math.min(f.n++, LOGO_ESPERA.length - 1)]);
  }
  function tentaLogo(u) {
    const f = FALTA.get(u);
    if (!f) return;
    clearTimeout(f.t);
    f.t = -1;
    f.l.forEach(b => b.isConnected || f.l.delete(b));
    if (!f.l.size) return void FALTA.delete(u);
    carregaLogo(u).then(ok => {
      if (ok) voltaLogo(u);
      else if (FALTA.get(u) === f) agendaLogo(u, f);
    });
  }
  function voltaLogo(u) {
    const f = FALTA.get(u);
    if (!f) return;
    clearTimeout(f.t);
    FALTA.delete(u);
    f.l.forEach(b => {
      if (!b.ctrlLogo) return;
      b.innerHTML = b.ctrlLogo.h;
      b.ctrlLogo = null;
    });
  }
  function voltaLogos() {
    [...FALTA].forEach(([u, f]) => {
      f.n = 0;
      if (f.t !== -1) tentaLogo(u);
    });
  }
  window.addEventListener("online", voltaLogos);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && voltaLogos());
  document.addEventListener("load", e => e.target.nodeName === "IMG" && FALTA.has(e.target.src) && voltaLogo(e.target.src), true);
  const LOGO_PRAZO = 18000,
    LOGO_PARADA = 7000,
    parada = new WeakMap();
  setInterval(() => {
    if (document.visibilityState !== "visible") return;
    document.querySelectorAll(".crest img").forEach(i => {
      if (i.complete) return;
      const p = parada.get(i);
      if (!p || p.u !== i.src) return void parada.set(i, { u: i.src, t: Date.now() });
      if (Date.now() - p.t < LOGO_PARADA) return;
      if (i.classList.contains("lgl")) i.onerror();
      else if (i.parentNode) semLogo(i, i.parentNode);
    });
  }, 3000);
  function casaEscudos(vivo, novo) {
    const V = vivo.querySelectorAll(".crest"),
      N = novo.querySelectorAll(".crest");
    if (V.length !== N.length) return;
    V.forEach((v, i) => {
      if ((v.ctrlLogo ? v.ctrlLogo.h : v.innerHTML) !== N[i].innerHTML) v.replaceWith(N[i].cloneNode(true));
    });
  }

  // Competições com uma logo para cada modo (do próprio Sofascore): no escuro a versão "dark", com as partes pretas
  // em branco; no claro a normal. Copa do Mundo Feminina, Liga dos Campeões, Liga Europa, Conference League e Campeonato Escocês.
  const LOGO_TEMA = new Set(["290", "7", "679", "17015", "36"]);

  // Logo com versão própria para o modo claro: se ela não abrir, fica a do modo escuro
  window.ctrlLgErr = function (img) {
    const box = img.parentNode;
    if (box && !box.ctrlLogo) box.ctrlLogo = { u: box.querySelector("img").src, h: box.innerHTML };
    const orig = /\/public\/logos\/((?:team|unique-tournament)\/\d+\/image)$/.exec(img.src || "");
    if (orig) {
      img.src = "https://img.sofascore.com/api/v1/" + orig[1];
      return;
    }
    const d = img.parentNode && img.parentNode.querySelector(".lgd");
    if (d) d.classList.remove("lgd");
    img.remove();
    if (box) esperaLogo(img.src, box);
  };

  function compLogo(c, s, exact) {
    s = exact ? s : (s || 0) > 30 ? CREST_L : CREST_S;
    const fb = `<b>${icon("trophy", Math.round(s * 0.62))}</b>`;
    const src = c && c.logo ? lsrc(c.logo) : "";
    const alt = compAlt(c, src);
    let first = src || alt;
    const tm = /^(https:\/\/[^?]+\/unique-tournament\/(\d+)\/image)(\/dark)?$/.exec(first);
    const claro = tm && LOGO_TEMA.has(tm[2]) ? tm[1] : "";
    if (claro) first = claro + "/dark";
    return `<span class="crest cl" style="--s:${s}px">${first ? imgLogo(first, fb, src && alt, claro && "lgd") + (claro ? imgClara(claro) : "") : fb}</span>`;
  }

  let DE = {};
  function crestDe(r, k, s) {
    if (DE.r !== r || DE.l !== JOGOS) DE = { r, l: JOGOS, i: linkInfo(r) };
    const i = DE.i;
    return crest(r[k], s, false, k === "home" ? i.hid : i.aid);
  }

  function stackTeams(r, rh, ra) {
    return `<span class="agst"><span>${crestDe(r, "home", 24)}<em>${escapeHtml(r.home || "")}</em>${redsHtml(rh)}</span><span>${crestDe(r, "away", 24)}<em>${escapeHtml(r.away || "")}</em>${redsHtml(ra)}</span></span>`;
  }

  function betRow(b) {
    const c = betCalc(b);
    const sub = [b.champ, b.placar].filter(Boolean).map(escapeHtml).join(" | ");
    return `<div class="agr er nt${c.open ? " op" : ""}" role="button" tabindex="0" data-id="${b.id}"><span class="agrc">${crestDe(b, "home", 24)}${crestDe(b, "away", 24)}</span><span class="agri">${stackTeams(b)}<b>${escapeHtml(b.home || "")} <i>x</i> ${escapeHtml(b.away || "")}</b><span class="agmk">${escapeHtml(b.pick ? apostaLabel(b.pick, b.home, b.away) : "Sem mercado")}</span><span>${sub}${pendIco(b.id)}</span></span><span class="agrg">${c.odd !== null ? `<span class="agb num">odd ${fmtOdd(c.odd)}</span>` : ""}${c.open ? `<span class="opn">em aberto</span><span class="agb num">stake ${fmtBRL(Number(b.stake) || 0)}</span>` : `<span class="rv num ${dotCls(c.profit)}">${sBRL(c.profit)}</span>`}</span></div>`;
  }

  function sofaUrl(p) {
    return /^https?:/.test(p) ? p : "https://www.sofascore.com/pt/football/match/" + p;
  }

  let sofaApiOk = true;

  async function sofaApi(path) {
    for (const base of ["https://www.sofascore.com/api/v1/", "https://api.sofascore.com/api/v1/"]) {
      try {
        const r = await fetch(base + path, { credentials: "omit" });
        if (r.ok) return await r.json();
      } catch (e) {}
    }
    throw new Error("sofascore");
  }

  async function sofaTeamIdLive(name) {
    const known = sofaTeamId(name);
    if (known) return known;
    const j = await sofaApi("search/teams?q=" + encodeURIComponent(name));
    const l = (j.results || []).map(x => x.entity || x).filter(t => t && t.id && (!t.sport || t.sport.slug === "football") && !t.national && t.gender !== "F" && !/\b(u-?\d{2}|sub-?\d{2}|women|feminino|w)$/i.test(t.name || ""));
    const best = l.find(t => normTeam(t.name) === normTeam(name) || normTeam(t.shortName || "") === normTeam(name)) || l[0];
    if (!best) return null;
    const t = teamOf(name);
    if (t && !t.sf) {
      t.sf = t.sofa = "https://www.sofascore.com/pt/football/team/" + best.slug + "/" + best.id;
      persist();
    }
    return { slug: best.slug, id: best.id };
  }

  async function sofaEvent(home, away, date) {
    if (!sofaApiOk) return null;
    try {
      const h = await sofaTeamIdLive(home);
      if (!h) return null;
      const a = sofaTeamId(away);
      const target = date ? new Date(date + "T12:00").getTime() / 1000 : Date.now() / 1000;
      const evs = [];
      for (const kind of ["next", "last"]) {
        try {
          const j = await sofaApi("team/" + h.id + "/events/" + kind + "/0");
          evs.push(...(j.events || []));
        } catch (e) {
          if (kind === "next") throw e;
        }
      }
      const okAway = e => {
        const other = e.homeTeam && e.homeTeam.id === h.id ? e.awayTeam : e.homeTeam;
        if (!other) return false;
        if (a && other.id === a.id) return true;
        const n1 = normTeam(other.name),
          n2 = normTeam(away);
        return n1 === n2 || (n2.length > 3 && (n1.includes(n2) || n2.includes(n1)));
      };
      const l = evs.filter(okAway).sort((x, y) => Math.abs(x.startTimestamp - target) - Math.abs(y.startTimestamp - target));
      const e = l[0];
      if (!e || Math.abs(e.startTimestamp - target) > 3 * 86400) return null;
      const dt = new Date(e.startTimestamp * 1000);
      return {
        url: "https://www.sofascore.com/pt/football/match/" + e.slug + "/" + e.customId + "#id:" + e.id,
        date: isoDate(dt.getFullYear(), dt.getMonth(), dt.getDate()),
        t: pad2(dt.getHours()) + ":" + pad2(dt.getMinutes())
      };
    } catch (e) {
      sofaApiOk = false;
      return null;
    }
  }

  async function resolveSofa(home, away, date, hid, aid) {
    const ev = await sofaEvent(home, away, date);
    if (ev) return ev.url;
    try {
      if (!supabase || !supabase.functions) return "";
      // Vai com o id do Sofascore dos dois times: o servidor acha a partida exata pela agenda de cada um
      const h = sofaTeamId(home, hid),
        a = sofaTeamId(away, aid);
      return await sofaCall({ action: "link", home, away, date, hid: h ? h.id : null, aid: a ? a.id : null });
    } catch (e) {
      return "";
    }
  }

  const sofaTried = new Set();

  function fillSofaLinks() {
    const lo = addDays(todayIso(), -3),
      hi = addDays(todayIso(), 21);
    const todo = state.analyses.filter(r => r.home && r.away && r.date >= lo && r.date <= hi && !/#id:\d+/.test(r.sofa || "") && !sofaTried.has(r.id)).slice(0, 8);
    todo.forEach(r => sofaTried.add(r.id));
    (async () => {
      let n = 0;
      for (const r of todo) {
        const ev = await sofaEvent(r.home, r.away, r.date);
        if (!ev) {
          if (!sofaApiOk) break;
          continue;
        }
        r.sofa = ev.url;
        n++;
      }
      if (n) {
        persist();
        if (currentTab === "analises") renderAnalises();
      }
    })();
  }

  function sofaLink(r) {
    if (/^https:\/\/www\.sofascore\.com\/.*\/match\/.*#id:\d+/.test(r.sofa || "")) return r.sofa;
    if (r.sofa && !/^https?:/.test(r.sofa) && /#id:/.test(r.sofa)) return sofaUrl(r.sofa);
    return "";
  }

  function sofaA(r, cls, inner) {
    if (!r.home || !r.away) return "";
    if (r.date && (r.date < addDays(todayIso(), -1) || r.date > addDays(todayIso(), 7))) return "";
    // Sem os ids da ESPN dos times: pega do jogo da tabela (análise e entrada guardam o id do jogo)
    if ((!r.hid || !r.aid) && r.jogo) {
      const jj = JOGOS.find(x => x.id === String(r.jogo));
      if (jj) r = { ...r, hid: r.hid || jj.mandante_id, aid: r.aid || jj.visitante_id };
    }
    // Sempre a partida: o link exato do jogo; senão a página do confronto entre os dois times (feita com o id do Sofascore de cada um).
    // Nunca o perfil de um dos times; se faltar o id de algum time, busca a partida no primeiro toque.
    const href = sofaLink(r) || sofaMatchUrl(r.home, r.away, r.hid, r.aid);
    return `<a class="${cls}" href="${href || "#"}" target="_blank" rel="noopener" data-sfh="${escapeHtml(r.home)}" data-sfa="${escapeHtml(r.away)}" data-sfd="${escapeHtml(r.date || "")}"${href ? "" : ` data-sfr="1" data-sfi="${escapeHtml(r.hid || "")}" data-sfj="${escapeHtml(r.aid || "")}"`} aria-label="Abrir no Sofascore">${inner}</a>`;
  }

  // Link ainda sem endereço: busca em segundo plano e deixa pronto pro próximo toque (sem abrir página em branco)
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("a[data-sfr]");
    if (!a) return;
    e.preventDefault();
    if (a.dataset.busy) return;
    a.dataset.busy = "1";
    const home = a.dataset.sfh,
      away = a.dataset.sfa,
      day = a.dataset.sfd;
    showToast("Buscando a partida no Sofascore...");
    resolveSofa(home, away, day, a.dataset.sfi, a.dataset.sfj).then(u => {
      delete a.dataset.busy;
      if (!u) return showToast("Não encontrei essa partida no Sofascore");
      state.analyses.forEach(r => r.home === home && r.away === away && (r.date || "") === (day || "") && !/#id:/.test(r.sofa || "") && (r.sofa = u));
      state.bets.forEach(r => r.home === home && r.away === away && (r.date || "") === (day || "") && !/#id:/.test(r.sofa || "") && (r.sofa = u));
      persist();
      a.href = u;
      a.removeAttribute("data-sfr");
    });
  });

  const EXT = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>`;

  function minOf(h) {
    const m = String(h || "00:00").match(/(\d{1,2}):(\d{2})/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
  }

  function hhmm(m) {
    m = Math.min(m, 24 * 60);
    return pad2(Math.floor(m / 60)) + ":" + pad2(m % 60);
  }

  function weekStart(iso) {
    const d = new Date(iso + "T12:00");
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return isoDate(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function addDays(iso, n) {
    const d = new Date(iso + "T12:00");
    d.setDate(d.getDate() + n);
    return isoDate(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function outraSemana(iso, n) {
    const seg = addDays(weekStart(iso), n * 7),
      hoje = todayIso();
    return seg === weekStart(hoje) ? hoje : seg;
  }

  function agRows() {
    const piso = pisoVista();
    let rows = state.analyses.filter(r => !r.date || r.date >= piso);
    if (agTag === "_") rows = rows.filter(r => !tagIds(r).length);
    else if (agTag) rows = rows.filter(r => tagIds(r).includes(agTag));
    const q = agSearch.trim().toLowerCase();
    if (q) rows = rows.filter(r => [r.home, r.away, r.champ].some(x => buscaBate(x, q)));
    return rows;
  }

  function dayRows(all, d) {
    return all.filter(r => r.date === d).sort((a, b) => minOf(a.hora) - minOf(b.hora));
  }

  function clusters(list) {
    const out = [];
    let cur = null,
      end = -1;
    list.forEach(r => {
      const s = minOf(r.hora);
      if (cur && s < end) {
        cur.push(r);
        end = Math.max(end, endOf(r));
      } else {
        cur = [r];
        out.push(cur);
        end = endOf(r);
      }
    });
    return out;
  }

  function agResult(r) {
    if (!apostOn() || !r.linkedBetId) return "";
    const b = state.bets.find(x => x.id === r.linkedBetId);
    if (!b) return "";
    const c = betCalc(b);
    if (c.open) return `<span class="agb">na entrada</span>`;
    return `<span class="agb num ${c.profit > 0 ? "up" : c.profit < 0 ? "dn" : ""}">${sBRL(c.profit)}</span>`;
  }

  function agPlacar(r) {
    const j = jogoOfRow(r);
    if (!j) return null;
    const L = jst(j);
    const n = x => (x === null || x === undefined || x === "" ? "" : String(x));
    const h = n(L.hs !== undefined && L.hs !== "" ? L.hs : j.gols_m),
      a = n(L.as !== undefined && L.as !== "" ? L.as : j.gols_v);
    if (L.state === "pre" || h === "" || a === "") return null;
    return { h, a, gh: golDe(j, "h"), ga: golDe(j, "a"), lv: L.state === "in", rh: redsHtml(L.hr), ra: redsHtml(L.ar) };
  }

  function blockHtml(r, nomes, larg) {
    const p = agView !== "semana" || larg >= 150 ? agPlacar(r) : null,
      lado = k => {
        const h = k === "home";
        const c = crestDe(r, k, 18),
          g = p ? `<b class="agsc num${p.lv ? " lv" : ""}${(h ? p.gh : p.ga) ? " gol" : ""}">${escapeHtml(h ? p.h : p.a)}</b>` : "";
        return `<span class="agtm">${c}${nomes ? `<span>${escapeHtml(r[k])}</span>` : ""}${p ? (nomes ? (h ? p.rh : p.ra) : "") + g : ""}</span>`;
      },
      tg = tagIcos(r, 13);
    return `<button class="agk ${nomes ? "cn" : "ce"}" type="button" data-id="${r.id}"${kbar(r)}><span class="agt num">${golDe(jogoOfRow(r)) ? golT(larg >= 96 ? jst(jogoOfRow(r)).clock : "", "i") : horaRow(r, hhmm(minOf(r.hora)))}</span>${lado("home")}${lado("away")}${nomes && r.champ ? `<span class="agc">${escapeHtml(r.champ)}</span>` : ""}${tg ? `<span class="agtg">${tg}</span>` : ""}</button>`;
  }

  function groupHtml(g, lista) {
    const pares = g.map(r => {
      const p = agView === "semana" ? null : agPlacar(r);
      return `<span class="cgp" data-id="${r.id}"${kbar(r)}>${lista ? (golDe(jogoOfRow(r)) ? `<b class="num">${golT("", "i")}</b>` : `<b class="num">${horaRow(r, hhmm(minOf(r.hora)))}</b>`) : ""}${crestDe(r, "home", 18)}${p ? `<b class="agsm num${p.lv ? " lv" : ""}">${par2(p.h, p.a, p.gh, p.ga, "-")}</b>` : ""}${crestDe(r, "away", 18)}</span>`;
    });
    return `<button class="agk cg${lista ? " cl" : ""}" type="button" data-g="${g.map(r => r.id).join(",")}">${lista ? "" : `<span class="agt num">${g.some(r => golDe(jogoOfRow(r))) ? golT("", "i") : horaRow(g[0], hhmm(minOf(g[0].hora)))}<em>${g.length} jogos</em></span>`}<span class="cgs">${pares.join("")}<i class="cgm num"></i></span></button>`;
  }

  function pistas(l) {
    const fim = [],
      p = l.map(x => {
        let k = fim.findIndex(f => f <= x.s);
        if (k < 0) k = fim.length;
        fim[k] = x.e;
        return { ...x, k, w: 1 };
      });
    p.forEach(x => {
      while (x.k + x.w < fim.length && !p.some(y => y.k === x.k + x.w && y.s < x.e && y.e > x.s)) x.w++;
    });
    const L = fim.map((_, k) => Math.max(...p.filter(x => x.k === k).map(x => 0.4 + 0.6 * Math.ceil(x.rs.length / 2)))),
      t = L.reduce((a, b) => a + b, 0),
      soma = (a, b) => L.slice(a, b).reduce((x, y) => x + y, 0) / t;
    p.forEach(x => ((x.x = soma(0, x.k)), (x.f = soma(x.k, x.k + x.w))));
    return { p, n: fim.length, min: Math.min(...L) / t };
  }

  function placeCol(list, H, minH, larg, min) {
    return clusters(list)
      .map(g => {
        let q = pistas(g.map(r => ({ s: minOf(r.hora), e: endOf(r), rs: [r] })));
        if (q.n > Math.max(1, Math.floor(larg / min))) {
          const m = new Map();
          g.forEach(r => m.set(minOf(r.hora), (m.get(minOf(r.hora)) || []).concat(r)));
          q = pistas([...m].map(([s, rs]) => ({ s, rs, e: Math.max(...rs.map(endOf)) })));
          if (q.n > 1 && larg * q.min < (q.p.some(x => x.rs.length > 1) ? 72 : 64)) q = { p: [{ s: minOf(g[0].hora), e: Math.max(...g.map(endOf)), rs: g, x: 0, f: 1, lista: true }] };
        }
        return q.p
          .map(x => `<div class="agp" style="top:${((x.s - minH * 60) / 60) * H}px;height:${((x.e - x.s) / 60) * H - 4}px;left:${x.x * 100}%;width:${x.f * 100}%">${x.rs.length > 1 ? groupHtml(x.rs, x.lista) : blockHtml(x.rs[0], larg * x.f >= 128, larg * x.f)}</div>`)
          .join("");
      })
      .join("");
  }

  const AG_ESC = 26;
  function encaixaAgenda(el) {
    el.querySelectorAll(".agk.cn .agc").forEach(x => (x.hidden = false));
    [...el.querySelectorAll(".agk.cn")].filter(b => b.scrollHeight > b.clientHeight + 1).forEach(b => b.querySelector(".agc") && (b.querySelector(".agc").hidden = true));
    const l = [...el.querySelectorAll(".agk.ce, .agk.cg")].map(b => ({ b, w: b.clientWidth, h: b.clientHeight, g: b.classList.contains("cg"), n: b.querySelectorAll(".cgp").length, pl: b.querySelectorAll(".agsm, .agsc").length, tg: !!b.querySelector(".agtg") }));
    l.forEach(({ b, w, h, g, n, pl, tg }) => {
      if (!g) return b.style.setProperty("--z", Math.max(14, Math.min(AG_ESC, w - (pl ? 26 : 10), Math.floor((h - 34 - (tg ? 17 : 0)) / 2))) + "px");
      if (b.classList.contains("cl")) {
        const cabem = Math.floor((h - 10) / 25),
          fica = n > cabem ? cabem - 1 : n;
        b.style.setProperty("--z", Math.max(14, Math.min(19, Math.floor((w - 56 - (pl ? 24 : 0)) / 2))) + "px");
        b.style.setProperty("--l", Math.min(36, Math.floor((h - 10) / Math.min(n, cabem))) + "px");
        b.querySelectorAll(".cgp").forEach((x, i) => (x.hidden = i >= fica));
        b.querySelector(".cgm").textContent = fica < n ? "+" + (n - fica) : "";
        return;
      }
      const W = w - 16,
        A = h - 18 - (w < 104 ? 31 : 17),
        cabePl = !!pl && W >= 70,
        par = z => z * 2 + 4 + (cabePl ? 30 : 0),
        cols = (z, v) => Math.max(1, Math.floor((W + v) / (par(z) + v))),
        lins = z => Math.max(1, Math.floor((A + 8) / (z + 18)));
      b.classList.toggle("sp", !!pl && !cabePl);
      let z = AG_ESC,
        v = 14;
      while (z > 14 && cols(z, v) * lins(z) < n) v > 8 ? (v -= 2) : (z -= 2);
      const tot = cols(z, v) * lins(z),
        max = tot < n ? Math.max(1, tot - 1) : n,
        q = max < n ? max + 1 : n;
      b.style.setProperty("--z", z + "px");
      b.style.setProperty("--q", Math.ceil(q / Math.ceil(q / cols(z, v))));
      b.querySelectorAll(".cgp").forEach((x, i) => (x.hidden = i >= max));
      b.querySelector(".cgm").textContent = max < n ? "+" + (n - max) : "";
    });
  }

  function nowLine(d, H, minH, maxH) {
    if (d !== todayIso()) return "";
    const n = new Date(),
      m = n.getHours() * 60 + n.getMinutes();
    if (m < minH * 60 || m > maxH * 60) return "";
    return `<div class="agnow" style="top:${((m - minH * 60) / 60) * H}px"></div>`;
  }

  function gridHtml(days, all, H, larg, min) {
    const lists = days.map(d => dayRows(all, d)),
      flat = lists.flat(),
      cheio = lists.some(l => l.some(r => l.filter(x => minOf(x.hora) < endOf(r) && endOf(x) > minOf(r.hora)).length > 4));
    if (cheio) H += 14;
    let minH = 12,
      maxH = 21;
    if (flat.length) {
      minH = Math.max(0, Math.floor(Math.min(...flat.map(r => minOf(r.hora))) / 60));
      maxH = Math.min(24, Math.ceil(Math.max(...flat.map(endOf)) / 60));
    }
    let hrs = "",
      lines = "";
    for (let h = minH; h <= maxH; h++) {
      hrs += `<span style="top:${(h - minH) * H}px">${pad2(h)}:00</span>`;
      lines += `<i style="top:${(h - minH) * H}px"></i>`;
    }
    const total = (maxH - minH) * H;
    return `<div class="agg${cheio ? " den" : ""}" style="--cols:${days.length}"><div class="aghr" style="height:${total}px">${hrs}</div><div class="agcols" style="height:${total}px">${lines}${days
      .map((d, i) => `<div class="agcol" data-col="${d}">${placeCol(lists[i], H, minH, larg, min)}${nowLine(d, H, minH, maxH)}</div>`)
      .join("")}</div></div>`;
  }

  function agCompBlocks(rows) {
    const bl = [];
    rows.forEach(r => {
      const sl = linkInfo(r).slug || "",
        k = sl || r.champ || "",
        u = bl[bl.length - 1];
      if (u && u.k === k) u.rs.push(r);
      else bl.push({ k, sl, nm: sl ? ligaNome(sl) : r.champ || "", rs: [r] });
    });
    return bl
      .map(b => {
        const c = b.sl ? compRowOf(b.sl) : (state.comps || []).find(x => x.name === b.nm) || {};
        const inner = `${compLogo(c, 22)}<b>${escapeHtml(b.nm)}</b>`;
        const head = !b.nm ? "" : b.sl ? `<div class="jgh"><button class="jghl" type="button" data-cmp="${escapeHtml(b.sl)}" aria-label="Ver jogos de ${escapeHtml(b.nm)}">${inner}</button></div>` : `<div class="jgh"><span class="jghl">${inner}</span></div>`;
        return `${head}<div class="aglist jgl">${b.rs.map(r => listRow(r, true)).join("")}</div>`;
      })
      .join("");
  }

  function listRow(r, dt) {
    const sent = !!r.linkedBetId;
    const j = dt ? jogoOfRow(r) : null;
    const L = j ? jst(j) : null;
    const sc = L && L.state !== "pre" && L.hs !== undefined && L.hs !== "";
    const win = sc ? winnerOf(j, L) : "";
    const pen = sc && L.hp !== undefined && L.hp !== "" && L.ap !== undefined && L.ap !== "";
    const tm = j ? jogoTime(j) : `<span class="jghr">${escapeHtml(horaRow(r, r.hora || ""))}</span>`;
    const pl = sc ? `<span class="jgsc agsc num${L.state === "in" ? " lv" : ""}"><b class="${win === "a" ? "lo" : ""}${golC(j, "h")}">${pen ? `<small class="pen">(${escapeHtml(L.hp)})</small>` : ""}${escapeHtml(L.hs)}</b><b class="${win === "h" ? "lo" : ""}${golC(j, "a")}">${pen ? `<small class="pen">(${escapeHtml(L.ap)})</small>` : ""}${escapeHtml(L.as)}</b></span>` : "";
    return `<div class="agr${dt ? " agdt" : ""}" data-id="${r.id}"><span class="agrt num">${dt ? tm : escapeHtml(horaRow(r, r.hora || ""))}</span><span class="agrc">${crestDe(r, "home", 24)}${crestDe(r, "away", 24)}</span><span class="agri">${stackTeams(r, sc && L.hr, sc && L.ar)}<b>${escapeHtml(r.home)}${sc ? redsHtml(L.hr) : ""} <i>x</i> ${escapeHtml(r.away)}${sc ? redsHtml(L.ar) : ""}</b></span><span class="agrg">${dt ? pl : ""}${tagsOf(r).length ? `<span class="agti">${tagIcos(r, 16)}</span><span class="agtf">${tagsFull(r, 15)}</span>` : ""}${agResult(r)}</span><span class="agra">${sofaA(r, "ib flat sofa", EXT)}${apostOn() ? `<button class="send${sent ? " on" : ""}" type="button" data-send="${r.id}" aria-label="${sent ? "Abrir entrada" : "Ir para entradas"}">${icon(sent ? "check" : "send", 17)}</button>` : ""}</span></div>`;
  }

  // ===== Jogos (tabela jogos no Supabase, atualizada todo dia às 4h) =====
  let JOGOS = [],
    LIGAS = [],
    OCULTAS = new Set(),
    jogosAt = 0,
    jogosLoading = false;
  try {
    const c = JSON.parse(localStorage.getItem("ctrl.jogos") || "null");
    if (c) {
      JOGOS = (c.jogos || []).filter(j => j.data >= pisoVista());
      LIGAS = c.ligas || [];
    }
  } catch (e) {}

  // Nomes e escudos dos times no padrão do Sofascore (tabela jogos_times, ligada pelo id da ESPN)
  let TIMES = {};
  try {
    TIMES = JSON.parse(localStorage.getItem("ctrl.times") || "{}") || {};
  } catch (e) {}
  let GRAFIA = [];
  try {
    GRAFIA = JSON.parse(localStorage.getItem("ctrl.grafia") || "[]") || [];
  } catch (e) {}
  function grafiaTxt(t, esc) {
    let s = String(t || "");
    if (!s || !esc) return s;
    GRAFIA.filter(g => g.de && g.para && (g.escopo || []).includes(esc))
      .sort((a, b) => b.de.length - a.de.length)
      .forEach(g => {
        seguro(() => {
          s = s.replace(new RegExp("(^|[^\\p{L}])" + escapeRegex(g.de) + "(?![\\p{L}])", "gu"), (m, a) => a + g.para);
        });
      });
    return s;
  }
  function seguro(f) {
    try {
      return f() || "";
    } catch (e) {
      console.error(e);
      return "";
    }
  }

  // Logos guardadas na memória: carregadas antes de aparecer na tela, para a lista entrar inteira de uma vez
  const LOGO_MEM = new Map();
  function carregaLogo(u) {
    if (LOGO_MEM.has(u)) return LOGO_MEM.get(u).p;
    const im = new Image();
    im.referrerPolicy = "no-referrer";
    im.decoding = "async";
    const p = new Promise(ok => {
      const falha = () => {
        im.onload = im.onerror = null;
        im.removeAttribute("src");
        LOGO_MEM.delete(u);
        ok(false);
      };
      const t = setTimeout(falha, LOGO_PRAZO);
      im.onload = () => {
        clearTimeout(t);
        (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => ok(true));
      };
      im.onerror = () => {
        clearTimeout(t);
        falha();
      };
    });
    im.src = u;
    LOGO_MEM.set(u, { im, p });
    return p;
  }
  // Carrega as logos dos jogos dos dias pedidos e as que já estão na tela; com "espera", desiste depois desse tempo
  function preloadLogos(dias, espera) {
    const urls = new Set();
    (dias || []).forEach(d => {
      let h = "";
      try {
        h = JOGOS.filter(j => j.data === d)
          .map(j => jogoRow(j, true))
          .join("");
      } catch (e) {}
      for (const m of h.matchAll(/<img[^>]*? src="([^"]+)"/g)) urls.add(m[1].replace(/&amp;/g, "&"));
    });
    document.querySelectorAll("#app img[src]").forEach(i => urls.add(i.getAttribute("src")));
    const todas = Promise.all([...urls].filter(Boolean).map(carregaLogo));
    return espera ? Promise.race([todas, new Promise(ok => setTimeout(ok, espera))]) : todas;
  }

  function logosDosJogos(l, espera) {
    const h = new Set();
    l.forEach(j => {
      h.add(jogoCrest(j.mandante, jlogo(j.mandante_id, j.mandante_logo), j.mandante_id));
      h.add(jogoCrest(j.visitante, jlogo(j.visitante_id, j.visitante_logo), j.visitante_id));
      timesDoJogo(j).forEach(t => h.add(jogoCrest(t.n, jlogo(t.id, t.lg), t.id)));
    });
    new Set(l.map(j => j.slug)).forEach(sl => h.add(compLogo(compRowOf(sl), CREST_S)));
    const urls = new Set([...h].flatMap(x => [...x.matchAll(/<img[^>]*? src="([^"]+)"/g)].map(m => m[1].replace(/&amp;/g, "&"))));
    return Promise.race([Promise.all([...urls].map(carregaLogo)), new Promise(ok => setTimeout(ok, espera))]);
  }

  // Em segundo plano, baixa as bandeiras de todas as seleções e as logos dos jogos da semana (poucas por vez), para elas já estarem guardadas no aparelho
  let aquecido = false;
  function aquecerLogos() {
    if (aquecido || !JOGOS.length) return;
    aquecido = true;
    const urls = new Set(Object.values(TIMES).map(t => bandeira(t.nome, t.espn_id)));
    for (let i = -1; i <= 7; i++) {
      const d = addDays(todayIso(), i);
      let h = "";
      try {
        h = JOGOS.filter(j => j.data === d).map(j => jogoRow(j, true)).join("");
      } catch (e) {}
      for (const m of h.matchAll(/<img[^>]*? src="([^"]+)"/g)) urls.add(m[1].replace(/&amp;/g, "&"));
    }
    const fila = [...urls].filter(u => u && !LOGO_MEM.has(u));
    const vai = () => {
      const u = fila.shift();
      if (u) carregaLogo(u).then(vai);
    };
    for (let k = 0; k < 6; k++) vai();
  }

  function timeSofa(eid) {
    return (eid && TIMES[String(eid)]) || null;
  }

  // Troca nos times salvos (e nas análises e entradas) o nome antigo pelo do Sofascore; completa escudos que faltam.
  // Também usa o logo das competições da tabela jogos_ligas quando ele é um endereço completo.
  function sofaNames() {
    if (!state) return false;
    let ch = false;
    (state.teams || []).slice().forEach(t => {
      const m = timeSofa(t.eid);
      if (!m) return;
      if (m.nome && t.name !== m.nome) {
        renameTeamIn(state, t.name, m.nome);
        ch = true;
      }
      const t2 = state.teams.find(x => x.name === m.nome && String(x.eid) === String(t.eid)) || state.teams.find(x => x.name === m.nome && !x.eid) || t;
      // Escudo do Sofascore no lugar do da ESPN (o da ESPN às vezes é antigo, de outra cor ou vazado)
      if (m.logo && t2.logo !== m.logo && !/^logos\//.test(t2.logo || "")) {
        t2.logo = m.logo;
        ch = true;
      }
    });
    (state.comps || []).forEach(c => {
      const l = c.slug && LIGAS.find(x => x.slug === c.slug);
      if (l && /^https?:/.test(l.logo || "") && c.logo !== l.logo) {
        c.logo = l.logo;
        ch = true;
      }
      if (l && l.nome && c.name !== l.nome && !SOFA_COMP[c.slug]) {
        const from = c.name;
        c.name = l.nome;
        (state.analyses || []).concat(state.bets || []).forEach(r => r.champ === from && (r.champ = l.nome));
        ch = true;
      }
    });
    if (ch) applyOverrides(state);
    return ch;
  }

  // Competição tirada do app (sem jogos agendados) sai da conta junto com as equipes que só jogavam nela.
  // Equipe que aparece em entrada ou análise continua guardada, para o escudo seguir aparecendo nelas.
  function limparCompsRemovidas() {
    if (!state || !LIGAS.length) return false;
    const ok = new Set(LIGAS.map(l => l.slug));
    const fora = (state.comps || []).filter(c => c.slug && !ok.has(c.slug));
    const favFora = (state.favComps || []).some(sl => !ok.has(sl));
    if (!fora.length && !favFora) return false;
    state.comps = (state.comps || []).filter(c => !fora.includes(c));
    state.favComps = (state.favComps || []).filter(sl => ok.has(sl));
    const ficaEid = new Set(),
      ficaNome = new Set();
    state.comps.forEach(c => {
      (c.teams || []).forEach(n => ficaNome.add(normTeam(n)));
      (c.eids || []).forEach(e => e && ficaEid.add(String(e)));
    });
    const saiEid = new Set(),
      saiNome = new Set();
    fora.forEach(c =>
      (c.teams || []).forEach((n, i) => {
        const e = String((c.eids || [])[i] || "");
        if ((e && ficaEid.has(e)) || ficaNome.has(normTeam(n))) return;
        if (e) saiEid.add(e);
        saiNome.add(normTeam(n));
      })
    );
    const sai = (n, e) => (e ? saiEid.has(String(e)) : saiNome.has(normTeam(n)));
    state.favTeams = (state.favTeams || []).filter(k => !(k[0] === "#" ? saiEid.has(k.slice(1)) : saiNome.has(normTeam(k))));
    const usados = new Set();
    (state.bets || []).concat(state.analyses || []).forEach(r => [r.home, r.away].forEach(n => n && usados.add(normTeam(n))));
    state.teams = (state.teams || []).filter(t => !sai(t.name, t.eid) || usados.has(normTeam(t.name)));
    return true;
  }

  function coveredSlugs() {
    return LIGAS.length ? LIGAS.filter(l => l.ativo !== false).map(l => l.slug) : DEFAULT_COMPS;
  }

  function ligaRow(sl) {
    const l = LIGAS.find(x => x.slug === sl);
    return l ? [l.slug, l.nome, l.pais || "", l.logo || "", l.nome, 0] : null;
  }

  // Espera no máximo ms; se passar disso, segue sem travar a tela
  function withTimeout(pr, ms) {
    return Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
  }

  // ===== Programação de TV (onde passam os jogos) =====
  // Vem da tabela jogos_tv, preenchida no servidor pela rotina programacao-sync (lê o futnatv.net,
  // de hoje até o mesmo dia da semana que vem) e já ligada a cada jogo do app (jogo_id).
  let TV = {};
  try {
    TV = JSON.parse(localStorage.getItem("ctrl.tv") || "{}") || {};
  } catch (e) {
    TV = {};
  }
  // "SporTV, Record News e YouTube (CazéTV)" vira ["SporTV", "Record News", "YouTube (CazéTV)"]
  // Sinais que o site deixa no lugar de um canal ainda não definido (exemplo: "<>") ficam de fora
  // Vários canais dentro do mesmo parênteses viram canais separados:
  // "YouTube (GE TV e CazéTV)" vira "YouTube (GE TV), YouTube (CazéTV)", para agrupar certo na visão por canal
  function tvAbrir(s) {
    return String(s || "").replace(/([^,()]*?)\s*\(([^()]*)\)/g, (m, pre, dentro) => {
      const l = dentro.split(/\s*,\s*|\s+e\s+/).map(x => x.trim()).filter(Boolean);
      if (l.length < 2) return m;
      const p = pre.trim();
      return l.map(x => (p ? p + " (" + x + ")" : x)).join(", ");
    });
  }
  function tvCanais(s) {
    return [
      ...new Set(
        tvAbrir(s)
          .split(/\s*,\s*|\s+e\s+/)
          .map(x => x.replace(/[<>]/g, "").replace(/\s+/g, " ").trim())
          .filter(x => /[\p{L}\p{N}]/u.test(x))
      )
    ];
  }
  // Lista de canais em texto: "SporTV, Record News e YouTube (CazéTV)"
  function tvTexto(s) {
    const l = tvCanais(s),
      k = x => x.normalize("NFD").replace(/[^a-z0-9]/gi, "").toLowerCase(),
      yt = x => (/^youtube \((.+)\)$/i.exec(x) || [])[1],
      par = x => l.some(y => yt(y) && k(yt(y)) === k(x));
    return l
      .filter(x => !(yt(x) && l.some(y => k(y) === k(yt(x)))))
      .map(x => (par(x) ? x + " (TV e YouTube)" : x))
      .join(" | ");
  }
  function tvHtml(id) {
    const c = id && tvTexto(TV[id] || (JOGOS.find(j => j.id === String(id)) || {}).canais);
    if (!c) return "";
    return `<div class="jdinfo"><div class="jdir"><span>Onde assistir</span><b class="tvb">${icon("tv", 16)}${escapeHtml(c)}</b></div></div>`;
  }

  // Dias de jogos guardados: de ontem até seis meses para frente
  const JOGOS_DIAS = 186;

  // Jogos de ontem até 14 dias: carregados sempre (a cada 15 minutos).
  // Do 15º dia até seis meses: carregados em segundo plano, no máximo a cada 6 horas (usados na busca e nos dias distantes).
  let FAR = [],
    farAt = 0,
    farLoading = false;

  async function jogosRange(lo, hi) {
    const PG = 1000;
    const page = i => withTimeout(supabase.from("jogos").select("*").gte("data", lo).lte("data", hi).order("inicio", { ascending: true }).range(i * PG, i * PG + PG - 1), 15000);
    const a = await page(0);
    let rows = !a.error && a.data ? a.data : null;
    for (let i = 1; rows && rows.length === i * PG && i < 30; i++) {
      const r = await page(i).catch(() => null);
      if (!r || r.error || !r.data) break;
      rows = rows.concat(r.data);
    }
    return mostra(rows);
  }

  // Junta à lista jogos vindos do banco (dias passados, tela da competição ou do time), trocando os que já estavam
  function guardaJogos(rows) {
    mergeJogos(rows.filter(x => aVista(x) && !JOGOS.some(y => y.id === x.id)));
  }

  function mergeJogos(rows) {
    if (!rows || !rows.length) return;
    const m = new Map(JOGOS.map(j => [j.id, j]));
    rows.forEach(r => m.set(r.id, r));
    JOGOS = [...m.values()];
  }

  // Dias antes de ontem: busca a semana inteira no banco na primeira vez que aparece na tela
  const pastWeeks = {};
  function ensurePast(day) {
    if (!supabase || !day || day >= addDays(todayIso(), -1)) return false;
    const ws = weekStart(day);
    if (pastWeeks[ws]) return pastWeeks[ws] === 1;
    pastWeeks[ws] = 1;
    jogosRange(ws, addDays(ws, 6))
      .then(rows => {
        pastWeeks[ws] = rows ? 2 : 0;
        mergeJogos(rows);
        if (currentTab === "jogos" && weekStart(jgDay || todayIso()) === ws) renderJogos();
        if (rows && currentTab === "analises" && weekStart(agDay || todayIso()) === ws) renderAnalises();
      })
      .catch(() => (pastWeeks[ws] = 0));
    return true;
  }

  async function loadFar(force) {
    if (farLoading || !supabase || (!force && Date.now() - farAt < 6 * 3600000)) return;
    farLoading = true;
    try {
      const rows = await jogosRange(addDays(todayIso(), 15), addDays(todayIso(), JOGOS_DIAS));
      if (rows) {
        FAR = rows;
        farAt = Date.now();
        const lim = addDays(todayIso(), 14);
        JOGOS = JOGOS.filter(j => j.data <= lim).concat(FAR);
        if (autoAgenda() && currentTab === "analises") renderAnalises();
        if (currentTab === "jogos") refreshJogosView();
      }
    } catch (e) {
    } finally {
      farLoading = false;
    }
  }

  async function loadJogos(force) {
    if (jogosLoading || !supabase || (!force && Date.now() - jogosAt < 15 * 60000)) return;
    jogosLoading = true;
    try {
      const ws0 = weekStart(todayIso()),
        lo = addDays(ws0, -7),
        hi = addDays(todayIso(), 14);
      const [rows, b, tm, tv, gr] = await Promise.all([
        jogosRange(lo, hi),
        withTimeout(supabase.from("jogos_ligas").select("*").order("ordem", { ascending: true }), 15000),
        withTimeout(supabase.from("jogos_times").select("espn_id,nome,logo,sofa_id,estadio,estadio_cidade,estadio_pais,tecnico,tecnico_ant,tecnico_desde").range(0, 4999), 15000).catch(() => null),
        withTimeout(supabase.from("jogos_tv").select("jogo_id,canais").not("jogo_id", "is", null).range(0, 4999), 15000).catch(() => null),
        withTimeout(supabase.from("grafia").select("de,para,escopo"), 15000).catch(() => null)
      ]);
      if (gr && !gr.error && gr.data) {
        GRAFIA = gr.data;
        try {
          localStorage.setItem("ctrl.grafia", JSON.stringify(GRAFIA));
        } catch (e) {}
      }
      if (tv && !tv.error && tv.data) {
        TV = {};
        tv.data.forEach(t => tvTexto(t.canais) && (TV[t.jogo_id] = t.canais));
        try {
          localStorage.setItem("ctrl.tv", JSON.stringify(TV));
        } catch (e) {}
      }
      if (tm && !tm.error && tm.data) {
        TIMES = {};
        tm.data.forEach(t => (TIMES[t.espn_id] = t));
        try {
          localStorage.setItem("ctrl.times", JSON.stringify(TIMES));
        } catch (e) {}
      }
      if (!b.error && b.data) {
        OCULTAS = new Set(b.data.filter(l => l.ativo === false).map(l => l.slug));
        LIGAS = b.data.filter(l => l.ativo !== false);
      }
      if (rows) JOGOS = mostra(rows.concat(FAR.filter(j => j.data > hi), JOGOS.filter(j => j.data < lo)));
      if (rows) pastWeeks[ws0] = pastWeeks[lo] = 2;
      setTimeout(() => loadFar(force), 1500);
      setTimeout(aquecerTabelas, 4000);
      // A busca de times no Sofascore pelo celular foi desligada: o Sofascore recusa os pedidos vindos do app.
      // O vínculo fica na tabela jogos_times, feito fora do app.
      jogosAt = tm && !tm.error && tm.data ? Date.now() : Date.now() - 14 * 60000;
      const nm = sofaNames();
      const lp = limparCompsRemovidas();
      if (syncTeamsSofa() || nm || lp) persist();
      try {
        const lim = addDays(todayIso(), 14);
        localStorage.setItem("ctrl.jogos", JSON.stringify({ jogos: JOGOS.filter(j => j.data <= lim && j.data >= lo), ligas: LIGAS }));
      } catch (e) {}
      const div2 = sl => /\.2$/.test(sl);
      // Favoritos começam vazios: só entra o que a pessoa marcar
      if (!state.favInit && LIGAS.length) {
        state.favComps = state.favComps || [];
        state.favTeams = state.favTeams || [];
        migrateFavTeams();
        state.favInit = true;
        state.favInit2 = true;
        persist();
      } else if (state.favInit && !state.favInit2) {
        state.favComps = (state.favComps || []).filter(sl => !div2(sl));
        state.favInit2 = true;
        persist();
      }
      if (migrateFavTeams()) persist();
      syncStarred();
      autoAgenda();
      preloadLogos([todayIso()]);
      setTimeout(aquecerLogos, 2500);
      if (currentTab === "analises") renderAnalises();
      if (currentTab === "jogos") refreshJogosView();
      if (currentTab === "tv") renderTv();
    } catch (e) {
    } finally {
      jogosLoading = false;
    }
  }

  function jogoTeam(name, eid, logo) {
    if (isTbd(name)) return name;
    const m = timeSofa(eid);
    if (m && m.nome) name = m.nome;
    logo = logo || (m && m.logo) || "";
    let t = (state.teams || []).find(x => x.eid && x.eid === String(eid)) || teamOf(name);
    if (!t) {
      t = { name, logo: logo || "", eid: String(eid || "") };
      state.teams.push(t);
    } else {
      if (!t.eid && eid) t.eid = String(eid);
      if (!t.logo && logo) t.logo = logo;
    }
    return t.name;
  }

  // Perfil da competição no Sofascore: o id vem do logo do Sofascore (unique-tournament/ID) e o país vira a categoria do link
  const SOFA_CAT = { Europa: "europe", "América do Sul": "south-america", Mundo: "world", Brasil: "brazil", Inglaterra: "england", Espanha: "spain", "Itália": "italy", Alemanha: "germany", "França": "france", Portugal: "portugal", Holanda: "netherlands", Argentina: "argentina", "Estados Unidos": "usa", "Arábia Saudita": "saudi-arabia", Escócia: "scotland", Bélgica: "belgium", Turquia: "turkey", México: "mexico", Chile: "chile", Uruguai: "uruguay", Colômbia: "colombia", Paraguai: "paraguay", Equador: "ecuador", Peru: "peru", Bolívia: "bolivia", Venezuela: "venezuela", Japão: "japan", Áustria: "austria", Grécia: "greece", Suécia: "sweden", Dinamarca: "denmark", Noruega: "norway", Rússia: "russia", China: "china", Austrália: "australia", África: "africa", Ásia: "asia", Concacaf: "north-central-america" };

  function sofaCompUrl(sl) {
    const l = LIGAS.find(x => x.slug === sl),
      c = (state.comps || []).find(x => x.slug === sl);
    const src = [l && l.logo, c && c.logo].find(x => /unique-tournament\/\d+/.test(x || ""));
    if (!src) return "";
    const id = src.match(/unique-tournament\/(\d+)/)[1];
    const e = ESPN_LEAGUES.find(x => x[0] === sl);
    const pais = (l && l.pais) || (c && c.country) || (e && e[2]) || "";
    const nome = SOFA_COMP[sl] || (l && l.nome) || ligaNome(sl);
    return "https://www.sofascore.com/pt/football/tournament/" + (SOFA_CAT[pais] || "world") + "/" + (sofaSlug(nome) || "tournament") + "/" + id;
  }

  // Ordem das competições (favoritas e não favoritas): primeiro as mundiais, depois as continentais,
  // depois por país em ordem alfabética (em português); dentro do mesmo país, na ordem do cadastro e pelo nome.
  const CONTINENTAL = ["Mundo", "Europa", "América do Sul", "Concacaf", "África", "Ásia"];
  function paisDe(sl) {
    const l = LIGAS.find(x => x.slug === sl),
      c = (state.comps || []).find(x => x.slug === sl),
      e = ESPN_LEAGUES.find(x => x[0] === sl);
    return (l && l.pais) || (c && c.country) || (e && e[2]) || "";
  }
  function compCmp(a, b) {
    const pa = paisDe(a),
      pb = paisDe(b);
    // Grupo 0: mundiais; grupo 1: continentais; grupo 2: o resto, por país
    const grupo = p => (p === "Mundo" ? 0 : CONTINENTAL.includes(p) ? 1 : 2);
    const ga = grupo(pa),
      gb = grupo(pb);
    if (ga !== gb) return ga - gb;
    if (ga === 2 && pa !== pb) return (pa || "~").localeCompare(pb || "~", "pt");
    const oi = sl => {
      const i = LIGAS.findIndex(l => l.slug === sl);
      return i < 0 ? 999 : i;
    };
    return oi(a) - oi(b) || ligaNome(a).localeCompare(ligaNome(b), "pt");
  }

  function ligaNome(sl) {
    if (SOFA_COMP[sl]) return SOFA_COMP[sl];
    const c = (state.comps || []).find(x => x.slug === sl);
    if (c) return c.name;
    const l = LIGAS.find(x => x.slug === sl);
    if (l) return l.nome;
    const e = ESPN_LEAGUES.find(x => x[0] === sl);
    return e ? e[1] : sl;
  }

  function starredOf(id) {
    return state.analyses.find(r => r.jogo === String(id)) || null;
  }

  function syncStarred() {
    let ch = false;
    [...state.analyses, ...state.bets].forEach(r => {
      if (!r.jogo) return;
      const j = JOGOS.find(x => x.id === r.jogo);
      if (j)
        [["home", j.mandante], ["away", j.visitante]].forEach(([k, n]) => {
          if (isTbd(r[k]) && n && r[k] !== n) {
            r[k] = n;
            ch = true;
          }
        });
      if (j && (j.data !== r.date || (j.hora && j.hora !== r.hora))) {
        r.date = j.data;
        if (j.hora) r.hora = j.hora;
        ch = true;
      }
    });
    if (ch) persist();
  }

  function jogoBase(j) {
    const home = jogoTeam(j.mandante, j.mandante_id, jlogo(j.mandante_id, j.mandante_logo)),
      away = jogoTeam(j.visitante, j.visitante_id, jlogo(j.visitante_id, j.visitante_logo));
    return { jogo: String(j.id), date: j.data, hora: j.hora || "", champ: ligaNome(j.slug), home, away };
  }

  function rerenderGames() {
    if (currentTab === "jogos") renderJogos();
    if (currentTab === "analises") renderAnalises();    if (currentTab === "tv") renderTv();
  }

  let favFeito = "";

  function enche(b) {
    MV.an(b && b.querySelector(".stf"), [{ scale: 0 }, { scale: 1 }], 250, MV.POP);
  }

  function toggleJogo(id) {
    const j = JOGOS.find(x => x.id === id);
    if (!j) return;
    const ex = starredOf(id);
    if (ex) {
      if (ex.linkedBetId || favTeamCheck()(j)) return ex;
      agSkip(ex.jogo);
      state.analyses = state.analyses.filter(r => r !== ex);
      persist();
      favFeito = id;
      rerenderGames();
      favFeito = "";
      return;
    }
    favFeito = id;
    setTimeout(() => (favFeito = ""), 60);
    const r = { id: uid(), ...jogoBase(j), sup: "", tags: [], sofa: "", checked: false, linkedBetId: null };
    const { home, away } = r;
    state.analyses.unshift(r);
    sortByDateDescInPlace(state.analyses, true);
    persist();
    rerenderGames();
    enche(document.querySelector(`.view.on [data-jg="${CSS.escape(id)}"]`));
    const u0 = JLINK[j.id];
    if (u0) r.sofa = u0;
    else
      resolveSofa(home, away, j.data, j.mandante_id, j.visitante_id).then(u => {
        if (!/#id:\d+/.test(u || "") || r.sofa) return;
        r.sofa = u;
        persist();
      });
    return r;
  }

  function agSkip(id) {
    if (!id) return;
    const l = (state.agSkip || []).filter(x => x !== String(id));
    l.push(String(id));
    state.agSkip = l.slice(-800);
  }

  function autoAgenda() {
    if (!JOGOS.length) return false;
    const isFav = favTeamCheck(),
      hoje = todayIso(),
      skip = new Set(state.agSkip || []);
    let ch = false;
    const vistos = new Set();
    state.analyses = state.analyses.filter(r => {
      if (r.auto && r.jogo) {
        if (vistos.has(r.jogo)) return !(ch = true);
        vistos.add(r.jogo);
      }
      if (!r.auto || !r.jogo || r.date < hoje || r.linkedBetId || r.sup || tagsOf(r).length) return true;
      const j = JOGOS.find(x => x.id === r.jogo);
      if (!j || isFav(j)) return true;
      ch = true;
      return false;
    });
    if ((state.favTeams || []).length)
      JOGOS.forEach(j => {
        if (j.data < hoje || skip.has(String(j.id)) || !isFav(j) || starredOf(String(j.id))) return;
        state.analyses.push({ id: uid(), ...jogoBase(j), sup: "", tags: [], sofa: JLINK[j.id] || "", checked: false, linkedBetId: null, auto: true });
        ch = true;
      });
    if (ch) {
      sortByDateDescInPlace(state.analyses, true);
      persist();
    }
    return ch;
  }

  // Link exato da partida (com #id) já achado nesta sessão, por id do jogo
  const JLINK = {};

  // Estádio do jogo (ESPN), guardado para abrir na hora na partida e na análise
  const VENUES = {};

  function venueDb(j) {
    return j && j.estadio ? { fullName: j.estadio, address: { city: j.estadio_cidade || "", country: j.estadio_pais || "" } } : null;
  }

  function venueOf(j) {
    if (!j) return Promise.resolve(null);
    if (VENUES[j.id] !== undefined) return Promise.resolve(VENUES[j.id]);
    if (venueDb(j)) return Promise.resolve(venueDb(j));
    return summaryOf(j)
      .then(S => (VENUES[j.id] = (S && S.gameInfo && S.gameInfo.venue) || null))
      .catch(() => null);
  }

  const ESTADIO_LUGAR = [["bremer brucke", "Osnabrück", "Alemanha"]];

  function estadioLugar(nome) {
    const n = String(nome || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    return ESTADIO_LUGAR.find(e => n.includes(e[0])) || null;
  }

  function venueLugar(v) {
    const fb = estadioLugar(v.fullName);
    const a = v.address || {};
    const pa = a.country || (fb && fb[2]);
    return [cidadePt(grafiaTxt(a.city || (fb && fb[1]), pa)), ptLugar(pa)].filter(Boolean).join(", ");
  }
  function estadioCurto(t) {
    const s = String(t || "").trim();
    if (!/^est[aá]dio?\s+\S/i.test(s)) return s;
    const r = s
      .replace(/^est[aá]dio?\s+/i, "")
      .replace(/^municipal\s+(?!(de|da|do|del|dos|das)\s)/i, "")
      .replace(/^de (la|las|los|el) /, "$1 ")
      .replace(/^del /, "el ")
      .replace(/^(do|da|de|dos|das)\s+/, "");
    return r.charAt(0).toUpperCase() + r.slice(1);
  }
  function venueNome(v) {
    return estadioCurto(grafiaTxt(v.fullName, (v.address || {}).country));
  }

  function venueHtml(v, j) {
    if (!v || !v.fullName) return "";
    const lugar = venueLugar(v);
    return `<div class="jdinfo"><div class="jdir"><span>Estádio</span><b>${escapeHtml(venueNome(v))}</b>${lugar ? `<small>${escapeHtml(lugar)}</small>` : ""}</div></div>`;
  }

  // Escudo do jogo: o do Sofascore (tabela jogos_times) vem antes do da ESPN
  function jlogo(id, logo) {
    const m = id && TIMES[String(id)];
    return (m && m.logo) || logo || "";
  }

  function jogoCrest(name, logo, eid) {
    return crest(name, CREST_S, true, eid, logo);
  }

  // ===== Placar ao vivo e resultados (scoreboard da ESPN, direto do aparelho) =====
  // Atualização: na aba Jogos, a cada 30 segundos enquanto houver jogo de hoje na tela;
  // no jogo aberto (card, análise ou entrada), a cada 30 segundos enquanto estiver em andamento;
  // e sempre que o app volta a ficar visível.
  let LIVE = {};
  const liveSubs = new Set(),
    RAPIDO = {};
  const liveAt = {};
  try {
    LIVE = JSON.parse(localStorage.getItem("ctrl.live") || "{}") || {};
  } catch (e) {}

  function jst(j) {
    const L = jst0(j);
    return L.state === "post" && j.data > todayIso() && /POSTPONED/i.test((L.nm || "") + " " + (j.status || "")) ? Object.assign({}, L, { state: "pre", ht: false }) : L;
  }

  function jst0(j) {
    const s = j.status || "";
    const L = LIVE[j.id];
    if (L && !(L.state !== "post" && /FINAL|FULL_TIME|POSTPONED|SUSPENDED|ABANDONED|CANCEL/i.test(s)) && !(L.state === "in" && velho(j))) return acabou(L, j) ? Object.assign({}, L, { state: "post", ht: false }) : L;
    return {
      state: /IN_PROGRESS|HALFTIME|FIRST_HALF|SECOND_HALF|EXTRA|SHOOTOUT/i.test(s) ? (velho(j) ? "post" : "in") : /FINAL|FULL_TIME|POSTPONED|SUSPENDED|ABANDONED|CANCEL/i.test(s) ? "post" : "pre",
      ht: /HALFTIME/i.test(s),
      nm: s,
      hs: j.gols_m !== null && j.gols_m !== undefined ? String(j.gols_m) : "",
      as: j.gols_v !== null && j.gols_v !== undefined ? String(j.gols_v) : "",
      hp: j.pen_m !== null && j.pen_m !== undefined ? String(j.pen_m) : "",
      ap: j.pen_v !== null && j.pen_v !== undefined ? String(j.pen_v) : "",
      hr: Number(j.verm_m) || 0,
      ar: Number(j.verm_v) || 0
    };
  }

  function acabou(L, j) {
    if (!L || L.state !== "in" || L.ht) return false;
    const nm = String(L.nm || ""),
      min = parseInt(L.clock, 10) || 0,
      parado = L.ch ? Date.now() - L.ch : 0,
      ini = j.inicio ? Date.parse(j.inicio) : new Date(j.data + "T" + (j.hora || "00:00") + ":00-03:00").getTime(),
      desde = isNaN(ini) ? 0 : Date.now() - ini;
    if (/SHOOTOUT|END_OF_EXTRA/i.test(nm) || min >= 120) return parado > 900000 || desde > 10200000;
    if (min >= 90 && !/EXTRA/i.test(nm)) return parado > 1200000;
    return parado > 1800000;
  }

  const GOL_MS = 10000,
    VISTO = {},
    ESPN_OK = {},
    MUDO = {};
  const golDe = (j, l) => {
    const g = j && (LIVE[j.id] || {}).gt;
    if (!g) return false;
    const ok = k => !!g[k] && Date.now() - g[k] < GOL_MS;
    return l ? ok(l) : ok("h") || ok("a");
  };
  const golC = (j, l) => (golDe(j, l) ? " gol" : "");
  const EH_MIN = /^\d+'(\+\d+'?)?$/,
    minTxt = t => (EH_MIN.test(t || "") ? String(t).replace(/^(.*)'(.*?)$/, `$1<i class="apz">&#39;</i>$2`) : escapeHtml(t));
  document.addEventListener("animationstart", e => {
    if (e.animationName !== "apz" || !e.target.getAnimations) return;
    e.target.getAnimations().forEach(a => a.animationName === "apz" && (a.startTime = 0));
  });
  const golT = (t, tag) => `<${tag || "span"} class="golt">GOL</${tag || "span"}>${t ? `<em class="live golm">${minTxt(t)}</em>` : ""}`;
  const par2 = (h, a, gh, ga, sep) => (gh || ga ? `<span class="gn${gh ? " gol" : ""}">${escapeHtml(h)}</span>${sep}<span class="gn${ga ? " gol" : ""}">${escapeHtml(a)}</span>` : `${escapeHtml(h)}${sep}${escapeHtml(a)}`);
  const FONTES = {};
  function placarCerto(id, src, h, a) {
    const F = FONTES[id] || (FONTES[id] = { f: {}, c: null, q: null }),
      n = Date.now(),
      v = { h: Number(h) || 0, a: Number(a) || 0 },
      tot = x => x.h + x.a,
      igual = (x, y) => x.h === y.h && x.a === y.a,
      o = F.f[src],
      sobe = () => (!F.c || (tot(v) > tot(F.c) && !(F.q && F.q.src !== src && n - F.q.t < 180000 && igual(F.q.v, v)))) && (F.c = v);
    if (!o) {
      F.f[src] = Object.assign({ t: n, vi: n, cai: null }, v);
      sobe();
    } else {
      o.vi = n;
      if (igual(o, v)) o.cai = null;
      else if (tot(v) >= tot(o)) {
        Object.assign(o, v, { t: n, cai: null });
        sobe();
      } else if (!o.cai || !igual(o.cai, v)) o.cai = v;
      else {
        if (igual(o, F.c)) ((F.q = { v: F.c, src, t: n }), (F.c = v));
        Object.assign(o, v, { t: n, cai: null });
      }
    }
    const vs = Object.values(F.f).filter(x => n - x.vi < 20000);
    if (vs.length && !igual(vs[0], F.c) && vs.every(x => igual(x, vs[0]) && n - x.t > 60000)) F.c = { h: vs[0].h, a: vs[0].a };
    return { hs: String(F.c.h), as: String(F.c.a) };
  }
  const comPlacar = (id, src, v) => (v.state === "in" && v.hs !== "" && v.as !== "" && !/SHOOTOUT/i.test(v.nm || "") ? Object.assign(v, placarCerto(id, src, v.hs, v.as)) : v);
  function marcaMudanca(nv, old, id) {
    if (nv.state === "pre") nv.hs = nv.as = "0";
    const k = ["state", "hs", "as", "hp", "ap", "clock", "nm"];
    nv.ch = old && old.ch && k.every(x => old[x] === nv[x]) ? old.ch : Date.now();
    const min = x => parseInt((x && x.clock) || "", 10) || 0,
      t = min(nv) ? nv.clock : (old && old.clock) || "",
      viu = !!old && old.state !== "post" && nv.state === "in" && !!parseInt(t, 10) && (parseInt(t, 10) || 0) - min(old) <= 2,
      agora = !!old && old.state !== "post" && nv.state === "in" && Date.now() - (VISTO[id] || 0) < 45000;
    nv.pv = {};
    nv.gt = Object.assign({}, old && old.gt);
    ["h", "a"].forEach(l => {
      const p = ((old && old.pv && old.pv[l]) || []).slice(),
        d = old ? Number(nv[l + "s"] || 0) - Number(old[l + "s"] || 0) : 0;
      if (d < 0) (p.splice(d), delete nv.gt[l]);
      if (d > 0 && agora) ((nv.gt[l] = Date.now()), setTimeout(() => semDedo(mostraPlacar, "placar"), GOL_MS + 60));
      for (let i = 0; i < d && viu; i++) p.push(t);
      nv.pv[l] = p;
    });
    return nv;
  }
  const totalGols = L => Number(L.hs || 0) + Number(L.as || 0),
    qtGols = g => (g ? g.h.concat(g.a).reduce((n, x) => n + x.m.length, 0) : 0),
    minGol = t => {
      const q = /^(\d+)'?(?:\+(\d+))?/.exec(t) || [0, 0, 0];
      return Number(q[1]) + (Number(q[2]) || 0) / 100;
    };
  const GOLSV = {};
  async function golsServidor(ids) {
    if (!supabase || !ids.length) return false;
    const r = await withTimeout(supabase.from("jogos_gols").select("jogo_id,marcas").in("jogo_id", ids), 8000);
    let novo = false;
    ((r && r.data) || []).forEach(x => {
      if (JSON.stringify(GOLSV[x.jogo_id]) === JSON.stringify(x.marcas)) return;
      GOLSV[x.jogo_id] = x.marcas;
      novo = true;
    });
    return novo;
  }
  function marcasGol(j, L) {
    const r = {};
    ["h", "a"].forEach(l => {
      const n = Number(L[l + "s"] || 0),
        g = ((L.g && L.g[l]) || []).flatMap(x => x.m.map(t => ({ n: x.n, t }))).sort((a, b) => minGol(a.t) - minGol(b.t)),
        [db, sv] = [j.gols, GOLSV[j.id]].map(q => (Array.isArray(q) ? q : []).filter(x => x[0] === l).map(x => ({ n: "", t: String(x[1]) })));
      r[l] = g.length >= n ? g.slice(0, n) : db.length === n ? db : sv.length === n ? sv : g.concat(((L.pv && L.pv[l]) || []).slice(g.length - n).map(t => ({ n: "", t })));
    });
    return r;
  }
  function melhorGols(L, ops) {
    return ops
      .filter(Boolean)
      .map(g => {
        const r = {};
        ["h", "a"].forEach(l => {
          const fica = g[l]
            .flatMap((x, i) => x.m.map((t, k) => ({ i, k, t })))
            .sort((a, b) => minGol(a.t) - minGol(b.t))
            .slice(0, Number(L[l + "s"] || 0));
          r[l] = g[l].map((x, i) => ({ n: x.n, m: x.m.filter((t, k) => fica.some(f => f.i === i && f.k === k)) })).filter(x => x.m.length);
        });
        return r;
      })
      .sort((a, b) => qtGols(b) - qtGols(a))[0];
  }
  function faltaBola(j) {
    const L = jst(j),
      m = marcasGol(j, L);
    return L.state !== "pre" && m.h.length + m.a.length < totalGols(L);
  }
  function poeGols(j, S) {
    const L = LIVE[j.id],
      g = goalsOf(S);
    if (!L || qtGols(L.g) === totalGols(L) || qtGols(g) !== totalGols(L)) return false;
    L.g = g;
    saveLive();
    return true;
  }
  const BUSCA = {};
  function buscaGols() {
    if (document.hidden || !state || !isOnline() || !vendoPlacar()) return;
    const hoje = todayIso(),
      ontem = addDays(hoje, -1),
      sem = [];
    JOGOS.forEach(j => {
      const L = LIVE[j.id];
      if (!L || !j.slug || L.state === "pre" || (j.data !== hoje && j.data !== ontem) || qtGols(L.g) >= totalGols(L)) return;
      const n = totalGols(L),
        b = BUSCA[j.id] && BUSCA[j.id].n === n ? BUSCA[j.id] : (BUSCA[j.id] = { n, t: 0, vez: 0 });
      if (Date.now() - b.t < (b.vez > 15 ? 60000 : 4000)) return;
      b.t = Date.now();
      b.vez++;
      if (faltaBola(j)) sem.push(j.id);
      summaryOf(j, true)
        .then(S => poeGols(j, S) && semDedo(mostraPlacar, "placar"))
        .catch(() => {});
    });
    golsServidor(sem)
      .then(novo => novo && semDedo(mostraPlacar, "placar"))
      .catch(() => {});
  }
  setInterval(buscaGols, 4000);

  function velho(j) {
    const t = j.inicio ? Date.parse(j.inicio) : new Date(j.data + "T" + (j.hora || "00:00") + ":00-03:00").getTime();
    return !isNaN(t) && Date.now() - t > 4 * 3600000;
  }

  // Situação da partida em poucas letras: HT, FT, Adiado, Interrompido ou o minuto
  // longo: dentro do jogo aberto, palavras inteiras (Intervalo, Encerrado); na lista, HT e FT
  function stLabel(L, hora, longo, j) {
    const nm = String((L && L.nm) || "");
    if (/POSTPONED|DELAYED|CANCEL/i.test(nm)) return { t: longo ? "Adiado" : "-", k: "x", d: "Adiado" };
    if (/SUSPENDED|ABANDONED|INTERRUPT/i.test(nm)) return { t: longo ? "Interrompido" : "-", k: "x", d: "Interrompido" };
    if (L.state === "post") return { t: j && prorrogou(j, L) ? "ET" : longo ? "Encerrado" : "FT", k: "ft" };
    if (L.state === "in") return { t: L.ht ? (longo ? "Intervalo" : "HT") : /SHOOTOUT/i.test(nm) ? (longo ? "Pênaltis" : "Pên.") : L.clock || "Ao vivo", k: "lv" };
    return { t: hora || "", k: "" };
  }

  const RED_EM_CAMPO = {};

  function atsOf(d) {
    return (d && (d.athletesInvolved || (d.participants || []).map(p => p && p.athlete).filter(Boolean))) || [];
  }

  function redConta(d, ev) {
    const ats = atsOf(d);
    if (!ats.length) return false;
    return ats.some(x => RED_EM_CAMPO[ev + ":" + x.id] !== false);
  }

  function marcaEmCampo(S, ev) {
    const det = ((S && S.header && S.header.competitions && S.header.competitions[0]) || {}).details || [];
    const ros = (S && S.rosters) || [];
    if (!ros.length) return det;
    const p = {};
    ros.forEach(t => (t.roster || []).forEach(x => x.athlete && (p[String(x.athlete.id)] = x)));
    det.forEach(d =>
      (d && d.redCard ? atsOf(d) : []).forEach(x => {
        const r = p[String(x.id)];
        if (r) RED_EM_CAMPO[ev + ":" + x.id] = !!((r.starter || r.subbedIn) && !r.subbedOut);
      })
    );
    return det;
  }

  const redVisto = {},
    qtVerm = det => det.filter(d => d && d.redCard).length;

  function confereVermelhos(sl, e) {
    const c = (e.competitions || [])[0],
      n = qtVerm((c && c.details) || []),
      o = LIVE[e.id];
    if (!n || (o && o.rn === n) || Date.now() - (redVisto[e.id] || 0) < 60000) return;
    redVisto[e.id] = Date.now();
    espnJson(ESPN_SITE + sl + "/summary?event=" + e.id)
      .then(S => {
        const det = marcaEmCampo(S, e.id),
          L = LIVE[e.id];
        if (!L || !((S && S.rosters) || []).some(t => (t.roster || []).length) || qtVerm(det) !== n) return;
        const v = redsOf(S, e.id),
          muda = L.hr !== v.h || L.ar !== v.a;
        Object.assign(L, { hr: v.h, ar: v.a, rn: n });
        saveLive();
        if (muda) semDedo(mostraPlacar, "placar");
      })
      .catch(() => delete redVisto[e.id]);
  }

  // Placar da disputa de pênaltis (quando houver) e cartões vermelhos de cada time.
  // reds: lista de lances com redCard e o time (details do scoreboard) ou a contagem já pronta ({ h, a }).
  function liveFrom(st, h, a, reds, ev) {
    const t = (st && st.type) || {};
    const sh = c => (c && c.shootoutScore !== undefined && c.shootoutScore !== null && c.shootoutScore !== "" ? String(c.shootoutScore) : "");
    const tid = c => String((c && c.team && c.team.id) || "");
    let hr = 0,
      ar = 0;
    if (Array.isArray(reds))
      reds.forEach(d => {
        if (!d || !d.redCard || !d.team || !redConta(d, ev)) return;
        const id = String(d.team.id || "");
        if (id && id === tid(h)) hr++;
        else if (id && id === tid(a)) ar++;
      });
    else if (reds) {
      hr = reds.h || 0;
      ar = reds.a || 0;
    }
    const v = { state: t.state || "pre", clock: (st && st.displayClock) || "", det: t.shortDetail || "", ht: /HALFTIME/i.test(t.name || ""), nm: t.name || "", hs: h ? h.score : "", as: a ? a.score : "", hp: sh(h), ap: sh(a), hr, ar };
    if (Array.isArray(reds)) {
      const g = goalsDet(reds, tid(h));
      if (g.h.length + g.a.length === 0 ? Number(v.hs || 0) + Number(v.as || 0) === 0 : g.n === Number(v.hs || 0) + Number(v.as || 0)) v.g = { h: g.h, a: g.a };
    }
    return v;
  }

  function goalsDet(det, hid) {
    const gl = { h: [], a: [], n: 0 };
    det.forEach(d => {
      if (!d || !d.scoringPlay || d.shootout) return;
      const nm = (atsOf(d)[0] || {}).displayName || "Gol";
      const ex = d.ownGoal ? " (contra)" : d.penaltyKick ? " (pên.)" : "";
      const arr = gl[String((d.team && d.team.id) || "") === hid ? "h" : "a"];
      const min = ((d.clock && d.clock.displayValue) || "") + ex;
      const p = arr.find(x => x.n === nm);
      if (p) p.m.push(min);
      else arr.push({ n: nm, m: [min] });
      gl.n++;
    });
    return gl;
  }

  const DIRETO_PENALTIS = new Set(["fra.coupe_de_france"]),
    noTempo = t => Math.floor(minGol(t)) <= 90;
  function placar90(j, L) {
    if (!L || L.hs === undefined || L.hs === "" || L.as === undefined || L.as === "") return null;
    const p = { h: Number(L.hs), a: Number(L.as) };
    if (!/AET|FINAL_PEN|EXTRA|OVERTIME|SHOOTOUT/i.test((L.nm || "") + " " + (j.status || "")) || DIRETO_PENALTIS.has(j.slug)) return p;
    const m = marcasGol(j, L);
    return m.h.length === p.h && m.a.length === p.a ? { h: m.h.filter(x => noTempo(x.t)).length, a: m.a.filter(x => noTempo(x.t)).length } : null;
  }
  function prorrogou(j, L) {
    const nm = (L.nm || "") + " " + (j.status || ""),
      m = /FINAL_PEN|SHOOTOUT/i.test(nm) ? marcasGol(j, L) : { h: [], a: [] };
    return /AET|EXTRA|OVERTIME/i.test(nm) || m.h.concat(m.a).some(x => !noTempo(x.t));
  }
  function winnerOf(j, L) {
    const p = L && L.state === "post" ? placar90(j, L) : null;
    return !p || p.h === p.a ? "" : p.h > p.a ? "h" : "a";
  }

  // Cartões vermelhos ao lado do nome do time (um retângulo vermelho; com número quando for mais de um)
  function redsHtml(n) {
    n = Number(n) || 0;
    if (!n) return "";
    return `<i class="rcd" aria-label="${n === 1 ? "1 cartão vermelho" : n + " cartões vermelhos"}">${n > 1 ? n : ""}</i>`;
  }

  function saveLive() {
    const keep = {};
    Object.keys(LIVE)
      .slice(-1500)
      .forEach(k => (keep[k] = LIVE[k]));
    LIVE = keep;
    try {
      localStorage.setItem("ctrl.live", JSON.stringify(LIVE));
    } catch (e) {}
  }

  function finalsToAnalyses() {
    let pc = false;
    state.analyses.forEach(r => {
      const jg = r.jogo && JOGOS.find(x => String(x.id) === String(r.jogo));
      const L = r.jogo && LIVE[r.jogo] && (jg ? jst(jg) : LIVE[r.jogo]);
      if (L && L.state === "post" && L.hs !== "" && L.hs !== undefined && r.final !== L.hs + " x " + L.as) {
        r.final = L.hs + " x " + L.as;
        pc = true;
      }
    });
    if (pc) persist();
  }

  const FIM_BANCO = /FINAL|FULL_TIME|POSTPONED|SUSPENDED|ABANDONED|CANCEL/i,
    cheioAt = {},
    atrasoAt = {},
    diaNY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }),
    diaEspn = j => (isNaN(Date.parse(j.inicio || "")) ? j.data : diaNY.format(new Date(j.inicio)));

  function semResultado(j) {
    const L = LIVE[j.id];
    if ((L && L.state === "post") || FIM_BANCO.test(j.status || "")) return false;
    if (L && L.state === "in") return true;
    const t = Date.parse(j.inicio || "");
    return isNaN(t) || t - Date.now() < 600000;
  }
  const faltaPlacar = d => JOGOS.some(j => j.data === d && semResultado(j));

  async function fetchScores(day, force) {
    if (!day || day > todayIso()) return;
    const hoje = todayIso(),
      agora = Date.now(),
      ttl = day === hoje ? 7000 : faltaPlacar(day) ? 60000 : day === addDays(hoje, -1) ? 300000 : 6 * 3600000;
    if (!force && liveAt[day] && agora - liveAt[day] < ttl) return;
    liveAt[day] = agora;
    const cov = coveredSlugs(),
      tudo = day !== hoje || !cheioAt[day] || agora - cheioAt[day] > 300000,
      busca = j => {
        if (tudo) return true;
        if (!semResultado(j)) return false;
        const L = LIVE[j.id];
        if ((L && L.state === "in") || !(agora - Date.parse(j.inicio || "") > 4 * 3600000)) return true;
        if (agora - (atrasoAt[j.id] || 0) < 60000) return false;
        atrasoAt[j.id] = agora;
        return true;
      },
      pares = JOGOS.length ? [...new Set(JOGOS.filter(j => j.data === day && cov.includes(j.slug) && !na365(j.slug) && busca(j)).map(j => j.slug + "|" + diaEspn(j)))].map(x => x.split("|")) : cov.filter(sl => !na365(sl)).map(sl => [sl, day]);
    if (!pares.length) return;
    if (tudo && JOGOS.length) cheioAt[day] = agora;
    const slugs = pares.map(x => x[0]),
      res = await Promise.all(pares.map(([sl, d]) => espnJson(ESPN_SITE + sl + "/scoreboard?dates=" + d.replace(/-/g, "") + (day === hoje ? "&_=" + Math.floor(Date.now() / 2000) : "")).catch(() => null)));
    if (res.every(x => !x)) liveAt[day] = cheioAt[day] = 0;
    let ch = false;
    res.forEach((sb, i) =>
      ((sb && sb.events) || []).forEach(e => {
        const c = (e.competitions || [])[0];
        if (!c) return;
        const h = c.competitors.find(x => x.homeAway === "home"),
          a = c.competitors.find(x => x.homeAway === "away");
        const v = liveFrom(e.status, h, a, c.details || [], e.id);
        const o = LIVE[e.id];
        const nv = qtVerm(c.details || []);
        if (v.state !== "pre" && (!(c.details || []).length || (nv && o && o.rn === nv))) {
          const b = o || jst0(JOGOS.find(x => x.id === String(e.id)) || {});
          v.hr = b.hr || 0;
          v.ar = b.ar || 0;
          v.rn = b.rn;
        }
        const r = RAPIDO[e.id];
        if (r && Date.now() - r.t < 60000 && !(o && o.state === "post" && r.state !== "post")) Object.assign(v, { state: r.state, clock: r.clock, det: r.det, ht: r.ht, nm: r.nm });
        comPlacar(e.id, "sb", v);
        v.g = melhorGols(v, [v.g, o && o.g]);
        if (o && !o.ch) {
          o.ch = Date.now();
          ch = true;
        }
        if (!o || o.state !== v.state || o.hs !== v.hs || o.as !== v.as || o.clock !== v.clock || o.nm !== v.nm || o.hp !== v.hp || o.ap !== v.ap || o.hr !== v.hr || o.ar !== v.ar || JSON.stringify(o.g) !== JSON.stringify(v.g)) {
          LIVE[e.id] = marcaMudanca(v, o, e.id);
          ch = true;
        }
        VISTO[e.id] = ESPN_OK[e.id] = Date.now();
        confereVermelhos(slugs[i], e);
      })
    );
    if (!ch) return;
    saveLive();
    semDedo(mostraPlacar, "placar");
  }

  function mostraPlacar() {
    liveSubs.forEach(f => f());
    buscaGols();
    finalsToAnalyses();
    if (currentTab === "jogos") refreshJogosView();
    if (currentTab === "analises") renderAnalises();
    if (currentTab === "tv") refreshTvView();
  }

  // Atualiza a Programação ao vivo: se a lista não mudou, só troca minuto e placar;
  // se algum jogo acabou, redesenha mantendo a rolagem onde estava
  function refreshTvView() {
    if (mexendo()) return semDedo(refreshTvView, "tv");
    const el = byId("view-tv"),
      body = el && el.querySelector(".agbody");
    if (!body) return renderTv();
    const top = body.scrollTop;
    renderTv();
    el.querySelector(".agbody").scrollTop = top;
  }

  function placarAgenda() {
    const hoje = todayIso(),
      ws = weekStart(agDay || hoje);
    (agView === "dia" ? [agDay || hoje] : [...Array(7)].map((_, i) => addDays(ws, i))).forEach(d => {
      if (d > hoje) return;
      ensurePast(d);
      if (d === hoje || faltaPlacar(d)) fetchScores(d).catch(() => {});
    });
  }

  function tickScores() {
    if (document.hidden || !state) return;
    viraDia();
    const hoje = todayIso(),
      ontem = addDays(hoje, -1);
    TAB_VIVAS.forEach(x => !x.isConnected && TAB_VIVAS.delete(x));
    if (currentTab === "jogos" && jgMode !== "live" && jgDay < hoje && faltaPlacar(jgDay)) fetchScores(jgDay).catch(() => {});
    if (vendoPlacar()) fetchScores(hoje, true).catch(() => {});
    else if (Date.now() - (liveAt[hoje] || 0) > 30000) fetchScores(hoje).catch(() => {});
    if (currentTab === "analises") placarAgenda();
    if ((currentTab === "jogos" && jgMode === "live") || faltaPlacar(ontem)) fetchScores(ontem).catch(() => {});
  }

  setInterval(tickScores, 8000);

  let rapidoVez = 0,
    rapidoRodando = false;

  function vendoPlacar() {
    return (currentTab === "jogos" && (jgDay === todayIso() || jgMode === "live")) || currentTab === "analises" || currentTab === "tv" || TAB_VIVAS.size > 0 || liveSubs.size > 0;
  }

  async function placarRapido() {
    if (rapidoRodando || document.hidden || !state || !isOnline() || !vendoPlacar()) return;
    const hoje = todayIso(),
      agora = Date.now();
    const vivos = JOGOS.filter(j => {
      if (!j.slug || na365(j.slug) || !j.mandante_id || !j.visitante_id || (j.data !== hoje && j.data !== addDays(hoje, -1)) || !LIVE[j.id]) return false;
      const L = jst(j);
      if (L.state === "in") return true;
      const t = Date.parse(j.inicio || "");
      return L.state === "pre" && !isNaN(t) && agora - t > -60000 && agora - t < 1800000;
    });
    if (!vivos.length) return;
    const lote = vivos.length > 30 ? vivos.concat(vivos).slice((rapidoVez = (rapidoVez + 30) % vivos.length), rapidoVez + 30) : vivos;
    rapidoRodando = true;
    const q = "?_=" + Math.floor(agora / 2000);
    let ch = false;
    await Promise.all(
      lote.map(async j => {
        const b = ESPN_CORE + j.slug + "/events/" + j.id + "/competitions/" + j.id + "/";
        const [s, h, a] = await Promise.all([b + "status", b + "competitors/" + j.mandante_id + "/score", b + "competitors/" + j.visitante_id + "/score"].map(u => espnJson(u + q).catch(() => null)));
        const o = LIVE[j.id];
        if (!s || !h || !a || !o || o.state === "post") return;
        const t = s.type || {};
        const n = { state: t.state || o.state, clock: s.displayClock || o.clock, det: t.shortDetail || o.det, ht: /HALFTIME/i.test(t.name || ""), nm: t.name || o.nm, hs: String(h.displayValue ?? h.value ?? o.hs), as: String(a.displayValue ?? a.value ?? o.as), t: Date.now() };
        if (n.state === "pre" && o.state !== "pre") return;
        comPlacar(j.id, "core", n);
        RAPIDO[j.id] = n;
        if (["state", "clock", "ht", "nm", "hs", "as"].some(k => o[k] !== n[k])) {
          const v = Object.assign({}, o, n);
          delete v.t;
          v.g = melhorGols(v, [o.g]);
          LIVE[j.id] = marcaMudanca(v, o, j.id);
          ch = true;
        }
        VISTO[j.id] = ESPN_OK[j.id] = Date.now();
      })
    ).finally(() => (rapidoRodando = false));
    if (!ch) return;
    saveLive();
    semDedo(mostraPlacar, "placar");
  }

  setInterval(placarRapido, 3000);

  let liga365 = { dia: "", t: 0, m: {} },
    rodando365 = false,
    falhas365 = 0,
    pausa365 = 0;
  function espnMuda(j) {
    if (na365(j.slug)) return true;
    if (Date.now() - (ESPN_OK[j.id] || 0) < 45000) {
      delete MUDO[j.id];
      return false;
    }
    if (!MUDO[j.id]) MUDO[j.id] = Date.now();
    return Date.now() - MUDO[j.id] > 20000;
  }
  function situacao365(g) {
    const t = String(g.statusText || ""),
      min = Number(g.gameTime) || 0,
      pen = /p[êe]nalt/i.test(t),
      ext = /prorroga/i.test(t);
    if (g.statusGroup === 3) {
      const ht = /intervalo/i.test(t) && !ext;
      return { state: "in", ht, nm: ht ? "STATUS_HALFTIME" : pen ? "STATUS_SHOOTOUT" : ext ? "STATUS_OVERTIME" : min > 45 || /segundo/i.test(t) ? "STATUS_SECOND_HALF" : "STATUS_FIRST_HALF", clock: String(g.gameTimeDisplay || (min > 0 ? min + "'" : "")).replace(/^(\d+)'?\s*\+\s*(\d+)'?$/, "$1'+$2'"), det: t };
    }
    if (g.statusGroup !== 4 || /adiad|cancel|abandon|suspen|interromp/i.test(t)) return null;
    return { state: "post", ht: false, nm: pen ? "STATUS_FINAL_PEN" : ext ? "STATUS_FINAL_AET" : "STATUS_FULL_TIME", clock: min > 0 ? min + "'" : "", det: t };
  }
  async function placar365() {
    if (rodando365 || document.hidden || !state || !supabase || !isOnline() || !vendoPlacar() || Date.now() < pausa365) return;
    const hoje = todayIso(),
      ontem = addDays(hoje, -1),
      agora = Date.now(),
      mudos = new Set(),
      vivos = JOGOS.filter(j => {
        if (j.data !== hoje && j.data !== ontem) return false;
        const st = jst(j).state,
          passou = agora - Date.parse(j.inicio || "");
        if (st === "post" || !(st === "in" || (passou > -60000 && passou < 12600000))) return false;
        if (espnMuda(j)) mudos.add(String(j.id));
        return (st === "in" && !!LIVE[j.id]) || mudos.has(String(j.id));
      });
    if (!vivos.length) return;
    rodando365 = true;
    const ctl = new AbortController(),
      limite = setTimeout(() => ctl.abort(), 6000);
    try {
      if (liga365.dia !== hoje || Date.now() - liga365.t > 1800000) {
        const { data, error } = await withTimeout(supabase.rpc("jogos_ligados_365", { de: ontem, ate: hoje }), 6000);
        if (error) throw error;
        liga365 = { dia: hoje, t: Date.now(), m: Object.fromEntries((data || []).map(x => [String(x.id), x])) };
      }
      const ids = Object.values(liga365.m).filter(x => vivos.some(j => String(j.id) === String(x.jogo_id))).map(x => x.id);
      if (!ids.length) return;
      const r = await fetch("https://webws.365scores.com/web/games/current/?appTypeId=5&langId=31&timezoneName=America/Sao_Paulo&userCountryId=21&games=" + ids.join(",") + "&_=" + Math.floor(Date.now() / 3000), { signal: ctl.signal });
      if (!r.ok) throw r.status;
      const d = await r.json();
      let ch = false;
      (d.games || []).forEach(g => {
        const x = liga365.m[String(g.id)],
          muda = !!x && mudos.has(String(x.jogo_id)),
          s = muda ? situacao365(g) : null,
          o = x && (LIVE[x.jogo_id] || (s && jst0(JOGOS.find(j => String(j.id) === String(x.jogo_id)) || {}))),
          p = [g.homeCompetitor, g.awayCompetitor].map(c => Number((c && c.score) ?? -1));
        if (!o || (muda ? !s || o.state === "post" : o.state !== "in" || g.statusGroup !== 3) || p.some(k => !(k >= 0))) return;
        if (x.inv) p.reverse();
        if (s) {
          const v = Object.assign(comPlacar(x.jogo_id, "365", Object.assign({}, o, s, { state: "in", hs: String(p[0]), as: String(p[1]) })), { state: s.state }),
            cs = x.inv ? [g.awayCompetitor, g.homeCompetitor] : [g.homeCompetitor, g.awayCompetitor],
            pn = cs.map(c => Number(c.penaltyScore ?? -1));
          if (String(x.jogo_id).startsWith("365")) [v.hr, v.ar] = cs.map((c, i) => Math.max(Number(c.redCards) || 0, Number(o[i ? "ar" : "hr"]) || 0));
          if (/PEN|SHOOTOUT/.test(s.nm) && pn.every(k => k >= 0)) [v.hp, v.ap] = pn.map(String);
          if (!LIVE[x.jogo_id] || ["state", "clock", "ht", "nm", "hs", "as", "hr", "ar", "hp", "ap"].some(k => o[k] !== v[k])) {
            v.g = melhorGols(v, [o.g]);
            LIVE[x.jogo_id] = marcaMudanca(v, LIVE[x.jogo_id], x.jogo_id);
            ch = true;
          }
          VISTO[x.jogo_id] = Date.now();
          return;
        }
        const v = comPlacar(x.jogo_id, "365", Object.assign({}, o, { hs: String(p[0]), as: String(p[1]) }));
        if (/SHOOTOUT/i.test(o.nm || "")) return;
        if (v.hs !== o.hs || v.as !== o.as) {
          v.g = melhorGols(v, [o.g]);
          LIVE[x.jogo_id] = marcaMudanca(v, o, x.jogo_id);
          ch = true;
        }
        VISTO[x.jogo_id] = Date.now();
      });
      falhas365 = 0;
      if (ch) {
        saveLive();
        semDedo(mostraPlacar, "placar");
      }
    } catch (e) {
      if (++falhas365 >= 3) ((falhas365 = 0), (pausa365 = Date.now() + 60000));
    } finally {
      clearTimeout(limite);
      rodando365 = false;
    }
  }
  setInterval(placar365, 3000);

  let saiuEm = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      saiuEm = Date.now();
      return;
    }
    if (!state) return;
    const t = todayIso();
    if (saiuEm && Date.now() - saiuEm >= 300000 && ((jgDay && jgDay !== t) || (agDay && agDay !== t) || (tvDay && tvDay !== t))) {
      jgDay = agDay = tvDay = t;
      if (["jogos", "analises", "tv"].includes(currentTab)) {
        renderTabs();
        toTop();
      }
    }
    loadJogos();
    tickScores();
    placarRapido();
    placar365();
  });

  function jogoTime(j, dt) {
    const L = jst(j),
      hv = horaDe(j),
      s = stLabel(L, hv, false, j);
    const dd = dt && j.data && j.data !== todayIso() ? j.data.slice(8, 10) + "/" + j.data.slice(5, 7) : "";
    const h = dd || hv ? `<span class="jghr">${escapeHtml(dd || hv)}</span>` : "";
    if (dd && L.state === "pre" && s.k !== "x") return h;
    if (s.k === "x") return `${h}<span class="jgx" aria-label="${s.d}">${escapeHtml(s.t)}</span>`;
    if (s.k === "ft") return `${h}<span class="jgfim">${s.t}</span>`;
    if (golDe(j)) return golT(s.t);
    if (s.k === "lv") return `${h}<em class="live">${minTxt(s.t)}</em>`;
    return s.t ? `<span class="jghr">${escapeHtml(s.t)}</span>` : "";
  }

  function jogoRow(j, liga, extra, dt) {
    const st = !!starredOf(j.id);
    const L = jst(j);
    const sc = L.state !== "pre" && L.hs !== undefined && L.hs !== "";
    const win = sc ? winnerOf(j, L) : "";
    const pen = sc && L.hp !== undefined && L.hp !== "" && L.ap !== undefined && L.ap !== "";
    const lg = liga ? `<span class="jglg">${compLogo(compRowOf(j.slug), 14)}<span>${escapeHtml(ligaNome(j.slug))}</span></span>` : "";
    return `<div class="jgr${st ? " on" : ""}${L.state === "in" ? " lv" : ""}" role="button" tabindex="0" data-jd="${j.id}"${liga ? ' data-lg="1"' : ""}${dt ? ' data-dt="1"' : ""}><span class="agrt num">${jogoTime(j, dt)}</span><span class="agst jgst">${lg}<span class="${win === "a" ? "lo" : ""}">${jogoCrest(j.mandante, jlogo(j.mandante_id, j.mandante_logo), j.mandante_id)}<em${isTbd(j.mandante) ? ' class="mut"' : ""}>${escapeHtml(j.mandante)}</em>${redsHtml(L.hr)}</span><span class="${win === "h" ? "lo" : ""}">${jogoCrest(j.visitante, jlogo(j.visitante_id, j.visitante_logo), j.visitante_id)}<em${isTbd(j.visitante) ? ' class="mut"' : ""}>${escapeHtml(j.visitante)}</em>${redsHtml(L.ar)}</span>${extra || ""}</span>${sc ? `<span class="jgsc num"><b class="${win === "a" ? "lo" : ""}${golC(j, "h")}">${pen ? `<small class="pen">(${escapeHtml(L.hp)})</small>` : ""}${escapeHtml(L.hs)}</b><b class="${win === "h" ? "lo" : ""}${golC(j, "a")}">${pen ? `<small class="pen">(${escapeHtml(L.ap)})</small>` : ""}${escapeHtml(L.as)}</b></span>` : ""}<button class="jgstar" type="button" data-jg="${j.id}" aria-label="${st ? "Tirar da Agenda" : "Colocar na Agenda"}">${STAR(st)}</button></div>`;
  }

  function trocaPartes(a, b) {
    const x = [...a.children],
      y = [...b.children];
    if (!x.length || x.length !== y.length || x.some((e, i) => e.nodeName !== y[i].nodeName)) return void (a.innerHTML = b.innerHTML);
    x.forEach((e, i) => {
      if (e.isEqualNode(y[i])) return;
      if (e.className !== y[i].className) e.className = y[i].className;
      const v = [...e.childNodes],
        n = [...y[i].childNodes];
      if (e.querySelector(".apz") && v.length === n.length && v.every((c, k) => c.nodeName === n[k].nodeName)) v.forEach((c, k) => c.nodeType === 3 && c.nodeValue !== n[k].nodeValue && (c.nodeValue = n[k].nodeValue));
      else e.innerHTML = y[i].innerHTML;
    });
  }

  // Troca só o que mudou em cada linha (minuto, placar), sem redesenhar a tela
  function patchJogoRow(row, j) {
    const tmp = document.createElement("div");
    tmp.innerHTML = jogoRow(j, row.dataset.lg === "1", "", row.dataset.dt === "1");
    const n = tmp.firstElementChild;
    if (row.className !== n.className) row.className = n.className;
    casaEscudos(row, n);
    const t0 = row.querySelector(".agrt"),
      t1 = n.querySelector(".agrt");
    if (t0 && t1 && t0.innerHTML !== t1.innerHTML) MV.run(row, { k: ".agrt > *", id: x => x.className, t: ".agrt > *", tid: x => x.className, ms: 200 }, () => trocaPartes(t0, t1));
    const sp0 = row.querySelectorAll(".agst > span:not(.jglg)"),
      sp1 = n.querySelectorAll(".agst > span:not(.jglg)");
    sp0.forEach((x, i) => {
      if (!sp1[i]) return;
      if (x.className !== sp1[i].className) x.className = sp1[i].className;
      const r0 = x.querySelector(".rcd"),
        r1 = sp1[i].querySelector(".rcd");
      if (!r1) return r0 && r0.remove();
      if (r0) return r0.isEqualNode(r1) || r0.replaceWith(r1);
      x.appendChild(r1);
      MV.an(r1, [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "none" }], 300);
    });
    const s0 = row.querySelector(".jgsc"),
      s1 = n.querySelector(".jgsc");
    if (!s1) {
      if (s0) s0.remove();
      return;
    }
    if (!s0) {
      row.querySelector(".agst").after(s1);
      MV.an(s1, [{ opacity: 0, transform: "translateX(14px)" }, { opacity: 1, transform: "none" }], 300);
      return;
    }
    const b0 = s0.querySelectorAll("b"),
      b1 = s1.querySelectorAll("b");
    b0.forEach((b, i) => {
      if (!b1[i]) return;
      if (b.textContent !== b1[i].textContent) {
        const de = b.textContent;
        b.innerHTML = b1[i].innerHTML;
        MV.digits(b, de, 450, true);
      }
      if (b.className !== b1[i].className) b.className = b1[i].className;
    });
  }

  // Atualiza a aba Jogos em segundo plano: se os mesmos jogos seguem na tela, só troca os números
  function refreshJogosView() {
    if (mexendo()) return semDedo(refreshJogosView, "jogos");
    const el = byId("view-jogos");
    if (!el || currentTab !== "jogos" || !el.querySelector(".agbody")) return renderJogos();
    const body = el.querySelector(".agbody");
    const lc = el.querySelector(".jglc");
    if (lc && lc.textContent !== liveTxt()) liveTxt().length === lc.textContent.length ? MV.count(lc, liveTxt(), 250) : MV.text(lc, liveTxt());
    const cov = coveredSlugs(),
      dias = new Set(JOGOS.filter(j => cov.includes(j.slug)).map(j => j.data));
    el.querySelectorAll(".agweek [data-day] > i").forEach(i => i.classList.toggle("has", dias.has(i.parentElement.dataset.day)));
    const tmp = document.createElement("div");
    tmp.innerHTML = jogosHtml(jgDay, jgSearch, null, jgMode);
    const ids = x => [...x.querySelectorAll("[data-jd]")].map(r => r.dataset.jd).join(",");
    if (ids(tmp) !== ids(body) || tmp.querySelectorAll(".jgh").length !== body.querySelectorAll(".jgh").length) {
      if (pulling) return;
      MV.run(el, MVJ, () => (body.innerHTML = tmp.innerHTML));
      return;
    }
    casaEscudos(body, tmp);
    body.querySelectorAll(".jgr[data-jd]").forEach(r => {
      const j = JOGOS.find(x => x.id === r.dataset.jd);
      if (j) patchJogoRow(r, j);
    });
  }

  function compRowOf(sl) {
    const c = (state.comps || []).find(x => x.slug === sl);
    if (c && c.logo) return c;
    const l = LIGAS.find(x => x.slug === sl),
      e = ESPN_LEAGUES.find(x => x[0] === sl);
    const id = (l && l.logo) || (e && e[3]) || "";
    return { slug: sl, logo: id ? (/^https?:|^logos\//.test(id) ? id : leagueLogo(id)) : "" };
  }

  function starPop(b, on) {
    if (!b) return;
    b.classList.remove("stpop", "stoff");
    void b.offsetWidth;
    b.classList.add(on ? "stpop" : "stoff");
    if (!on) return;
    enche(b);
    const r = document.createElement("i");
    r.className = "string";
    b.appendChild(r);
    setTimeout(() => r.remove(), 650);
  }

  const STAR_D = "M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.6l-5.1 2.7 1-5.7-4.1-4 5.7-.8z";
  const STAR = on => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${STAR_D}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>${on ? `<path class="stf" d="${STAR_D}" fill="currentColor"/>` : ""}</svg>`;

  function favTeamCheck() {
    return j => isFavTeam(j.mandante, j.mandante_id) || isFavTeam(j.visitante, j.visitante_id);
  }

  function horaSort(list) {
    const favC = state.favComps || [];
    const isFavT = favTeamCheck();
    const hr = j => (horaAberta(j) ? "9999" : j.inicio || j.data + "T" + (j.hora || ""));
    const fj = j => isFavT(j) || !!starredOf(j.id);
    const peso = {};
    list.forEach(j => {
      const k = hr(j) + "|" + j.slug,
        v = favC.includes(j.slug) ? 0 : fj(j) ? 1 : 2;
      peso[k] = Math.min(peso[k] ?? 2, v);
    });
    return list.slice().sort((a, b) => {
      const ha = hr(a),
        hb = hr(b);
      if (ha !== hb) return ha.localeCompare(hb);
      if (a.slug !== b.slug) return peso[ha + "|" + a.slug] - peso[hb + "|" + b.slug] || compCmp(a.slug, b.slug);
      return fj(b) - fj(a);
    });
  }

  function favNoTopo(hs, blocos, corpo, corte) {
    const isFavT = favTeamCheck(),
      ft = hs.filter(j => isFavT(j) || !!starredOf(j.id)),
      rest = hs.filter(j => !ft.includes(j));
    if (!ft.length) return corpo(hs);
    const k = corte ? Math.max(0, corte(ft)) : 0;
    return blocos(ft.slice(k).concat(ft.slice(0, k))) + (rest.length ? `<div class="jgdiv" role="separator"><span>Outros jogos</span></div>${corpo(rest)}` : "");
  }

  function liveTxt() {
    const cov = coveredSlugs(),
      n = JOGOS.filter(j => cov.includes(j.slug) && jst(j).state === "in").length;
    return n ? `${n} ${n === 1 ? "jogo" : "jogos"} ao vivo` : "";
  }

  function jogosHtml(day, qq, rowFn, mode) {
    loadJogos();
    rowFn = rowFn || jogoRow;
    const q = buscaNorm(qq);
    const cov = coveredSlugs();
    // Busca: próximos jogos do time (ou da competição) a partir de hoje, separados por dia
    if (q && mode !== "live") {
      const t0 = todayIso();
      const hit = JOGOS.filter(j => cov.includes(j.slug) && j.data >= t0 && [j.mandante, j.visitante, ligaNome(j.slug)].some(x => buscaBate(x, qq)))
        .sort((a, b) => (a.inicio || a.data + a.hora || "").localeCompare(b.inicio || b.data + b.hora || ""))
        .slice(0, 150);
      const cps = coveredSlugs()
        .filter(sl => buscaBate(ligaNome(sl) + " " + ((LIGAS.find(l => l.slug === sl) || {}).pais || (ESPN_LEAGUES.find(e => e[0] === sl) || [])[2] || ""), qq))
        .sort((a, b) => compCmp(a, b))
        .slice(0, 8);
      const tms = new Map();
      JOGOS.filter(j => cov.includes(j.slug)).forEach(j =>
        timesDoJogo(j).forEach(t => !tms.has(t.id) && buscaBate(t.n, qq) && tms.set(t.id, t))
      );
      const eqs = [...tms.values()].sort((a, b) => a.n.localeCompare(b.n, "pt")).slice(0, 12);
      const topo =
        (cps.length ? `<div class="aglh jgdh"><b>Competições</b></div><div class="aglist jgl">${cps.map(sl => `<div class="jgr jgsr" role="button" tabindex="0" data-cmp="${escapeHtml(sl)}"><span class="agst jgst"><span>${compLogo(compRowOf(sl), 24)}<em>${escapeHtml(ligaNome(sl))}</em></span></span><span class="jgsa">${icon("right", 18)}</span></div>`).join("")}</div>` : "") +
        (eqs.length ? `<div class="aglh jgdh"><b>Equipes</b></div><div class="aglist jgl">${eqs.map(t => `<div class="jgr jgsr" role="button" tabindex="0" data-tid="${escapeHtml(t.id)}" data-tn="${escapeHtml(t.n)}"><span class="agst jgst"><span>${jogoCrest(t.n, jlogo(t.id, t.lg), t.id)}<em>${escapeHtml(t.n)}</em></span></span><span class="jgsa">${icon("right", 18)}</span></div>`).join("")}</div>` : "");
      if (!hit.length) return topo + (topo && !jogosLoading ? "" : `<div class="empty">${jogosLoading ? "Carregando jogos..." : "Nenhum resultado encontrado."}</div>`);
      const ds = [...new Set(hit.map(j => j.data))];
      return topo + (topo ? `<div class="aglh jgdh"><b>Próximos jogos</b></div>` : "") + ds.map(d => `<div class="aglh jgdh"><b>${dayLabel(d)}</b></div>${compBlocks(hit.filter(j => j.data === d), rowFn)}`).join("");
    }
    const pastBusy = mode !== "live" && ensurePast(day);
    let list = mode === "live" ? JOGOS.filter(j => cov.includes(j.slug) && jst(j).state === "in") : JOGOS.filter(j => j.data === day && cov.includes(j.slug));
    if (!list.length) return `<div class="empty">${mode === "live" ? "Nenhum jogo ao vivo agora." : pastBusy ? "Carregando jogos..." : JOGOS.length ? "Nenhum jogo neste dia." : jogosLoading ? "Carregando jogos..." : "Nenhum jogo encontrado."}</div>`;
    if (mode === "hora") {
      const blocos = js => compBlocks(js, rowFn),
        corte = js => {
          if (rowFn !== jogoRow || day !== todayIso()) return -1;
          const k = js.findIndex(j => jst(j).state === "in");
          return k < 0 ? js.findIndex(j => jst(j).state !== "post") : k;
        };
      return favNoTopo(horaSort(list), blocos, js => {
        const k = corte(js);
        return k <= 0 ? blocos(js) : `${blocos(js.slice(k))}<div class="jgfimh">Encerrados</div><div class="jgold">${blocos(js.slice(0, k))}</div>`;
      }, corte);
    }
    const favC = state.favComps || [];
    const isFavT = favTeamCheck();
    const ord = sl => {
      const i = LIGAS.findIndex(l => l.slug === sl);
      return i < 0 ? 999 : i;
    };
    const nome = sl => ligaNome(sl);
    const ft = list.filter(j => isFavT(j) || !!starredOf(j.id));
    list = list.filter(j => !ft.includes(j));
    const slugs = [...new Set(list.map(j => j.slug))];
    const favS = slugs.filter(sl => favC.includes(sl)).sort(compCmp);
    const rest = slugs.filter(sl => !favC.includes(sl)).sort(compCmp);
    const grp = (sl, nm, js) => {
      const c = compRowOf(sl);
      const inner = `${compLogo(c, 22)}<b>${escapeHtml(nm)}</b>`;
      return `<div class="jgh"><button class="jghl" type="button" data-cmp="${escapeHtml(sl)}" aria-label="Ver jogos de ${escapeHtml(nm)}">${inner}</button></div><div class="aglist jgl">${js.map(x => rowFn(x)).join("")}</div>`;
    };
    let h = "";
    if (ft.length) {
      const fs = [...new Set(ft.map(j => j.slug))].sort((a, b) => (favC.includes(b) ? 1 : 0) - (favC.includes(a) ? 1 : 0) || compCmp(a, b));
      h += fs.map(sl => grp(sl, nome(sl), ft.filter(j => j.slug === sl))).join("");
      if (favS.length) h += `<div class="jgdiv" role="separator"><span>Competições favoritas</span></div>`;
    }
    h += favS.map(sl => grp(sl, nome(sl), list.filter(j => j.slug === sl))).join("");
    if ((ft.length || favS.length) && rest.length) h += `<div class="jgdiv" role="separator"><span>${favS.length ? "Outras competições" : "Outros jogos"}</span></div>`;
    h += rest.map(sl => grp(sl, nome(sl), list.filter(j => j.slug === sl))).join("");
    return h;
  }

  // ===== Placar e gols de uma partida (ESPN), usado no card da partida, na análise e na entrada =====
  function teamNameOf(name, eid) {
    const t = (state.teams || []).find(x => eid && x.eid === String(eid)) || teamOf(name);
    return t ? t.name : name;
  }

  function favKeyOf(name, eid) {
    eid = String(eid || "");
    if (!eid) {
      const t = teamOf(name);
      eid = t && t.eid ? String(t.eid) : "";
    }
    return eid ? "#" + eid : String(name || "");
  }

  function isFavTeam(name, eid) {
    const k = favKeyOf(name, eid),
      l = state.favTeams || [];
    return k[0] === "#" ? l.includes(k) : l.some(x => x[0] !== "#" && normTeam(x) === normTeam(k));
  }

  function toggleFavTeam(name, eid) {
    const k = favKeyOf(name, eid),
      l = state.favTeams || [];
    const on = isFavTeam(name, eid);
    state.favTeams = on ? l.filter(x => (k[0] === "#" ? x !== k : x[0] === "#" || normTeam(x) !== normTeam(k))) : [...l, k];
    return !on;
  }

  function favTeamInfo(k) {
    if (k[0] !== "#") return { k, n: k, eid: "" };
    const eid = k.slice(1);
    const t = (state.teams || []).find(x => x.eid === eid);
    if (t) return { k, n: t.name, eid };
    const j = JOGOS.find(x => x.mandante_id === eid || x.visitante_id === eid);
    const m = timeSofa(eid);
    return { k, n: (t && t.name) || (j ? (j.mandante_id === eid ? j.mandante : j.visitante) : (m && m.nome) || ""), eid };
  }

  function migrateFavTeams() {
    const l = state.favTeams || [];
    if (!l.some(x => x[0] !== "#")) return false;
    let ch = false;
    state.favTeams = [
      ...new Set(
        l.map(x => {
          if (x[0] === "#") return x;
          const t = (state.teams || []).find(y => y.eid && normTeam(y.name) === normTeam(x));
          if (!t) return x;
          ch = true;
          return "#" + t.eid;
        })
      )
    ];
    return ch;
  }

  // Acha o jogo da tabela que é exatamente o mesmo evento (mesmo id, ou mesmos times, dia e hora)
  function horaAberta(j) {
    return !!j && j.hora_ok === false && jst(j).state === "pre";
  }
  function horaDe(j, h) {
    return horaAberta(j) ? "" : h === undefined ? (j && j.hora) || "" : h;
  }
  function horaRow(r, h) {
    return horaDe(jogoOfRow(r), h === undefined ? r.hora || "" : h);
  }
  function jogoOfRow(r) {
    if (!r) return null;
    if (r.jogo) {
      const j = JOGOS.find(x => x.id === String(r.jogo));
      if (j) return j;
    }
    if (!r.home || !r.away || !r.date) return null;
    return (
      JOGOS.find(
        j =>
          j.data === r.date &&
          (!r.hora || !j.hora || j.hora === r.hora) &&
          normTeam(teamNameOf(j.mandante, j.mandante_id)) === normTeam(r.home) &&
          normTeam(teamNameOf(j.visitante, j.visitante_id)) === normTeam(r.away)
      ) || null
    );
  }

  function sameEvent(r, j) {
    if (!r || !j) return false;
    if (r.jogo) return String(r.jogo) === String(j.id);
    return (
      r.date === j.data &&
      (!r.hora || !j.hora || r.hora === j.hora) &&
      normTeam(r.home) === normTeam(teamNameOf(j.mandante, j.mandante_id)) &&
      normTeam(r.away) === normTeam(teamNameOf(j.visitante, j.visitante_id))
    );
  }

  // Ao tocar num jogo da aba Jogos: abre a análise, se houver; senão o card da partida.
  // Entrada nunca abre por aqui (mesmo cadastrada): só pela aba Entradas.
  async function guardado(chaves) {
    if (!supabase || !chaves.length) return {};
    const r = await withTimeout(supabase.from("guardado").select("chave,d,fim,atualizado").in("chave", chaves), 8000);
    if (r.error || !r.data) throw r.error || new Error("guardado");
    return Object.fromEntries(r.data.map(x => [x.chave, x]));
  }
  async function guardadoUm(chave, vale) {
    const x = (await guardado([chave]))[chave];
    if (!x || !vale(x.d)) throw new Error("nada guardado");
    return x;
  }
  const temResumo = d => !!(d && d.header);
  function resumoDe(j) {
    const fora = () => espnJson(ESPN_SITE + j.slug + "/summary?event=" + j.id),
      nosso = () => guardadoUm("j:" + j.id, temResumo);
    if (jst(j).state !== "post") return fora().catch(e => nosso().then(x => x.d, () => Promise.reject(e)));
    return nosso().then(x => (x.fim ? x.d : fora().catch(() => x.d)), fora);
  }
  const SUMM = {};
  function summaryOf(j, fresh) {
    const c = SUMM[j.id],
      agora = Date.now();
    if (c && !fresh && (c.ok ? jst(j).state !== "in" || agora - c.t < 8000 : agora - c.t < 12000)) return c.p;
    const n = { t: agora, ok: false };
    n.p = resumoDe(j).then(S => {
      n.ok = true;
      n.t = Date.now();
      return S;
    });
    n.p.catch(() => SUMM[j.id] === n && delete SUMM[j.id]);
    SUMM[j.id] = n;
    return n.p;
  }

  function preSummary(id) {
    const j = JOGOS.find(x => x.id === String(id));
    if (j && j.data <= todayIso() && jst(j).state !== "pre") summaryOf(j).catch(() => {});
  }
  ["pointerover", "pointerdown", "focusin"].forEach(ev =>
    document.addEventListener(
      ev,
      e => {
        const r = e.target.closest && e.target.closest("[data-jd]");
        if (r) preSummary(r.dataset.jd);
      },
      { passive: true }
    )
  );

  let abrindoJogo = false;
  function openGame(id) {
    const j = JOGOS.find(x => x.id === id);
    if (!j || abrindoJogo) return;
    const em = telaTopo(),
      ab = currentTab;
    const go = () => {
      abrindoJogo = false;
      if (telaTopo() === em && currentTab === ab) openJogo(id);
    };
    const c = SUMM[j.id],
      esp = PX.prepara(j);
    if (tabJogoOk(j) && !TABG[j.slug + "|" + tabAno(j)]) esp.push(tabelaDe(j.slug, tabAno(j), temporadaDupla(j.slug)).depois);
    if (tabJogoOk(j) && deskMQ.matches) esp.push(jogosTabela(j.slug, tabAno(j)));
    esp.push(proximos(j));
    if (j.data <= todayIso() && (jst(j).state !== "pre" || PX.perto(j)) && !(c && c.ok)) esp.push(summaryOf(j));
    if (esp.length) {
      abrindoJogo = true;
      const espera = p => p.then(() => faltaBola(j) && Promise.reject()),
        fim = () => (faltaBola(j) ? withTimeout(Promise.any([espera(golsServidor([j.id])), espera(summaryOf(j).then(S => poeGols(j, S)))]), 2500).then(go, go) : go());
      withTimeout(Promise.allSettled(esp), 1200).then(fim, fim);
    } else go();
  }

  // Cartões vermelhos do resumo da partida, só de quem estava em campo, com o time e o minuto
  function vermelhosDe(S, ev) {
    const comp = (((S && S.header) || {}).competitions || [])[0] || {},
      det = comp.details || [],
      ehVermelho = k => /red[- ]?card|yellow[- ]?red|second[- ]?yellow/.test(((k.type && (k.type.type || k.type.text)) || "").toLowerCase()),
      todos = det.length ? det : (S && S.keyEvents) || [],
      l = todos.filter(d => d && (det.length ? d.redCard : ehVermelho(d)) && redConta(d, ev)),
      hora = d => (d.clock && d.clock.displayValue) || "";
    return l
      .map(d => {
        const t = (comp.competitors || []).find(x => x.team && d.team && String(x.team.id) === String(d.team.id));
        return { l: t ? (t.homeAway === "home" ? "h" : "a") : "", n: (atsOf(d)[0] || {}).displayName || "", t: hora(d), antes: todos.slice(todos.indexOf(d) + 1).some(x => x && x.scoringPlay && hora(x) === hora(d)) };
      })
      .filter(x => x.l);
  }

  function redsOf(S, ev) {
    const v = vermelhosDe(S, ev);
    return { h: v.filter(x => x.l === "h").length, a: v.filter(x => x.l === "a").length };
  }

  function goalsOf(S) {
    const comp = S && S.header && S.header.competitions && S.header.competitions[0];
    const h = comp ? comp.competitors.find(x => x.homeAway === "home") : null;
    const hid = h && h.team.id;
    const gl = { h: [], a: [] };
    ((S && S.keyEvents) || [])
      .filter(k => k.type && !k.shootout && (k.scoringPlay || /goal|scored/.test(k.type.type || "")))
      .forEach(k => {
        const tp = k.type.type || "";
        const nm = (((k.participants || [])[0] || {}).athlete || {}).displayName || "Gol";
        const ex = /own/.test(tp) ? " (contra)" : /penalty/.test(tp) ? " (pên.)" : "";
        const arr = gl[k.team && k.team.id === hid ? "h" : "a"];
        const min = ((k.clock && k.clock.displayValue) || "") + ex;
        const p = arr.find(x => x.n === nm);
        if (p) p.m.push(min);
        else arr.push({ n: nm, m: [min] });
      });
    return gl;
  }

  function golsLine(l) {
    return l && l.length ? `<div class="jdgs"><div>${l.map(x => `<span><b>${escapeHtml(x.n)}</b> ${escapeHtml(x.m.join(", "))}</span>`).join("")}</div></div>` : "";
  }

  // Coloca os autores dos gols logo abaixo de cada time no cabeçalho
  function putGoals(root, gl) {
    if (!gl) return;
    root.querySelectorAll(".jdgs").forEach(x => x.remove());
    const rows = root.querySelectorAll(".anl .anm");
    if (rows[0]) rows[0].insertAdjacentHTML("afterend", golsLine(gl.h));
    if (rows[1]) rows[1].insertAdjacentHTML("afterend", golsLine(gl.a));
  }

  // Busca placar e gols da partida e avisa a tela; repete a cada 8 segundos enquanto o jogo está em andamento
  function watchGame(j, el, onData) {
    let timer = 0,
      vez = 0;
    const go = async () => {
      if (!el.isConnected) return;
      let S = null;
      try {
        S = await summaryOf(j, vez++ > 0);
      } catch (e) {}
      const comp = S && S.header && S.header.competitions && S.header.competitions[0];
      let atras = false;
      if (comp) {
        const h = comp.competitors.find(x => x.homeAway === "home"),
          a = comp.competitors.find(x => x.homeAway === "away");
        const old = LIVE[j.id];
        const det = marcaEmCampo(S, j.id);
        const nv = liveFrom(comp.status, h, a, det.length ? det : redsOf(S, j.id), j.id);
        const tot = x => Number(x.hs || 0) + Number(x.as || 0);
        const ord = x => ({ pre: 0, in: 1, post: 2 })[x.state] || 0;
        atras = !!old && (ord(nv) < ord(old) || (old.state !== "pre" && tot(nv) < tot(old)));
        const g = goalsOf(S);
        const ng = g.h.length + g.a.length;
        if (atras) {
          if (ng && g.h.reduce((n, x) => n + x.m.length, 0) + g.a.reduce((n, x) => n + x.m.length, 0) === tot(old)) old.g = g;
        } else {
          if (qtVerm(det) && ((S && S.rosters) || []).some(t => (t.roster || []).length)) nv.rn = qtVerm(det);
          comPlacar(j.id, "sum", nv);
          LIVE[j.id] = marcaMudanca(nv, old, j.id);
          VISTO[j.id] = ESPN_OK[j.id] = Date.now();
          nv.g = melhorGols(nv, [g, nv.g, old && old.g]);
        }
        saveLive();
      }
      if (!el.isConnected) return;
      onData(S, jst(j));
      clearTimeout(timer);
      const L = jst(j);
      if (atras) timer = setTimeout(go, 8000);
      else if (L.state === "in") timer = setTimeout(go, 8000);
      else if (L.state === "pre") {
        const falta = Date.parse(j.inicio || "") - Date.now();
        if (falta < 2 * 3600000 && falta > -3 * 3600000) timer = setTimeout(go, falta > 300000 ? 60000 : 8000);
      }
    };
    go();
    return () => clearTimeout(timer);
  }

  // Placar e gols dentro da análise ou da entrada, quando o jogo já começou
  function liveInto(el, d, put) {
    const j = jogoOfRow(d);
    if (!j || j.data > todayIso()) return;
    let last = null;
    const cb = (lv, gl) => {
      if (gl) last = gl;
      put(lv, last);
    };
    const L0 = LIVE[j.id] && jst(j);
    if (L0) cb(gameHeadInfo(j, L0, d.hora), L0.g || null);
    const sub = () => {
      if (!el.isConnected) return liveSubs.delete(sub);
      const L = LIVE[j.id] && jst(j);
      if (L) cb(gameHeadInfo(j, L, d.hora), L.g || null);
    };
    liveSubs.add(sub);
    watchGame(j, el, (S, L) => cb(gameHeadInfo(j, L, d.hora), L.g || (S ? goalsOf(S) : null)));
  }


  // Texto e placar do cabeçalho conforme a situação do jogo
  function faseTxt(j) {
    const f = faseNome(j.fase);
    if (!f) return "";
    if (j.perna === 1 || j.perna === 2) return f + (j.perna === 1 ? " - Ida" : " - Volta");
    return /final|semi|quarta|oitava|playoff|play-off|mata|avos|repescagem|eliminat|decis|rodada de \d|knockout/i.test(f) ? f + " - Jogo Único" : f;
  }

  const ORDINAL = ["primeira", "segunda", "terceira", "quarta", "quinta", "sexta", "sétima", "oitava", "nona"];

  function faseNome(f) {
    const t = String(f || "").trim().replace(/\s+/g, " ").replace(/(primeira|segunda|terceira|quarta|quinta|sexta|sétima|oitava|nona)(?= (fase|rodada)\b)/gi, x => ORDINAL.indexOf(x.toLowerCase()) + 1 + "ª");
    return t
      .split(/\s*[,•·|]\s*/)
      .filter(Boolean)
      .map(x => x.charAt(0).toUpperCase() + x.slice(1))
      .join(" | ");
  }

  const faseTit = j => {
    const f = faseNome(j.fase);
    return /^(taça|troféu) /i.test(f) ? f : f.split(" | ").pop();
  };

  function faseLinha(js) {
    const f = faseTit(js[0]);
    if (!f) return "";
    const p = [1, 2].filter(n => js.some(j => j.perna === n)),
      v = js.find(j => j.perna === 2) || (p[0] === 1 && voltaOf(js[0])),
      a = v && (js.includes(v) || jst(v).state === "post") ? aggOf(v) : null,
      cr = (n, id, lg) => jogoCrest(n, jlogo(id, lg), id);
    return `<div class="cffs"><span class="cffn">${escapeHtml(f)}</span><span>${p.length > 1 ? "Ida e volta" : p[0] === 1 ? "Ida" : p[0] === 2 ? "Volta" : "Jogo único"}</span>${a ? `<span class="cfag">Agregado ${cr(v.mandante, v.mandante_id, v.mandante_logo)}<b class="num nw">${par2(a.h, a.a, golDe(v, "h"), golDe(v, "a"), " - ")}</b>${cr(v.visitante, v.visitante_id, v.visitante_logo)}</span>` : ""}</div>`;
  }

  function compBlocks(js, rowFn, mata) {
    const bl = [],
      par = j => (mata && mata(j) ? faseNome(j.fase) + "|" + (j.perna ? [j.mandante_id, j.visitante_id].sort().join() : "") : "");
    js.forEach(j => {
      const u = bl[bl.length - 1];
      if (u && u.sl === j.slug && u.k === par(j)) u.js.push(j);
      else bl.push({ sl: j.slug, k: par(j), js: [j] });
    });
    return bl
      .map(b => {
        const nm = ligaNome(b.sl),
          f = b.k && faseTit(b.js[0]);
        return `<div class="jgh${f ? " cfh" : ""}"><button class="jghl" type="button" data-cmp="${escapeHtml(b.sl)}" aria-label="Ver jogos de ${escapeHtml(nm)}">${compLogo(compRowOf(b.sl), 22)}<b>${escapeHtml(nm)}${f ? ` <span class="mut">| ${escapeHtml(f)}</span>` : ""}</b></button></div>${b.k ? faseLinha(b.js) : ""}<div class="aglist jgl">${b.js.map(x => (rowFn || jogoRow)(x, false)).join("")}</div>`;
      })
      .join("");
  }

  function idaOf(j) {
    return j.perna === 2 ? JOGOS.find(x => x.slug === j.slug && x.perna === 1 && x.mandante_id === j.visitante_id && x.visitante_id === j.mandante_id) || null : null;
  }

  function voltaOf(j) {
    return j.perna === 1 ? JOGOS.find(x => x.slug === j.slug && x.perna === 2 && x.mandante_id === j.visitante_id && x.visitante_id === j.mandante_id) || null : null;
  }

  function legsHtml(j, S) {
    if (j && j.perna === 1) return voltaHtml(j);
    if (!j || j.perna !== 2) return "";
    const g = aggOf(j, S),
      i = idaOf(j);
    const cr = (n, id, lg) => jogoCrest(n, jlogo(id, lg), id);
    const tem = i && i.gols_m !== null && i.gols_m !== undefined && i.gols_m !== "" && i.gols_v !== null && i.gols_v !== undefined && i.gols_v !== "";
    const ida = tem ? `<button class="lgb lk" type="button" data-jgo="${escapeHtml(i.id)}" aria-label="Ver jogo de ida"><span class="lgt">Jogo de Ida</span><span class="lgs">${cr(i.mandante, i.mandante_id, i.mandante_logo)}<b class="num nw">${escapeHtml(i.gols_m)} - ${escapeHtml(i.gols_v)}</b>${cr(i.visitante, i.visitante_id, i.visitante_logo)}</span></button>` : "";
    const agr = g ? `<div class="lgb"><span class="lgt">Agregado</span><span class="lgs">${cr(j.mandante, j.mandante_id, j.mandante_logo)}<b class="num nw">${par2(g.h, g.a, golDe(j, "h"), golDe(j, "a"), " - ")}</b>${cr(j.visitante, j.visitante_id, j.visitante_logo)}</span></div>` : "";
    return ida || agr ? `<div class="lgw">${ida}${agr}</div>` : "";
  }

  function voltaHtml(j) {
    const v = voltaOf(j);
    if (!v) return "";
    const L = jst(v),
      I = jst(j);
    if (L.state !== "post" || /POSTPONED|CANCEL/i.test(L.nm || "") || L.hs === undefined || L.hs === "" || L.as === undefined || L.as === "") return "";
    const n = x => (x === null || x === undefined || x === "" ? NaN : Number(x));
    const h = n(I.hs !== undefined && I.hs !== "" ? I.hs : j.gols_m) + n(L.as),
      a = n(I.as !== undefined && I.as !== "" ? I.as : j.gols_v) + n(L.hs);
    const cr = (nm, id, lg) => jogoCrest(nm, jlogo(id, lg), id);
    const volta = `<button class="lgb lk" type="button" data-jgo="${escapeHtml(v.id)}" aria-label="Ver jogo de volta"><span class="lgt">Jogo de Volta</span><span class="lgs">${cr(v.mandante, v.mandante_id, v.mandante_logo)}<b class="num nw">${escapeHtml(L.hs)} - ${escapeHtml(L.as)}</b>${cr(v.visitante, v.visitante_id, v.visitante_logo)}</span></button>`;
    const agr = isNaN(h) || isNaN(a) ? "" : `<div class="lgb"><span class="lgt">Agregado</span><span class="lgs">${cr(j.mandante, j.mandante_id, j.mandante_logo)}<b class="num nw">${h} - ${a}</b>${cr(j.visitante, j.visitante_id, j.visitante_logo)}</span></div>`;
    return `<div class="lgw">${volta}${agr}</div>`;
  }

  function aggOf(j, S) {
    const c = S && S.header && S.header.competitions && S.header.competitions[0];
    const ser = c && (Array.isArray(c.series) ? c.series[0] : c.series);
    const L = jst(j);
    const i = idaOf(j);
    const n = x => (x === null || x === undefined || x === "" ? NaN : Number(x));
    const v = id => ser && ser.competitors && (ser.competitors.find(x => String(x.id) === String(id)) || {}).aggregateScore;
    const sh = v(j.mandante_id),
      sa = v(j.visitante_id),
      temS = (sh ?? null) !== null && (sa ?? null) !== null;
    if (L.state === "pre") {
      if (/POSTPONED|CANCEL/i.test(L.nm || "")) return null;
      const ih = n(i && i.gols_v),
        ia = n(i && i.gols_m);
      if (!isNaN(ih) && !isNaN(ia)) return { h: ih, a: ia, ida: true };
      return temS ? { h: sh, a: sa, ida: true } : null;
    }
    const h = n(L.hs !== undefined && L.hs !== "" ? L.hs : j.gols_m) + n(i && i.gols_v),
      a = n(L.as !== undefined && L.as !== "" ? L.as : j.gols_v) + n(i && i.gols_m);
    return isNaN(h) || isNaN(a) ? (temS ? { h: sh, a: sa } : null) : { h, a };
  }

  function gameHeadInfo(j, L, hora) {
    const s = stLabel(L, horaDe(j, hora || j.hora), true, j);
    const started = L.state !== "pre" && !/POSTPONED|CANCEL/i.test(L.nm || "");
    const tem = started && L.hs !== undefined && L.hs !== "";
    const pen = tem && L.hp !== undefined && L.hp !== "" && L.ap !== undefined && L.ap !== "" ? L.hp + " x " + L.ap : "";
    return { gl: { h: golDe(j, "h"), a: golDe(j, "a") }, time: s.t, live: s.k === "lv", placar: tem ? (L.hs || "0") + " x " + (L.as || "0") : "", pen, rh: started ? L.hr || 0 : 0, ra: started ? L.ar || 0 : 0 };
  }

  // ===== Card da partida: placar, gols, estádio e últimos jogos (ESPN) =====
  function tabJogoOk(j) {
    return TAB_OPT.card && j && j.slug && !MATA.test(faseNome(j.fase) || "");
  }

  function tabJogoHtml(j, mando) {
    if (!tabJogoOk(j)) return "";
    const t = TABG[j.slug + "|" + tabAno(j)];
    const g = t && (t.grupos || []).find(x => x.linhas.some(l => l.id === String(j.mandante_id)) && x.linhas.some(l => l.id === String(j.visitante_id)));
    if (!g) return "";
    const pode = deskMQ.matches && mandoOk(t, j.slug, tabAno(j)),
      gr = tabelaDoTime(t, g, j.slug, tabAno(j), pode ? mando : "geral", String(j.mandante_id));
    const sel = ehSelecoes([j.mandante, j.visitante]),
      L = jst(j),
      vivo = Object.assign({}, gr.vivo),
      lado = pode ? mando : "geral",
      fim = (id, f, c) => (vivo[id] = { g: f + "-" + c, r: f > c ? "w" : f < c ? "l" : "d" });
    if (L.state === "post" && L.hs !== undefined && L.hs !== "" && !/POSTPONED|CANCEL|ABANDONED|SUSPENDED/i.test(L.nm || "")) {
      const h = Number(L.hs) || 0,
        v = Number(L.as) || 0;
      if (lado !== "fora") fim(j.mandante_id, h, v);
      if (lado !== "casa") fim(j.visitante_id, v, h);
    }
    return `<div class="jdinfo"><div class="jdir jdtb"><div class="tbbar"><span>Tabela${g.nome ? " | " + escapeHtml(g.nome) : ""}</span>${pode ? `<div class="tbgrp">${mandoSeg(mando)}</div>` : ""}</div>${tabelaHtml(gr.grupos, { vista: "s", sel, vivo, dest: [String(j.mandante_id), String(j.visitante_id)], trecho: true, semTitulo: true })}<button class="tbmais" type="button" data-cmptab="${escapeHtml(j.slug)}">Ver tabela completa${icon("right", 15)}</button></div></div>`;
  }

  function comHoje(l, id, ate) {
    const meu = x => x.mandante_id === id || x.visitante_id === id,
      ja = new Set(l.map(x => x.id)),
      lim = Math.min(Date.now(), Date.parse(ate || "") || Date.now());
    return JOGOS.filter(x => {
      if (!meu(x) || ja.has(x.id) || !(Date.parse(x.inicio) < lim)) return false;
      const L = jst(x);
      return L.state === "post" && L.hs !== "" && L.hs !== undefined && !/POSTPONED|CANCEL|ABANDONED|SUSPENDED/i.test(L.nm || "");
    })
      .map(x => {
        const L = jst(x),
          m = marcasGol(x, L);
        return Object.assign({}, x, { gols_m: L.hs, gols_v: L.as, status: L.nm || x.status, gols: m.h.length + m.a.length === Number(L.hs) + Number(L.as) ? ["h", "a"].flatMap(k => m[k].map(g => [k, g.t])) : null });
      })
      .concat(l.filter(meu))
      .sort((a, b) => String(b.inicio).localeCompare(String(a.inicio)));
  }

  const abaixo = (on, h) => `<div class="hab${on ? " on" : ""}"${on ? "" : " inert"}><div>${h}</div></div>`;
  function acompanha(el, alvo) {
    const sc = el.querySelector(".body");
    if (!sc || !alvo) return;
    const de = sc.scrollTop,
      para = de + Math.max(0, alvo.getBoundingClientRect().top - sc.getBoundingClientRect().top - 96),
      t0 = performance.now(),
      ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 520;
    let vivo = para > de;
    const pare = () => (vivo = false);
    ["touchstart", "wheel", "pointerdown"].forEach(k => sc.addEventListener(k, pare, { once: true, passive: true }));
    const passo = () => {
      if (!vivo || !sc.isConnected) return;
      const p = Math.min(1, (performance.now() - t0) / ms);
      sc.scrollTop = de + (para - de) * (1 - Math.pow(1 - p, 3));
      if (p < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  function cincoHtml(l, id) {
    return l
      .map(x => {
        const casa = x.mandante_id === id,
          p = placar90(x, { hs: x.gols_m, as: x.gols_v, nm: x.status }) || { h: Number(x.gols_m), a: Number(x.gols_v) },
          [m, s] = casa ? [p.h, p.a] : [p.a, p.h],
          r = m > s ? "w" : m < s ? "l" : "d",
          nm = casa ? x.visitante : x.mandante,
          dia = x.data.slice(8, 10) + "/" + x.data.slice(5, 7),
          rot = `${{ w: "Vitória", d: "Empate", l: "Derrota" }[r]}, ${m} a ${s}, ${nm}, ${casa ? "em casa" : "fora de casa"}, ${dia}`;
        return `<button type="button" data-jgo="${escapeHtml(x.id)}" class="u5j lv${r}" aria-label="${escapeHtml(rot)}" title="${escapeHtml(nm)} | ${dia}">${jogoCrest(nm, jlogo(casa ? x.visitante_id : x.mandante_id, casa ? x.visitante_logo : x.mandante_logo), casa ? x.visitante_id : x.mandante_id)}<b class="num">${m}-${s}</b></button>`;
      })
      .join("");
  }

  const PROX = {},
    chaveProx = j => j.id + "|" + j.inicio;
  function proximos(j) {
    const c = PROX[chaveProx(j)];
    if (!supabase || !j.mandante_id || !j.visitante_id || (c && (c.p || Date.now() - c.t < 600000))) return (c && c.p) || Promise.resolve();
    const n = (PROX[chaveProx(j)] = { l: c ? c.l : null, t: Date.now(), p: null }),
      um = id => supabase.from("jogos").select("*").or(`mandante_id.eq.${id},visitante_id.eq.${id}`).gt("inicio", j.inicio).order("inicio", { ascending: true }).range(0, 9);
    return (n.p = withTimeout(Promise.all([um(j.mandante_id), um(j.visitante_id)]), 15000)
      .then(rs => {
        if (rs.some(r => r.error || !r.data)) throw 0;
        n.l = rs.map(r => r.data.find(x => x.id !== j.id && !OCULTAS.has(x.slug) && !/POSTPONED|CANCEL/i.test((jst(x).nm || "") + " " + (x.status || ""))) || null);
        guardaJogos(n.l.filter(Boolean));
      })
      .catch(() => (n.t = 0))
      .finally(() => (n.p = null)));
  }

  function proximoHtml(j) {
    const l = (PROX[chaveProx(j)] || {}).l;
    if (!l || !l.some(Boolean)) return "";
    const linha = (x, nome, id, lg) => {
      const dono = jogoCrest(nome, jlogo(id, lg), id);
      if (!x) return `<div class="nxl">${dono}<span class="nxn mut">Sem jogo marcado</span></div>`;
      x = JOGOS.find(y => y.id === x.id) || x;
      const L = jst(x),
        casa = x.mandante_id === id,
        nm = casa ? x.visitante : x.mandante,
        foi = L.state !== "pre" && L.hs !== undefined && L.hs !== "",
        dia = x.data === todayIso() ? "Hoje" : x.data.slice(8, 10) + "/" + x.data.slice(5, 7),
        quando = L.state === "in" ? stLabel(L, "", false, x).t : foi ? dia : horaDe(x) || "A definir";
      return `<button class="nxl${L.state === "in" ? " vv" : ""}" type="button" data-jgo="${escapeHtml(x.id)}" aria-label="Abrir ${escapeHtml(x.mandante)} e ${escapeHtml(x.visitante)}">${dono}<i>${icon("right", 14)}</i>${jogoCrest(nm, jlogo(casa ? x.visitante_id : x.mandante_id, casa ? x.visitante_logo : x.mandante_logo), casa ? x.visitante_id : x.mandante_id)}<span class="nxn"><b>${escapeHtml(nm)}</b><small>${casa ? "Em casa" : "Fora de casa"} | ${escapeHtml(ligaNome(x.slug))}</small></span><span class="nxd num"><b>${foi ? escapeHtml(casa ? L.hs : L.as) + " - " + escapeHtml(casa ? L.as : L.hs) : dia}</b><small>${minTxt(quando)}</small></span></button>`;
    };
    return `<div class="nxt"><span class="fk">Próximo jogo</span>${linha(l[0], j.mandante, j.mandante_id, j.mandante_logo)}${linha(l[1], j.visitante, j.visitante_id, j.visitante_logo)}</div>`;
  }

  const PX = (() => {
    const PROF = { G: 0, GK: 0, SW: 1, D: 1, CB: 1, CD: 1, LB: 1, RB: 1, LWB: 1.2, RWB: 1.2, WB: 1.2, DM: 2, CDM: 2, M: 3, CM: 3, LM: 3, RM: 3, AM: 4, CAM: 4, LW: 5, RW: 5, LF: 5, RF: 5, F: 6, FW: 6, ST: 6, CF: 6, S: 6, LCB: 1, RCB: 1, LCM: 3, RCM: 3, LCF: 6, RCF: 6 },
      LUGAR = { "4-2-3-1": [1, 3, 6, 5, 2, 4, 8, 11, 10, 7, 9], "4-3-3": [1, 3, 6, 5, 2, 8, 4, 7, 11, 9, 10], "3-4-2-1": [1, 4, 5, 6, 3, 8, 7, 2, 11, 10, 9], "5-3-2": [1, 3, 4, 5, 6, 2, 11, 8, 7, 9, 10] },
      setor = p => (p === null ? "" : p <= 0 ? "G" : p < 2 ? "D" : p < 5 ? "M" : "A"),
      lado = s => (/^L|-L$/.test(s) ? 0 : /^R|-R$/.test(s) ? 2 : 1);
    const iniciais = n => {
      const q = String(n).trim().split(/[\s.]+/).filter(x => x && !/^(de|da|do|das|dos|e|jr|júnior|junior|filho|neto|sobrinho)$/i.test(x)),
        l = q.length ? q : [String(n).trim()];
      return ([...l[0]][0] || "?").toUpperCase() + (l.length > 1 ? [...l[l.length - 1]][0].toUpperCase() : "");
    };
    function linhas(form, tit) {
      const f = String(form || "").split("-").map(Number).filter(Boolean),
        campo = tit.slice(1),
        g = [tit.slice(0, 1)];
      if (f.length > 1 && f.reduce((a, b) => a + b, 0) === campo.length) {
        let i = 0;
        f.forEach(q => (g.push(campo.slice(i, i + q)), (i += q)));
      } else ["D", "M", "A"].forEach(s => campo.some(p => p.set === s) && g.push(campo.filter(p => p.set === s)));
      return g;
    }
    function escalados(S) {
      const l = {};
      ((S && S.rosters) || []).forEach(t => {
        const visto = new Set(),
          js = (t.roster || []).map(p => {
            const a = p.athlete || {},
              ab = String((p.position && p.position.abbreviation) || "").toUpperCase(),
              pr = PROF[ab.replace(/-[LR]$/, "")] ?? null;
            return { id: String(a.id || ""), n: a.displayName || a.fullName || a.shortName || "", num: /^[1-9]\d{0,2}$/.test(p.jersey || "") ? String(p.jersey) : "", pr, ld: lado(ab), set: setor(pr), tit: !!p.starter, lg: Number(p.formationPlace) || 0, g: ab === "G", li: (p.position || {}).linha, xs: Number((p.position || {}).lado), base: !!(p.position && p.position.base) };
          }).filter(p => {
            const k = p.id || p.n;
            return k && !visto.has(k) && visto.add(k);
          }),
          tit = js.filter(p => p.tit).sort((a, b) => (a.pr ?? 9) - (b.pr ?? 9)),
          L = LUGAR[t.formation],
          usa = L && tit.length === 11 && L.every(n => tit.some(p => p.lg === n)),
          certo = tit.length === 11 && tit.every(p => p.set && !p.base) && tit.filter(p => p.set === "G").length === 1;
        js.forEach((p, i) => p.num && js.some((q, k) => k !== i && q.num === p.num) && (p.rep = true));
        js.forEach(p => p.rep && (p.num = ""));
        l[t.homeAway === "home" ? "h" : "a"] = { form: t.formation || "", n: tit.length, tit, usa, L, certo, banco: js.filter(p => !p.tit) };
      });
      ["h", "a"].forEach(k => (l[k] = l[k] || { form: "", n: 0, tit: [], banco: [] }));
      l.campo = !!(l.h.certo && l.a.certo);
      ["h", "a"].forEach(k => {
        const e = l[k];
        if (!l.campo) return e.tit.sort((a, b) => (b.set === "G" && !b.base) - (a.set === "G" && !a.base));
        if (e.usa) e.tit.sort((a, b) => e.L.indexOf(a.lg) - e.L.indexOf(b.lg));
        if (!e.tit.every(p => p.num)) e.tit.forEach(p => Object.assign(p, { num: iniciais(p.n), ini: true }));
        if (e.tit.every(p => p.li !== undefined)) return void (e.linhas = [...new Set(e.tit.map(p => p.li))].sort((a, b) => a - b).map(n => e.tit.filter(p => p.li === n).sort((a, b) => a.xs - b.xs)));
        e.linhas = linhas(e.form, e.tit);
        if (!e.usa) e.linhas.forEach(x => x.sort((a, b) => a.ld - b.ld));
      });
      return l.h.n || l.a.n ? l : null;
    }
    function lancesDe(S) {
      const m = {},
        d = id => (m[id] = m[id] || { g: 0, gc: 0 });
      ((S && S.keyEvents) || []).forEach(x => {
        const t = (x.type && x.type.type) || "",
          a = (x.participants || []).map(p => String((p.athlete && p.athlete.id) || "")),
          mi = (x.clock && x.clock.displayValue) || "";
        if (!a[0] || x.shootout) return;
        if (x.scoringPlay) d(a[0])[/own/.test(t) ? "gc" : "g"]++;
        else if (/red/.test(t)) d(a[0]).vm = 1;
        else if (/yellow/.test(t)) d(a[0]).am = 1;
        else if (/subst/.test(t)) {
          d(a[0]).entra = mi;
          if (a[1]) d(a[1]).sai = mi;
        }
      });
      return m;
    }
    const rgb = c => [0, 2, 4].map(i => parseInt(String(c).slice(i, i + 2), 16)),
      longe = (a, b) => Math.hypot(...rgb(a).map((x, i) => x - rgb(b)[i])),
      verde = c => ((r, g, b) => g > r * 1.15 && g > b * 1.15)(...rgb(c)),
      letra = c => ((r, g, b) => (r * 299 + g * 587 + b * 114) / 1000 > 150)(...rgb(c)) ? "111418" : "ffffff",
      luz = c => {
        const [r, g, b] = rgb(c).map(x => ((x /= 255) <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      },
      contraste = (a, b) => (Math.max(luz(a), luz(b)) + 0.05) / (Math.min(luz(a), luz(b)) + 0.05),
      claro = () => document.documentElement.getAttribute("data-theme") === "light";
    const COR = { 5321: "E4002B,FFC72C", 5322: "6B2C91,FF6A13", 5325: "FFD100,0B2265", 5326: "FF7A1A,7A1E3A", 5327: "6CC4F0,0B2265", 5328: "1F3F9F,FFFFFF", 8352: "FFC72C,111418", 11143: "6CABDD,0B2265", 13696: "D50032,111418", 19340: "111418,B8945A", 22344: "3DA9F5,111418", 2052: "FFD200,C8102E", 5323: "1D3FBF,B89C5C", 7119: "FFC72C,0A0C0B", 7138: "1F4FBF,D7263D", 9693: "E4002B,6B7280", 15515: "DD0000,FFFFFF", 17689: "1F55D6,E4002B", 17757: "FF8C00,1F4FD6", 17760: "FB5503,1D3FBF", 131375: "E30613,FFD200", 133171: "950948,F2A900", 790: "FE3502,FFFFFF", 7123: "2B45D4,FFD200", 7128: "8754B0,FFFFFF", 7129: "FFE100,1F4FD6", 7135: "FFFFFF,111418", 7525: "1F4FFF,FFFFFF", 7530: "FFE100,111418", 8365: "FFD100,111418", 15107: "E4002B,FFFFFF", 20912: "0079FF,FFFFFF", 21575: "FFFFFF,D71920", 7102: "1450C8,111418", 7115: "B7193F,1F3C88", 7476: "FFE100,111418", 7477: "A5002C,FFFFFF", 21361: "82007D,D4AF37", 817: "FFD800,1F4FD6", 929: "1C4FE0,FFFFFF", 2276: "FFD800,111418", 8346: "FFFFFF,193B67", 22022: "E4002B,FFD200" };
    function cores(c) {
      const t = claro(),
        fundo = t ? "ffffff" : "0b0c0f",
        serve = x => /^[0-9a-f]{6}$/i.test(x || "") && contraste(x, fundo) >= 1.5,
        usa = (l, outra) => [l && l[0], l && serve(l[1]) && !verde(l[1]) && l[1], ...(t ? ["111418", "6b7280"] : ["ffffff", "9aa3b2"])].find(x => serve(x) && (!outra || longe(outra, x) >= 110)),
        H = usa(c.h),
        A = usa(c.a, H);
      return { h: [H, letra(H)], a: [A, letra(A)] };
    }
    const HIST = {},
      PRES = {},
      ELENCO = {},
      CARDS = new Set(),
      vira = sl => {
        const l = LIGAS.find(x => x.slug === sl);
        return l && typeof l.vira === "boolean" ? l.vira : temporadaDupla(sl);
      },
      desde = (sl, data) => {
        const y = Number(data.slice(0, 4));
        return vira(sl) ? (data.slice(5) >= "07-01" ? y : y - 1) + "-07-01" : y + "-01-01";
      },
      idT = (j, l) => (l === "h" ? j.mandante_id : j.visitante_id),
      nomeT = (j, l) => (l === "h" ? j.mandante : j.visitante),
      cr = (j, l) => jogoCrest(nomeT(j, l), jlogo(idT(j, l), l === "h" ? j.mandante_logo : j.visitante_logo), idT(j, l)),
      ambos = f => ["h", "a"].map(f),
      redesenha = id => CARDS.forEach(c => (c.el.isConnected ? (!id || c.j.id === id) && c.draw() : CARDS.delete(c)));
    new MutationObserver(() => redesenha()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const chaveH = j => j.mandante_id + "|" + j.visitante_id + "|" + j.data;
    function historico(j) {
      if (!supabase || !j.mandante_id || !j.visitante_id) return null;
      const k = chaveH(j),
        c = HIST[k];
      if (c && (c.p || Date.now() - c.t < 600000)) return c.p;
      const n = (HIST[k] = { l: c ? c.l : null, t: Date.now(), p: null }),
        ids = `in.(${j.mandante_id},${j.visitante_id})`,
        ini = [desde("uefa.champions", j.data), j.data.slice(0, 4) + "-01-01"].sort()[0];
      n.p = withTimeout(supabase.from("jogos").select("*").or(`mandante_id.${ids},visitante_id.${ids}`).gte("data", ini).lt("inicio", new Date(Math.min(Date.now(), Date.parse(j.inicio) || Date.now())).toISOString()).not("gols_m", "is", null).order("inicio", { ascending: false }).range(0, 299), 15000)
        .then(r => {
          if (r.error || !r.data) throw r.error;
          n.l = r.data.filter(x => !OCULTAS.has(x.slug) && /FULL_TIME|FINAL/.test(x.status || "") && desde(x.slug, x.data) === desde(x.slug, j.data) && x.gols_v !== null);
        })
        .catch(() => (n.t = 0))
        .finally(() => {
          n.p = null;
          redesenha(j.id);
        });
      return n.p;
    }
    const minuto = t => Number((/^\d+/.exec(String(t)) || [0])[0]),
      visto = (x, id) => {
        const casa = x.mandante_id === id,
          g = Array.isArray(x.gols) ? x.gols.filter(y => noTempo(y[1])) : null,
          p = placar90(x, { hs: x.gols_m, as: x.gols_v, nm: x.status }),
          m = p ? (casa ? p.h : p.a) : 0,
          s = p ? (casa ? p.a : p.h) : 0;
        return { x, slug: x.slug, casa, ok: !!p, m, s, t: m + s, pri: !p || (m && s && !(g && g.length)) ? null : m && s ? ((g.reduce((a, b) => (minGol(b[1]) < minGol(a[1]) ? b : a))[0] === "h") === casa ? "m" : "s") : m ? "m" : s ? "s" : "", gm: (g || []).filter(y => (y[0] === "h") === casa).map(y => minuto(y[1])), gs: (g || []).filter(y => (y[0] === "h") !== casa).map(y => minuto(y[1])) };
      },
      recorta = (l, r, casa, sl) => (r === "mando" ? l.filter(g => g.casa === casa && g.slug === sl) : r === "u10" ? l.slice(0, 10) : r === "u5" ? l.slice(0, 5) : l.filter(g => g.slug === sl)),
      freq = (l, f) => ({ n: l.filter(f).length, de: l.length }),
      nivel = (q, ruim) => {
        const n = ruim ? q.de - q.n : q.n;
        return n * 3 > q.de * 2 ? 4 : n * 2 > q.de ? 3 : n * 3 >= q.de ? 2 : 1;
      },
      pct = (n, t) => (t ? Math.round((n / t) * 100) : 0) + "% (" + n + ")",
      FAIXAS = ["0-15", "16-30", "31-45", "46-60", "61-75", "76-90"];
    function faixas(l, k) {
      const v = [0, 0, 0, 0, 0, 0];
      l.forEach(g => g[k].forEach(m => v[Math.max(0, Math.ceil(m / 15) - 1)]++));
      return { v, t: v.reduce((a, b) => a + b, 0) };
    }
    function goleiros(j) {
      const falta = ambos(l => idT(j, l)).filter(id => id && !ELENCO[id]);
      return falta.length ? Promise.all(falta.map(id => (ELENCO[id] = guardadoUm("e:" + id, d => (d.athletes || []).length > 0).then(x => x.d, () => espnJson(ESPN_SITE + j.slug + "/teams/" + id + "/roster")).then(r => (ELENCO[id] = new Set((r.athletes || []).filter(p => p.position && p.position.abbreviation === "G").map(p => String(p.id))))).catch(() => delete ELENCO[id])))).then(() => redesenha(j.id)) : null;
    }
    function pressao(j) {
      const L = jst(j),
        c = (PRES[j.id] = PRES[j.id] || { p: [], t: 0, vazio: 0, fim: 0 }),
        passou = Date.now() - c.t;
      if (c.ocupado) return c.ocupado;
      if (L.state === "pre" || document.hidden || !isOnline()) return null;
      if (L.state === "post" ? c.fim > 1 || (c.fim === 1 && passou < 600000) : c.t && passou < (c.vazio > 5 ? 120000 : L.ht ? 300000 : 30000)) return null;
      c.t = Date.now();
      if (L.state === "post") c.fim = Date.now() - Date.parse(j.inicio) > 10800000 ? 2 : c.fim + 1;
      const fora = () => espnJson(ESPN_CORE + j.slug + "/events/" + j.id + "/competitions/" + j.id + "/momentum?limit=200" + (L.state === "in" ? "&_=" + Math.floor(Date.now() / 10000) : "")),
        guardada = () => guardadoUm("p:" + j.id, d => (d.items || []).length > 0),
        espn = () =>
          (L.state === "post" ? guardada().then(x => (x.fim ? x.d : fora().catch(() => x.d)), fora) : fora().catch(() => guardada().then(x => x.d))).then(R =>
            (R.items || []).flatMap(x => {
              const q = /^(\d+)'?(?:\+(\d+))?/.exec(x.displayClock || ""),
                t = /competitors\/(\d+)/.exec((x.competitor && x.competitor.$ref) || "");
              if (!q || !t) return [];
              const v = Math.min(100, Math.round((Number(x.probability) || 0) * 1000));
              return [{ m: Number(q[1]) + (Number(q[2]) || 0) / 100, v: v && t[1] !== String(j.mandante_id) ? -v : v }];
            })
          ),
        nossa = () => (supabase ? withTimeout(supabase.from("jogos_pressao").select("p").eq("jogo_id", j.id).maybeSingle(), 15000).then(r => ((r.data && r.data.p) || []).map(x => ({ m: x[0], v: x[1] }))) : Promise.resolve([]));
      return (c.ocupado = (c.nossa ? nossa() : espn().catch(() => []).then(p => (p.length ? p : nossa().then(q => ((c.nossa = q.length > 0), q)))))
        .then(p => {
          c.vazio = p.length ? 0 : c.vazio + 1;
          if (p.length) c.p = p;
        })
        .catch(() => c.vazio++)
        .finally(() => {
          c.ocupado = null;
          redesenha(j.id);
        }));
    }
    setInterval(() => CARDS.forEach(c => (c.el.isConnected ? pressao(c.j) : CARDS.delete(c))), 5000);
    const perto = j => Date.parse(j.inicio || "") - Date.now() < 7200000,
      prepara = j => [historico(j), pressao(j), perto(j) ? goleiros(j) : null].filter(Boolean),
      BAIXO = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M12 5v14"/><path d="m6 13 6 6 6-6"/></svg>',
      CIMA = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M12 19V5"/><path d="m6 11 6-6 6 6"/></svg>',
      BOLAS = ['<circle cx="16" cy="16" r="15.4" fill="#ccd2da"/><circle cx="16.7" cy="15.3" r="14.4" fill="#ffffff"/><path d="M14.3 27.6L16.9 30.5M13.9 18.9L16.1 13.1M8.2 20.1L4.8 15.4M17.6 23.6L23.6 22.4M8.5 25.4L5.3 26.1M14.5 1.5L16.4 4.4M8.8 2.6L5.0 6.7M18.4 0.8L24.2 3.0M22.8 29.4L26.1 25.3M12.6 8.4L6.9 9.6M22.0 11.9L25.7 16.6M22.2 6.6L26.1 5.9M1.5 16.1L1.8 21.5M29.6 15.9L29.8 10.5" stroke="#5b6270" stroke-width="1.05" fill="none"/><path d="M8.2 20.1L8.2 21.0L8.2 22.0L8.2 22.9L8.3 23.8L8.4 24.6L8.5 25.4L9.4 25.9L10.3 26.4L11.3 26.8L12.3 27.1L13.3 27.4L14.3 27.6L14.8 27.1L15.4 26.5L16.0 25.8L16.5 25.1L17.1 24.4L17.6 23.6L17.0 22.9L16.4 22.1L15.8 21.4L15.1 20.6L14.5 19.7L13.9 18.9L12.9 19.1L11.9 19.4L11.0 19.6L10.0 19.7L9.1 19.9zM14.5 1.5L15.1 1.2L15.8 1.0L16.4 0.8L17.1 0.7L17.7 0.7L18.4 0.8L17.9 0.7L17.3 0.7L16.8 0.6L16.2 0.6L15.7 0.6L15.1 0.6L14.0 0.7L13.0 0.9L11.9 1.1L10.9 1.5L9.9 1.8L9.0 2.3L9.0 2.3L8.9 2.3L8.9 2.4L8.8 2.4L8.8 2.5L8.8 2.6L9.7 2.3L10.6 2.0L11.5 1.8L12.5 1.6L13.5 1.5zM23.3 29.6L23.2 29.6L23.2 29.6L23.1 29.6L23.0 29.6L22.9 29.5L22.8 29.4L21.9 29.7L20.9 30.0L19.9 30.2L18.9 30.4L17.9 30.5L16.9 30.5L16.3 30.8L15.8 31.0L15.2 31.2L14.7 31.3L14.1 31.3L13.6 31.2L14.3 31.3L14.9 31.4L15.6 31.4L16.2 31.4L16.9 31.4L17.6 31.3L18.6 31.2L19.6 31.0L20.6 30.7L21.6 30.4L22.5 30.0zM16.4 4.4L15.7 4.9L15.1 5.5L14.4 6.2L13.8 6.9L13.2 7.7L12.6 8.4L13.1 9.1L13.7 9.9L14.3 10.6L14.9 11.5L15.5 12.3L16.1 13.1L17.1 12.9L18.1 12.7L19.1 12.4L20.1 12.3L21.1 12.1L22.0 11.9L22.1 11.0L22.2 10.0L22.2 9.1L22.2 8.2L22.2 7.4L22.2 6.6L21.3 6.1L20.3 5.6L19.3 5.3L18.3 4.9L17.3 4.6zM1.7 10.7L1.5 11.6L1.4 12.4L1.3 13.3L1.3 14.3L1.4 15.2L1.5 16.1L1.9 16.0L2.4 15.9L2.9 15.7L3.5 15.6L4.1 15.5L4.8 15.4L5.0 14.4L5.3 13.4L5.6 12.4L6.0 11.4L6.5 10.5L6.9 9.6L6.5 9.0L6.1 8.5L5.8 8.0L5.5 7.5L5.2 7.1L5.0 6.7L4.4 7.3L3.7 7.9L3.1 8.5L2.6 9.2L2.1 10.0zM29.6 15.9L29.1 16.0L28.6 16.1L27.9 16.3L27.2 16.4L26.5 16.5L25.7 16.6L25.5 17.6L25.2 18.6L24.8 19.6L24.4 20.6L24.0 21.5L23.6 22.4L24.1 23.0L24.6 23.5L25.0 24.0L25.4 24.5L25.8 24.9L26.1 25.3L26.9 24.8L27.6 24.1L28.3 23.5L28.9 22.8L29.4 22.0L29.9 21.3L30.0 20.4L30.1 19.6L30.1 18.7L30.0 17.7L29.8 16.8zM5.1 26.9L5.6 27.3L6.0 27.7L6.5 28.1L6.9 28.4L7.4 28.8L7.8 29.0L7.3 28.7L6.8 28.3L6.3 27.8L5.9 27.3L5.6 26.8L5.3 26.1L4.5 25.5L3.9 24.8L3.2 24.0L2.7 23.2L2.2 22.3L1.8 21.5L1.7 21.5L1.6 21.6L1.7 21.6L1.7 21.6L1.7 21.6L1.7 21.7L2.1 22.6L2.6 23.5L3.1 24.4L3.7 25.3L4.4 26.1zM30.4 10.5L30.0 9.6L29.6 8.7L29.1 7.8L28.5 7.0L27.9 6.2L27.2 5.4L26.7 5.0L26.2 4.5L25.7 4.1L25.2 3.7L24.7 3.3L24.2 3.0L24.6 3.3L25.0 3.7L25.3 4.2L25.6 4.7L25.9 5.2L26.1 5.9L26.8 6.5L27.5 7.3L28.2 8.0L28.8 8.8L29.3 9.7L29.8 10.5L30.0 10.5L30.2 10.4L30.3 10.4L30.4 10.4L30.4 10.4z" fill="#14171c"/><path d="M25.5 4.0A15.4 15.4 0 1 1 2.8 23.7A17.7 17.7 0 0 0 25.5 4.0z" fill="#000" opacity=".16"/>', '<circle cx="16" cy="16" r="15.4" fill="#ccd2da"/><circle cx="16.7" cy="15.3" r="14.4" fill="#ffffff"/><path d="M14.3 27.6L16.9 30.5M13.9 18.9L16.1 13.1M8.2 20.1L4.8 15.4M17.6 23.6L23.6 22.4M8.5 25.4L5.3 26.1M14.5 1.5L16.4 4.4M8.8 2.6L5.0 6.7M18.4 0.8L24.2 3.0M22.8 29.4L26.1 25.3M12.6 8.4L6.9 9.6M22.0 11.9L25.7 16.6M22.2 6.6L26.1 5.9M1.5 16.1L1.8 21.5M29.6 15.9L29.8 10.5" stroke="#5b6270" stroke-width="1.05" fill="none"/><path d="M8.2 20.1L8.2 21.0L8.2 22.0L8.2 22.9L8.3 23.8L8.4 24.6L8.5 25.4L9.4 25.9L10.3 26.4L11.3 26.8L12.3 27.1L13.3 27.4L14.3 27.6L14.8 27.1L15.4 26.5L16.0 25.8L16.5 25.1L17.1 24.4L17.6 23.6L17.0 22.9L16.4 22.1L15.8 21.4L15.1 20.6L14.5 19.7L13.9 18.9L12.9 19.1L11.9 19.4L11.0 19.6L10.0 19.7L9.1 19.9zM14.5 1.5L15.1 1.2L15.8 1.0L16.4 0.8L17.1 0.7L17.7 0.7L18.4 0.8L17.9 0.7L17.3 0.7L16.8 0.6L16.2 0.6L15.7 0.6L15.1 0.6L14.0 0.7L13.0 0.9L11.9 1.1L10.9 1.5L9.9 1.8L9.0 2.3L9.0 2.3L8.9 2.3L8.9 2.4L8.8 2.4L8.8 2.5L8.8 2.6L9.7 2.3L10.6 2.0L11.5 1.8L12.5 1.6L13.5 1.5zM23.3 29.6L23.2 29.6L23.2 29.6L23.1 29.6L23.0 29.6L22.9 29.5L22.8 29.4L21.9 29.7L20.9 30.0L19.9 30.2L18.9 30.4L17.9 30.5L16.9 30.5L16.3 30.8L15.8 31.0L15.2 31.2L14.7 31.3L14.1 31.3L13.6 31.2L14.3 31.3L14.9 31.4L15.6 31.4L16.2 31.4L16.9 31.4L17.6 31.3L18.6 31.2L19.6 31.0L20.6 30.7L21.6 30.4L22.5 30.0zM16.4 4.4L15.7 4.9L15.1 5.5L14.4 6.2L13.8 6.9L13.2 7.7L12.6 8.4L13.1 9.1L13.7 9.9L14.3 10.6L14.9 11.5L15.5 12.3L16.1 13.1L17.1 12.9L18.1 12.7L19.1 12.4L20.1 12.3L21.1 12.1L22.0 11.9L22.1 11.0L22.2 10.0L22.2 9.1L22.2 8.2L22.2 7.4L22.2 6.6L21.3 6.1L20.3 5.6L19.3 5.3L18.3 4.9L17.3 4.6zM1.7 10.7L1.5 11.6L1.4 12.4L1.3 13.3L1.3 14.3L1.4 15.2L1.5 16.1L1.9 16.0L2.4 15.9L2.9 15.7L3.5 15.6L4.1 15.5L4.8 15.4L5.0 14.4L5.3 13.4L5.6 12.4L6.0 11.4L6.5 10.5L6.9 9.6L6.5 9.0L6.1 8.5L5.8 8.0L5.5 7.5L5.2 7.1L5.0 6.7L4.4 7.3L3.7 7.9L3.1 8.5L2.6 9.2L2.1 10.0zM29.6 15.9L29.1 16.0L28.6 16.1L27.9 16.3L27.2 16.4L26.5 16.5L25.7 16.6L25.5 17.6L25.2 18.6L24.8 19.6L24.4 20.6L24.0 21.5L23.6 22.4L24.1 23.0L24.6 23.5L25.0 24.0L25.4 24.5L25.8 24.9L26.1 25.3L26.9 24.8L27.6 24.1L28.3 23.5L28.9 22.8L29.4 22.0L29.9 21.3L30.0 20.4L30.1 19.6L30.1 18.7L30.0 17.7L29.8 16.8zM5.1 26.9L5.6 27.3L6.0 27.7L6.5 28.1L6.9 28.4L7.4 28.8L7.8 29.0L7.3 28.7L6.8 28.3L6.3 27.8L5.9 27.3L5.6 26.8L5.3 26.1L4.5 25.5L3.9 24.8L3.2 24.0L2.7 23.2L2.2 22.3L1.8 21.5L1.7 21.5L1.6 21.6L1.7 21.6L1.7 21.6L1.7 21.6L1.7 21.7L2.1 22.6L2.6 23.5L3.1 24.4L3.7 25.3L4.4 26.1zM30.4 10.5L30.0 9.6L29.6 8.7L29.1 7.8L28.5 7.0L27.9 6.2L27.2 5.4L26.7 5.0L26.2 4.5L25.7 4.1L25.2 3.7L24.7 3.3L24.2 3.0L24.6 3.3L25.0 3.7L25.3 4.2L25.6 4.7L25.9 5.2L26.1 5.9L26.8 6.5L27.5 7.3L28.2 8.0L28.8 8.8L29.3 9.7L29.8 10.5L30.0 10.5L30.2 10.4L30.3 10.4L30.4 10.4L30.4 10.4z" fill="#d3202f"/><path d="M25.5 4.0A15.4 15.4 0 1 1 2.8 23.7A17.7 17.7 0 0 0 25.5 4.0z" fill="#000" opacity=".16"/>'],
      icGol = contra => `<svg class="icb" width="11" height="11" viewBox="0 0 32 32" aria-hidden="true">${BOLAS[contra ? 1 : 0]}</svg>`;
    function memo(c, k, dep, f) {
      const d = JSON.stringify(dep);
      if (!c.memo[k] || c.memo[k].d !== d) c.memo[k] = { d, h: f() };
      return c.memo[k].h;
    }
    function marcas(m, p, min) {
      const x = m[p.id];
      if (!x) return "";
      return `<span class="pxm">${x.g ? `<i class="pxg" aria-label="Gol">${icGol(false)}${x.g > 1 ? x.g : ""}</i>` : ""}${x.gc ? `<i class="pxg" aria-label="Gol contra">${icGol(true)}</i>` : ""}${x.am ? '<i class="pxc" aria-label="Cartão amarelo"></i>' : ""}${x.vm ? '<i class="pxc v" aria-label="Cartão vermelho"></i>' : ""}${x.sai ? `<i class="pxs" aria-label="Saiu">${BAIXO}${min ? escapeHtml(x.sai) : ""}</i>` : ""}${x.entra ? `<i class="pxe" aria-label="Entrou">${CIMA}${min ? escapeHtml(x.entra) : ""}</i>` : ""}</span>`;
    }
    const cab = (j, e, l) => `<div class="pxn ${l}">${cr(j, l)}<b>${escapeHtml(nomeT(j, l))}</b><span class="num">${escapeHtml((e.campo && e[l].form) || "Titulares")}</span></div>`,
      so = (j, l) => `<div class="pxn">${cr(j, l)}<b>${escapeHtml(nomeT(j, l))}</b></div>`,
      PARTE = /^(d[aeo]s?|del?|della|di|du|la|le|van|von|der|den|ten|ter|el|al|bin|ibn|mac|st\.?)$/i,
      SUFIXO = /^(jr\.?|j[uú]nior|filho|neto|sobrinho|[ivx]+)$/i,
      FAMA = { "Giorgian de Arrascaeta": "Arrascaeta", "Jonathan Calleri": "Calleri", "José Manuel López": "Flaco López", "Gustavo Gómez": "Gómez", "Memphis Depay": "Memphis", "Rodrigo Garro": "Garro", "Gonzalo Plata": "Plata", "Nicolás de la Cruz": "De la Cruz", "Luciano Rodríguez": "Rodríguez", "Joaquín Piquerez": "Piquerez", "Agustín Rossi": "Rossi", "Alexander Barboza": "Barboza" },
      nomesJog = (n, br, time) => {
        const q = String(n).trim().split(/\s+/),
          o = [],
          fim = SUFIXO.test(q[q.length - 1]),
          outros = time.filter(p => p.n !== n).map(p => String(p.n).trim().split(/\s+/)),
          rep = (i, w) => outros.some(x => x[i < 0 ? x.length - 1 : 0].toLowerCase() === w.toLowerCase());
        if (FAMA[n]) o.push(FAMA[n]);
        if (q.length > 1 && (br || (fim && q.length === 2))) {
          for (let k = q.length - 1; k > 1; k--) if (!PARTE.test(q[k - 1])) o.push(q.slice(0, k).join(" "));
          o.push(rep(0, q[0]) ? q[0] + " " + (fim && q.length === 2 ? "Jr" : q[q.length - (fim ? 2 : 1)][0].toUpperCase() + ".") : q[0]);
        } else if (q.length > 1) {
          const u = q.length - (fim ? 2 : 1);
          for (let k = 1; k <= u; k++) if (!PARTE.test(q[k - 1]) || k === 1) o.push((k === u && rep(-1, q[u]) ? q[0][0] + ". " : "") + q.slice(k).join(" "));
        }
        return o;
      },
      nomeJog = (p, x, time, g) => {
        const f = g ? " (G)" : "",
          v = nomesJog(p.n, x, time);
        return `<em${v.length ? ` data-nj="${escapeHtml(v.map(q => q + f).join("|"))}"` : ' data-nj=""'}>${escapeHtml(p.n)}${f}</em>`;
      },
      bola = (p, m, br, time) => {
        const k = marcas(m, p);
        return `<span class="pxjg"><b class="num">${escapeHtml(p.num)}</b>${k && `<span class="pxmk">${k}</span>`}${nomeJog(p, br, time)}</span>`;
      },
      meio = (e, l, m, c, br) => `<div class="pxt ${l}" style="--tc:#${c[0]};--tn:#${c[1]}">${(l === "a" ? e.a.linhas.slice().reverse() : e.h.linhas).map(q => `<div class="pxl">${(l === "h" ? q.slice().reverse() : q).map(p => bola(p, m, br, e[l].tit)).join("")}</div>`).join("")}</div>`,
      lista = (tit, m, br, g) => tit.length ? `<ul class="pxu">${tit.map(p => `<li>${tit.some(x => x.num) ? `<span class="num">${escapeHtml(p.num)}</span>` : ""}${nomeJog(p, br, tit, g ? g(p) : p.set === "G" && !p.base)}${marcas(m, p, true)}</li>`).join("")}</ul>` : '<p class="pxvz">Escalação não informada</p>',
      escudos = (j, k, cur) => `<div class="seg3 seg2 pxsg" role="tablist" style="--i:${cur === "h" ? 0 : 1}"><span class="k3" style="--i:${cur === "h" ? 0 : 1}"></span>${ambos(l => `<button type="button" role="tab" aria-selected="${l === cur}" data-px="${k}:${l}" class="${l === cur ? "on" : ""}" aria-label="${escapeHtml(nomeT(j, l))}" title="${escapeHtml(nomeT(j, l))}">${cr(j, l)}</button>`).join("")}</div>`,
      seletor = (k, o, v, rot) => o.length < 2 ? `<span class="pxun">${escapeHtml(o[0][1])}</span>` : `<label class="ljab nsw"><span>${escapeHtml((o.find(x => x[0] === v) || o[0])[1])}</span>${icon("down", 16)}${nsel(k, [["", o]], v, rot)}</label>`;
    const tecnico = (j, l) => {
      const salvo = (JOGOS.find(x => x.id === j.id) || j)[l === "h" ? "tecnico_m" : "tecnico_v"];
      if (salvo !== null && salvo !== undefined) return salvo;
      const t = TIMES[idT(j, l)] || {};
      return (t.tecnico_desde && j.data < t.tecnico_desde ? t.tecnico_ant : t.tecnico) || "";
    };
    function reservas(c, e, m) {
      const j = c.j,
        tem = ["h", "a"].filter(l => e[l].banco.length || tecnico(j, l));
      if (!tem.length) return "";
      const q = tem.includes(c.res) ? c.res : tem[0],
        alto = Math.max(...tem.map(x => e[x].banco.length * 32 + (tecnico(j, x) ? 38 : 0))),
        G = ELENCO[idT(j, q)],
        g = p => p.g || (G instanceof Set && G.has(p.id)),
        t = tecnico(j, q),
        l = e[q].banco.slice().sort((a, b) => !!g(b) - !!g(a));
      return `<div class="pxbn" role="group" aria-label="Reservas">${tem.length > 1 ? escudos(j, "res", q) : so(j, q)}<div class="pxrv" style="min-height:${alto}px">${t ? `<p class="pxtc"><b>${escapeHtml(t)}</b><span>Técnico</span></p>` : ""}${l.length ? lista(l, m, /^bra\./.test(j.slug), g) : ""}</div></div>`;
    }
    function escalacao(c) {
      const e = c.e;
      if (!e) return "";
      return memo(c, "esc", [c.res, claro(), e, c.lances, c.cor, ambos(l => tecnico(c.j, l)), ambos(l => ELENCO[idT(c.j, l)] instanceof Set)], () => {
        const k = cores(c.cor),
          br = /^bra\./.test(c.j.slug);
        return `<div class="pxk pxesc"><span class="fk">Escalação</span><div class="px2">${cab(c.j, e, "h")}${cab(c.j, e, "a")}</div>${e.campo ? `<div class="pxf">${meio(e, "h", c.lances, k.h, br)}${meio(e, "a", c.lances, k.a, br)}</div>` : `<div class="px2 pxls">${lista(e.h.tit, c.lances, br)}${lista(e.a.tit, c.lances, br)}</div>`}${reservas(c, e, c.lances)}</div>`;
      });
    }
    function grafico(c) {
      const j = c.j,
        L = jst(j),
        p = (PRES[j.id] || { p: [] }).p,
        mk = marcasGol(j, L),
        vm = c.verm.filter(v => minGol(v.t));
      if (L.state === "pre" || !p.length) return "";
      return memo(c, "pres", [L.state, mk, vm, p, c.cor, claro()], () => {
        const W = 360,
          M = 60,
          k = cores(c.cor),
          n = L.state === "post" ? p.length : Math.max(96, p.length),
          x = i => (i / n) * W,
          i2 = p.findIndex(z => z.m >= 46),
          md = i2 > 0 ? i2 : p[p.length - 1].m >= 45 ? p.length : 47,
          onde = t => {
            const v = minGol(t),
              i = p.findIndex(z => z.m >= v - 0.001);
            return ((i < 0 ? p.length - 1 : i) + 0.5) / n;
          },
          lugar = (g, i) => {
            const lim = g.map((_, a) => a).filter(a => a <= i).map(a => {
              const op = g.map((_, b) => b).filter(b => b >= i).map(b => {
                const p = g.slice(a, b + 1).reduce((t, x) => t + x.p, 0) / (b - a + 1);
                return `${(p * 100).toFixed(1)}% + ${(i - (a + b) / 2) * 13}px`;
              });
              return `min(${op.join(",")})`;
            });
            return g.length > 1 ? `max(${lim.join(",")})` : (g[i].p * 100).toFixed(1) + "%";
          },
          lances = l => {
            const m = mk[l]
                .map(g => ({ g, p: onde(g.t), o: 1, rot: "Gol", ic: icGol(/contra/.test(g.t)) }))
                .concat(vm.filter(v => v.l === l).map(v => ({ g: v, p: onde(v.t), o: v.antes ? 0 : 2, rot: "Cartão vermelho", ic: '<span class="pxc v"></span>' })))
                .sort((a, b) => a.p - b.p || a.o - b.o),
              grupos = [];
            m.forEach((x, i) => (i && x.p - m[i - 1].p < 0.15 ? grupos[grupos.length - 1].push(x) : grupos.push([x])));
            return `<div class="pxgl ${l}">${grupos.map(g => g.map((x, i) => `<i style="left:${lugar(g, i)}" role="img" aria-label="${escapeHtml([x.rot, x.g.n, x.g.t].filter(Boolean).join(", "))}">${x.ic}</i>`).join("")).join("")}</div>`;
          },
          faixa = s => `M0 ${M}` + p.map((z, i) => `V${(M - ((z.v * s > 0 ? z.v : 0) / 100) * M).toFixed(1)}H${x(i + 1).toFixed(2)}`).join("") + `V${M}Z`;
        return `<div class="pxk pxpres"><div class="pxpg" style="--ch:#${k.h[0]};--ca:#${k.a[0]}"><div class="pxpe">${cr(j, "h")}${cr(j, "a")}</div><div>${lances("h")}<svg class="pxpr" viewBox="0 0 ${W} ${M * 2}" preserveAspectRatio="none" role="img" aria-label="Pressão minuto a minuto: ${escapeHtml(j.mandante)} em cima, ${escapeHtml(j.visitante)} embaixo"><path class="pz t" d="M${x(md).toFixed(1)} 0V${M * 2}"/><path class="ph" d="${faixa(1)}"/><path class="pa" d="${faixa(-1)}"/><path class="pz" d="M0 ${M}H${W}"/></svg>${lances("a")}</div></div></div>`;
      });
    }
    const RECS = [["geral", "Competição"], ["mando", "Casa e fora"], ["u10", "Últimos 10"], ["u5", "Últimos 5"]],
      recAtual = c => (c.recs.some(r => r[0] === c.rec) ? c.rec : c.recs[0][0]),
      MANDOS = [["todos", "Todos os jogos"], ["casa", "Em casa"], ["fora", "Fora de casa"]],
      deTime = (j, l) => comHoje((HIST[chaveH(j)] || {}).l || [], idT(j, l), j.inicio).filter(x => desde(x.slug, x.data) === desde(x.slug, j.data)),
      antes = (j, l) => deTime(j, l).filter(aVista);
    function medias(c) {
      const j = c.j,
        T = { h: deTime(j, "h"), a: deTime(j, "a") };
      for (const l in T) T[l] = T[l].map(x => visto(x, idT(j, l)));
      const corte = r => ({ h: recorta(T.h, r, true, j.slug), a: recorta(T.a, r, false, j.slug) }),
        igual = (x, y) => ["h", "a"].every(l => x[l].length === y[l].length && x[l].every((g, i) => g === y[l][i])),
        cortes = {};
      ["geral", "mando", "u5", "u10"].forEach(r => {
        const d = corte(r);
        if (d.h.length && d.a.length && !Object.values(cortes).some(x => igual(x, d))) cortes[r] = d;
      });
      c.recs = RECS.filter(r => cortes[r[0]]);
      const D = c.recs.length ? cortes[recAtual(c)] : T,
        hist = T.h.length || T.a.length ? memo(c, "hist", [c.hl, c.hm, c.hc, c.tudo, c.hab, [T, D].map(q => ambos(l => q[l].map(g => g.x.id + g.x.gols_m + g.x.gols_v)))], () => ultimos(c, D)) : "";
      if (!c.recs.length) return hist ? ["", "", hist] : null;
      const R = (nome, f, ruim, pri) => {
          const q = ["h", "a"].map(l => freq(D[l].filter(g => g.ok && (g.pri !== null || !pri)), f));
          return q.every(x => x.de) ? `<div><span>${nome}</span>${q.map(x => `<b class="num q${nivel(x, ruim)}">${pct(x.n, x.de)}</b>`).join("")}</div>` : "";
        },
        G = (nome, k, ruim) => {
          const V = ["h", "a"].map(l => D[l].filter(g => g.ok));
          if (!V[0].length || !V[1].length) return "";
          const [a, b] = V.map(v => v.reduce((s, g) => s + g[k], 0) / v.length),
            d = ruim ? b - a : a - b,
            n = (v, x) => `<b class="num${x > 0.0001 ? " q5" : ""}">${v.toFixed(2)}</b>`;
          return `<div><span>${nome}</span>${n(a, d)}${n(b, -d)}</div>`;
        },
        gols = momentos(c, D);
      return Object.assign([
        `<div class="pxst"><div class="pxme"><div class="pxtb"><div class="c"><span class="fk">Médias</span><b>${cr(j, "h")}</b><b>${cr(j, "a")}</b></div><div class="pxtl2"><div><span>Jogos</span><b class="num">${D.h.length}</b><b class="num">${D.a.length}</b></div>${R("Venceu", g => g.m > g.s)}${R("Marcou gol", g => g.m > 0)}${R("Sofreu gol", g => g.s > 0, true)}${R("Marcou primeiro", g => g.pri === "m", false, true)}${R("Sofreu primeiro", g => g.pri === "s", true, true)}${R("Mais de 1.5 gols", g => g.t > 1)}${R("Mais de 2.5 gols", g => g.t > 2)}${R("Ambas marcam", g => g.m > 0 && g.s > 0)}${G("Gols marcados por jogo", "m")}${G("Gols sofridos por jogo", "s", true)}</div></div></div></div>`,
        gols,
        hist
      ], { D });
    }
    function momentos(c, D) {
      const Q = { h: [faixas(D.h, "gm"), faixas(D.h, "gs")], a: [faixas(D.a, "gm"), faixas(D.a, "gs")] },
        tem = ["h", "a"].filter(l => Q[l].some(x => x.t));
      if (!tem.length) return "";
      const lado = tem.includes(c.lado) ? c.lado : tem[0],
        mx = Math.max(...Q.h.concat(Q.a).flatMap(x => x.v)),
        barra = (n, l, cor) => `<span class="${l}">${n ? `<i style="width:${(n / mx) * 100}%;background:${cor}"></i>` : ""}</span>`,
        num = (x, i, cor) => `<b class="num"${x.v[i] ? ` style="background:color-mix(in srgb,${cor} ${Math.round(10 + (x.v[i] / Math.max(...x.v)) * 38)}%,transparent)"` : ""}>${pct(x.v[i], x.t)}</b>`,
        [m, s] = Q[lado];
      return `<div class="pxst pxs2"><div class="pxmo"><span class="fk">Momentos dos gols</span>${tem.length > 1 ? escudos(c.j, "lado", lado) : so(c.j, lado)}<div class="pxmb"><div class="pxmt"><span><b>Marcados</b></span><em>Minuto</em><span><b>Sofridos</b></span></div><div class="pxbr">${FAIXAS.map((f, i) => `<div>${num(m, i, "var(--posf)")}${barra(m.v[i], "e", "var(--posf)")}<em class="num">${f}</em>${barra(s.v[i], "d", "var(--negf)")}${num(s, i, "var(--negf)")}</div>`).join("")}</div></div></div></div>`;
    }
    function ultimos(c, D) {
      const j = c.j,
        lista = ambos(l => antes(j, l).length).some(Boolean) ? historia(c) : "";
      const cinco = ambos(l => {
        const u = D[l].map(g => g.x).filter(aVista).slice(0, 5);
        guardaJogos(u);
        return u.length ? `<div class="u5l">${cr(j, l)}<div class="u5g">${cincoHtml(u, idT(j, l))}</div></div>` : "";
      }).join("");
      if (!cinco && !lista) return "";
      return `<div class="pxhi">${cinco ? `<div class="pxst u5"><span class="fk">Últimos 5 jogos</span><div class="u5b">${cinco}</div></div>` : ""}${lista ? `<button class="tbmais habt${c.hab ? " on" : ""}" type="button" aria-expanded="${c.hab}" data-px="hab:1"><span>${c.hab ? "Fechar histórico" : "Ver histórico"}</span>${icon("down", 16)}</button>${abaixo(c.hab, lista)}` : ""}</div>`;
    }
    function historia(c) {
      const j = c.j,
        T = { h: antes(j, "h"), a: antes(j, "a") },
        tem = ["h", "a"].filter(l => T[l].length),
        q = tem.includes(c.hl) ? c.hl : tem[0],
        cs = [...new Set(T[q].map(x => x.slug))].sort((a, b) => ligaNome(a).localeCompare(ligaNome(b))),
        k = cs.includes(c.hc) ? c.hc : "",
        base = T[q].filter(x => !k || x.slug === k),
        doMando = m => base.filter(x => m === "todos" || (x.mandante_id === idT(j, q)) === (m === "casa")),
        ms = MANDOS.filter(m => m[0] === "todos" || (doMando(m[0]).length && doMando(m[0]).length < base.length)),
        hm = ms.some(m => m[0] === c.hm) ? c.hm : "todos",
        l = doMando(hm),
        filtros = (ms.length > 1 ? seletor("hm", ms, hm, "Mando") : "") + (cs.length > 1 ? seletor("hc", [["", "Todas as competições"], ...cs.map(x => [x, ligaNome(x)])], k, "Competição") : "");
      guardaJogos(l);
      const linha = x => jogoRow(x, true, "", true).replace("data-jd=", "data-jgo=").replace('class="jglg"', `class="jglg" role="button" tabindex="0" data-cmp="${escapeHtml(x.slug)}" aria-label="Ver jogos de ${escapeHtml(ligaNome(x.slug))}"`).replace(/<button class="jgstar".*?<\/button>/s, "");
      return `<div class="pxst pxhi in">${tem.length > 1 ? escudos(j, "hl", q) : so(j, q)}${filtros ? `<div class="pxfl">${filtros}</div>` : ""}<div class="pxhl"><div class="pxhg">${l.slice(0, 5).map(linha).join("")}</div>${l.length > 5 ? `${abaixo(c.tudo, `<div class="pxhg">${l.slice(5).map(linha).join("")}</div>`)}<button class="rkmore" type="button" data-px="tudo:1">${c.tudo ? "Ver menos" : "Ver mais"}</button>` : ""}</div></div>`;
    }
    const TELAS = [["jogo", "Partida", "campo"], ["est", "Retrospecto", "hist"]],
      par = (k, l, v, cls) => `<div class="seg3 seg2 ${cls}" role="tablist" style="--i:${Math.max(0, l.findIndex(x => x[0] === v))}"><span class="k3" style="--i:${Math.max(0, l.findIndex(x => x[0] === v))}"></span>${l.map(x => `<button type="button" role="tab" aria-selected="${x[0] === v}" data-px="${k}:${x[0]}" class="${x[0] === v ? "on" : ""}"${x[2] ? ` title="${x[1]}" aria-label="${x[1]}">${icon(x[2], 20)}` : `>${x[1]}`}</button>`).join("")}</div>`;
    function paginas(c, est) {
      const j = c.j,
        L = [...est[0].matchAll(/<div><span>([^<]*)<\/span><b class="([^"]*)">(.*?)<\/b><b class="([^"]*)">(.*?)<\/b><\/div>/g)],
        cab = t => `<div class="rpl rpcb"><b>${cr(j, "h")}</b><span>${t}</span><b>${cr(j, "a")}</b></div>`,
        F = k => ["h", "a"].map(l => faixas(est.D[l], k)),
        temGol = ["gm", "gs"].some(k => F(k).some(x => x.t)),
        pg = temGol ? c.pg : "med",
        gols = (k, t) => {
          const Q = F(k),
            mx = Math.max(1, ...Q.flatMap(x => x.v)),
            pico = Q.map(x => Math.max(...x.v)),
            on = (x, i) => (Q[x].v[i] && Q[x].v[i] === pico[x] ? " on" : ""),
            num = (x, i) => `<b class="num${on(x, i)}">${pct(Q[x].v[i], Q[x].t)}</b>`,
            bar = (x, i) => `<i class="${x ? "d" : "e"}${on(x, i)}"><u style="width:${(Q[x].v[i] / mx) * 100}%"></u></i>`;
          return `<div class="rpgo ${k}">${cab(t)}${FAIXAS.map((f, i) => `<div class="rpl rpmi">${num(0, i)}<span>${bar(0, i)}<em class="num">${f}</em>${bar(1, i)}</span>${num(1, i)}</div>`).join("")}</div>`;
        };
      return `<div class="rpcab">${temGol ? par("pg", [["med", "Médias"], ["gol", "Momento dos gols"]], pg, "rpsg") : `<span class="fk">Médias</span>`}${seletor("rec", c.recs, recAtual(c), "Período das médias e dos gols")}</div><div class="rppg" data-pg="${pg}">${pg === "med" ? cab("") + L.map(x => `<div class="rpl"><b class="${x[2]}">${x[3]}</b><span>${x[1]}</span><b class="${x[4]}">${x[5]}</b></div>`).join("") : gols("gm", "Marcados") + gols("gs", "Sofridos")}</div>`;
    }
    const abas = c => `<div class="pjd pxab">${TELAS.map(x => `<button class="tf${c.aba === x[0] ? " on" : ""}" type="button" data-px="aba:${x[0]}">${x[1]}</button>`).join("")}${c.aba === "est" && c.recs.length ? seletor("rec", c.recs, recAtual(c), "Período das médias e dos gols") : ""}</div>`;
    function monta(c, p) {
      const est = seguro(() => medias(c)) || null;
      const tt = c.el.querySelector(".ftop .ttl"),
        largo = est && deskMQ.matches;
      if (tt) (tt.classList.toggle("rptt", !!largo), remenda(tt, largo ? par("aba", TELAS, c.aba, "rpab") : ""));
      if (largo) {
        const re = c.aba === "est",
          es = re ? "" : seguro(() => escalacao(c)),
          tb = p.tabela ? `<div class="jdc2">${p.tabela}</div>` : "",
          esq = re ? (est.D ? [est[2]] : []) : [seguro(() => grafico(c)), seguro(() => proximoHtml(c.j)), es && tb];
        if (!re && !es && !tb) return `<div class="jdcols pxum"><div class="pxc1">${p.topo}${esq[0]}<div class="pxin">${p.local}</div>${esq[1]}${p.tags}</div></div>${p.fim}`;
        return `<div class="jdcols pxum rp"><div class="pxc1">${p.topo}<div class="pxin">${p.local}</div>${p.tags}<div class="rpv" data-a="${c.aba}">${esq.map(x => x && `<div>${x}</div>`).join("")}</div></div><div class="rpd" data-a="${c.aba}">${re ? `<div>${est.D ? paginas(c, est) : est[2]}</div>` : es ? `<div class="pxc2">${es}</div>` : tb}</div></div>${p.fim}`;
      }
      if (est && c.aba === "est") return `<div class="jdcols pxum pxes"><div class="pxc1">${p.topo}${abas(c)}</div>${est[0] ? `<div class="pxc2">${est[0]}</div>` : ""}<div class="pxc3">${est[1]}${est[2]}</div></div>${p.fim}`;
      const esc = seguro(() => escalacao(c));
      return `<div class="jdcols pxum${esc ? " pxd" : p.tabela ? " pxsl" : ""}"><div class="pxc1">${p.topo}${est ? abas(c) : ""}${seguro(() => grafico(c))}<div class="pxin">${p.local}</div>${seguro(() => proximoHtml(c.j))}${p.tags}</div>${esc ? `<div class="pxc2">${esc}</div>` : ""}${p.tabela ? `<div class="jdc2">${p.tabela}</div>` : ""}</div>${p.fim}`;
    }
    function recebe(c, S) {
      if (!S) return;
      const e = escalados(S);
      if (e) c.e = e;
      if (S.keyEvents && S.keyEvents.length) c.lances = lancesDe(S);
      if (((S.header || {}).competitions || []).length) c.verm = vermelhosDe(S, c.j.id);
      (((S.header || {}).competitions || [{}])[0].competitors || []).forEach(x => x.team && (c.cor[x.homeAway === "home" ? "h" : "a"] = COR[x.team.id] ? COR[x.team.id].split(",") : [x.team.color, x.team.alternateColor]));
      if (e) goleiros(c.j);
    }
    function abre(j, el, draw) {
      const c = { j, el, draw, aba: "jogo", pg: "med", lado: "h", res: "h", hl: "h", rec: "geral", hm: "todos", hc: "", tudo: false, hab: false, recs: RECS, memo: {}, e: null, lances: {}, verm: [], cor: { h: [], a: [] } },
        anda = (q, de, para) => {
          const x = el.querySelector(q);
          if (!x || de === para) return;
          x.classList.remove("slL", "slR");
          void x.offsetWidth;
          x.classList.add(para > de ? "slL" : "slR");
        };
      CARDS.add(c);
      prepara(j);
      el.addEventListener("click", e => {
        const b = e.target.closest("[data-px]");
        if (!b) return;
        const [k, v] = b.dataset.px.split(":"),
          de = c[k];
        if (k === "tudo" || k === "hab") c[k] = !c[k];
        else if (de === v) return;
        else if (k === "aba")
          return MV.run(el.querySelector("#jd"), { k: deskMQ.matches ? ".rpv > *, .rpd > *" : ".pxpres, .pxin, .nxt, .pxc1 > .jtg, .pxc2, .jdc2, .pxc3, .pxab .ljab", id: x => c.aba + x.className + x.parentNode.className, ms: 420, enter: "translateY(10px)", leave: "none" }, () => {
            c.aba = v;
            draw();
          });
        else c[k] = v;
        if (k === "hl") c.tudo = false;
        const bl = b.closest(".pxbn,.pxmo,.pxhi");
        draw();
        if (k === "pg") return anda(".rppg", v === "gol" ? 0 : 1, v === "gol" ? 1 : 0);
        if (k === "hab" && c.hab) acompanha(el, el.querySelector(".pxhi"));
        if (!bl || k === "tudo" || k === "hab") return;
        const s = { res: ".pxrv", lado: ".pxmb", hl: ".pxhl" }[k];
        bl.querySelector(s).classList.remove("slL", "slR");
        void bl.offsetWidth;
        trocaFx(bl, s, de === "h" ? 0 : 1, v === "h" ? 0 : 1);
      });
      el.addEventListener("change", e => {
        const s = e.target.closest('[data-ns="rec"],[data-ns="hm"],[data-ns="hc"]');
        if (!s) return;
        const k = s.dataset.ns,
          ix = x => [...s.options].findIndex(o => o.value === x),
          de = ix(c[k]),
          para = ix(s.value);
        c[k] = s.value;
        if (k !== "rec") c.tudo = false;
        draw();
        (k === "rec" ? [".pxtl2", ".pxmb", ".u5b", ".rppg"] : [".pxhl"]).forEach(q => anda(q, de, para));
      });
      return { monta: p => monta(c, p), recebe: S => recebe(c, S) };
    }
    return { abre, prepara, perto };
  })();
  function tagsHtml(st, tgOpen, tgAnim) {
    return `<div class="jtg"><span class="fk">Tags</span><div class="jts">${(st ? tagsOf(st) : []).map(t => `<span class="jtp on"${kst(t)}>${TAG_SVG(14)}<span>${escapeHtml(t.name)}</span></span>`).join("")}<button class="jtb${tgOpen ? " on" : ""}" type="button" data-tgopen>${st && tagIds(st).length ? "Editar" : "+ Adicionar tag"}</button></div>${tgOpen ? `<div class="jtpop${tgAnim ? " in" : ""}"><div class="jtgl">${(state.tags || []).map(t => tagBt(st, t, "data-tg")).join("")}<button class="jtp add" type="button" data-tgnew aria-label="Nova tag">${icon("plus", 14)}${(state.tags || []).length ? "" : "<span>Nova tag</span>"}</button></div></div>` : ""}</div>`;
  }
  function trocaTag(r, id) {
    r.tags = comTag(r, id);
    delete r.tag;
    persist();
    renderTabs();
  }
  const SHARE = (() => {
    const W = 1200,
      MODELOS = [["cla", "Clássico"], ["fai", "Faixa"], ["cor", "Cores"]],
      FUNDOS = [["escuro", "Escuro"], ["claro", "Claro"], ["tra", "Transparente"]],
      PLACAR = [["com", "Com placar"], ["sem", "Sem placar"]],
      TOM = {
        escuro: { bg: "#0c0e12", ink: "#fff", mut: "#adb3bf", ln: "rgba(255,255,255,.18)" },
        claro: { bg: "#fff", ink: "#101216", mut: "#5c626e", ln: "rgba(16,18,22,.14)" },
        tra: { bg: "", ink: "#fff", mut: "#fff", ln: "rgba(255,255,255,.5)", sb: true }
      },
      MIOLO = { 2530: 0.89, 1: 0.96 },
      MIOLO_21 = [[18.5, 16], [81.5, 16], [81.5, 60], [78.5, 68], [73.5, 75], [66, 80.5], [50, 86], [34, 80.5], [26.5, 75], [21.5, 68], [18.5, 60]],
      CORES = Object.fromEntries("CE0200,E1B70C:10000|EBC120,215586:10094|FFFFFF,D6AB44:101|FFFFFF,111418:1010,10983,131235,134227,137,138,145,15576,1895,2029,22269,2250,244,256,258,2672,2674,268,2682,3070,318,3448,3456,3610,3651217,36528765,36528780,36528783,36528809,36528823,36528842,36528853,36528865,36550729,36550790,36567940,36569182,3657387,36578584,36579804,3659166,3659175,36592990,36599086,36599087,3696,370,374,3746,3751,390,4411,443,5264,5309,5579,6154,617,622,6270,7135,7648,793,8447,900,9449,9460,9687,9903,2756,4153|ED1D25,111418:10125|015287,FDE566:102|E2011A,FFFFFF:10265,36578583|E42C2D,111418:10281,36528822|E0061A,111418:103|FB0101,FFFFFF:10311|D0162E,CA9B50:10318|006BB2,FFFFFF:10382|111418,FFFFFF:10388,111,118,132429,19386,20024,20232,20906,21607,2428,254,2670,2737,3337,3454,3651781,36518884,36528787,36528792,36528805,36528806,36528824,36528827,36528841,36528843,36546223,36546226,36550787,36555687,36569242,36569986,3657300,3657383,36589923,3659109,36592978,3698,386,3997,433,4806,5501,605,6086,7632,7868,874,995|940C2A,F9B908:104|1487E1,FFFFFF:105|254BA5,C6B84C:10675|080D3B,FFE40C:10678|E7161F,2A2B6E:1068|1B3049,A11C26:107|0E1C2C,E0CD9C:10739|5A328B,E32419:109|011EA0,111418:110|0B314C,FFFFFF:11124|111418,6EB3DF:11137|111418,B5000C:11139|88D9F8,E7CD86:112|FADE00,111418:11268,36528832|F9D616,D71920:113|04A9E3,FFFFFF:114|FFFFFF,E1063C:11420|B30306,FFFFFF:11429|F8D418,0146B7:11431|111418,FFFE04:11487|FFD200,1B4094:115|FEF103,D9161F:11505|111418,F1CA16:11553|E22119,0163AA:11706|111418,FCCD05:11880|9A1817,FFFFFF:11884|005395,FFE600:119|CA9A57,111418:11995|DC0102,FFFFFF:120|633493,FCE192:12011|005CAA,699DCA:121|FFFFFF,EB1E26:122|DA351C,FFFFFF:12215|FFFD04,0152AD:12216|E51F05,FAF99B:123|FDE101,262222:124|FFFFFF,CD0101:125|111418,FCE308:12597|D9001B,111418:126|0A4DA2,FFFFFF:12698|185CB2,FFFFFF:127|004D9E,111418:129|E30613,FFFFFF:130,18066,2026,36528831,598|003CE0,FFFFFF:13033|DB2233,FFFFFF:13083|DE341E,FFFFFF:130864,36569163|1A294B,FFFB9D:130873,36585584|6A9DB6,005285:130899|FD0101,FFFF06:131|E30613,FFD200:131375|BB0100,111418:131564|011D9C,111418:131565|E2373D,FFFFFF:131671|9A6B1D,111418:131673|212A84,6971B2:131701|DBBB9C,111418:131746|8AC5F3,E6254F:131858,85|EC0139,266DFD:132|111418,E5040D:132334|F90310,FFFFFF:132335|072968,FFFFFF:132492|0162AB,FFFFFF:133|FFB81C,111418:13313|950948,F2A900:133171|FFFFFF,E4241B:134|005C9D,F9DF1F:134085|79003B,FFFFFF:134186,36528848|0A2599,FFFA12:134228|CD0E13,111418:134229|04086A,F80407:134230|F8DB15,111418:134233|C90B19,111418:134234|FF0100,FFFFFF:134236,17635,36528793,36569157,4877|FB5407,020480:134237,36585576|FBE351,263A72:13450|D2122E,FFFFFF:139|CA1617,111418:140|FD0000,111418:142|FEE001,111418:143|004EA1,E50008:146|FE0100,111418:147|AF0000,FFFFFF:14755|F21F27,BB9851:148|D71920,FFFFFF:151|E4002B,FFFFFF:15107,9693|E6011B,FFFFFF:152|FF122C,111418:153|B3053E,111418:1538|DD0000,FFFFFF:15515|FAF40A,FFFFFF:15556|063466,FFFFFF:15557|E19514,111418:15564,36528790|F68733,FFFFFF:15571|232D54,D29D25:156|FFFFFF,CA3B28:15720|FEF506,034EAF:15784|014170,E00814:160|FEDC00,111418:165|E21F15,25226D:166|FFFFFF,1112AC:167|FE220F,111418:169|004282,C99D0B:170|3B346A,FF8133:17090|E6040E,111418:171|901E5A,0178BD:17131|C5252A,111418:17134|FFFFFF,1C4F9B:172|F5353D,FFFFFF:17316|DB3640,FFFFFF:17319|E20101,FFFFFF:17339|6AD3FB,111418:17362|DB0733,B9964C:174|A91C1C,F5D20E:175|111418,FA6B03:17530|FFFFFF,0052A5:17534|E41333,FFFFFF:17544|FFFFFF,086AAC:176|76A4DA,28295C:17606|FADD12,111418:17621|111418,E10628:17623|1F55D6,E4002B:17689|740F13,FFFFFF:177|F70106,EC6A6C:17711|FF8C00,1F4FD6:17757|FB5503,1D3FBF:17760|FFFFFF,E1C89B:178|111418,E21C29:17851|37294F,CE0138:179|00A1E1,DA303A:180|EB1C2B,FFFFFF:18064|581F20,FFFFFF:18126,36528762|F8E925,111418:18127,36546232|EC0E21,FCFA07:18134|FBF40A,111418:18190|7ECDF0,FB0101:182|FF4F01,00288C:18267|111418,FFFD08:183|033388,FFFFFF:18399|960A2B,9FCBF6:184|111418,817144:18418|052658,FDCC2B:18425|111418,FCB526:18430|FFF90E,002D6B:18459|2A4076,E81F3E:185|012B5D,FFFFFF:186|02245B,E8AC0D:187|0A2342,FFFFFF:189|CDAD7C,111418:18966|EBE73B,08043B:18986|242985,FE5001:18995|ED1F37,FFFFFF:190|023896,FFFFFF:19001|6AACDF,0B2855:19002|111418,0167AF:191|111418,E30000:19195|0072CE,FFFFFF:19267|DF0612,E6B50A:1929|111418,EB1C2C:193|E90206,FFFFFF:1936,36528819|FAC706,111418:19962|CC0101,001587:20043|111418,F62A37:20070|0101A9,FDCD02:20179|003B92,FFFFFF:2022,36528802|1B2CA2,FFFFFF:20290|FFD200,C8102E:2052|5B2A86,F6C500:20729|F8C909,01AFF8:20740|DD0F22,111418:20852|02499D,FEC412:20855,36528855|0079FF,FFFFFF:20912|0067B1,FFFFFF:20983|216296,FFFFFF:21290|1985C7,111418:21300|020281,FFFFFF:21303|3870B2,FFFFFF:21313|82007D,D4AF37:21361|FE1103,FFFFFF:21369|A30819,0C3769:21403|7A131A,FFFFFF:21446|FFFFFF,D71920:21575|111418,E6202A:21581|B82C1C,111418:216|C8102E,FFFFFF:21610,2896|FBE44E,2468A0:21613|792228,9C8354:21615|0171B2,711A3C:21625|EC2128,FFFFFF:21776,333|061F62,E31D40:218|DD014B,001837:21812|D42223,FFFFFF:21819|FD7302,26337A:21827|FCCB05,111418:21829|FFFFFF,1C3D68:21833|FDCD54,111418:21843|1B3A8C,D71920:21864|022454,FBCA3A:219|111418,DC729E:21922|FDBC01,111418:21964|2B2F37,EA2C27:21965|2C3B7D,FFFFFF:21969|0A2241,FFFFFF:220|E4002B,FFD200:22022|6B1321,FFFFFF:22028|C8A55B,6D6A3D:22142|0F3786,E1C955:22167|003E9F,FFFFFF:22191,36550796|FFFFFF,0758AE:222|D1112B,FFFFFF:223|EE3339,FFFFFF:22486,36528789|6C0A10,032E7F:22489|2B2926,FFFFFF:225|111418,E6B856:22517|111418,E2B967:22520|1D2568,B3023D:22522|000C26,FFFFFF:22529|285196,FFCD29:22560|5A0001,FFFFFF:226|FEEC03,002A5B:227|FFD800,111418:2276|EACD57,FFFFFF:228|E0021E,FFFFFF:229|243A6A,FFFFFF:231|05339E,F8A40C:232|122346,C9AB5C:233|052281,FFFFFF:234|89201A,FFC510:239|FFFFFF,CC1022:243|19379D,FFC955:245|111418,FDE800:250|CE1126,111418:2502,22060|034F9C,FFFFFF:2506|015EAB,53BEEC:2565|111418,E3001B:2566|0235A1,FFFFFF:257|1F5FA8,FFFFFF:2572|020155,FFEB00:2573|00559D,FFFFFF:2574|1D1A4D,FFFFFF:2575|0B4EA2,FFFFFF:260|1C2141,FFFFFF:261|9F1A33,FDCD5A:262|ED1F25,FFFFFF:263|FD6803,111418:264|FBBA2D,700840:266|0243A1,B9AB5A:267|08519B,F81A25:2671|40BEEC,DE0F14:2673|1C4280,D20929:2684|FFF712,ED3124:2686|FECC00,111418:2687|AE1A34,FFFFFF:269|FC2533,FFFFFF:2690|9A0E19,C88706:2697|111418,EC1C25:270|FFE238,043F87:272|FEE501,FFFFFF:2726|EA6702,111418:273|00529D,111418:2734|013F7E,FD6213:274|FFFFFF,CE1126:2757|CD033F,FFFFFF:2790|6F5026,DE404D:280|E20718,282D69:2919|0D56A0,D13F41:2922|F5B3C4,111418:2923|A6192E,0B1F41:2925,3263|C3151E,FFFFFF:2950|F9DD00,111418:2980|034E98,FFFFFF:2990|E10608,9C8568:2994|F78F1E,002D62:301|0252AA,B48129:302|FBAC27,2E579B:304|EC8C0A,111418:306|FDCA04,006EB8:3067|E91B23,3A3A3A:309|FD2933,FFFFFF:314|EC192E,1B397D:315|DC0826,FFFFFF:3170|C40140,002F68:3171|01315A,FFFFFF:3236|C4023C,111418:324|ED0000,FFFFFF:3243|E5322C,FFE40B:3257|111418,F37021:3266|E31B1F,FFFFFF:3267|0167B3,111418:3307|024999,FFFFFF:331|003DF7,FFFFFF:334|620001,FFFFFF:3345|E41927,FBB11E:3346|D11129,111418:336|1B2B57,FFFFFF:3362|C30100,FFFFFF:337|01094B,FFFFFF:3372|004494,FFFFFF:338|222B67,EB1C25:3384|ED1B3B,111418:3385|AB9867,111418:3393|111418,AA9561:340|024B96,FFFFFF:343|93072A,FFFFFF:3445,36528813|E31536,1C4189:3453|E20B12,111418:3457,36528866|DA1710,111418:3458|F68712,FFFFFF:346|2655B5,FFFFFF:347|F7D117,111418:3472|C90D12,111418:349|1D59AF,FFFFFF:350|E61D25,836D21:352|FFFFFF,FEDF03:357|263D80,DF0024:358|E00107,9E834C:359|E30A1F,FDFD0A:360|111418,1FC5EA:361|1B64B2,FFFFFF:3611|111418,C7A01D:3616|4E0B20,94BDE6:362|081187,FFFFFF:363|F91C24,FFFFFF:364|009DE0,CEB814:365|FE0000,FFFFFF:36510259,36523332,36546231|E40305,FFFFFF:36510265|AB0605,111418:36510278|6C0713,FFFFFF:36510281|251D6F,0093CF:36510282|DC132A,FFFFFF:3651221,36528764|CD070E,FAE50B:3651226,36528815|01689C,FFFFFF:3651777,36528784|FBC610,111418:3651780,36528782|1E4186,E42D13:36518378|012B70,FFFFFF:36518808|244086,FFFFFF:36523501|C8A02A,FFFFFF:36523626|F7EA02,111418:36523679,36585577|000066,CC0000:36528761|ED0122,FFFFFF:36528771|0E81C1,111418:36528778,6273|FD0A00,FFFFFF:36528781,3655918|FF0100,111418:36528794|FCAE03,001041:36528795|FFDD00,111418:36528800,9169|3952A4,E82E4D:36528801|0277C6,FFFFFF:36528812,3657390|DC361C,111418:36528817,3657384|EE3239,FFFFFF:36528820,9973|D61F40,FFFFFF:36528825,6079|005298,FFFFFF:36528829|C8102E,111418:36528835,819|FFF500,AFA52D:36528836|00277E,DC1101:36528837,9967|2A62A3,D12D10:36528847,6272|E80807,DE9D0E:36528858|2762A0,DA3640:36528862|E2212B,FFFFFF:36528864,4773|00327A,FCDB01:36528867|F50608,FFFFFF:36546207|FF0110,0042F5:36546209|14007D,FDE013:36546211,4786|111418,ED1D26:36546467|000BC5,FFFFFF:36550730|FD0200,FFFFFF:36550736|B70B05,FFFFFF:36550737|E51B1F,E48181:36550776|E60006,E76970:36550778|111418,FF0100:36550783|0E93D2,FFFFFF:36550793|E1AF11,FFFFFF:36550795|2E067E,FFFFFF:36550799,7389|FFFFFF,841C1E:36555686|00003F,FFFFFF:36555689|7E2C3C,FFFFFF:36555690|FDE81A,111418:36555703|010955,FFAC01:36557479,36557489|03368D,FFFFFF:36557482|8E2930,FFFFFF:36557488|E3011B,FFFFFF:36557504|FD0000,0146BB:36557505|2B5DA8,FFFFFF:36567699|212672,FFFFFF:36569127|004688,FFFFFF:36569132,36585570|03247C,FFFFFF:36569155|D42321,FFFFFF:36569165|CD1A22,0089B6:36569172|E64325,FFFFFF:36569174|ED2721,111418:36569191|0B2758,FFFFFF:36569983|FF313D,FFFFFF:36572682|FFCB07,FFFFFF:36572686|0134AD,FFFFFF:36572714|B2122B,FFFFFF:36572836|E56E06,111418:36574500|F77C2B,0262B1:36578582|004195,FFBA02:36578587|1E75BA,FFFFFF:36578591|D12925,111418:36578845|881013,1B294F:36579801|FCCE37,FFFFFF:36585583|FADB04,FFFFFF:36585587|FF6804,FFFFFF:36585588|003B9F,111418:36585590|1F9ADB,FFFFFF:3659113|242A42,FFFFFF:3659115|680215,FFFFFF:3659119,36599089|CF0510,FDBC0F:3659123|FFFF01,FF0100:3659149|E66442,111418:3659151|CC1B1F,C99F28:3659167|209FCC,FFFFFF:3659173|27166E,FFFFFF:3659176|C8BA64,1B2D4F:3659177|0F1483,FFFF02:3659178|02027B,FFFFFF:3659181|3149B0,F2D632:36592974|4D569B,EDE13E:36592976|B61135,FFFFFF:36592977|D6312B,FFFFFF:36592979|513C85,FFFFFF:36592984|F8EC0D,111418:36592989|183E93,F5A401:36592993|F76337,FFFFFF:36595190|EBD44F,111418:36595245|D10405,111418:36599078|FEB701,111418:36599079|F06124,FFFFFF:36599081|0C2457,FDE43B:36599083|FFFFFF,E99793:36599084|CF9F37,262055:36599085|F3D230,2846B2:36599090|B63140,FFFFFF:36599092|022888,FFFFFF:36599253|F60505,FAE322:36599332|EB0E20,AC8427:366|FFFFFF,0F1F4C:367|0100A0,5352B3:368|BA1437,FFFFFF:369|FE2120,0069AF:3699|D82E1C,F9CF01:3706|7C2C3C,F7D541:371|D3021D,111418:372|123D89,E5000F:373|F40003,0956A3:3735|F8E410,111418:3736|C52232,FFFFFF:3747|05349C,FFFFFF:375|0171B8,DE9702:3752|CF0A11,111418:376|E3011A,E7B801:3788|5F0140,FFFFFF:379|FBA812,111418:380|F6E924,111418:381|004E9F,FFFFFF:3812|6CADE0,002568:382|EC881E,111418:3822|081353,FFFFFF:383|0257AC,6B9ACB:384|FFFFFF,BB3734:3841|FCE607,0045A5:3842|00138A,FFFFFF:385|680C29,F79A06:387|59CBE8,0B1F41:388|01367A,FFFFFF:391|032585,FFFFFF:392|DE0E2A,FFFFFF:393|FFFFFF,000E39:394|FBEC22,F71F26:395|EC1A23,FFFFFF:3952|111418,0068B5:3956|E2001A,FFFFFF:396|FCDB03,1D255C:3975|EC2327,111418:398|1D6AB2,ECE72D:3988|EA242E,FFFFFF:3991|E4022E,FFFFFF:4007|EF202B,111418:402|E3062D,D1AE56:4050|FFFFFF,B47E3A:4055|FFE343,194E9C:4057|E51422,FEEC01:4059|0C4067,F8DD03:4129|FD1208,FFFFFF:4137|9B2B3C,F6B525:432|D03A3D,FFFFFF:435|FFED00,163962:436|366F9D,D09638:437|552893,FBA04F:441|2B2B2B,CE3738:4438|004A99,FFFFFF:4471|EB0D28,FFFFFF:4691|013B82,F6CA10:4771|D02623,024F99:4816|F7C912,111418:4818|22318B,D40938:490|D20100,DE5655:4910|EB6601,111418:493|FFF104,FFFFFF:4935|D92232,FFFFFF:494|172A4F,FEC951:5|73121D,E7B053:510|0B6A9C,EE2E24:521|019FD5,FFFFFF:5276|1D3FBF,B89C5C:5323|111418,F60303:5404|692313,F8C965:552|FE1202,9A8442:559|0B71EC,111418:570|CA2027,FFFFFF:5786|FFDE06,077AB7:5807|0050A0,EE352B:597|FEDD00,E0030B:6017|FFFFFF,0B1D6C:6038|4FBDE5,FFC606:6046|FEC804,7922AD:6051|02619E,CEB01E:606|111418,E26614:6077|F7951D,111418:6087|F7E501,111418:6137|FEA12C,111418:635|E3001B,013C7B:6418|FFFFFF,204586:642|FD0E15,111418:6762|013E7D,FFFFFF:6790|E4050E,FBB80C:6832|0E122C,1C89C5:6851|324FAB,F2263F:6870|024A99,FFFFFF:6994|E51E26,FFFFFF:6997|521A73,FFFFFF:7013|FEB522,94010D:7017|1450C8,111418:7102|FE8901,013E6A:7104|111418,014080:7107|F8B502,D30714:7108|D9177A,1B2A6B:7109|FFE500,FF0D00:7111|00A0E9,111418:7112|52338C,CBA140:7114|B7193F,1F3C88:7115|003B9A,E4002B:7116|FFC72C,111418:7119|2B45D4,FFD200:7123|8754B0,FFFFFF:7128|FFE100,1F4FD6:7129|1F4FBF,D7263D:7138|FC2126,FEBD27:7312|E40B2A,FFFFFF:7318|FE0100,022AA3:7320|F6DE00,111418:7385|1FA2DC,FFFFFF:7388|FF1E24,FFFFFF:7391|D42028,111418:7427|28207D,F6DB37:7466|FFE100,111418:7476,7530|A5002C,FFFFFF:7477|1F4FFF,FFFFFF:7525|FFFFFF,010E86:7656|134FA2,EC1B24:7718|AC0826,F8B602:7719|E42013,FFFFFF:7730|1F2C3B,E4C79C:7732|86B8DE,FFFFFF:7733|C90F1D,111418:7869|CE2307,F5B64D:7879|00569D,FFFFFF:7884|FDD700,E50C11:789|FE3502,FFFFFF:790|00559E,FFFFFF:7911|FD591D,1E4B70:7914|D0080C,FFFFFF:8109|FFD800,1F4FD6:817|FFE701,111418:8186|A50044,004D98:83|FFFFFF,193B67:8346|07368C,FEDC01:8354|FFFFFF,F6281E:8363|FFD100,111418:8365|F21D24,FEFF08:84|FFFFFF,FFC505:86|FFFFFF,B89A23:87|1F6BBE,FD101C:88|2867BB,FFFFFF:885|FBD50C,111418:887|0157B1,D37622:89|831C7B,FFFFFF:90|D41122,024D98:9028|F58220,111418:9078|E53726,FFDF01:92|60ABE3,111418:9283|1C4FE0,FFFFFF:929|E3021C,FFFFFF:93|F5D029,0161AE:936|023EBC,FFFFFF:938|FFFFFF,EE3725:94|CF0102,E25253:9497|941E93,EA1F29:95|0233A1,FFFFFF:96|DA1A21,B59520:97|013AA9,111418:9720|E6E51D,FFFFFF:9723|0024A0,73E8E4:9726|00205D,FFFFFF:9727|1B1A4C,FFFFFF:9744|FFF709,014D9E:98|CE142C,FFFFFF:9812|F8DB11,111418:987|A6D5F4,C89601:99|111418,E91C23:996|6CB2E0,590E28:997|FCD116,003893:11337|CE1126,FCD116:13310|C60C30,FFFFFF:17639|C60B1E,FFC400:17640|C1272D,FFFFFF:18221|ED2939,FFFFFF:18444|7B1E3A,FFCC00:20914|FFFFFF,D21034:21302|0047AB,FFFFFF:21476|0038A8,CE1126:21546|75AADB,FFFFFF:2750|FFCD00,111418:2751|FFDF00,002776:2752|D80621,FFFFFF:2753|DE2910,FFDE00:2754|002395,FFFFFF:2755|001E62,FFFFFF:2758|ED1C27,FFFFFF:2759|BA0C2F,00205B:2762|FFCD00,005293:2764|FFFFFF,0A3161:2765|0066B2,FFFFFF:2792|CE1126,FFFFFF:2812|00209F,D21034:2891|FED100,111418:2893|02529C,DC1E35:3683|FFFFFF,FF883E:4178|FFFFFF,CE1124:5159|F36C21,FFFFFF:7151".split("|").flatMap(x => { const [c, ids] = x.split(":"); return ids.split(",").map(i => [i, c]); })),
      IMG = new Map(),
      FIG = new Map(),
      fonte = (p, z) => p + " " + z + "px Inter, sans-serif",
      tela = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
    let regras = null;
    function imagem(u) {
      if (!u) return Promise.resolve(null);
      if (!IMG.has(u))
        IMG.set(u, new Promise(ok => {
          const i = new Image();
          i.crossOrigin = "anonymous";
          i.referrerPolicy = "no-referrer";
          i.onload = () => ok(i);
          i.onerror = () => (IMG.delete(u), ok(null));
          i.src = u;
        }));
      return IMG.get(u);
    }
    function efeito(src, cls) {
      if (!regras) {
        regras = [];
        [...document.styleSheets].forEach(s => {
          try {
            [...s.cssRules].forEach(r => r.selectorText && r.selectorText.includes(".crest") && r.style.filter && !r.selectorText.startsWith(':root[data-theme="light"]') && regras.push([r.selectorText.replaceAll(':root:not([data-theme="light"]) ', ""), r.style.filter]));
          } catch (e) {}
        });
      }
      const b = document.createElement("div");
      b.innerHTML = `<span class="crest${cls}"><img></span>`;
      const i = b.querySelector("img");
      i.setAttribute("src", "data:,");
      i.setAttribute("src", src);
      const f = regras.filter(r => i.matches(r[0])).pop();
      return !f ? "" : f[1].includes("invert") ? "branco" : f[1].includes("preto-branco") ? "preto" : f[1].includes("drop-shadow") ? "contorno" : "";
    }
    function tinge(k, cor) {
      const t = tela(k.width, k.height),
        c = t.getContext("2d");
      c.drawImage(k, 0, 0);
      c.globalCompositeOperation = "source-in";
      c.fillStyle = cor;
      c.fillRect(0, 0, t.width, t.height);
      return t;
    }
    function figura(chave, src, op) {
      const k = chave + "|" + src + "|" + (op.claro ? 1 : 0);
      if (!FIG.has(k)) FIG.set(k, monta(src, op).then(x => (x.falhou && FIG.delete(k), x)));
      return FIG.get(k);
    }
    async function monta(src, op) {
      const tema = src && op.tema,
        alvo = tema && !op.claro ? src + "/dark" : src,
        orig = /\/public\/logos\/((?:team|unique-tournament)\/\d+\/image)$/.exec(src || ""),
        i = (await imagem(alvo)) || (await imagem(orig ? "https://img.sofascore.com/api/v1/" + orig[1] : op.alt)),
        k = tela(320, 320),
        c = k.getContext("2d");
      c.imageSmoothingQuality = "high";
      if (!i) {
        if (!op.nome) return { k, falhou: !!src, vazio: true };
        c.fillStyle = op.claro ? "#e7e9ee" : "#2b2f38";
        c.beginPath();
        c.arc(160, 160, 150, 0, 7);
        c.fill();
        texto(c, initialsOf(op.nome), 160, 166, 116, 700, op.claro ? "#5c626e" : "#cfd3dc");
        return { k, falhou: !!src };
      }
      const w = i.naturalWidth || 320,
        h = i.naturalHeight || 320;
      if (op.bandeira) {
        const e = Math.max(300 / w, 300 / h);
        c.beginPath();
        c.arc(160, 160, 150, 0, 7);
        c.clip();
        c.drawImage(i, 160 - (w * e) / 2, 160 - (h * e) / 2, w * e, h * e);
        return { k };
      }
      const id = (/\/team\/(\d+)\/image$/.exec(src) || [])[1],
        e = Math.min(320 / w, 320 / h);
      if (MIOLO[id] || id === "21") {
        c.fillStyle = "#fff";
        c.beginPath();
        if (id === "21") MIOLO_21.forEach(p => c.lineTo(p[0] * 3.2, p[1] * 3.2));
        else c.arc(160, 160, 160 * MIOLO[id], 0, 7);
        c.fill();
      }
      c.drawImage(i, 160 - (w * e) / 2, 160 - (h * e) / 2, w * e, h * e);
      const f = op.claro || tema ? "" : efeito(src, op.nome ? dkc(op.nome) : "");
      if (f === "branco") return { k: tinge(k, "#fff") };
      if (f === "preto") {
        const d = c.getImageData(0, 0, 320, 320),
          p = d.data;
        for (let n = 0; n < p.length; n += 4) {
          const m = Math.min(1, Math.max(0, 2 - (2.6 * (p[n] + p[n + 1] + p[n + 2])) / 255));
          for (let q = 0; q < 3; q++) p[n + q] = 255 - (255 - p[n + q]) * (1 - m);
        }
        c.putImageData(d, 0, 0);
      }
      if (f === "contorno") {
        const t = tela(320, 320),
          x = t.getContext("2d"),
          b = tinge(k, "rgba(255,255,255,.75)");
        [[2, 0], [-2, 0], [0, 2], [0, -2]].forEach(q => x.drawImage(b, q[0], q[1]));
        x.drawImage(k, 0, 0);
        return { k: t };
      }
      return { k };
    }
    function corDe(k) {
      const t = tela(48, 48),
        c = t.getContext("2d");
      c.drawImage(k, 0, 0, 48, 48);
      const p = c.getImageData(0, 0, 48, 48).data,
        g = new Map();
      let n = 0;
      for (let i = 0; i < p.length; i += 4) {
        const [r, v, b, a] = [p[i], p[i + 1], p[i + 2], p[i + 3]];
        if (a < 200) continue;
        n++;
        if (Math.min(r, v, b) > 190 || (v > r * 1.15 && v > b * 1.15)) continue;
        const q = (r >> 6) + "," + (v >> 6) + "," + (b >> 6),
          x = g.get(q) || [0, 0, 0, 0, Math.max(r, v, b) - Math.min(r, v, b) > 60 ? 3 : 1];
        x[0]++;
        x[1] += r;
        x[2] += v;
        x[3] += b;
        g.set(q, x);
      }
      const m = [...g.values()].sort((a, b) => b[0] * b[4] - a[0] * a[4])[0];
      if (!m || m[0] < n * 0.04) return [30, 33, 40];
      return [1, 2, 3].map(i => Math.round(m[i] / m[0]));
    }
    const hex = x => [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16));
    function coresDe(id, k) {
      if (CORES[id]) return CORES[id].split(",").map(hex);
      const c = corDe(k);
      return [c, luz(c) > 140 ? [17, 20, 24] : [255, 255, 255]];
    }
    function adesivo(k) {
      const t = tela(320, 320),
        c = t.getContext("2d"),
        b = tinge(k, "#fff");
      c.translate(16, 16);
      c.scale(0.9, 0.9);
      for (let i = 0; i < 24; i++) c.drawImage(b, Math.cos((i * Math.PI) / 12) * 8, Math.sin((i * Math.PI) / 12) * 8);
      c.drawImage(k, 0, 0);
      return { k: t };
    }
    const rgb = c => "rgb(" + c.join(",") + ")",
      luz = c => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11,
      letra = c => (luz(c) > 150 ? "#101216" : "#fff"),
      perto = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 100;
    function texto(c, s, x, y, z, p, cor, al, max) {
      let t = z;
      do c.font = fonte(p, t);
      while (max && c.measureText(s).width > max && (t -= 1) > 14);
      c.fillStyle = cor;
      c.textAlign = al || "center";
      c.textBaseline = "middle";
      c.fillText(s, x, y);
    }
    function igual(c, a, b, z, max) {
      let t = z;
      do c.font = fonte(700, t);
      while (Math.max(c.measureText(a).width, c.measureText(b).width) > max && (t -= 1) > 14);
      return t;
    }
    function larg(c, s, p, z) {
      c.font = fonte(p, z);
      return c.measureText(s).width;
    }
    function caixa(c, x, y, w, h, r) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }
    function sombra(c, on) {
      c.shadowColor = on ? "rgba(0,0,0,.75)" : "transparent";
      c.shadowBlur = on ? 18 : 0;
      c.shadowOffsetY = on ? 3 : 0;
    }
    function escudo(c, f, x, y, z) {
      if (f && !f.vazio) c.drawImage(f.k, x - z / 2, y - z / 2, z, z);
    }
    function pino(c, x, y, z, cor) {
      c.save();
      c.translate(x, y);
      c.scale(z / 24, z / 24);
      c.strokeStyle = cor;
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(12, 22);
      c.bezierCurveTo(5, 15, 4, 12, 4, 9.5);
      c.arc(12, 9.5, 8, Math.PI, 0);
      c.bezierCurveTo(20, 12, 19, 15, 12, 22);
      c.closePath();
      c.stroke();
      c.beginPath();
      c.arc(12, 9.5, 2.8, 0, 7);
      c.stroke();
      c.restore();
    }
    const lugar = d => [d.est, d.cid].filter(Boolean).join(", "),
      placar = d => d.pl[0] + " - " + d.pl[1],
      quando = d => [d.sem, d.data].join(" | ");
    function linhaLocal(c, d, p, x, y, z, al, max) {
      const w = Math.min(larg(c, lugar(d), 600, z), max),
        x0 = al === "left" ? x : x - (w + z * 1.35) / 2;
      pino(c, x0 - 2, y - z * 0.56, z * 1.08, p.ink);
      texto(c, lugar(d), x0 + z * 1.35, y, z, 600, p.ink, "left", max);
    }
    function linhaLiga(c, d, p, x, y, z, al, max) {
      const w = Math.min(larg(c, d.liga, 600, z), max),
        lg = d.ll && !d.ll.vazio ? z * 1.6 : 0,
        x0 = al === "left" ? x : x - (w + lg) / 2;
      escudo(c, d.ll, x0 + z * 0.6, y, z * 1.35);
      texto(c, d.liga, x0 + lg, y, z, 600, p.mut, "left", max);
    }
    function meio(c, d, p, x, y, z) {
      if (d.pl) {
        texto(c, placar(d), x, y - z * 0.12, z * 1.12, 700, p.ink, "center", z * 2.7);
        texto(c, d.tempo + " | " + d.data, x, y + z * 0.72, z * 0.32, 600, p.mut, "center", z * 2.7);
      } else {
        texto(c, d.hora, x, y - z * 0.12, z, 700, p.ink, "center", z * 2.7);
        texto(c, quando(d), x, y + z * 0.66, z * 0.34, 600, p.mut, "center", z * 2.7);
      }
    }
    const regua = tela(1, 1).getContext("2d");
    function artilheiros(d, max) {
      if (!d.gols) return { l: [[], []], h: 0 };
      const l = d.gols.map(g => g.flatMap(x => (larg(regua, x.join(" "), 600, 30) <= max ? [x.join(" ")] : x)));
      return { l, h: Math.max(l[0].length, l[1].length) * 42 + 16 };
    }
    function marcou(c, g, xs, y, max, al, cor) {
      g.l.forEach((l, i) => l.forEach((s, n) => texto(c, s, xs[i], y + 21 + n * 42, 30, 600, cor[i], al[i], max)));
    }
    const MEIO = ["center", "center"],
      LADOS = ["left", "right"];
    const DES = {
      cla: {
        max: 480,
        alt: (d, g) => 434 + g + (lugar(d) ? 62 : 0),
        faz(c, d, p, g) {
          linhaLiga(c, d, p, W / 2, 64, 34, "", 900);
          escudo(c, d.lm, 255, 227, 240);
          escudo(c, d.lv, W - 255, 227, 240);
          meio(c, d, p, W / 2, 227, 132);
          texto(c, d.m, 255, 386, 38, 700, p.ink, "center", 440);
          texto(c, d.v, W - 255, 386, 38, 700, p.ink, "center", 440);
          marcou(c, g, [255, W - 255], 418, 480, MEIO, [p.ink, p.ink]);
          if (lugar(d)) linhaLocal(c, d, p, W / 2, 450 + g.h, 34, "", 900);
        }
      },
      fai: {
        max: 390,
        alt: (d, g) => 246 + g,
        faz(c, d, p, g) {
          const t = igual(c, d.m, d.v, 36, 275);
          escudo(c, d.lm, 96, 88, 138);
          escudo(c, d.lv, W - 96, 88, 138);
          texto(c, d.m, 184, 88, t, 700, p.ink, "left");
          texto(c, d.v, W - 184, 88, t, 700, p.ink, "right");
          meio(c, d, p, W / 2, 82, 84);
          marcou(c, g, [184, W - 184], 154, 390, LADOS, [p.ink, p.ink]);
          traco(c, p, 172 + g.h);
          rodape(c, d, p, 209 + g.h, 29);
        }
      },
      cor: {
        max: 450,
        alt: (d, g) => 444 + g,
        faz(c, d, p, g) {
          const h = 360 + g.h;
          sombra(c, false);
          c.fillStyle = d.cv;
          c.fillRect(0, 0, W, h);
          c.fillStyle = d.cm;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(W / 2 + 70, 0);
          c.lineTo(W / 2 - 70, h);
          c.lineTo(0, h);
          c.fill();
          escudo(c, d.am, 260, 155, 270);
          escudo(c, d.av, W - 260, 155, 270);
          texto(c, d.m, 260, 318, 36, 700, d.tm, "center", 430);
          texto(c, d.v, W - 260, 318, 36, 700, d.tv, "center", 430);
          marcou(c, g, [260, W - 260], 346, 450, MEIO, [d.tm, d.tv]);
          c.fillStyle = "#0c0e12";
          caixa(c, W / 2 - 150, 90, 300, 180, 36);
          c.fill();
          meio(c, d, TOM.escuro, W / 2, 172, 92);
          sombra(c, p.sb);
          rodape(c, d, p, 402 + g.h, 31);
        }
      },
    };
    function traco(c, p, y) {
      sombra(c, false);
      c.fillStyle = p.ln;
      c.fillRect(44, y, W - 88, 2);
      sombra(c, p.sb);
    }
    function rodape(c, d, p, y, z) {
      if (!lugar(d)) return linhaLiga(c, d, p, W / 2, y, z, "", 900);
      linhaLocal(c, d, p, 44, y, z, "left", 580);
      texto(c, d.liga, W - 44, y, z, 600, p.mut, "right", 450);
    }
    function desenha(m, d, fundo, w) {
      const M = DES[m],
        p = TOM[fundo],
        g = artilheiros(d, M.max),
        H = M.alt(d, g.h),
        A = p.bg ? H : Math.max(H, 500),
        k = tela(w, Math.ceil((A * w) / W)),
        c = k.getContext("2d");
      c.imageSmoothingQuality = "high";
      c.scale(w / W, w / W);
      c.translate(0, (A - H) / 2);
      caixa(c, 0, 0, W, H, m === "fai" ? 40 : 48);
      if (p.bg) {
        c.fillStyle = p.bg;
        c.fill();
      }
      if (p.bg || m === "cor") c.clip();
      sombra(c, p.sb);
      M.faz(c, d, p, g);
      return k;
    }
    const nomeLogo = (n, id, logo) => {
      const b = bandeira(n),
        s = b || logo || logoDe(n, id);
      return [n, s ? lsrc(s) : "", { nome: n, bandeira: !!b }];
    };
    async function dados(j, venue, gols, o) {
      const L = jst(j),
        i = gameHeadInfo(j, L),
        v = venueDb(j) || venue,
        claro = o.c === "claro",
        lg = compRowOf(j.slug) || {},
        ls = lg.logo ? lsrc(lg.logo) : "",
        ut = (/\/unique-tournament\/(\d+)\/image$/.exec(ls) || [])[1],
        E = [nomeLogo(j.mandante, j.mandante_id, jlogo(j.mandante_id, j.mandante_logo)), nomeLogo(j.visitante, j.visitante_id, jlogo(j.visitante_id, j.visitante_logo))],
        fig = (e, cl) => figura(e[0], e[1], { ...e[2], claro: cl, tema: ESCUDO_TEMA.test(e[1]) }),
        [lm, lv, am, av, ll] = await Promise.all([...E.map(e => fig(e, claro)), ...E.map(e => fig(e, true)), figura("liga", ls, { claro, tema: LOGO_TEMA.has(ut), alt: compAlt(lg, ls) })]),
        M = coresDe(j.mandante_id, am.k),
        V = coresDe(j.visitante_id, av.k),
        cm = M[0],
        cv = [V[0], V[1], M[1]].find(x => !perto(cm, x)) || V[1];
      const g = o.p !== "sem" && i.placar && gols,
        nomes = l => (l || []).map(x => [x.n, x.m.join(", ")]),
        curto = n => (n.length > 20 ? nomeCurto(n) : n),
        dia = new Date(j.data + "T12:00:00"),
        s = stLabel(L, horaDe(j), false, j),
        x = stLabel(L, "", true, j);
      return {
        m: curto(j.mandante),
        v: curto(j.visitante),
        lm,
        lv,
        ll,
        am: adesivo(am.k),
        av: adesivo(av.k),
        cm: rgb(cm),
        cv: rgb(cv),
        tm: letra(cm),
        tv: letra(cv),
        liga: ligaNome(j.slug),
        sem: ["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."][dia.getDay()],
        data: j.data.slice(8, 10) + "/" + j.data.slice(5, 7),
        hora: x.k === "x" ? x.t : horaDe(j) || "A definir",
        est: v && v.fullName ? venueNome(v) : "",
        cid: v && v.fullName ? venueLugar(v).split(", ")[0] : "",
        pl: i.placar && o.p !== "sem" ? i.placar.split(" x ") : null,
        tempo: i.pen ? "Pên. " + i.pen.replace(" x ", "-") : x.k === "x" ? x.t : s.t,
        gols: g && (g.h.length || g.a.length) ? [nomes(g.h), nomes(g.a)] : null
      };
    }
    function abre(j, venue, gols) {
      const OPC = { m: MODELOS, p: PLACAR, c: FUNDOS },
        o = { m: "cla", c: "escuro", p: "com" };
      Object.keys(OPC).forEach(k => OPC[k].some(x => state.card && x[0] === state.card[k]) && (o[k] = state.card[k]));
      const pos = k => OPC[k].findIndex(x => x[0] === o[k]),
        botoes = k => OPC[k].map(x => `<button type="button" data-sh="${k}:${x[0]}" class="${x[0] === o[k] ? "on" : ""}" aria-pressed="${x[0] === o[k]}">${x[1]}</button>`).join(""),
        seg = k => `<div class="seg3${OPC[k].length < 3 ? " seg2" : ""}" data-shg="${k}" style="--i:${pos(k)}"><span class="k3" style="--i:${pos(k)}"></span>${botoes(k)}</div>`,
        el = openFull(`<div class="body"><div class="wrap">${topBar(`<h1 class="ttl">Compartilhar</h1>`)}<div class="shcar"><button class="ib" type="button" data-shn="-1" aria-label="Card anterior">${icon("left", 22)}</button><div class="shcs">${MODELOS.map(m => `<div class="shci"><img data-shc="${m[0]}" alt="Card ${m[1]}" hidden></div>`).join("")}</div><button class="ib dir" type="button" data-shn="1" aria-label="Próximo card">${icon("left", 22)}</button></div><div class="shtab">${botoes("m")}</div><div class="shb"><div class="shpl" hidden>${seg("p")}</div>${seg("c")}<button class="btn p" type="button" data-shgo>${icon("share", 20)}<span>Compartilhar</span></button></div></div></div>`),
        trilho = el.querySelector(".shcs"),
        prontas = {};
      el.classList.add("two", "inb", "shtela");
      let vez = 0,
        antes = "",
        espera = 0;
      const rola = modo => trilho.scrollTo({ left: pos("m") * trilho.clientWidth, behavior: modo });
      const draw = async () => {
        const n = ++vez,
          d = await dados(j, venue(), gols(), o);
        await Promise.all([500, 600, 700].map(p => document.fonts.load(fonte(p, 40)).catch(() => 0)));
        if (n !== vez || !el.isConnected) return;
        await Promise.all(
          MODELOS.map(async ([m]) => {
            prontas[m] = new Promise(ok => desenha(m, d, o.c, W).toBlob(ok, "image/png"));
            const u = URL.createObjectURL(await prontas[m]),
              i = new Image();
            i.src = u;
            await i.decode().catch(() => 0);
            const x = el.querySelector(`[data-shc="${m}"]`),
              velha = x.src;
            if (n !== vez) return URL.revokeObjectURL(u);
            x.src = u;
            x.hidden = false;
            if (velha) URL.revokeObjectURL(velha);
          })
        );
        if (n !== vez || !el.isConnected) return;
        trilho.classList.toggle("tra", o.c === "tra");
        el.querySelector(".shpl").hidden = !gameHeadInfo(j, jst(j)).placar;
      };
      const muda = (k, v, rolou) => {
        if (o[k] === v) return;
        o[k] = v;
        state.card = { ...o };
        persist();
        el.querySelectorAll(`[data-sh^="${k}:"]`).forEach(x => {
          const on = x.dataset.sh === k + ":" + v;
          x.classList.toggle("on", on);
          x.setAttribute("aria-pressed", on);
        });
        el.querySelectorAll(`[data-shg="${k}"] .k3`).forEach(x => x.style.setProperty("--i", pos(k)));
        if (k !== "m") draw();
        else if (!rolou) rola("smooth");
      };
      const envia = async () => {
        if (!prontas[o.m]) return;
        const f = new File([await prontas[o.m]], semAcento(j.mandante + " x " + j.visitante) + ".png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [f] })) {
          try {
            return void (await navigator.share({ files: [f] }));
          } catch (x) {
            if (x.name === "AbortError" || x.name === "InvalidStateError") return;
          }
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(f);
        a.download = f.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      };
      const estado = () => JSON.stringify([jst(j), gols()]),
        sub = () => {
          if (!el.isConnected) return liveSubs.delete(sub);
          const e = estado();
          if (e !== antes) ((antes = e), draw());
        };
      antes = estado();
      liveSubs.add(sub);
      rola("instant");
      draw();
      new ResizeObserver(() => rola("instant")).observe(trilho);
      trilho.addEventListener(
        "scroll",
        () => {
          clearTimeout(espera);
          espera = setTimeout(() => muda("m", MODELOS[Math.max(0, Math.min(MODELOS.length - 1, Math.round(trilho.scrollLeft / trilho.clientWidth)))][0], true), 90);
        },
        { passive: true }
      );
      el.addEventListener("click", e => {
        const x = e.target.closest("[data-close],[data-sh],[data-shn],[data-shgo]");
        if (!x) return;
        if ("close" in x.dataset) return closeFull(el);
        if (x.dataset.sh) return muda(...x.dataset.sh.split(":"));
        if (x.dataset.shn) return muda("m", MODELOS[(pos("m") + +x.dataset.shn + MODELOS.length) % MODELOS.length][0]);
        envia();
      });
    }
    const semAcento = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w .-]/g, "");
    return { abre };
  })();
  function openJogo(id) {
    const j = JOGOS.find(x => x.id === id),
      t = telaTopo();
    if (!j || (t && t._jogo === id)) return;
    let S = null,
      stop = null,
      tgOpen = false,
      tgAnim = false;
    let vista = "s",
      mando = "geral",
      px = null;
    const el = openFull(`<div class="body"><div class="wrap">${topBar(`<h1 class="ttl"></h1>`, `<div class="jdac">${isTbd(j.mandante) || isTbd(j.visitante) ? "" : `<button class="ib" data-jdsh type="button" aria-label="Compartilhar">${icon("share", 21)}</button>`}<button class="ib jdtop" data-jds type="button" aria-label="Colocar na Agenda"></button></div>`)}<div class="blk" id="jd"></div></div></div>`);
    el.classList.add("two", "inb", "jdf");
    el._jogo = id;
    const draw = toque => {
      if (!el.isConnected) return;
      const L = jst(j);
      const hi = gameHeadInfo(j, L);
      const head = evHead({ date: j.data, kick: horaDe(j), time: hi.time, home: j.mandante, away: j.visitante, hid: j.mandante_id, aid: j.visitante_id, links: true, champ: ligaNome(j.slug), slug: j.slug, fase: faseTxt(j), gl: hi.gl, placar: hi.placar, pen: hi.pen, rh: hi.rh, ra: hi.ra, extra: seguro(() => legsHtml(j, S)) });
      const v = venueDb(j) || (S && S.gameInfo && S.gameInfo.venue) || VENUES[j.id];
      const st = starredOf(j.id);
      const tb = el.querySelector(".jdtop");
      tb.classList.toggle("on", !!st);
      if (tb.dataset.on !== String(!!st)) ((tb.dataset.on = !!st), (tb.innerHTML = STAR(!!st)));
      const sofa = sofaA({ home: j.mandante, away: j.visitante, hid: j.mandante_id, aid: j.visitante_id, date: j.data, sofa: (starredOf(j.id) || {}).sofa || JLINK[j.id] }, "sfl", `Sofascore${EXT}`);
      TAB_VISTA = vista;
      const tbj = seguro(() => tabJogoHtml(j, mando));
      const html = px.monta({
        topo: `<div id="an-h" class="${hi.live ? "jdlive" : ""}">${head}</div>`,
        local: seguro(() => venueHtml(v, j)) + seguro(() => tvHtml(j.id)),
        tags: tagsHtml(st, tgOpen, tgAnim),
        tabela: tbj,
        fim: `${sofa || st ? `<div class="anh anfx"><div class="ans anf">${sofa || "<span></span>"}${st && apostOn() ? `<button class="sendb${st.linkedBetId ? " on" : ""}" type="button" data-fzan>${st.linkedBetId ? "Abrir entrada" : "Lançar entrada"}${icon("right", 16)}</button>` : ""}</div></div>` : ""}`
      });
      MV.run(
        el,
        toque !== true ? { n: ".ang", nms: 450, up: true } : {
          k: ".jts > *, .anfx, .jdc2",
          id: x => (x.matches(".jtp") ? "t" + x.textContent : x.className.split(" ")[0]),
          t: ".jtb",
          tid: x => x.className.split(" ")[0],
          n: ".ang",
          nms: 450,
          up: true,
          c: ".jtgl [data-tg]",
          cid: x => x.dataset.tg,
          enter: "scale(.7)",
          leave: "scale(.7)"
        },
        () => remenda(el.querySelector("#jd"), html, L.g || (S ? goalsOf(S) : null))
      );
      tgAnim = false;
      const pop = el.querySelector(".jtpop"),
        box = el.querySelector(".fbox");
      if (pop && box && pop.getBoundingClientRect().bottom > Math.min(box.getBoundingClientRect().bottom, innerHeight) - 8) pop.classList.add("up");
    };
    px = PX.abre(j, el, draw);
    draw();
    const sub = () => (el.isConnected ? draw() : liveSubs.delete(sub));
    liveSubs.add(sub);
    proximos(j).then(() => el.isConnected && draw());
    if (tabJogoOk(j)) {
      const largo = () => {
        if (!el.isConnected) return deskMQ.removeEventListener("change", largo);
        if (deskMQ.matches) jogosTabela(j.slug, tabAno(j)).then(draw);
        draw();
      };
      deskMQ.addEventListener("change", largo);
      if (deskMQ.matches) jogosTabela(j.slug, tabAno(j)).then(draw);
      tabelaDe(j.slug, tabAno(j), temporadaDupla(j.slug)).depois.then(() => el.isConnected && draw());
      if (TAB_OPT.vivo) TAB_VIVAS.add(el);
    }
    stop = watchGame(j, el, x => {
      S = x || S;
      if (S && S.gameInfo) VENUES[j.id] = S.gameInfo.venue || null;
      px.recebe(x);
      draw();
    });
    // Link exato da partida em segundo plano (pelo id do Sofascore dos dois times)
    if (!JLINK[j.id] && !/#id:\d+/.test((starredOf(j.id) || {}).sofa || ""))
      resolveSofa(j.mandante, j.visitante, j.data, j.mandante_id, j.visitante_id).then(u => {
        if (!/#id:\d+/.test(u || "")) return;
        JLINK[j.id] = u;
        const a = starredOf(j.id);
        if (a && !/#id:\d+/.test(a.sofa || "")) {
          a.sofa = u;
          persist();
        }
        draw();
      });
    el.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) {
        stop && stop();
        closeFull(el);
        if (currentTab === "jogos") refreshJogosView();
        return;
      }
      const tbv = e.target.closest("[data-tbv]");
      if (tbv) {
        if (tbv.dataset.tbv !== vista) {
          vista = tbv.dataset.tbv;
          draw(true);
        }
        return;
      }
      if (e.target.closest('[data-px^="aba:"]')) mando = "geral";
      const md = e.target.closest("[data-md]");
      if (md) {
        const v = md.dataset.md,
          de = mando;
        if (v === de) return;
        mando = v;
        draw();
        mandoFx(el.querySelectorAll(".jdtb .tb"), de, v);
        return;
      }
      if (e.target.closest("[data-jdsh]")) return SHARE.abre(j, () => (S && S.gameInfo && S.gameInfo.venue) || VENUES[j.id], () => jst(j).g || (S ? goalsOf(S) : null));
      if (e.target.closest("[data-jds]")) {
        toggleJogo(j.id);
        draw(true);
        starPop(el.querySelector(".jdtop"), !!starredOf(j.id));
        const fz = el.querySelector("[data-fzan]");
        if (fz) fz.classList.add("fvin");
        return;
      }
      if (e.target.closest("[data-tgopen]")) {
        tgOpen = !tgOpen;
        tgAnim = tgOpen;
        return draw(true);
      }
      if (tgOpen && !e.target.closest(".jtpop")) {
        tgOpen = false;
        draw(true);
      }
      const tg = e.target.closest("[data-tg]");
      if (tg) {
        const novo = !starredOf(j.id);
        const r = starredOf(j.id) || toggleJogo(j.id);
        if (!r) return;
        trocaTag(r, tg.dataset.tg);
        draw(true);
        if (novo) starPop(el.querySelector(".jdtop"), true);
        return;
      }
      if (e.target.closest("[data-tgnew]")) {
        const n0 = (state.tags || []).length;
        editTag(null, () => {
          draw(true);
          if ((state.tags || []).length > n0) {
            const x = el.querySelector(`[data-tg="${state.tags[state.tags.length - 1].id}"]`);
            if (x) {
              x.scrollIntoView({ inline: "nearest", block: "nearest" });
              x.classList.add("tpop");
            }
          }
        });
        return;
      }
      if (e.target.closest("[data-fzan]")) {
        const r = starredOf(j.id);
        if (!r) return;
        stop && stop();
        goEntrada(r, el);
      }
    });
  }

  // ===== Jogos de uma competição ou de um time (tela dentro do app) =====
  // Ano ou temporada no topo. Próximos: de hoje em diante, do mais perto ao mais longe.
  // Resultados: do mais recente ao mais antigo.
  const anoIni = () => (todayIso() >= "2027-01-01" ? 2027 : 2026),
    aVista = j => j.data >= pisoVista(),
    mostra = l => l && l.filter(j => aVista(j) && !OCULTAS.has(j.slug));
  const DUPLA_PAIS = ["Inglaterra", "Espanha", "Itália", "Alemanha", "França", "Portugal", "Holanda", "Bélgica", "Escócia", "Grécia", "Turquia", "Arábia Saudita", "Áustria", "Suíça", "Dinamarca", "Polônia", "Ucrânia", "Rússia", "Croácia", "Sérvia", "República Tcheca", "Israel", "Chipre", "Catar", "Emirados Árabes Unidos", "Egito", "Marrocos", "Austrália"];
  function temporadaDupla(sl) {
    if (/^uefa\.(champions|europa|europa\.conf|wchampions)$/.test(sl) || /^(mex|jpn)\.1$/.test(sl)) return true;
    const l = LIGAS.find(x => x.slug === sl),
      e = ESPN_LEAGUES.find(x => x[0] === sl);
    if (l && typeof l.vira === "boolean" && !/^(fifa|conmebol)\./.test(sl)) return l.vira;
    return DUPLA_PAIS.includes((l && l.pais) || (e && e[2]) || "");
  }

  // Competições que não são anuais: [ano de uma edição, de quantos em quantos anos, último mês do torneio]
  const PERIODICAS = { "fifa.world": [2026, 4, 7], "fifa.wwc": [2027, 4, 7], "fifa.wwcq.ply": [2027, 4, 2], "conmebol.america": [2028, 4, 7], "uefa.euro": [2028, 4, 7], "fifa.cwc": [2029, 4, 7] };

  const TAB_API = "https://site.api.espn.com/apis/v2/sports/soccer/";
  const TAB_OPT = { zonas: true, desempate: true, vivo: true, card: true, time: true };
  let TABG = {};
  try {
    TABG = JSON.parse(localStorage.getItem("ctrl.tabelas3") || "{}") || {};
    localStorage.removeItem("ctrl.tabelas");
    localStorage.removeItem("ctrl.tabelas2");
  } catch (e) {}
  const tabBusca = {};

  function tabSalva() {
    try {
      const k = Object.keys(TABG).sort((a, b) => TABG[b].t - TABG[a].t);
      k.slice(40).forEach(x => delete TABG[x]);
      localStorage.setItem("ctrl.tabelas3", JSON.stringify(TABG));
    } catch (e) {}
  }

  function tabAno(j) {
    const y = Number(String(j.data || "").slice(0, 4)),
      m = Number(String(j.data || "").slice(5, 7));
    return temporadaDupla(j.slug) && m < 7 ? y - 1 : y;
  }

  function nomeCat(nm, sl) {
    const l = LIGAS.find(x => x.slug === sl),
      e = ESPN_LEAGUES.find(x => x[0] === sl);
    let n = String(nm || "");
    if (n && l && l.categoria) n = n.replace(/\s+(U-?\d{2}|S\d{2}|Sub-?\d{2})\s*$/i, "").trim() + " " + l.categoria;
    return n && ((l && l.feminino) || (e && e[5] === 1)) && !/\(F\)\s*$/.test(n) ? n + " (F)" : n;
  }

  function tabNome(id, n, sl) {
    const m = timeSofa(id);
    return nomeCat((m && m.nome) || n || "", sl);
  }

  function tabGrupo(c, varios) {
    const n = String(c.name || ""),
      a = String(c.abbreviation || "");
    let m = n.match(/(?:^|\s-\s)group\s+([a-z0-9]+)$/i) || a.match(/(?:^|\s-\s)group\s+([a-z0-9]+)$/i);
    if (m) return ((n.match(/^taça [^-]+?(?=\s-\s)/i) || [""])[0] + " | Grupo " + m[1].toUpperCase()).replace(/^ \| /, "");
    if (/east/i.test(n)) return /region/i.test(n) ? "Região Leste" : "Conferência Leste";
    if (/west/i.test(n)) return /region/i.test(n) ? "Região Oeste" : "Conferência Oeste";
    if (/league phase/i.test(n)) return varios ? "Fase de liga" : "";
    return varios ? n : "";
  }

  const ZONA_PT = {
    "champions league": "Champions League",
    "champions league qualifying": "Qualificação da Champions League",
    "europa league": "Europa League",
    "europa league qualifying": "Qualificação da Europa League",
    "conference league qualifying": "Qualificação da Conference League",
    "conference league": "Conference League",
    promotion: "Acesso",
    "promotion playoffs": "Playoff de acesso",
    "promotion playoff": "Playoff de acesso",
    relegation: "Rebaixamento",
    relegated: "Rebaixamento",
    "relegation playoff": "Playoff contra o rebaixamento",
    "relegation playoffs": "Playoff contra o rebaixamento",
    "qualifies for round of 16": "Oitavas de final",
    "knockout phase playoffs - seeded": "Playoffs como cabeça de chave",
    "knockout phase playoffs - unseeded": "Playoffs",
    eliminated: "Eliminado",
    "championship playoffs": "Fase final pelo título",
    "european playoffs": "Playoffs europeus",
    "qualifies for mls cup playoffs - round one best-of-3 series": "Playoffs (1ª fase)",
    "qualifies for mls cup playoffs - wild card matches": "Playoffs (repescagem)"
  };
  const ZONA_Z = {
    "champions league": 1,
    "qualifies for round of 16": 1,
    promotion: 1,
    "championship playoffs": 1,
    "qualifies for mls cup playoffs - round one best-of-3 series": 1,
    "champions league qualifying": 2,
    "knockout phase playoffs - seeded": 2,
    "promotion playoffs": 2,
    "promotion playoff": 2,
    "qualifies for mls cup playoffs - wild card matches": 2,
    "europa league": 3,
    "knockout phase playoffs - unseeded": 3,
    "european playoffs": 3,
    "europa league qualifying": 4,
    "conference league": 5,
    "conference league qualifying": 6,
    "relegation playoff": 8,
    "relegation playoffs": 8,
    relegation: 9,
    relegated: 9,
    eliminated: 10
  };
  function zonasDe(linhas) {
    const zd = l => String(l.zd || "").replace(/#+$/, "").trim().toLowerCase();
    let a = 0;
    while (a < linhas.length && zd(linhas[a])) a++;
    let b = linhas.length - 1;
    while (b >= a && zd(linhas[b])) b--;
    const cima = [],
      baixo = [];
    linhas.forEach((l, k) => {
      const d = k < a || k > b ? zd(l) : "";
      l.z = 0;
      l.zt = d ? zonaPt(d) : "";
      if (!d) return;
      const lista = /relegat|eliminat/.test(d) ? baixo : cima;
      if (!lista.includes(d)) lista.push(d);
      l.z = ZONA_Z[d] || (lista === cima ? 7 : /playoff/.test(d) ? 8 : 9);
    });
    return linhas;
  }
  const zonaPt = d => ZONA_PT[String(d || "").replace(/#+$/, "").trim().toLowerCase()] || d || "";
  const ZONA_TIPO = {
    cl: ["Champions League", 1],
    clq: ["Qualificação da Champions League", 2],
    el: ["Europa League", 3],
    elq: ["Qualificação da Europa League", 4],
    ecl: ["Conference League", 5],
    eclq: ["Qualificação da Conference League", 6],
    eupo: ["Playoffs europeus", 7],
    titulo: ["Fase final pelo título", 1],
    oitavas: ["Oitavas de final", 1],
    po: ["Playoffs", 2],
    elim: ["Eliminado", 10],
    lib: ["Libertadores", 1],
    libq: ["Qualificação da Libertadores", 2],
    sula: ["Sul-Americana", 3],
    acesso: ["Acesso", 1],
    acessopo: ["Playoff de acesso", 2],
    acle: ["Liga dos Campeões da AFC", 1],
    acleq: ["Qualificação da Liga dos Campeões da AFC", 2],
    acl2: ["Liga dos Campeões da AFC Two", 3],
    golfo: ["Liga dos Campeões do Golfo", 4],
    mlspo: ["Playoffs", 1],
    mlswc: ["Repescagem dos playoffs", 2],
    quartas: ["Quartas de final", 1],
    semi: ["Semifinal", 1],
    fase2: ["2ª fase", 1],
    seg: ["2ª fase", 3],
    quad: ["Quadrangulares", 1],
    quadreb: ["Quadrangular contra o rebaixamento", 8],
    rebpo: ["Playoff contra o rebaixamento", 8],
    reb: ["Rebaixamento", 9]
  };
  function zonasFixas(grupos, sl) {
    const lg = LIGAS.find(x => x.slug === sl);
    const fx = lg && lg.zonas && Array.isArray(lg.zonas.faixas) ? lg.zonas.faixas : null;
    if (!fx) return grupos;
    return grupos.map(g => ({
      nome: g.nome,
      linhas: g.linhas.map((l, i) => {
        const f = fx.find(a => i + 1 >= a[0] && i + 1 <= a[1] && ZONA_TIPO[a[2]]);
        const t = f ? ZONA_TIPO[f[2]] : null;
        return Object.assign({}, l, { z: t ? t[1] : 0, zt: t ? t[0] : "" });
      })
    }));
  }

  const DESEMPATE = [
    [/^eng\.|^ger\.|^ned\.|^sco\.|^tur\.|^bel\.|^gre\.|^por\./, ["Saldo de gols", "Gols marcados", "Confronto direto"]],
    [/^esp\.|^ita\./, ["Confronto direto", "Saldo de gols", "Gols marcados"]],
    [/^fra\./, ["Saldo de gols", "Confronto direto", "Gols marcados"]],
    [/^bra\.|^conmebol\./, ["Vitórias", "Saldo de gols", "Gols marcados", "Confronto direto"]],
    [/^uefa\./, ["Saldo de gols", "Gols marcados", "Gols fora de casa", "Vitórias"]],
    [/^usa\.|^mex\./, ["Vitórias", "Saldo de gols", "Gols marcados"]],
    [/^fifa\./, ["Saldo de gols", "Gols marcados", "Confronto direto"]],
    [/^afc\./, ["Saldo de gols", "Gols marcados", "Vitórias"]]
  ];
  const desempateDe = sl => ((DESEMPATE.find(x => x[0].test(sl)) || [0, ["Saldo de gols", "Gols marcados"]])[1]);

  let TAB_VISTA = "s";

  function lerTabela(r, sl) {
    const ch = (r && r.children) || [];
    const varios = ch.length > 1;
    return ch
      .map(c => {
        const en = (c.standings && c.standings.entries) || [];
        const linhas = en
          .map(e => {
            const g = n => {
              const s = (e.stats || []).find(x => x.name === n);
              return s && s.value !== null && s.value !== undefined ? Number(s.value) : 0;
            };
            const id = String((e.team && e.team.id) || "");
            return { id, n: tabNome(id, e.team && e.team.displayName, sl), pos: g("rank"), j: g("gamesPlayed"), v: g("wins"), e: g("ties"), d: g("losses"), gp: g("pointsFor"), gc: g("pointsAgainst"), pts: g("points"), zd: (e.note && e.note.description) || "" };
          })
          .filter(x => x.id && !isTbd(x.n))
          .sort((a, b) => a.pos - b.pos || b.pts - a.pts);
        return { nome: tabGrupo(c, varios), linhas: zonasDe(linhas) };
      })
      .filter(g => g.linhas.length);
  }

  const FASE_K = {
    "round-of-64": "32 avos de final",
    "round-of-32": "16 avos de final",
    "round-of-16": "Oitavas de final",
    quarterfinals: "Quartas de final",
    semifinals: "Semifinal",
    final: "Final",
    finals: "Final",
    "knockout-round-playoffs": "Playoffs",
    playoffs: "Playoffs",
    "first-round": "1ª fase",
    "second-round": "2ª fase",
    "third-round": "3ª fase",
    "fourth-round": "4ª fase",
    "fifth-round": "5ª fase",
    "1st-round": "1ª fase",
    "2nd-round": "2ª fase",
    "3rd-round": "3ª fase",
    "4th-round": "4ª fase",
    "5th-round": "5ª fase",
    "wild-card": "Repescagem",
    "round-one": "1ª fase",
    "mls-cup": "Final"
  };
  const FASE_CONF = { semifinals: "Semifinal de conferência", final: "Final de conferência" };

  const TORNEIOS = { "taca-rio": "Taça Rio", "trofeu-inconfidencia": "Troféu Inconfidência", farroupilha: "Taça Farroupilha" };
  function faseChave(slug) {
    const s = String(slug || "").toLowerCase(),
      tn = Object.keys(TORNEIOS).find(x => s.startsWith(x + "---"));
    if (tn) {
      const c = faseChave(s.slice(tn.length + 3));
      return c && Object.assign({}, c, { tn });
    }
    if (!s || /regular|league-phase|group|relegation|third-place|3rd-place|qualifying/.test(s)) return null;
    const m = s.match(/conference-playoffs---(.+)$/);
    if (m) return { k: "c-" + m[1], nome: FASE_CONF[m[1]] || FASE_K[m[1]] || faseNome(m[1].replace(/-/g, " ")) };
    const f = s.replace(/^(promotion-|(conference-league-|european-competition-)?playoffs---|taca-guanabara---)/, "");
    if (f === "preliminary-round" && f !== s) return { k: "preliminar", nome: "Fase preliminar" };
    if (FASE_K[f]) return { k: f, nome: FASE_K[f] };
    return null;
  }

  async function tabFetch(u) {
    return espnJson(u);
  }

  function tabelaDe(sl, ano, dupla, forca) {
    const k = sl + "|" + ano;
    const g = TABG[k];
    const velho = !g || forca || Date.now() - g.t > 120000;
    if (velho && !tabBusca[k]) {
      const meses = [];
      const ini = dupla ? [ano, 7] : [ano, 1],
        fim = dupla ? [ano + 1, 6] : [ano, 12],
        hoje = todayIso().replace(/-/g, "").slice(0, 6);
      for (let y = ini[0], m = ini[1]; y < fim[0] || (y === fim[0] && m <= fim[1]); m === 12 ? ((m = 1), y++) : m++) meses.push(String(y) + String(m).padStart(2, "0"));
      const ant = (g && g.mes) || {};
      const precisaChave = st => !/\.\d+$/.test(sl) || JSON.stringify((st && st.children) || []).match(/playoff/i);
      const doBanco = guardado(["t:" + sl + ":" + ano].concat(meses.map(c => "m:" + sl + ":" + c))).catch(() => ({})),
        vivoAgora = JOGOS.some(j => j.slug === sl && jst(j).state === "in"),
        novo = (x, ms) => !!x && Date.now() - Date.parse(x.atualizado) < ms,
        daChave = x => (x.d.events || []).filter(e => faseChave(e.season && e.season.slug)).map(miniEvento);
      const pegaMeses = async () => {
        const bd = await doBanco;
        return Promise.all(meses.map(c => {
          const x = bd["m:" + sl + ":" + c],
            tem = x && Array.isArray(x.d.events);
          if (tem && (x.fim || novo(x, c === hoje && vivoAgora ? 1200000 : 86400000))) return daChave(x);
          if (ant[c] && c < hoje) return ant[c];
          return tabFetch(ESPN_SITE + sl + "/scoreboard?dates=" + c).then(r => (r.events || []).filter(e => faseChave(e.season && e.season.slug)).map(miniEvento), () => (tem ? daChave(x) : ant[c] || []));
        }));
      };
      const cedo = /\.\d+$/.test(sl) ? null : pegaMeses();
      const tabFora = () => tabFetch(TAB_API + sl + "/standings?season=" + ano);
      tabBusca[k] = doBanco
        .then(bd => {
          const x = bd["t:" + sl + ":" + ano],
            tem = x && (x.d.children || []).some(c => ((c.standings || {}).entries || []).length);
          return tem && novo(x, vivoAgora ? 300000 : 12600000) ? x.d : tabFora().catch(() => (tem ? x.d : null));
        })
        .then(st => Promise.all([st, cedo || (precisaChave(st) ? pegaMeses() : [])]))
        .then(([st, ms]) => {
          const mes = {};
          meses.forEach((c, i) => (mes[c] = ms[i] || []));
          TABG[k] = { t: Date.now(), grupos: st ? lerTabela(st, sl) : (g && g.grupos) || [], mes };
          tabSalva();
          return TABG[k];
        })
        .finally(() => delete tabBusca[k]);
    }
    return { agora: g || null, depois: tabBusca[k] || Promise.resolve(g || null) };
  }

  let aquecendo = false;
  async function aquecerTabelas() {
    if (aquecendo) return;
    aquecendo = true;
    try {
      const de = addDays(todayIso(), -3),
        ate = addDays(todayIso(), 3);
      const fav = state.favComps || [];
      const js = JOGOS.filter(j => j.slug && j.data >= de && j.data <= ate);
      const sls = [...new Set(fav.concat(js.map(j => j.slug)))].slice(0, 16);
      for (const sl of sls) {
        const j = js.find(x => x.slug === sl) || { data: todayIso(), slug: sl };
        const ano = tabAno(j),
          g = TABG[sl + "|" + ano];
        if (g && Date.now() - g.t < 600000) continue;
        await tabelaDe(sl, ano, temporadaDupla(sl)).depois.catch(() => null);
      }
    } finally {
      aquecendo = false;
    }
  }

  function miniEvento(e) {
    const c = (e.competitions || [])[0] || {};
    const f = faseChave(e.season && e.season.slug);
    return {
      id: String(e.id),
      d: e.date,
      f: f.k,
      fn: f.nome,
      tn: f.tn || "",
      st: /POSTPONED/i.test((e.status && e.status.type && e.status.type.name) || "") && String(e.date || "").slice(0, 10) > todayIso() ? "pre" : (e.status && e.status.type && e.status.type.state) || "pre",
      ser: c.series && c.series.totalCompetitions > 2 ? c.series.totalCompetitions : 0,
      t: (c.competitors || []).map(x => ({ id: String((x.team && x.team.id) || ""), n: (x.team && x.team.displayName) || "", g: x.score, p: x.shootoutScore, w: !!x.winner, ha: x.homeAway }))
    };
  }

  function tabelaViva(grupos, sl) {
    grupos = zonasFixas(grupos, sl);
    const vivo = {};
    if (!TAB_OPT.vivo) return { grupos, vivo };
    const js = JOGOS.filter(j => j.slug === sl && jst(j).state === "in");
    if (!js.length) return { grupos, vivo };
    const gs = grupos.map(g => ({ nome: g.nome, linhas: g.linhas.map(l => Object.assign({}, l)) }));
    const acha = id => {
      for (const g of gs) {
        const l = g.linhas.find(x => x.id === String(id));
        if (l) return l;
      }
      return null;
    };
    js.forEach(j => {
      const L = jst(j),
        h = acha(j.mandante_id),
        a = acha(j.visitante_id),
        hs = Number(L.hs || 0),
        as = Number(L.as || 0);
      [[h, hs, as, j.visitante_id], [a, as, hs, j.mandante_id]].forEach(([l, gf, ga]) => {
        if (!l) return;
        l.j++;
        l.gp += gf;
        l.gc += ga;
        if (gf > ga) {
          l.v++;
          l.pts += 3;
        } else if (gf === ga) {
          l.e++;
          l.pts += 1;
        } else l.d++;
      });
      const r = (x, y) => (x > y ? "w" : x < y ? "l" : "d");
      if (h) vivo[h.id] = { gl: golDe(j, "h"), g: hs + "-" + as, j: j.id, r: r(hs, as) };
      if (a) vivo[a.id] = { gl: golDe(j, "a"), g: as + "-" + hs, j: j.id, r: r(as, hs) };
    });
    gs.forEach(g => {
      const ant = Object.fromEntries(g.linhas.map(l => [l.id, l.pos]));
      g.linhas.sort((x, y) => y.pts - x.pts || y.gp - y.gc - (x.gp - x.gc) || y.gp - x.gp || ant[x.id] - ant[y.id]);
      const zs = grupos.find(o => o.nome === g.nome).linhas.map(l => [l.z, l.zt]);
      g.linhas.forEach((l, i) => {
        l.pos = i + 1;
        l.z = (zs[i] || [0])[0];
        l.zt = (zs[i] || [0, ""])[1];
      });
    });
    return { grupos: gs, vivo };
  }

  const MANDO_TAB = [["geral", "Geral"], ["casa", "Mandante"], ["fora", "Visitante"]],
    MANDO_JOGO = [["geral", "Geral"], ["casa", "Casa"], ["fora", "Fora"]],
    TABJ = {},
    MATA = /final|semi|quarta|oitava|playoff|play-off|avos|repescagem|eliminat|decis|mata|acesso|rebaixamento/i;
  function jogosTabela(sl, ano) {
    const k = sl + "|" + ano,
      c = TABJ[k];
    if (!supabase || PERIODICAS[sl] || (c && (c.p || Date.now() - c.t < 600000))) return (c && c.p) || Promise.resolve();
    const n = (TABJ[k] = { l: c ? c.l : null, t: Date.now(), p: null }),
      dupla = temporadaDupla(sl);
    return (n.p = withTimeout(supabase.from("jogos").select("id,slug,data,inicio,mandante_id,visitante_id,gols_m,gols_v,fase,status").eq("slug", sl).gte("data", ano + (dupla ? "-07-01" : "-01-01")).lte("data", (dupla ? ano + 1 : ano) + (dupla ? "-06-30" : "-12-31")).not("gols_m", "is", null).order("inicio", { ascending: true }).range(0, 999), 15000)
      .then(r => {
        if (r.error || !r.data) throw r.error;
        n.l = r.data;
      })
      .catch(() => (n.t = 0))
      .finally(() => (n.p = null)));
  }

  const temMando = (grupos, sl) => grupos.length > 0 && !PERIODICAS[sl] && !grupos.some(g => /(^|\| )grupo/i.test(g.nome));
  function mandoTabela(grupos, sl, ano, lado) {
    const c = TABJ[sl + "|" + ano];
    if (!c || !c.l || !temMando(grupos, sl)) return null;
    const vivos = new Map(JOGOS.filter(j => j.slug === sl && tabAno(j) === ano).map(j => [j.id, j])),
      js = [...new Map(c.l.concat([...vivos.values()]).map(j => [j.id, vivos.get(j.id) || j])).values()]
        .filter(j => !MATA.test(faseNome(j.fase) || ""))
        .map(j => ({ j, L: jst(j) }))
        .filter(({ L }) => L.state !== "pre" && L.hs !== "" && L.hs !== undefined && !/POSTPONED|CANCEL|ABANDONED|SUSPENDED/i.test(L.nm || "")),
      recente = addDays(todayIso(), -1),
      n = {},
      novo = {};
    js.forEach(({ j, L }) => [j.mandante_id, j.visitante_id].forEach(id => {
      if (L.state === "post") n[id] = (n[id] || 0) + 1;
      if (j.data >= recente) novo[id] = 1;
    }));
    const base = grupos.flatMap(g => g.linhas);
    if (!js.length || base.some(l => !novo[l.id] && (n[l.id] || 0) !== l.j)) return null;
    if (lado === "geral") return { grupos };
    const vivo = {},
      crit = desempateDe(sl).map(x => ({ "Vitórias": l => l.v, "Saldo de gols": l => l.gp - l.gc, "Gols marcados": l => l.gp })[x]).filter(Boolean);
    return {
      vivo,
      grupos: grupos.map(g => {
        const linhas = g.linhas.map(l => {
          const r = { id: l.id, n: l.n, ger: l.pos, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0, z: 0, zt: "" };
          js.forEach(({ j, L }) => {
            if ((lado === "casa" ? j.mandante_id : j.visitante_id) !== l.id) return;
            const [f, s] = (lado === "casa" ? [L.hs, L.as] : [L.as, L.hs]).map(x => Number(x) || 0);
            r.j++;
            r.gp += f;
            r.gc += s;
            r[f > s ? "v" : f === s ? "e" : "d"]++;
            r.pts += f > s ? 3 : f === s ? 1 : 0;
            if (L.state === "in") vivo[l.id] = { g: f + "-" + s, j: j.id, r: f > s ? "w" : f < s ? "l" : "d" };
          });
          return r;
        });
        linhas.sort((a, b) => b.pts - a.pts || crit.reduce((q, f) => q || f(b) - f(a), 0) || a.ger - b.ger);
        linhas.forEach((l, i) => (l.pos = i + 1));
        return { nome: g.nome, linhas };
      })
    };
  }

  function tabelaPor(grupos, sl, ano, mando) {
    return (mando !== "geral" && mandoTabela(grupos, sl, ano, mando)) || tabelaViva(grupos, sl);
  }
  function tabelaDoTime(t, g, sl, ano, mando, id) {
    const r = mando !== "geral" && mandoTabela(t.grupos, sl, ano, mando);
    return r ? { vivo: r.vivo, grupos: r.grupos.filter(x => x.linhas.some(l => l.id === id)) } : tabelaViva([g], sl);
  }
  const mandoOk = (t, sl, ano) => !!mandoTabela(t.grupos || [], sl, ano, "geral"),
    mandoIx = v => MANDO_TAB.findIndex(x => x[0] === v),
    mandoSeg = (v, rot = MANDO_TAB) => `<div class="seg3" role="tablist" style="--i:${mandoIx(v)}"><span class="k3" style="--i:${mandoIx(v)}"></span>${rot.map(x => `<button type="button" role="tab" aria-selected="${x[0] === v}" data-md="${x[0]}" class="${x[0] === v ? "on" : ""}">${x[1]}</button>`).join("")}</div>`;

  function mandoFx(els, de, para) {
    els.forEach(t => {
      t.classList.remove("sin-r", "sin-l");
      void t.offsetWidth;
      t.classList.add(mandoIx(para) > mandoIx(de) ? "sin-r" : "sin-l");
    });
  }

  const sgTxt = n => (n > 0 ? "+" + n : String(n));

  function tabelaHtml(grupos, o) {
    o = o || {};
    const sel = !!o.sel,
      dest = o.dest || [],
      vivo = o.vivo || {};
    const legenda = new Map();
    const bloco = g => {
      let ls = g.linhas;
      if (sel && !o.trecho && ls.length === 3) {
        const ids = ls.map(l => l.id),
          vg = JOGOS.map(j => (ids.includes(String(j.mandante_id)) ? j.visitante : ids.includes(String(j.visitante_id)) ? j.mandante : "")).find(n => /\S ou \S/.test(n));
        if (vg) ls = ls.concat({ id: "", n: vg, pos: 4, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 });
      }
      if (o.trecho) {
        const ix = ls.map((l, i) => (dest.includes(l.id) ? i : -1)).filter(i => i >= 0);
        if (!ix.length) return "";
        const de = Math.max(0, Math.min(...ix) - 2),
          ate = Math.min(ls.length, Math.max(...ix) + 3);
        ls = ls.slice(de, ate);
      }
      ls.forEach(l => TAB_OPT.zonas && l.z && l.zt && !legenda.has(l.zt) && legenda.set(l.zt, l.z));
      const row = l => {
        const v = vivo[l.id];
        return `<div class="tbr${dest.includes(l.id) ? " on" : ""}" role="button" tabindex="0" data-tid="${escapeHtml(l.id)}" data-tn="${escapeHtml(l.n)}"><span class="tbp num${TAB_OPT.zonas && l.z ? " z" + l.z : ""}">${l.pos}</span><span class="tbt">${jogoCrest(l.n, jlogo(l.id, ""), l.id)}<em${isTbd(l.n) ? ' class="mut"' : ""}>${escapeHtml(l.n)}</em>${v ? `<i class="tblv num lv${v.r || "d"}${v.gl ? " gol" : ""}" ${v.j ? `data-jgo="${escapeHtml(v.j)}"` : ""}>${escapeHtml(v.g)}</i>` : ""}</span><span class="num">${l.j}</span><span class="num tbvd">${l.v}</span><span class="num tbvd">${l.e}</span><span class="num tbvd">${l.d}</span>${o.trecho ? "" : `<span class="num tbgl">${l.gp}</span><span class="num tbgl">${l.gc}</span>`}<span class="num">${sgTxt(l.gp - l.gc)}</span><b class="num">${l.pts}</b></div>`;
      };
      return `${g.nome && !o.semTitulo ? `<div class="tbg">${escapeHtml(g.nome)}</div>` : ""}<div class="tb ${(o.vista || TAB_VISTA) === "c" ? "vc" : "vs"}${o.trecho ? " tbc" : ""}"><div class="tbr tbh"><span>#</span><span class="tbt">${sel ? "Seleção" : "Time"}${!o.vista ? `<button class="tbvi" type="button" data-tbv="${TAB_VISTA === "c" ? "s" : "c"}" aria-label="${TAB_VISTA === "c" ? "Ver menos números" : "Ver mais números"}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4 4-4-4 4-4"/></svg></button>` : ""}</span><span>J</span><span class="tbvd">V</span><span class="tbvd">E</span><span class="tbvd">D</span>${o.trecho ? "" : `<span class="tbgl">GP</span><span class="tbgl">GC</span>`}<span>SG</span><b>P</b></div>${ls.map(row).join("")}</div>`;
    };
    const corpo = grupos.map(g => (grupos.length > 1 && !o.trecho ? `<div>${bloco(g)}</div>` : bloco(g))).join("");
    if (!corpo) return "";
    const leg = legenda.size && !o.trecho ? `<div class="tbleg">${[...legenda].sort((a, b) => a[1] - b[1]).map(([t, z]) => `<span><i class="z${z}"></i>${escapeHtml(t)}</span>`).join("")}</div>` : "";
    const des = TAB_OPT.desempate && !o.trecho && o.sl && !o.mando ? `<div class="tbdes"><b>Critérios de desempate</b><div class="tbdl">${desempateDe(o.sl).map((c, i) => `<span><i class="num">${i + 1}</i>${escapeHtml(c)}</span>`).join("")}</div></div>` : "";
    if (o.trecho) return corpo;
    const peq = grupos.length > 1 && grupos.every(g => g.linhas.length <= 6);
    return `<div class="tbw"><div class="tbm${peq ? " tbg2" : ""}">${corpo}</div>${leg || des ? `<div class="tba">${leg}${des}</div>` : ""}</div>`;
  }

  function faseCabe(box) {
    box.querySelectorAll(".cfh").forEach(h => {
      h.classList.remove("desce");
      const b = h.querySelector(".jghl > b");
      h.classList.toggle("desce", b.scrollWidth > b.clientWidth + 1);
    });
  }

  function grupoCabe(box) {
    if (box) faseCabe(box);
    const m = box && box.querySelector(".tbg2");
    if (!m) return;
    m.classList.remove("semgl");
    if ([...m.querySelectorAll(".tbt em")].some(e => e.scrollWidth > e.clientWidth + 1)) m.classList.add("semgl");
  }

  const CHAVE_ORDEM = ["401940812", "401940811", "401940809", "401940835", "401940834", "401940833", "401940836", "401940810", "401940832", "401940831", "401940808", "401940830", "401940807", "401940806"];
  function montaChave(evs, sl) {
    const conf = new Map();
    evs.forEach(e => {
      const t = e.t.filter(x => x.id && !isTbd(x.n));
      const k = e.f + "|" + (t.length === 2 ? t.map(x => x.id).sort().join("-") : "e" + e.id);
      if (!conf.has(k)) conf.set(k, { f: e.f, fn: e.fn, evs: [], ids: t.map(x => x.id) });
      conf.get(k).evs.push(e);
    });
    const cs = [...conf.values()];
    cs.forEach(c => {
      c.evs.sort((a, b) => a.d.localeCompare(b.d));
      c.d = c.evs[0].d;
      const ult = c.evs[c.evs.length - 1];
      const base = c.evs[0].t;
      c.lados = [0, 1].map(i => {
        const x = base[i] || {};
        const ok = x.id && x.n && !isTbd(x.n);
        return { id: ok ? x.id : "", n: ok ? tabNome(x.id, x.n, sl) : "" };
      });
      const jog = c.evs.filter(e => e.st !== "pre");
      c.jogou = jog.length > 0;
      const sc = id => {
        if (c.evs[0].ser) return jog.filter(e => (e.t.find(x => x.id === id) || {}).w).length;
        return jog.reduce((s, e) => {
          const j = JOGOS.find(x => x.id === e.id),
            L = j && LIVE[j.id];
          return s + Number(L && L.state === "in" ? (j.mandante_id === id ? L.hs : L.as) : (e.t.find(x => x.id === id) || {}).g || 0);
        }, 0);
      };
      c.placar = c.lados.map(l => (c.jogou && l.id ? sc(l.id) : ""));
      const pu = ult.st !== "pre" && !c.evs[0].ser ? ult.t : null;
      c.pen = pu && pu.every(x => x.p !== undefined && x.p !== null && x.p !== "") ? c.lados.map(l => (pu.find(x => x.id === l.id) || {}).p) : null;
      const agora = Date.now(),
        perto = c.evs.filter(e => JOGOS.some(j => j.id === e.id)).sort((a, b) => Math.abs(Date.parse(a.d) - agora) - Math.abs(Date.parse(b.d) - agora))[0];
      c.jogo = perto ? perto.id : "";
      c.perna = perto && c.evs.length === 2 && !c.evs[0].ser ? c.evs.indexOf(perto) + 1 : 0;
      c.dj = perto ? perto.d : c.d;
      c.melhor = c.evs[0].ser || 0;
    });
    const ordem = [...new Set(cs.slice().sort((a, b) => a.d.localeCompare(b.d)).map(c => c.f))];
    let rod = ordem.map(f => ({ f, nome: cs.find(c => c.f === f).fn, cs: cs.filter(c => c.f === f) }));
    rod.forEach(r => r.cs.every(c => CHAVE_ORDEM.includes(String(c.evs[0].id))) && r.cs.sort((a, b) => CHAVE_ORDEM.indexOf(String(a.evs[0].id)) - CHAVE_ORDEM.indexOf(String(b.evs[0].id))));
    let ini = rod.findIndex(r => r.cs.length <= 8);
    if (ini < 0) ini = rod.findIndex(r => r.cs.length <= 16);
    if (ini < 0) return null;
    rod = rod.slice(ini);
    const NOMES = { 1: "Final", 2: "Semifinal", 4: "Quartas de final", 8: "Oitavas de final" };
    const entra = u => /playoffs|preliminar/.test(u.f) || (u.f === "quarterfinals" && u.cs.length === 2);
    while (rod[rod.length - 1].cs.length > 1) {
      const u = rod[rod.length - 1],
        n = entra(u) ? u.cs.length : Math.ceil(u.cs.length / 2);
      rod.push({ f: "x" + n, nome: NOMES[n] || "Próxima fase", cs: [...Array(n)].map(() => ({ lados: [{}, {}], placar: ["", ""], evs: [], ids: [], vazio: true })) });
    }
    if (rod.length < 2 && rod[0].cs.length < 2) return null;
    for (let r = rod.length - 1; r > 0; r--) {
      const livres = rod[r - 1].cs.slice();
      rod[r].cs.forEach(p => {
        p.fil = [null, null];
        p.lados.forEach((l, i) => {
          const c = l.id && livres.find(x => x.ids.includes(l.id));
          if (c) {
            p.fil[i] = c;
            livres.splice(livres.indexOf(c), 1);
          }
        });
      });
      const temVaga = rod[r].cs.some(p => p.vazio || p.lados.some(l => !l.id));
      if (temVaga)
        rod[r].cs.forEach(p =>
          p.fil.forEach((f, i) => {
            if (!f && (p.vazio || !p.lados[i].id) && livres.length && (i || !entra(rod[r - 1]))) p.fil[i] = livres.shift();
          })
        );
    }
    rod.forEach((r, i) => r.cs.forEach(c => (c.r = i)));
    const raizes = rod[rod.length - 1].cs;
    return { rod, raizes };
  }

  function chaveHtml(ch, sel) {
    if (!ch) return "";
    const lado = (c, i) => {
      const l = c.lados[i] || {};
      const jv = !l.id && c.evs[0] && JOGOS.find(x => String(x.id) === String(c.evs[0].id)),
        vg = jv ? (i ? jv.visitante : jv.mandante) : "A definir";
      const pl = c.placar[i] !== "" && c.placar[i] !== undefined ? `<b class="num${(jg => (jg && l.id ? golC(jg, jg.mandante_id === l.id ? "h" : "a") : ""))(c.jogo && JOGOS.find(x => x.id === c.jogo))}">${c.placar[i]}${c.pen ? `<small>(${escapeHtml(c.pen[i])})</small>` : ""}</b>` : "";
      return `<div class="ckl">${l.id ? jogoCrest(l.n, jlogo(l.id, ""), l.id) : `<span class="crest ckv" style="--s:${CREST_S}px"></span>`}<em${l.id ? "" : ' class="mut"'}>${escapeHtml(l.id ? l.n : isTbd(vg) ? vg : "A definir")}</em>${pl}</div>`;
    };
    const info = c => {
      if (c.vazio || c.jogou) return c.melhor ? `<span class="ckd">Melhor de ${c.melhor}</span>` : "";
      if (!c.dj) return "";
      const dt = new Date(c.dj);
      return `<span class="ckd">${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}${c.perna ? (c.perna === 1 ? " - Ida" : " - Volta") : ""}</span>`;
    };
    const no = c => {
      const fs = (c.fil || []).filter(Boolean);
      const box = `<div class="ckt${c.jogo ? " lk" : ""}"${c.jogo ? ` role="button" tabindex="0" data-jgo="${escapeHtml(c.jogo)}"` : ""}>${lado(c, 0)}${lado(c, 1)}${info(c)}</div>`;
      const esp = !fs.length && c.r > 0 ? `<span class="cksp" style="--n:${c.r}"></span>` : "";
      return `<div class="ckn${fs.length ? " tem" : ""}">${fs.length ? `<div class="ckf">${fs.map(f => `<div class="ckc${fs.length === 1 ? " so" : ""}">${no(f)}</div>`).join("")}</div>` : esp}<div class="ckb">${box}</div></div>`;
    };
    const cab = `<div class="ckh">${ch.rod.map(r => `<span>${escapeHtml(r.nome)}</span>`).join("")}</div>`;
    return `<div class="ck" style="--cols:${ch.rod.length}">${cab}<div class="ckr">${ch.raizes.map(no).join("")}</div></div>`;
  }

  const torneiosDe = t => [...new Set(Object.values((t && t.mes) || {}).flat().map(e => e.tn).filter(Boolean))];
  function chaveDe(t, sl, tn = "") {
    if (!t || !t.mes) return null;
    const evs = Object.values(t.mes).flat().filter(e => (e.tn || "") === tn);
    return evs.length ? montaChave(evs, sl) : null;
  }

  const TAB_VIVAS = new Set();

  function openListaJogos(o) {
    let vista = "s",
      mando = "geral",
      grupo = null;
    const Y = Number(todayIso().slice(0, 4)),
      M = Number(todayIso().slice(5, 7));
    const dupla = !!o.dupla;
    const tempAtual = M >= 7 ? Y : Y - 1;
    const rotulo = y => (dupla ? y + "/" + String(y + 1).slice(2) : String(y));
    let rows = null,
      aba = o.aba || "prox",
      tabSub = "",
      tabD = null,
      tabT = {},
      tabY = {},
      tabPronto = false,
      ano = dupla ? tempAtual : Y,
      pedido = 0;
    const cache = {};
    let sel = !!o.sel;
    const ABAS = [["prox", "Próximos"], ["res", "Resultados"]].concat(o.times ? [["times", sel ? "Seleções" : "Times"]] : []);
    const ehMata = j => MATA.test(faseNome(j.fase) || "");
    const noMata = sl => (rows || []).some(j => j.slug === sl && o.filtro(j) && ehMata(j));
    const confrontos = () => {
      if (!o.tabTime || !TAB_OPT.time) return [];
      const js = (rows || []).filter(o.filtro);
      return [...new Set(js.map(j => j.slug))]
        .sort(compCmp)
        .map(sl => {
          const temTabela = !tabT[sl] || (tabT[sl].grupos || []).length > 0,
            l = js
              .filter(j => j.slug === sl && (ehMata(j) || (!temTabela && faseNome(j.fase) && !/rodada|grupo|liga/i.test(faseNome(j.fase)))))
              .sort((a, b) => ord(a).localeCompare(ord(b)));
          if (!l.length) return null;
          const ref = l.find(j => jst(j).state !== "post") || l[l.length - 1];
          return l.filter(j => j.fase === ref.fase);
        })
        .filter(Boolean);
    };
    const tabDeTime = () => {
      if (!o.tabTime || !TAB_OPT.time) return [];
      const sls = [...new Set((rows || []).filter(o.filtro).map(j => j.slug))];
      return sls
        .filter(sl => !(CONTINENTAL.includes(paisDe(sl)) && noMata(sl)))
        .map(sl => {
          const t = tabT[sl];
          const g = t && (t.grupos || []).find(x => x.linhas.some(l => l.id === o.tabTime));
          return g ? { sl, g, t, y: tabY[sl], pode: mandoOk(t, sl, tabY[sl]) } : null;
        })
        .filter(Boolean)
        .sort((a, b) => compCmp(a.sl, b.sl));
    };
    const jogoMando = j => {
      const g = (tabT[j.slug] || {}).grupos || [];
      return temMando(g, j.slug) && g.some(x => x.linhas.some(l => l.id === o.tabTime)) && !MATA.test(faseNome(j.fase) || "");
    };
    const emAno = () => (anosOk && !anos.length ? "" : " em " + rotulo(ano));
    const temTab = () => (anosOk && !anos.length ? false : o.tab ? !!(tabD && ((tabD.grupos || []).length || chaveDe(tabD, o.tab))) : tabDeTime().length + confrontos().length > 0);
    const abasAgora = () => {
      const l = ABAS.slice();
      if (temTab()) l.splice(2, 0, ["tab", "Tabela"]);
      return l;
    };
    const tabHtml = () => {
      if (o.tab) {
        const pode = mandoOk(tabD, o.tab, ano),
          md = pode ? mando : "geral",
          gr = tabelaPor(tabD.grupos || [], o.tab, ano, md);
        const tns = torneiosDe(tabD).filter(x => chaveDe(tabD, o.tab, x));
        const subs = [gr.grupos.length ? ["cl", "Classificação"] : null, chaveDe(tabD, o.tab) ? ["ck", "Mata-mata"] : null].concat(tns.map(x => ["ck:" + x, TORNEIOS[x]])).filter(Boolean);
        if (!subs.some(x => x[0] === tabSub)) tabSub = subs[0][0];
        const ch = tabSub === "cl" ? null : chaveDe(tabD, o.tab, tabSub.slice(3));
        const fav = (state.teams || []).filter(t => isFavTeam(t.name, t.eid)).map(t => String(t.eid));
        const chips = subs.length > 1 ? `<div class="tbbar"><div class="pjd tbsub">${subs.map(x => `<button class="tf${tabSub === x[0] ? " on" : ""}" type="button" data-tbs="${x[0]}">${x[1]}</button>`).join("")}</div></div>` : "";
        return chips + (pode && tabSub === "cl" && !deskMQ.matches ? `<div class="tbgrp">${mandoSeg(md)}</div>` : "") + (tabSub === "cl" ? tabelaHtml(gr.grupos, { sel, vivo: gr.vivo, sl: o.tab, dest: fav, mando: md !== "geral" }) : chaveHtml(ch, sel));
      }
      const ts = tabDeTime(),
        pode = ts.some(x => x.pode);
      return `<div class="tbtm">` + ts
        .map(({ sl, g, t, y, pode: ok }) => {
          const gr = tabelaDoTime(t, g, sl, y, mando, o.tabTime);
          const nm = ligaNome(sl);
          return `<div class="jgh"><button class="jghl" type="button" data-cmp="${escapeHtml(sl)}" aria-label="Ver ${escapeHtml(nm)}">${compLogo(compRowOf(sl), 22)}<b>${escapeHtml(nm)}${g.nome ? ` <span class="mut">| ${escapeHtml(g.nome)}</span>` : ""}${pode && !ok && mando !== "geral" ? ' <span class="mut">| Geral</span>' : ""}</b></button></div>${tabelaHtml(gr.grupos, { sel, vivo: gr.vivo, dest: [o.tabTime], trecho: true, semTitulo: true })}<button class="tbmais" type="button" data-cmptab="${escapeHtml(sl)}">Ver tabela completa${icon("right", 15)}</button>`;
        })
        .concat(confrontos().map(js => compBlocks(js, j => jogoRow(j, false, "", true), () => true)))
        .map(x => `<div>${x}</div>`)
        .join("") + "</div>";
    };
    const pegaTab = y => {
      if (o.tab) {
        const r = tabelaDe(o.tab, y, dupla),
          jt = jogosTabela(o.tab, y);
        tabD = r.agora;
        r.depois.then(t => {
          if (t && y === ano) {
            tabD = t;
            draw();
          }
        });
        return Promise.all([r.agora ? null : r.depois, jt]);
      }
      if (!o.tabTime || !TAB_OPT.time) return Promise.resolve();
      return (cache[y] ? Promise.resolve(cache[y]) : pega(y)).then(rs => {
        const t0 = todayIso();
        const sls = [...new Set((rs || []).filter(o.filtro).map(j => j.slug))];
        return Promise.all(
          sls.map(sl => {
            const js = rs.filter(j => j.slug === sl && o.filtro(j));
            const ref = js.filter(j => j.data <= t0).pop() || js[0];
            const r = tabelaDe(sl, tabAno(ref), temporadaDupla(sl)),
              jt = jogosTabela(sl, (tabY[sl] = tabAno(ref)));
            if (r.agora) tabT[sl] = r.agora;
            r.depois.then(t => {
              if (t && y === ano) {
                tabT[sl] = t;
                draw();
              }
            });
            return Promise.all([r.agora || r.depois, jt]);
          })
        );
      });
    };
    const espera = (p, ms) => Promise.race([p.catch(() => {}), new Promise(r => setTimeout(r, ms))]);
    const anos = [];
    const per = o.periodo;
    if (per) {
      let lim = per[0];
      while (lim < Y + 1) lim += per[1];
      for (let y = lim; y >= anoIni(); y -= per[1]) anos.push(y);
      const prox = anos.filter(y => y > Y || (y === Y && M <= per[2]));
      ano = prox.length ? prox[prox.length - 1] : anos[0];
      if (ano < Y) aba = "res";
    } else if (dupla) for (let y = tempAtual + (M === 6 ? 1 : 0); y >= 2026; y--) anos.push(y);
    else for (let y = Y + 1; y >= anoIni(); y--) anos.push(y);
    const el = openFull(`<div class="body"><div class="wrap"><div class="top ftop"><button class="ib" data-close type="button" aria-label="Voltar">${icon("left", 22)}</button><div class="ljmini">${o.mini}<b>${escapeHtml(o.nome)}</b></div>${o.fav ? `<button class="ib ljfv${o.fav.on() ? " on" : ""}" data-ljfv type="button" aria-label="Favoritar">${STAR(o.fav.on())}</button>` : `<span class="ljfv"></span>`}</div><div class="ljid">${o.logo}<b>${escapeHtml(o.nome)}</b><span class="ljano"></span>${o.tabTime ? `<span class="ljes"></span>` : ""}</div><div class="pjd ljt"></div><div class="ljl"></div></div></div>`);
    el.classList.add("ljf");
    const sc = el.querySelector(".body"),
      idb = el.querySelector(".ljid"),
      tb = el.querySelector(".ftop");
    if (sc && idb && tb)
      sc.addEventListener(
        "scroll",
        () => el.classList.toggle("mini", sc.scrollTop > idb.offsetTop + idb.offsetHeight - tb.offsetHeight - 4),
        { passive: true }
      );
    const ord = j => j.inicio || j.data + "T" + (j.hora || "");
    let anim = "",
      colFx = false,
      topo = false;
    // Desliza a lista para o lado do que foi escolhido (direita: aba ou ano seguinte; esquerda: anterior)
    const slide = () => {
      if (!anim) return;
      const b = el.querySelector(".ljl");
      b.classList.remove("sin-r", "sin-l");
      void b.offsetWidth;
      b.classList.add("sin-" + anim);
      anim = "";
    };
    const draw = () => {
      if (!el.isConnected) return;
      const t0 = todayIso();
      const ja = el.querySelector(".ljano"),
        jah = !anosOk || !anos.length ? "" : anos.length > 1 ? `<label class="ljab nsw"><span>${rotulo(ano)}</span>${icon("down", 16)}${nsel("ano", [["", anos.map(y => [String(y), String(rotulo(y))])]], String(ano), dupla ? "Trocar temporada" : "Trocar ano")}</label>` : rotulo(ano);
      if (ja.innerHTML !== jah) MV.run(ja, { t: ".ljab span", dx: anim ? (anim === "l" ? 9 : -9) : 0 }, () => (ja.innerHTML = jah));
      ja.classList.toggle("on", !!jah);
      ja.classList.toggle("sem", anosOk && !anos.length);
      if (o.tabTime) {
        const cnt = {};
        let casa = null;
        (rows || []).concat(JOGOS).forEach(j => {
          if (j.mandante_id !== o.tabTime || !j.estadio) return;
          cnt[j.estadio] = (cnt[j.estadio] || 0) + 1;
          if (!casa || cnt[j.estadio] > cnt[casa.estadio]) casa = j;
        });
        const nt = (TIMES[o.tabTime] || {}).nome || (casa && casa.mandante) || "",
          v = bandeira(nt, o.tabTime) || BASE.test(nt) ? null : venueDb(TIMES[o.tabTime]) || (casa && venueDb(casa)),
          lugar = v ? venueLugar(v) : "";
        const h = v ? `<span>Estádio</span><b><i>Estádio: </i>${escapeHtml(venueNome(v))}</b>${lugar ? `<small>${escapeHtml(lugar)}</small>` : ""}` : "";
        const es = el.querySelector(".ljes");
        if (es.innerHTML !== h) es.innerHTML = h;
      }
      const all = (rows || []).filter(o.filtro);
      if (o.times && all.length) {
        sel = ehSelecoes([...new Set(all.flatMap(j => [j.mandante, j.visitante]))]);
        ABAS[2][1] = sel ? "Seleções" : "Times";
      }
      const fut = all.filter(j => j.data >= t0 && jst(j).state !== "post").sort((a, b) => ord(a).localeCompare(ord(b)));
      const pas = all.filter(j => !fut.includes(j)).sort((a, b) => ord(b).localeCompare(ord(a)));
      if (aba === "tab" && rows && tabPronto && !temTab()) aba = "prox";
      const abasH = !rows || !tabPronto ? "" : abasAgora().map(x => `<button class="tf${aba === x[0] ? " on" : ""}" type="button" data-lt="${x[0]}">${x[1]}</button>`).join("");
      const abas = el.querySelector(".ljt");
      const list = aba === "prox" ? fut : pas,
        podeLista = !!(o.tabTime && rows && tabPronto && (aba === "prox" || aba === "res") && list.some(jogoMando)),
        carregando = !!grupo && !(rows && tabPronto),
        comGrupo = carregando || !!((deskMQ.matches || o.tabTime) && rows && tabPronto && (podeLista || (aba === "tab" && (o.tab ? !tabSub.startsWith("ck") && tabD && mandoOk(tabD, o.tab, ano) : tabDeTime().some(x => x.pode)))));
      if (abas.ctrlAbas !== abasH) {
        MV.slide(abas, ".tf.on", () => {
          [...abas.childNodes].forEach(x => x !== grupo && x.remove());
          abas.insertAdjacentHTML("afterbegin", abasH);
        });
        abas.ctrlAbas = abasH;
      }
      if (comGrupo && !grupo) {
        grupo = document.createElement("div");
        grupo.className = "tbgrp";
      } else if (!comGrupo && grupo) {
        grupo.remove();
        grupo = null;
      }
      if (grupo) {
        if (deskMQ.matches ? grupo.parentNode !== abas : grupo.previousSibling !== abas) deskMQ.matches ? abas.append(grupo) : abas.after(grupo);
        if (!carregando) remenda(grupo, mandoSeg(mando, podeLista ? MANDO_JOGO : MANDO_TAB));
      }
      const box = el.querySelector(".ljl");
      const vivaAntes = TAB_VIVAS.has(el);
      if (rows && (aba === "tab" ? TAB_OPT.vivo : aba !== "times" && all.some(j => j.data === t0 && jst(j).state !== "post"))) TAB_VIVAS.add(el);
      else TAB_VIVAS.delete(el);
      const poe = h => {
        if (box.ctrlHtml === h) return;
        box.innerHTML = h;
        box.ctrlHtml = h;
        box.remendo = null;
      };
      if (!rows || !tabPronto) poe(`<div class="empty">Carregando ${aba === "times" ? (sel ? "seleções" : "times") : aba === "tab" ? "tabela" : "jogos"}...</div>`);
      else if (aba === "tab") {
        TAB_VISTA = vista;
        box.ctrlHtml = null;
        const sx = box.querySelector(".ck") ? box.querySelector(".ck").scrollLeft : 0;
        const col = colFx;
        colFx = false;
        MV.run(
          box,
          col
            ? { k: ".tbr > *", id: x => [...x.parentElement.children].indexOf(x) + "|" + (x.parentElement.dataset.tid || "h"), enter: "translateX(14px)", leave: "translateX(10px)", out: 120, max: 600, moves: 400 }
            : { n: ".tblv", tid: x => x.closest(".tbr").dataset.tid, nms: 450, up: true },
          () => remenda(box, tabHtml())
        );
        grupoCabe(box);
        const ck = box.querySelector(".ck");
        if (ck && vivaAntes && sx) ck.scrollLeft = sx;
      }
      else if (aba === "times") {
        const tm = new Map();
        all.forEach(j => {
          timesDoJogo(j).forEach(t => !tm.has(t.id) && tm.set(t.id, t));
        });
        const ts = [...tm.values()].sort((a, b) => a.n.localeCompare(b.n, "pt"));
        poe(ts.length ? `<div class="aglist jgl">${ts.map(t => {
          const on = timeFav(t.n, t.id);
          return `<div class="jgr${on ? " on" : ""}" role="button" tabindex="0" data-tid="${escapeHtml(t.id)}" data-tn="${escapeHtml(t.n)}"><span class="agst jgst"><span>${jogoCrest(t.n, jlogo(t.id, t.lg), t.id)}<em>${escapeHtml(t.n)}</em></span></span><button class="jgstar" type="button" data-tfv="${escapeHtml(t.id)}" data-tfn="${escapeHtml(t.n)}" aria-label="${on ? "Tirar dos favoritos" : "Favoritar"}">${STAR(on)}</button></div>`;
        }).join("")}</div>` : `<div class="empty">${sel ? "Nenhuma seleção" : "Nenhum time"}${emAno()}.</div>`);
      }
      else if (podeLista) {
        const l = mando === "geral" ? list : list.filter(j => !PERIODICAS[j.slug] && !/^Final$/.test(faseNome(j.fase) || "") && (j.mandante_id === o.tabTime) === (mando === "casa"));
        if (aba === "res") l.slice(0, 6).forEach(j => preSummary(j.id));
        box.ctrlHtml = null;
        remenda(box, l.length ? compBlocks(l, j => jogoRow(j, false, "", true)) : `<div class="empty">${aba === "prox" ? "Nenhum próximo jogo" : "Nenhum resultado"} ${mando === "casa" ? "em casa" : "fora de casa"}${emAno()}.</div>`);
      }
      else if (!list.length) poe(`<div class="empty">${aba === "prox" ? "Nenhum próximo jogo" : "Nenhum resultado"}${emAno()}.</div>`);
      else {
        if (aba === "res") list.slice(0, 6).forEach(j => preSummary(j.id));
        const rw = j => jogoRow(j, false, "", true);
        const dias = l => (o.liga ? compBlocks(l, rw) : `<div class="aglist jgl">${l.map(rw).join("")}</div>`);
        if (o.liga) poe(dias(list));
        else {
          const fx = j => faseTit(j) || "Outros jogos";
          const fs = [...new Set(list.map(fx))];
          poe(fs.map(f => `<div class="ljfh">${escapeHtml(f)}</div>${dias(list.filter(j => fx(j) === f))}`).join(""));
        }
      }
      slide();
      if (topo) {
        topo = false;
        sobeTela(el.querySelector(".body"));
      }
    };
    // Busca os jogos do ano escolhido (cada ano vem do banco uma vez só por tela)
    const busca = {};
    const pega = y => (cache[y] ? Promise.resolve(cache[y]) : busca[y] || (busca[y] = o.buscar(dupla ? y + "-07-01" : y + "-01-01", dupla ? y + 1 + "-06-30" : y + "-12-31").then(r => (cache[y] = r || []), e => { delete busca[y]; throw e; })));
    const temProx = r => {
      const t0 = todayIso();
      return r.some(j => o.filtro(j) && j.data >= t0 && jst(j).state !== "post");
    };
    // Ano sem nenhum jogo guardado some da faixa; o ano de agora some quando não tem mais jogo por vir nele (se sobrar um ano seguinte)
    const atual = dupla && !per ? tempAtual : Y;
    let anosOk = false;
    const carregar = primeira => {
      const n = ++pedido,
        y = ano;
      tabPronto = false;
      rows = cache[y] || null;
      draw();
      if (cache[y] && !primeira) {
        Promise.all([espera(pegaTab(y), 3000), logosDosJogos(cache[y].filter(o.filtro), 2000)]).then(() => {
          if (n !== pedido) return;
          tabPronto = true;
          draw();
        });
        return;
      }
      pega(y)
        .then(r => Promise.all([espera(pegaTab(y), 3000), logosDosJogos(r.filter(o.filtro), 2000)]).then(() => r))
        .then(r => {
          if (n !== pedido) return;
          tabPronto = true;
          rows = r;
          mergeJogos(rows);
          if (aba !== "times" && aba !== "tab") {
            if (!temProx(rows)) aba = "res";
            else if (primeira) aba = "prox";
          }
          draw();
          [todayIso(), addDays(todayIso(), -1)].forEach((d, i) => rows.some(j => j.data === d && (!i || semResultado(j))) && fetchScores(d).then(draw).catch(() => {}));
        })
        .catch(() => {
          if (n !== pedido) return;
          rows = cache[y] = [];
          draw();
        });
    };
    rows = null;
    if (o.tab) tabelaDe(o.tab, ano, dupla);
    draw();
    const tem = y => pega(y).then(r => r.some(o.filtro), () => true);
    Promise.all(anos.map(y => tem(y).then(ok => [y, ok])))
      .then(ls => {
        ls.forEach(([y, ok]) => !ok && anos.splice(anos.indexOf(y), 1));
        if (anos.includes(atual) && anos.some(a => a > atual))
          return pega(atual).then(r => !temProx(r) && anos.splice(anos.indexOf(atual), 1), () => {});
      })
      .then(() => {
        anosOk = true;
        if (!anos.length) {
          rows = [];
          tabPronto = true;
          aba = aba === "times" ? "times" : "prox";
          draw();
          return;
        }
        if (!anos.includes(ano)) ano = anos.filter(a => a >= atual).sort((a, b) => a - b)[0] || anos[0];
        carregar(true);
      });
    const tabSub2 = () => {
      if (!el.isConnected) return liveSubs.delete(tabSub2);
      const fim = JOGOS.filter(j => (o.tab ? j.slug === o.tab : o.filtro(j)) && j.data === todayIso() && jst(j).state === "post").length;
      if (fim !== tabSub2.fim) {
        if (tabSub2.fim !== undefined) pegaTabForca();
        tabSub2.fim = fim;
        draw();
      } else if (aba === "tab") draw();
      if (aba !== "tab")
        el.querySelectorAll(".ljl .jgr[data-jd]").forEach(r => {
          const j = JOGOS.find(x => x.id === r.dataset.jd);
          if (j) patchJogoRow(r, j);
        });
    };
    const pegaTabForca = () => {
      if (o.tab) tabelaDe(o.tab, ano, dupla, true).depois.then(t => t && ((tabD = t), draw()));
      else Object.keys(tabT).forEach(sl => {
        const t = tabT[sl];
        const k = Object.keys(TABG).find(x => TABG[x] === t);
        if (k) tabelaDe(sl, Number(k.split("|")[1]), temporadaDupla(sl), true).depois.then(n => n && ((tabT[sl] = n), draw()));
      });
    };
    liveSubs.add(tabSub2);
    let largo = deskMQ.matches;
    const cabe = () => {
      if (!el.isConnected) return window.removeEventListener("resize", cabe);
      if (largo !== deskMQ.matches) {
        largo = deskMQ.matches;
        draw();
      } else grupoCabe(el.querySelector(".ljl"));
    };
    window.addEventListener("resize", cabe, { passive: true });
    el.addEventListener("change", e => {
      const s = e.target.closest('[data-ns="ano"]');
      if (!s) return;
      const novo = Number(s.value);
      if (novo === ano) return;
      anim = novo > ano ? "l" : "r";
      topo = true;
      ano = novo;
      if (aba !== "times" && aba !== "tab") aba = ano < (dupla ? tempAtual : Y) ? "res" : "prox";
      carregar(false);
    });
    el.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) {
        closeFull(el);
        if (currentTab === "jogos") refreshJogosView();
        return;
      }
      const fv = e.target.closest("[data-ljfv]");
      if (fv) {
        o.fav.toggle();
        autoAgenda();
        persist();
        const on = o.fav.on();
        fv.classList.toggle("on", on);
        fv.innerHTML = STAR(on);
        starPop(fv, on);
        return;
      }
      const tf = e.target.closest("[data-tfv]");
      if (tf) {
        e.stopPropagation();
        toggleFavTeam(tf.dataset.tfn, tf.dataset.tfv);
        autoAgenda();
        persist();
        const on = timeFav(tf.dataset.tfn, tf.dataset.tfv);
        tf.closest(".jgr").classList.toggle("on", on);
        tf.innerHTML = STAR(on);
        tf.setAttribute("aria-label", on ? "Tirar dos favoritos" : "Favoritar");
        starPop(tf, on);
        return;
      }
      const tbv = e.target.closest("[data-tbv]");
      if (tbv) {
        if (tbv.dataset.tbv === vista) return;
        colFx = true;
        vista = tbv.dataset.tbv;
        return draw();
      }
      const md = e.target.closest("[data-md]");
      if (md) {
        const v = md.dataset.md,
          de = mando;
        if (v === de) return;
        mando = v;
        draw();
        mandoFx(el.querySelectorAll(".ljl > :not(.tbgrp, .tbbar)"), de, v);
        return;
      }
      const tbs = e.target.closest("[data-tbs]");
      if (tbs) {
        if (tbs.dataset.tbs === tabSub) return;
        mando = "geral";
        const bs = [...tbs.parentElement.children];
        anim = bs.indexOf(tbs) > bs.findIndex(b => b.dataset.tbs === tabSub) ? "r" : "l";
        tabSub = tbs.dataset.tbs;
        return draw();
      }
      const lt = e.target.closest("[data-lt]");
      if (lt) {
        if (lt.dataset.lt === aba) return;
        const ix = k => abasAgora().findIndex(x => x[0] === k);
        anim = ix(lt.dataset.lt) > ix(aba) ? "r" : "l";
        topo = true;
        mando = "geral";
        aba = lt.dataset.lt;
        draw();
        return;
      }
      const st = e.target.closest("[data-jg]");
      if (st) {
        toggleJogo(st.dataset.jg);
        return draw();
      }
      const jd = e.target.closest("[data-jd]");
      if (jd) openGame(jd.dataset.jd);
    });
    return el;
  }

  // Em qualquer tela aberta (card da partida, análise, entrada, lista): campeonato e time abrem a tela de jogos deles
  document.addEventListener("click", e => {
    const layer = byId("layer");
    if (!layer || !e.target.closest || !layer.contains(e.target)) return;
    const ct = e.target.closest("[data-cmptab]");
    if (ct) return openCompJogos(ct.dataset.cmptab, "tab");
    const cm = e.target.closest("[data-cmp]");
    if (cm) return openCompJogos(cm.dataset.cmp);
    const jg = e.target.closest("[data-jgo]");
    if (jg) return openGame(jg.dataset.jgo);
    const tm = e.target.closest("[data-tid]");
    if (tm) openTimeJogos(tm.dataset.tid, tm.dataset.tn);
  });

  // Campeonato e ids dos times de uma análise ou entrada (pelo jogo ligado; senão pelo nome)
  function linkInfo(d) {
    const j = jogoOfRow(d);
    if (j) return { links: true, slug: j.slug, hid: j.mandante_id, aid: j.visitante_id, fase: faseTxt(j) };
    const c = (state.comps || []).find(x => x.name === d.champ && x.slug);
    const l = LIGAS.find(x => x.nome === d.champ || ligaNome(x.slug) === d.champ);
    const tid = n => {
      const t = teamOf(n);
      return (t && t.eid) || eidByName(n) || "";
    };
    return { links: true, slug: (c && c.slug) || (l && l.slug) || "", hid: tid(d.home), aid: tid(d.away) };
  }

  async function jogosQuery(q) {
    const PG = 1000;
    let out = [];
    for (let i = 0; i < 10; i++) {
      const r = await withTimeout(q().order("inicio", { ascending: true }).range(i * PG, i * PG + PG - 1), 15000);
      if (r.error || !r.data) break;
      out = out.concat(r.data);
      if (r.data.length < PG) break;
    }
    return mostra(out);
  }

  function openCompJogos(sl, aba) {
    if (!sl) return;
    const nm = ligaNome(sl);
    openListaJogos({
      nome: nm,
      tab: sl,
      aba: aba || "",
      logo: compLogo(compRowOf(sl), 76, true),
      mini: compLogo(compRowOf(sl), 22, true),
      liga: false,
      times: true,
      dupla: temporadaDupla(sl),
      periodo: PERIODICAS[sl] || null,
      sel: ehSelecoes(((state.comps || []).find(c => c.slug === sl) || {}).teams),
      fav: {
        on: () => (state.favComps || []).includes(sl),
        toggle: () => {
          const l = state.favComps || [];
          state.favComps = l.includes(sl) ? l.filter(x => x !== sl) : [...l, sl];
          state.favInit = true;
        }
      },
      filtro: j => j.slug === sl,
      buscar: (de, ate) => (supabase ? jogosQuery(() => supabase.from("jogos").select("*").eq("slug", sl).gte("data", de).lte("data", ate)) : Promise.resolve(JOGOS.filter(j => j.slug === sl && j.data >= de && j.data <= ate)))
    });
  }

  function timeFav(name, eid) {
    return isFavTeam(name, eid);
  }

  function timeDupla(eid) {
    const sls = new Set(JOGOS.filter(j => j.mandante_id === eid || j.visitante_id === eid).map(j => j.slug));
    (state.comps || []).forEach(c => c.slug && (c.eids || []).includes(eid) && sls.add(c.slug));
    const l = [...sls].filter(sl => !/^(fifa|club\.|global\.)/.test(sl));
    return l.length > 0 && l.filter(temporadaDupla).length * 2 >= l.length;
  }

  function openTimeJogos(eid, name, aba) {
    eid = String(eid || "");
    if (!eid) return;
    const cov = coveredSlugs();
    const tn = teamNameOf(name, eid);
    const vaga = JOGOS.some(j => naVaga(j, eid)) ? tn.replace(/\s*\(F\)\s*$/, "") : "";
    const doTime = j => j.mandante_id === eid || j.visitante_id === eid || (!!vaga && naVaga(j, eid));
    openListaJogos({
      nome: name || "",
      fav: tn
        ? {
            on: () => isFavTeam(tn, eid),
            toggle: () => toggleFavTeam(tn, eid)
          }
        : null,
      logo: crest(name, 76, true, eid),
      mini: crest(name, 22, true, eid),
      liga: true,
      dupla: timeDupla(eid),
      tabTime: eid,
      aba: aba || "",
      filtro: j => doTime(j) && cov.includes(j.slug),
      buscar: (de, ate) => (supabase ? jogosQuery(() => supabase.from("jogos").select("*").or(`mandante_id.eq.${eid},visitante_id.eq.${eid}${vaga ? `,mandante.like.*${vaga}*,visitante.like.*${vaga}*` : ""}`).gte("data", de).lte("data", ate)) : Promise.resolve(JOGOS.filter(j => doTime(j) && j.data >= de && j.data <= ate)))
    });
  }

  // Países dos estádios em português; cidade só ganha o nome em português quando ele é tradicional, sem mudar a grafia dos outros
  const LUGAR_PT = {
    England: "Inglaterra", Spain: "Espanha", Italy: "Itália", Germany: "Alemanha", France: "França", Brazil: "Brasil", Netherlands: "Holanda", Holland: "Holanda", Belgium: "Bélgica", Scotland: "Escócia", Wales: "País de Gales", Ireland: "Irlanda", "Northern Ireland": "Irlanda do Norte", "Republic of Ireland": "Irlanda", Switzerland: "Suíça", Austria: "Áustria", "Czech Republic": "República Tcheca", Czechia: "República Tcheca", Slovakia: "Eslováquia", Poland: "Polônia", Ukraine: "Ucrânia", Russia: "Rússia", Turkey: "Turquia", "Türkiye": "Turquia", Turkiye: "Turquia", Greece: "Grécia", Croatia: "Croácia", Serbia: "Sérvia", Romania: "Romênia", Hungary: "Hungria", Denmark: "Dinamarca", Norway: "Noruega", Sweden: "Suécia", Finland: "Finlândia", Iceland: "Islândia", Cyprus: "Chipre", Azerbaijan: "Azerbaijão", Kazakhstan: "Cazaquistão", Bulgaria: "Bulgária", Slovenia: "Eslovênia", "Bosnia and Herzegovina": "Bósnia e Herzegovina", Albania: "Albânia", Moldova: "Moldávia", Georgia: "Geórgia", Armenia: "Armênia", Belarus: "Bielorrússia", Monaco: "Mônaco", "North Macedonia": "Macedônia do Norte", Montenegro: "Montenegro", Kosovo: "Kosovo", Luxembourg: "Luxemburgo", Malta: "Malta", Lithuania: "Lituânia", Latvia: "Letônia", Estonia: "Estônia", Uruguay: "Uruguai", Paraguay: "Paraguai", Colombia: "Colômbia", Ecuador: "Equador", Bolivia: "Bolívia", Mexico: "México", USA: "Estados Unidos", "United States": "Estados Unidos", Canada: "Canadá", "Saudi Arabia": "Arábia Saudita", Qatar: "Catar", "United Arab Emirates": "Emirados Árabes Unidos", Japan: "Japão", "South Korea": "Coreia do Sul", Morocco: "Marrocos", Egypt: "Egito", "South Africa": "África do Sul", Algeria: "Argélia", Tunisia: "Tunísia", China: "China", Australia: "Austrália", Thailand: "Tailândia", Malaysia: "Malásia", Vietnam: "Vietnã", Uzbekistan: "Uzbequistão", Iran: "Irã", Iraq: "Iraque", Oman: "Omã"
  };

  const CIDADE_PT = {
    London: "Londres", Edinburgh: "Edimburgo", Milano: "Milão", Firenze: "Florença", Genova: "Gênova", Napoli: "Nápoles", Torino: "Turim", Venezia: "Veneza", Padova: "Pádua", Mantova: "Mântua", Bergamo: "Bérgamo", Bologna: "Bolonha", Modena: "Módena", München: "Munique", Köln: "Colônia", Berlin: "Berlim", Hamburg: "Hamburgo", Hannover: "Hanôver", Nürnberg: "Nuremberg", Marseille: "Marselha", Strasbourg: "Estrasburgo", Monaco: "Mônaco", Sevilla: "Sevilha", València: "Valência", Zaragoza: "Saragoça", Cádiz: "Cádis", "Palma de Mallorca": "Palma de Maiorca", Amsterdam: "Amsterdã", Rotterdam: "Roterdã", "Den Haag": "Haia", Antwerpen: "Antuérpia", Brugge: "Bruges", Gent: "Gante", Leuven: "Lovaina", København: "Copenhague", Praha: "Praga", Salzburg: "Salzburgo", Athens: "Atenas", Piraeus: "Pireu", Thessaloniki: "Salônica", İstanbul: "Istambul", București: "Bucareste", Beograd: "Belgrado", Budapest: "Budapeste", Nicosia: "Nicósia", Paphos: "Pafos", Pretoria: "Pretória", Tokyo: "Tóquio", Beijing: "Pequim", Shanghai: "Xangai", Hanoi: "Hanói", Tehran: "Teerã", Baghdad: "Bagdá", Bangkok: "Bangcoc", Muscat: "Mascate", Kyoto: "Quioto", "New York City": "Nova York", "Andorra la Vella": "Andorra-a-Velha", California: "Califórnia", Florida: "Flórida", Pennsylvania: "Pensilvânia", "North Carolina": "Carolina do Norte", "New Jersey": "Nova Jersey", Georgia: "Geórgia", "District of Columbia": "Distrito de Colúmbia"
  };

  function cidadePt(c) {
    return String(c || "")
      .split(/\s*,\s*/)
      .map(x => CIDADE_PT[x] || x)
      .join(", ");
  }

  function ptLugar(x) {
    const k = String(x || "").trim();
    return LUGAR_PT[k] || k;
  }

  const BALL = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.6l3.6 2.6-1.4 4.3H9.8l-1.4-4.3z"/></svg>`;


  // ===== Deslizar para os lados (dias na Agenda/Jogos, abas da partida) =====
  const LINHAS = ".jgr,.jgh,.aglh,.jgdiv,.row.er,.agr,.agp";

  function limpaFx(body, wk) {
    [body, wk].forEach(x => x && x.classList.remove("a-l", "a-r", "slL", "slR", "fl", "rise"));
    body.querySelectorAll(".pin,.pin2").forEach(x => x.classList.remove("pin", "pin2"));
    void body.offsetWidth;
  }

  function diaFx(el, de, para) {
    const body = el.querySelector(".agbody"),
      wk = el.querySelector(".agweek");
    if (!body || !de || de === para) return;
    const c = para < de ? "a-l" : "a-r";
    limpaFx(body, wk);
    body.classList.add(c);
    if (wk && weekStart(de) !== weekStart(para)) wk.classList.add(c);
    [...body.querySelectorAll(LINHAS)].slice(0, 28).forEach((x, i) => {
      x.style.setProperty("--i", i);
      x.classList.add("pin");
    });
  }

  function trocaFx(root, sel, de, para, so) {
    const body = root && root.querySelector(sel);
    if (!body || de === para) return;
    const k = root.querySelector(".seg3 .k3");
    if (k && typeof de === "number") {
      k.style.transition = "none";
      k.style.setProperty("--i", de);
      void k.offsetWidth;
      k.style.transition = "";
      k.style.setProperty("--i", para);
    }
    if (so) return;
    limpaFx(body);
    body.classList.add(typeof de !== "number" ? "fl" : para > de ? "slL" : "slR");
    [...body.querySelectorAll(LINHAS)].slice(0, 24).forEach((x, i) => {
      x.style.setProperty("--pi", i);
      x.classList.add("pin2");
    });
  }

  function swipeNav(root, sel, can, act) {
    let x0 = 0,
      y0 = 0,
      t = null,
      lock = null,
      dx = 0;
    root.addEventListener(
      "touchstart",
      e => {
        t = null;
        if (e.touches.length > 1 || e.target.closest(".jdtabs,.agtags,.pjd,input,textarea,.seg3")) return;
        const x = e.target.closest(sel);
        if (!x || !root.contains(x)) return;
        t = x;
        x0 = e.touches[0].clientX;
        y0 = e.touches[0].clientY;
        lock = null;
        dx = 0;
      },
      { passive: true }
    );
    root.addEventListener(
      "touchmove",
      e => {
        if (!t) return;
        dx = e.touches[0].clientX - x0;
        const dy = e.touches[0].clientY - y0;
        if (lock === null && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) lock = Math.abs(dx) > Math.abs(dy) * 1.2 ? "x" : "y";
        if (lock !== "x") return;
        const dir = dx < 0 ? 1 : -1;
        const k = can(dir) ? 0.9 : 0.25;
        t.style.transition = "none";
        t.style.transform = `translateX(${dx * k}px)`;
        t.style.opacity = String(1 - Math.min(0.35, Math.abs(dx * k) / 700));
      },
      { passive: true }
    );
    const end = e => {
      if (!t) return;
      const el = t;
      t = null;
      if (lock !== "x") return;
      if (e && e.type === "touchcancel") dx = 0;
      const dir = dx < 0 ? 1 : -1;
      if (Math.abs(dx) > 60 && can(dir)) {
        el.style.transition = "transform .16s cubic-bezier(.4,0,1,1), opacity .16s";
        el.style.transform = `translateX(${dir > 0 ? -45 : 45}%)`;
        el.style.opacity = "0";
        setTimeout(() => {
          el.style.transition = el.style.transform = el.style.opacity = "";
          act(dir);
        }, 140);
      } else {
        el.style.transition = "transform .3s cubic-bezier(.2,1.3,.4,1), opacity .2s";
        el.style.transform = "";
        el.style.opacity = "";
      }
    };
    root.addEventListener("touchend", end);
    root.addEventListener("touchcancel", end);
  }

  // Puxar para baixo só na lista de jogos para atualizar (o resto da tela não se move)
  function pullRefresh(root, sel, run) {
    let y0 = 0,
      x0 = 0,
      on = false,
      lock = null,
      dy = 0,
      box = null,
      busy = false;
    const ind = () => {
      let i = root.querySelector(".ptr");
      if (!i) {
        i = document.createElement("div");
        i.className = "ptr";
        i.innerHTML = `<span class="ld"><i></i></span>`;
      }
      return i;
    };
    root.addEventListener(
      "touchstart",
      e => {
        on = false;
        if (busy || e.touches.length > 1) return;
        const b = e.target.closest(sel);
        if (!b || pageY() > 0 || document.querySelector("#layer > *")) return;
        box = b;
        on = true;
        lock = null;
        dy = 0;
        y0 = e.touches[0].clientY;
        x0 = e.touches[0].clientX;
      },
      { passive: true }
    );
    root.addEventListener(
      "touchmove",
      e => {
        if (!on) return;
        const d = e.touches[0].clientY - y0,
          dx = e.touches[0].clientX - x0;
        if (lock === null && (Math.abs(d) > 8 || Math.abs(dx) > 8)) lock = d > 0 && Math.abs(d) > Math.abs(dx) * 1.2 ? "y" : "n";
        if (lock !== "y") return;
        dy = Math.min(90, d * 0.45);
        pulling = true;
        const i = ind();
        if (!i.isConnected) box.before(i);
        i.style.height = dy + "px";
        i.classList.toggle("go", dy > 52);
        box.style.transition = "none";
      },
      { passive: true }
    );
    const end = async () => {
      if (!on) return;
      on = false;
      if (lock !== "y") return;
      const i = ind();
      if (dy > 52) {
        busy = true;
        i.style.transition = "height .2s";
        i.style.height = "44px";
        i.classList.add("spin");
        try {
          await withTimeout(run(), 15000);
        } catch (e) {}
        busy = false;
      }
      i.style.transition = "height .25s";
      i.style.height = "0px";
      setTimeout(() => {
        i.remove();
        i.classList.remove("spin", "go");
        i.style.transition = "";
        pulling = false;
      }, 260);
    };
    root.addEventListener("touchend", end);
    root.addEventListener("touchcancel", end);
  }

  let jgMode = "hora";
  let jgDay = null,
    jgSearch = "",
    jgSearchOpen = false,
    jgDeb = null;

  let jgShown = "",
    pulling = false;

  let jgFx = null,
    tvFx = null,
    jgDe = null,
    tvDe = null;

  function jgGo(d) {
    jgDe = jgDay;
    jgDay = d;
    renderJogos();
  }

  function tvGo(d) {
    tvDe = tvDay;
    tvDay = d;
    renderTv();
  }

  function renderJogos() {
    const el = byId("view-jogos");
    if (!el) return;
    if (!jgDay) jgDay = todayIso();
    const shown = jgDay + "|" + jgMode,
      same = shown === jgShown,
      antes = (jgShown || "").split("|")[0];
    if (jgShown && shown !== jgShown) toTop();
    if (shown !== jgShown) setTimeout(() => preloadLogos([addDays(jgDay, -1), addDays(jgDay, 1)]), 300);
    jgShown = shown;
    keepFocus(() => {
      const ws = weekStart(jgDay),
        days = [...Array(7)].map((_, i) => addDays(ws, i)),
        sel = new Date(jgDay + "T12:00"),
        cov = coveredSlugs();
      ensurePast(ws);
      const strip = days
        .map(d => {
          const x = new Date(d + "T12:00"),
            n = JOGOS.some(j => j.data === d && cov.includes(j.slug));
          return `<button class="agd${d === jgDay ? " on" : ""}${d === todayIso() ? " today" : ""}" type="button" data-day="${d}"><span class="w">${DOW[(x.getDay() + 6) % 7]}</span><b class="num">${x.getDate()}</b><i${n ? ' class="has"' : ""}></i></button>`;
        })
        .join("");
      const MO = [["liga", "Liga"], ["hora", "Horário"], ["live", "Ao vivo"]];
      const mi = Math.max(0, MO.findIndex(m => m[0] === jgMode));
      const jgSeg = `<div class="seg3 jgseg" role="tablist" style="--i:${mi}"><span class="k3" style="--i:${mi}"></span>${MO.map(m => `<button type="button" data-jm="${m[0]}" class="${jgMode === m[0] ? "on" : ""}">${m[1]}</button>`).join("")}</div>`;
      fetchScores(jgDay).catch(() => {});
      if (jgMode === "live") {
        fetchScores(todayIso()).catch(() => {});
        fetchScores(addDays(todayIso(), -1)).catch(() => {});
      }
      const put = () => poeHtml(el, `
 <div class="top"><h1 class="ttl">Jogos</h1>${hojeBt()}${isDesk() ? "" : `<button class="ib jgtv" id="jg-tv" type="button" aria-label="Programação">${icon("tv", 20)}</button>`}<button class="ib" id="jg-s" type="button" aria-label="Buscar">${icon("search", 20)}</button></div>
 ${jgSearchOpen ? `<div class="srch top-srch">${icon("search", 18)}<input id="jg-q" placeholder="Buscar clube ou campeonato" autocomplete="off" aria-label="Buscar" value="${escapeHtml(jgSearch)}"></div>` : ""}
 ${jgSearch.trim() ? "" : `<div class="agbar"><b class="agdt">${MONTHS[sel.getMonth()]} <span>${sel.getFullYear()}</span></b>${jgSeg}${jgMode === "live" ? `<span class="jglc">${liveTxt()}</span>` : `<div class="agnv"><button class="ib flat" type="button" data-wk="-1" aria-label="Semana anterior">${icon("left", 18)}</button><button class="hj" type="button" data-hoje aria-label="Escolher data">${jgDay === todayIso() ? "Hoje" : fmtDay(jgDay).replace(/ de .*/, "") + " " + MONTHS[sel.getMonth()].slice(0, 3).toLowerCase() + "."}${icon("cal", 15)}</button><button class="ib flat" type="button" data-wk="1" aria-label="Próxima semana">${icon("right", 18)}</button></div>`}</div>`}
 ${jgMode === "live" || jgSearch.trim() ? "" : `<div class="agweek w-dia"><span class="agsel"></span>${strip}</div>`}
 <div class="agbody v-jogos">${jogosHtml(jgDay, jgSearch, null, jgMode)}</div>`);
      if (buscaFx) MV.run(el, { ...MVB, c: "#jg-s" }, put);
      else if (digitando()) put();
      else if (same) MV.run(el, { ...MVJ, ms: favFeito ? 350 : 250, first: favFeito ? "j" + favFeito : undefined }, put);
      else MV.run(el, { c: ".agweek .agd b", cid: x => x.parentElement.dataset.day }, put);
      diaFx(el, jgDe, jgDay);
      jgDe = null;
      if (jgFx) trocaFx(el, ".agbody", jgFx[0], jgFx[1]);
      jgFx = null;
      if (!el.dataset.sw) {
        el.dataset.sw = "1";
        swipeNav(
          el,
          ".agbody",
          () => jgMode !== "live" && !jgSearch.trim(),
          dir => jgGo(addDays(jgDay, dir))
        );
        pullRefresh(el, ".agbody", async () => {
          await Promise.all([loadJogos(true), fetchScores(jgMode === "live" ? todayIso() : jgDay, true)].map(p => Promise.resolve(p).catch(() => {})));
          refreshJogosView();
        });
      }
      if (byId("jg-tv")) byId("jg-tv").onclick = () => goTab("tv");
      byId("jg-s").onclick = () => {
        buscaFx = true;
        jgSearchOpen = !jgSearchOpen;
        if (!jgSearchOpen) jgSearch = "";
        renderJogos();
        buscaFx = false;
        if (jgSearchOpen) byId("jg-q").focus();
      };
      if (byId("jg-q"))
        byId("jg-q").oninput = e => {
          jgSearch = e.target.value;
          clearTimeout(jgDeb);
          jgDeb = setTimeout(renderJogos, 120);
        };
      el.onclick = e => {
        const t = e.target;
        const c = (q, f) => {
          const x = t.closest(q);
          if (x) f(x);
          return !!x;
        };
        if (
          c("[data-jm]", x => {
            if (x.dataset.jm === jgMode) return;
            const ids = ["liga", "hora", "live"];
            jgFx = [ids.indexOf(jgMode), ids.indexOf(x.dataset.jm)];
            jgMode = x.dataset.jm;
            renderJogos();
          })
        )
          return;
        if (c("[data-jg]", x => toggleJogo(x.dataset.jg))) return;
        if (c("[data-cmp]", x => openCompJogos(x.dataset.cmp))) return;
        if (c("[data-tid]", x => openTimeJogos(x.dataset.tid, x.dataset.tn))) return;
        if (c("[data-jd]", x => openGame(x.dataset.jd))) return;
        if (c("[data-day]", x => jgGo(x.dataset.day))) return;
        if (c("[data-wk]", x => jgGo(outraSemana(jgDay, Number(x.dataset.wk))))) return;
        if (c("[data-hoje]", () => pickDate(jgDay, jgGo))) return;
      };
      const anda = !same && antes && antes !== jgDay && weekStart(antes) === ws;
      if (anda) agPlaceSel(el, antes, false);
      requestAnimationFrame(() => agPlaceSel(el, jgDay, anda));
    });
  }

  // ===== Aba Programação: jogos com transmissão, por horário ou por canal =====
  // Dias: de hoje até o mesmo dia da semana que vem. Só jogos das competições do Ctrl ligados à programação.
  let tvDay = null,
    tvMode = "hora";
  try {
    tvMode = localStorage.getItem("ctrl.tvmode") === "canal" ? "canal" : "hora";
  } catch (e) {}

  let tvShown = "";
  function renderTv() {
    const el = byId("view-tv");
    if (!el) return;
    loadJogos();
    const t0 = todayIso(),
      dias = [...Array(8)].map((_, i) => addDays(t0, i));
    if (!tvDay || tvDay < t0 || tvDay > dias[7]) tvDay = t0;
    // Trocou o dia (deslizando ou tocando) ou o modo: volta ao topo com animação
    const shown = tvDay + "|" + tvMode,
      same = shown === tvShown;
    if (tvShown && shown !== tvShown) toTop();
    tvShown = shown;
    const cov = coveredSlugs();
    // Jogo encerrado sai da Programação (o canal continua no card da partida)
    const list = horaSort(JOGOS.filter(j => j.data === tvDay && tvTexto(TV[j.id]) && cov.includes(j.slug) && jst(j).state !== "post"));
    const chips = dias
      .map(d => {
        const x = new Date(d + "T12:00");
        return `<button class="tf${d === tvDay ? " on" : ""}" type="button" data-tvd="${d}">${d === t0 ? "Hoje" : d === addDays(t0, 1) ? "Amanhã" : DOW[(x.getDay() + 6) % 7] + " " + x.getDate()}</button>`;
      })
      .join("");
    const mi = tvMode === "canal" ? 1 : 0;
    const seg = `<div class="seg3 seg2 tvseg" role="tablist" style="--i:${mi}"><span class="k3" style="--i:${mi}"></span><button type="button" data-tvm="hora" class="${mi ? "" : "on"}">Horário</button><button type="button" data-tvm="canal" class="${mi ? "on" : ""}">Canal</button></div>`;
    let body;
    if (!list.length) body = `<div class="empty">${jogosLoading || !JOGOS.length ? "Carregando programação..." : "Nenhum jogo com transmissão neste dia."}</div>`;
    else if (tvMode === "hora") {
      const blocos = js => compBlocks(js, j => jogoRow(j, false, `<span class="tvln">${icon("tv", 13)}<span>${escapeHtml(tvTexto(TV[j.id]))}</span></span>`));
      body = favNoTopo(list, blocos, blocos);
    }
    else {
      // Mesmo canal escrito de jeitos diferentes (maiúscula, acento, espaço) fica num grupo só;
      // o nome mostrado é o jeito mais comum. Um jogo entra uma vez só em cada canal.
      const chave = c =>
        String(c)
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9()+]/g, "");
      const por = new Map();
      list.forEach(j =>
        tvCanais(TV[j.id]).forEach(c => {
          const k = chave(c);
          if (!por.has(k)) por.set(k, { nomes: {}, js: [] });
          const g = por.get(k);
          g.nomes[c] = (g.nomes[c] || 0) + 1;
          if (!g.js.includes(j)) g.js.push(j);
        })
      );
      const nomeDe = g => Object.keys(g.nomes).sort((a, b) => g.nomes[b] - g.nomes[a])[0];
      body = [...por.values()]
        .map(g => [nomeDe(g), g.js])
        .sort((a, b) => a[0].localeCompare(b[0], "pt-BR", { sensitivity: "base" }))
        .map(([c, js]) => {
          return `<div class="jgh tvh"><span class="tvic">${icon("tv", 18)}</span><b>${escapeHtml(c)}</b><small>${js.length} ${js.length === 1 ? "jogo" : "jogos"}</small></div>${compBlocks(js)}`;
        })
        .join("");
    }
    const rola = el.querySelector(".tvd") ? el.querySelector(".tvd").scrollLeft : 0;
    const put = () => remenda(el, `
 <div class="top">${isDesk() ? "" : `<button class="ib tvback" type="button" data-tvback aria-label="Voltar para Jogos">${icon("left", 22)}</button>`}<h1 class="ttl">Programação</h1>${hojeBt()}</div>
 <div class="tvbar"><div class="tvd">${chips}</div>${seg}</div>
 <div class="agbody v-tv">${body}</div>`);
    if (same) MV.run(el, { ...MVJ, ms: favFeito ? 350 : 250 }, put);
    else
      MV.slide(
        el,
        ".tvd .tf.on",
        () => {
          put();
          el.querySelector(".tvd").scrollLeft = rola;
        },
        300
      );
    diaFx(el, tvDe, tvDay);
    tvDe = null;
    if (tvFx) trocaFx(el, ".agbody", tvFx[0], tvFx[1]);
    tvFx = null;
    const on = el.querySelector(".tvd .tf.on"),
      bar = el.querySelector(".tvd");
    if (on && bar) bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2, behavior: same ? "auto" : "smooth" });
    if (!el.dataset.sw) {
      el.dataset.sw = "1";
      swipeNav(
        el,
        ".agbody",
        dir => {
          const n = addDays(tvDay, dir);
          return n >= todayIso() && n <= addDays(todayIso(), 7);
        },
        dir => tvGo(addDays(tvDay, dir))
      );
      pullRefresh(el, ".agbody", async () => {
        await loadJogos(true).catch(() => {});
        renderTv();
      });
      el.addEventListener("click", e => {
        const t = e.target;
        if (t.closest("[data-tvback]")) return goTab("jogos");
        const m = t.closest("[data-tvm]");
        if (m) {
          if (m.dataset.tvm === tvMode) return;
          tvFx = [tvMode === "canal" ? 1 : 0, m.dataset.tvm === "canal" ? 1 : 0];
          tvMode = m.dataset.tvm;
          try {
            localStorage.setItem("ctrl.tvmode", tvMode);
          } catch (e) {}
          return renderTv();
        }
        const d = t.closest("[data-tvd]");
        if (d) return tvGo(d.dataset.tvd);
        const cm = t.closest("[data-cmp]");
        if (cm) return openCompJogos(cm.dataset.cmp);
        const g = t.closest("[data-jg]");
        if (g) {
          toggleJogo(g.dataset.jg);
          return renderTv();
        }
        const r = t.closest("[data-jd]");
        if (r) openGame(r.dataset.jd);
      });
    }
  }

  function weekRange(ws) {
    const a = new Date(ws + "T12:00"),
      b = new Date(addDays(ws, 6) + "T12:00");
    const m = x => MONTHS[x.getMonth()].slice(0, 3).toLowerCase() + ".";
    return a.getMonth() === b.getMonth() ? `${a.getDate()} a ${b.getDate()} ${m(b)}` : `${a.getDate()} ${m(a)} a ${b.getDate()} ${m(b)}`;
  }

  function renderAnalises() {
    const el = byId("view-analises");
    if (!el) return;
    const D = isDesk();
    if (!agView) agView = "dia";
    if ((!D && agView === "semana") || !AG_VIEWS.includes(agView)) agView = "dia";
    if (!agDay) agDay = todayIso();
    keepFocus(() => {
      const ws = weekStart(agDay),
        days = [...Array(7)].map((_, i) => addDays(ws, i)),
        all = agRows();
      placarAgenda();
      const sel = new Date(agDay + "T12:00");
      const strip = days
        .map(d => {
          const x = new Date(d + "T12:00"),
            n = all.filter(r => r.date === d).length;
          return `<button class="agd${d === agDay ? " on" : ""}${d === todayIso() ? " today" : ""}" type="button" data-day="${d}"><span class="w">${DOW[(x.getDay() + 6) % 7]}</span><b class="num">${x.getDate()}</b><i${n ? ' class="has"' : ""}></i></button>`;
        })
        .join("");
      const tags = (state.tags || []).length
        ? `<div class="agtags"><button class="tf${!agTag ? " on" : ""}" type="button" data-tag="">Todas</button>${state.tags.map(t => `<button class="tf${agTag === t.id ? " on" : ""}" type="button" data-tag="${t.id}"${kst(t)}><i></i>${escapeHtml(t.name)}</button>`).join("")}<button class="tf${agTag === "_" ? " on" : ""}" type="button" data-tag="_" style="--k:var(--zero)"><i></i>Sem tag</button></div>`
        : "";
      const today = dayRows(all, agDay),
        cols = el.querySelector(".agcols"),
        larg = cols ? cols.clientWidth : el.clientWidth - (D ? 140 : 82);
      let body;
      if (agView === "lista") {
        const ds = days.filter(d => all.some(r => r.date === d));
        body = ds.length
          ? ds.map(d => `<div class="aglh agdia${d === todayIso() ? " dhoje" : ""}" data-dia="${d}"><b>${dayLabel(d)}</b></div>${agCompBlocks(dayRows(all, d))}`).join("")
          : `<div class="empty">Nenhuma partida nesta semana.</div>`;
      } else if (agView === "semana") body = gridHtml(days, all, 76, larg / 7 - 4, 46);
      else body = today.length ? gridHtml([agDay], all, 76, larg, D ? 128 : 72) : `<div class="empty">Nenhuma partida neste dia.</div>`;
      const VW = D ? [["semana", "Semana"], ["dia", "Dia"], ["lista", "Lista"]] : [["dia", "Dia"], ["lista", "Lista"]];
      const seg = `<div class="seg3${D ? "" : " seg2"}" role="tablist"><span class="k3"></span>${VW.map(v => `<button type="button" data-v="${v[0]}" class="${agView === v[0] ? "on" : ""}">${v[1]}</button>`).join("")}</div>`;
      const put = () => (digitando() ? poeHtml : remenda)(el, `
 <div class="top"><h1 class="ttl">Agenda</h1>${hojeBt()}<button class="ib" id="an-s" type="button" aria-label="Buscar">${icon("search", 20)}</button></div>
 ${agSearchOpen ? `<div class="srch top-srch">${icon("search", 18)}<input id="an-q" placeholder="Buscar clube ou campeonato" autocomplete="off" aria-label="Buscar" value="${escapeHtml(agSearch)}"></div>` : ""}
 <div class="agbar"><b class="agdt">${MONTHS[sel.getMonth()]} <span>${sel.getFullYear()}</span></b>${seg}<div class="agnv"><button class="ib flat" type="button" data-wk="-1" aria-label="Semana anterior">${icon("left", 18)}</button><button class="hj" type="button" data-hoje aria-label="Escolher data">${agView === "lista" ? weekRange(ws) : agDay === todayIso() ? "Hoje" : fmtDay(agDay).replace(/ de .*/, "") + " " + MONTHS[sel.getMonth()].slice(0, 3).toLowerCase() + "."}${icon("cal", 15)}</button><button class="ib flat" type="button" data-wk="1" aria-label="Próxima semana">${icon("right", 18)}</button></div></div>
 ${agView === "lista" ? "" : `<div class="agweek w-${agView}"><span class="agsel"></span>${strip}</div>`}
 <div class="agbody v-${agView}">${body}</div>`);
      if (buscaFx) MV.run(el, { ...MVB, c: "#an-s" }, put);
      else if (digitando()) put();
      else if (!agAnim && agPrevDay === agDay && agPrevView === agView)
        MV.run(
          el,
          {
            ...MVJ,
            n: ".agbody .jgsc b, .agbody .agsc, .agbody .agsm",
            t: ".agbody .agrt > *",
            tid: x => (x.closest("[data-id]") || x).dataset.id + x.className + (x.previousElementSibling ? 1 : 0),
            nms: 450,
            up: true
          },
          put
        );
      else MV.run(el, { c: ".agweek .agd b", cid: x => x.parentElement.dataset.day }, put);
      encaixaAgenda(el);
      byId("an-s").onclick = () => {
        buscaFx = true;
        agSearchOpen = !agSearchOpen;
        if (!agSearchOpen) agSearch = "";
        renderAnalises();
        buscaFx = false;
        if (agSearchOpen) byId("an-q").focus();
      };
      if (byId("an-q"))
        byId("an-q").oninput = e => {
          agSearch = e.target.value;
          clearTimeout(analisesSearchDebounce);
          analisesSearchDebounce = setTimeout(renderAnalises, 120);
        };
      el.onclick = e => {
        const t = e.target;
        if (t.closest("a.sofa")) return;
        const c = (s, f) => {
          const x = t.closest(s);
          if (x) f(x);
          return !!x;
        };
        if (c("[data-v]", x => agGo(null, x.dataset.v))) return;
        if (c("[data-day]", x => agGo(x.dataset.day, agView === "semana" && !isDesk() ? "dia" : null))) return;
        if (c("[data-wk]", x => agGo(outraSemana(agDay, Number(x.dataset.wk))))) return;
        if (
          c("[data-hoje]", () =>
            pickDate(agDay, v => agGo(v, agView === "lista" ? null : agView))
          )
        )
          return;
        if (c("[data-tag]", x => ((agTag = agTag === x.dataset.tag ? "" : x.dataset.tag), renderAnalises()))) return;
        if (c("[data-send]", x => toggleSend(x.dataset.send))) return;
        if (c("[data-cmp]", x => openCompJogos(x.dataset.cmp))) return;
        if (c("[data-g]", x => openGroup(x.dataset.g.split(",")))) return;
        c("[data-id]", x => {
          const r = state.analyses.find(y => y.id === x.dataset.id);
          if (r) openAn(r);
        });
      };
      agMotion(el);
      if (!el.dataset.sw) {
        el.dataset.sw = "1";
        swipeNav(
          el,
          ".agbody",
          () => true,
          dir => agGo(agView === "dia" ? addDays(agDay, dir) : outraSemana(agDay, dir))
        );
      }
    });
    fillSofaLinks();
  }

  // Da análise para a entrada: abre a entrada com animação, já pronta para preencher.
  // Se a análise já tem entrada, abre a entrada existente.
  function goEntrada(a, from) {
    if (!a) return;
    const b = a.linkedBetId ? state.bets.find(x => x.id === a.linkedBetId) : null;
    b ? openBet(b) : openBet(null, null, a);
    const top = byId("layer").lastElementChild;
    if (top && from) {
      top.classList.add("push");
      top._back = () => {
        const an = state.analyses.find(x => x.id === a.id);
        if (!an) return;
        openAn(an, null, true);
        const back = byId("layer").lastElementChild;
        back.classList.add("under");
        byId("layer").insertBefore(back, top);
      };
    }
    if (from) setTimeout(() => from.remove(), 450);
    document.querySelectorAll("#layer .ovl").forEach(o => closeSheet(o));
    renderTabs();
  }

  let agLarg = 0;
  addEventListener("resize", () => {
    const el = byId("view-analises");
    if (currentTab !== "analises" || !el || el.clientWidth === agLarg) return;
    agLarg = el.clientWidth;
    semDedo(renderAnalises, "agenda");
  });

  function toggleSend(id) {
    goEntrada(state.analyses.find(x => x.id === id));
  }

  function openGroup(ids) {
    const rows = ids.map(i => state.analyses.find(r => r.id === i)).filter(Boolean);
    if (!rows.length) return;
    const hs = [...new Set(rows.map(r => horaRow(r, hhmm(minOf(r.hora)))))];
    const linhas = () => rows.map(r => state.analyses.find(x => x.id === r.id)).filter(Boolean).map(r => listRow(r, true)).join("");
    const sh = openSheet([hs.length > 1 ? `${hs[0]} a ${hs[hs.length - 1]}` : hs[0], `${rows.length} jogos`].filter(Boolean).join(" | "), `<div class="aglist insheet">${linhas()}</div>`);
    sh.classList.add("pop", "ios");
    puxaFecha(sh);
    const volta = new MutationObserver(() => {
      if (!sh.isConnected) return volta.disconnect();
      if (telaTopo() !== sh) return;
      const h = linhas();
      h ? remenda(sh.querySelector(".aglist"), h) : closeSheet(sh);
    });
    volta.observe(byId("layer"), { childList: true });
    sh.querySelector(".aglist").addEventListener("click", e => {
      if (e.target.closest("a.sofa")) return;
      const sd = e.target.closest("[data-send]");
      if (sd) return toggleSend(sd.dataset.send);
      const o = e.target.closest("[data-id]");
      if (o) {
        const r = state.analyses.find(x => x.id === o.dataset.id);
        if (r && deskMQ.matches) return openAn(r);
        closeSheet(sh);
        if (r) setTimeout(() => openAn(r), 120);
      }
    });
  }

const ESPN_LEAGUES = [["fifa.world","Copa do Mundo","Mundo","4","FIFA World Cup",0],["fifa.wwc","FIFA Women's World Cup","Mundo","60","FIFA Women's World Cup",1],["uefa.champions","Liga dos Campeões","Europa","2","UEFA Champions League",0],["eng.1","Premier League","Inglaterra","23","English Premier League",0],["esp.1","LaLiga","Espanha","15","Spanish LALIGA",0],["usa.1","MLS","Estados Unidos","19","MLS",0],["usa.nwsl","NWSL","Estados Unidos","2323","NWSL",1],["uefa.europa","Liga Europa","Europa","2310","UEFA Europa League",0],["uefa.europa.conf","Conference League","Europa","20296","UEFA Conference League",0],["eng.league_cup","Copa da Liga Inglesa","Inglaterra","41","English Carabao Cup",0],["concacaf.nations.league","Concacaf Nations League","Concacaf","2406","Concacaf Nations League",0],["uefa.nations","Liga das Nações","Europa","2395","UEFA Nations League",0],["ger.1","Bundesliga","Alemanha","10","German Bundesliga",0],["ita.1","Serie A","Itália","12","Italian Serie A",0],["mex.1","Liga MX","México","22","Mexican Liga BBVA MX",0],["fifa.friendly","Amistosos internacionais","Mundo","53","International Friendly",0],["concacaf.leagues.cup","Leagues Cup","Concacaf","2410","Leagues Cup",0],["campeones.cup","Campeones Cup","Concacaf","","Campeones Cup",0],["usa.nwsl.cup","NWSL Challenge Cup","Estados Unidos","2445","NWSL Challenge Cup",1],["fifa.shebelieves","HerLENS Cup","Mundo","","HerLENS Cup",1],["uefa.wchampions","UEFA Women's Champions League","Europa","2408","UEFA Women's Champions League",1],["fifa.w.champions_cup","FIFA Women's Champions Cup","Mundo","","FIFA Women's Champions Cup",1],["eng.w.1","Women's Super League","Inglaterra","2314","English Women's Super League",1],["fra.1","Ligue 1","França","9","French Ligue 1",0],["eng.fa","FA Cup","Inglaterra","40","English FA Cup",0],["esp.copa_del_rey","Copa do Rei","Espanha","80","Spanish Copa del Rey",0],["ger.dfb_pokal","Copa da Alemanha","Alemanha","2061","German Cup",0],["ita.coppa_italia","Copa da Itália","Itália","2192","Coppa Italia",0],["fra.coupe_de_france","Copa da França","França","182","Coupe de France",0],["ned.1","Eredivisie","Holanda","11","Dutch Eredivisie",0],["esp.super_cup","Supercopa","Espanha","431","Spanish Supercopa",0],["ita.super_cup","Supercoppa","Itália","","Italian Supercoppa",0],["fra.super_cup","Trophée des Champions","França","","French Trophee des Champions",0],["ger.playoff.relegation","Bundesliga Promotion/Relegation Playoff","Alemanha","","German Bundesliga Promotion/Relegation Playoff",0],["ger.super_cup","Supercup","Alemanha","","German Supercup",0],["eng.2","Championship","Inglaterra","24","English League Championship",0],["eng.charity","FA Community Shield","Inglaterra","","English FA Community Shield",0],["eng.w.promotion.relegation","Women's Super League Promotion/Relegation Playoff","Inglaterra","","English Women's Super League Promotion/Relegation Playoff",1],["concacaf.womens.championship","Concacaf W Championship","Concacaf","18969","Concacaf W Championship",1],["fifa.wworldq.uefa","FIFA Women's World Cup Qualifying - UEFA","Mundo","","FIFA Women's World Cup Qualifying - UEFA",1],["fifa.friendly.w","Women's International Friendly","Mundo","70","Women's International Friendly",1],["usa.open","U.S. Open Cup","Estados Unidos","69","U.S. Open Cup",0],["conmebol.libertadores","Libertadores","América do Sul","58","CONMEBOL Libertadores",0],["concacaf.champions","Concacaf Champions Cup","Concacaf","2298","Concacaf Champions Cup",0],["fifa.worldq.uefa","Eliminatórias UEFA","Mundo","67","FIFA World Cup Qualifying - UEFA",0],["fifa.wcq.ply","FIFA World Cup Qualifying - Playoff Tournament","Mundo","","FIFA World Cup Qualifying - Playoff Tournament",0],["fifa.worldq.concacaf","FIFA World Cup Qualifying - Concacaf","Mundo","64","FIFA World Cup Qualifying - Concacaf",0],["fifa.worldq.afc","FIFA World Cup Qualifying - AFC","Mundo","62","FIFA World Cup Qualifying - AFC",0],["fifa.worldq.caf","FIFA World Cup Qualifying - CAF","Mundo","63","FIFA World Cup Qualifying - CAF",0],["fifa.worldq.conmebol","Eliminatórias Conmebol","Mundo","65","FIFA World Cup Qualifying - CONMEBOL",0],["fifa.worldq.ofc","FIFA World Cup Qualifying - OFC","Mundo","66","FIFA World Cup Qualifying - OFC",0],["fifa.wwcq.ply","FIFA Women's World Cup Qualifying - Playoff Tournament","Mundo","","FIFA Women's World Cup Qualifying - Playoff Tournament",1],["uefa.w.nations","UEFA Women's Nations League","Europa","","UEFA Women's Nations League",1],["usa.w.usl.1","USL Super League","Estados Unidos","","USL Super League",1],["uefa.champions_qual","Liga dos Campeões (qualificação)","Europa","","UEFA Champions League Qualifying",0],["uefa.wchampions_qual","UEFA Women's Champions League Qualifying","Europa","","UEFA Women's Champions League Qualifying",1],["eng.w.fa","Women's FA Cup","Inglaterra","","English Women's FA Cup",1],["eng.w.league_cup","WSL Players Cup","Inglaterra","","English WSL Players Cup",1],["esp.w.1","Liga F","Espanha","","Spanish Liga F",1],["esp.copa_de_la_reina","Copa de la Reina","Espanha","","Spanish Copa de la Reina",1],["fra.w.1","Première Ligue","França","","French Première Ligue",1],["ned.cup","KNVB Beker","Holanda","2196","Dutch KNVB Beker",0],["sco.1","Premiership","Escócia","45","Scottish Premiership",0],["sco.tennents","Cup","Escócia","","Scottish Cup",0],["sco.cis","League Cup","Escócia","","Scottish League Cup",0],["aus.1","A-League","Austrália","1308","Australian A-League Men",0],["aus.w.1","A-League Women","Austrália","2402","Australian A-League Women",1],["ksa.1","Saudi Pro League","Arábia Saudita","2488","Saudi Pro League",0],["ksa.kings.cup","King's Cup","Arábia Saudita","","Saudi King's Cup",0],["por.1","Liga Portugal","Portugal","14","Portuguese Primeira Liga",0],["por.taca.portugal","Taça de Portugal","Portugal","","Taca de Portugal",0],["tur.1","Süper Lig","Turquia","18","Turkish Super Lig",0],["caf.nations","Africa Cup of Nations","África","76","Africa Cup of Nations",0],["afc.champions","Liga dos Campeões da AFC","Ásia","2200","AFC Champions League Elite",0],["caf.nations_qual","Africa Cup of Nations Qualifying","África","","Africa Cup of Nations Qualifying",0],["afc.cup","AFC Champions League Two","Ásia","2243","AFC Champions League Two",0],["fifa.cwc","Mundial de Clubes","Mundo","1932","FIFA Club World Cup",0],["fifa.olympics","Men's Olympic Soccer Tournament","Mundo","71","Men's Olympic Soccer Tournament",0],["fifa.w.olympics","Women's Olympic Soccer Tournament","Mundo","84","Women's Olympic Soccer Tournament",1],["concacaf.gold","Concacaf Gold Cup","Concacaf","59","Concacaf Gold Cup",0],["concacaf.gold_qual","Concacaf Gold Cup Qualifying","Concacaf","","Concacaf Gold Cup Qualifying",0],["concacaf.w.gold","Concacaf W Gold Cup","Concacaf","","Concacaf W Gold Cup",1],["concacaf.confederations_playoff","Concacaf Cup","Concacaf","","Concacaf Cup",0],["concacaf.w.champions_cup","Concacaf W Champions Cup","Concacaf","","Concacaf W Champions Cup",1],["uefa.euro","Eurocopa","Europa","74","UEFA European Championship",0],["uefa.euroq","UEFA European Championship Qualifying","Europa","56","UEFA European Championship Qualifying",0],["uefa.weuro","UEFA Women's European Championship","Europa","2381","UEFA Women's European Championship",1],["uefa.euro_u21","UEFA European Under-21 Championship","Europa","2284","UEFA European Under-21 Championship",0],["uefa.super_cup","Supercopa da UEFA","Europa","1272","UEFA Super Cup",0],["conmebol.america","Copa América","América do Sul","83","Copa América",0],["conmebol.america.femenina","Copa América Femenina","América do Sul","","Copa América Femenina",1],["usa.usl.1","USL Championship","Estados Unidos","2292","USL Championship",0],["usa.usl.l1","USL League One","Estados Unidos","2452","USL League One",0],["usa.usl.l1.cup","USL Cup","Estados Unidos","","USL Cup",0],["mex.2","Liga de Expansión MX","México","2306","Mexican Liga de Expansión MX",0],["mex.w.1","Liga BBVA MX Femenil","México","","Mexican Liga BBVA MX Femenil",1],["global.finalissima","CONMEBOL-UEFA Cup of Champions","Mundo","","CONMEBOL-UEFA Cup of Champions",0],["global.u20.intercontinental_cup","CONMEBOL-UEFA U20 Intercontinental Cup","Mundo","","CONMEBOL-UEFA U20 Intercontinental Cup",0],["global.w.finalissima","CONMEBOL-UEFA Women's Cup of Champions","Mundo","","CONMEBOL-UEFA Women's Cup of Champions",1],["fifa.world.u20","FIFA Under-20 World Cup","Mundo","2285","FIFA Under-20 World Cup",0],["afc.asian.cup","AFC Asian Cup","Ásia","2243","AFC Asian Cup",0],["afc.w.asian.cup","AFC Women's Asian Cup","Ásia","","AFC Women's Asian Cup",1],["afc.cupq","AFC Asian Cup Qualifiers","Ásia","2246","AFC Asian Cup Qualifiers",0],["aff.championship","ASEAN Championship","Ásia","2261","ASEAN Championship",0],["caf.w.nations","Women's Africa Cup of Nations","África","","Women's Africa Cup of Nations",1],["caf.championship","African Nations Championship","África","","African Nations Championship",0],["can.w.nsl","Northern Super League","Canadá","","Northern Super League",1],["uefa.europa_qual","Liga Europa (qualificação)","Europa","","UEFA Europa League Qualifying",0],["uefa.europa.conf_qual","Conference League (qualificação)","Europa","","UEFA Conference League Qualifying",0],["uefa.w.europa","UEFA Women's Europa Cup","Europa","","UEFA Women's Europa Cup",1],["fifa.intercontinental_cup","Copa Intercontinental","Mundo","","FIFA Intercontinental Cup",0],["afc.champions_qual","AFC Champions League Elite Qualifying","Ásia","","AFC Champions League Elite Qualifying",0],["afc.cup_qual","AFC Champions League Two Qualifying","Ásia","","AFC Champions League Two Qualifying",0],["club.friendly","Amistosos de clubes","Mundo","","Club Friendly",0],["nonfifa","Non-FIFA Friendly","Mundo","","Non-FIFA Friendly",0],["rus.1","Premier League Russa","Rússia","106","Russian Premier League",0],["rus.1.promotion.relegation","Premier League Relegation/Promotion Playoffs","Rússia","","Russian Premier League Relegation/Promotion Playoffs",0],["bel.1","Pro League","Bélgica","6","Belgian Pro League",0],["bel.promotion.relegation","Pro League Promotion/Relegation Playoffs","Bélgica","","Belgian Pro League Promotion/Relegation Playoffs",0],["esp.2","LaLiga 2","Espanha","107","Spanish LALIGA 2",0],["ger.2","2. Bundesliga","Alemanha","97","German 2. Bundesliga",0],["ita.2","Serie B","Itália","99","Italian Serie B",0],["fra.1.promotion.relegation","Ligue 1 Promotion/Relegation Playoffs","França","","French Ligue 1 Promotion/Relegation Playoffs",0],["fra.2","Ligue 2","França","96","French Ligue 2",0],["por.1.promotion.relegation","Primeira Liga Promotion/Relegation Playoffs","Portugal","","Portuguese Primeira Liga Promotion/Relegation Playoffs",0],["aut.1","Bundesliga Austríaca","Áustria","5","Austrian Bundesliga",0],["gre.1","Super League Grécia","Grécia","98","Greek Super League",0],["chn.1","Super League China","China","2350","Chinese Super League",0],["global.club_challenge","CONMEBOL-UEFA Club Challenge","Mundo","","CONMEBOL-UEFA Club Challenge",0],["ned.supercup","Johan Cruyff Shield","Holanda","","Dutch Johan Cruyff Shield",0],["global.pinatar_cup","Pinatar Cup","Mundo","","Pinatar Cup",0],["friendly.emirates_cup","Emirates Cup","Mundo","","Emirates Cup",0],["esp.joan_gamper","Trofeo Joan Gamper","Espanha","","Trofeo Joan Gamper",0],["jpn.world_challenge","J.League World Challenge","Japão","","Japanese J.League World Challenge",0],["global.arnold.clark_cup","Arnold Clark Cup","Mundo","","Arnold Clark Cup",0],["fifa.conmebol.olympicsq","CONMEBOL Pre-Olympic Tournament","Mundo","19727","CONMEBOL Pre-Olympic Tournament",0],["fifa.concacaf.olympicsq","Men's Olympic Qualifying Playoff","Mundo","","Men's Olympic Qualifying Playoff",0],["fifa.w.concacaf.olympicsq","Concacaf Women's Olympic Qualifying","Mundo","","Concacaf Women's Olympic Qualifying",1],["fifa.world.u17","FIFA Under-17 World Cup","Mundo","2288","FIFA Under-17 World Cup",0],["fifa.wworld.u17","FIFA Under-17 Women's World Cup","Mundo","","FIFA Under-17 Women's World Cup",1],["uefa.euro_u21_qual","UEFA European Under-21 Championship Qualifying","Europa","","UEFA European Under-21 Championship Qualifying",0],["uefa.euro.u19","UEFA European Under-19 Championship","Europa","2297","UEFA European Under-19 Championship",0],["fifa.friendly_u21","Under-21 International Friendly","Mundo","","Under-21 International Friendly",0],["ger.2.promotion.relegation","Bundesliga 2. Promotion/Relegation Playoffs","Alemanha","","German Bundesliga 2. Promotion/Relegation Playoffs",0],["eng.trophy","EFL Trophy","Inglaterra","42","English EFL Trophy",0],["eng.3","League One","Inglaterra","25","English League One",0],["eng.4","League Two","Inglaterra","26","English League Two",0],["eng.5","National League","Inglaterra","","English National League",0],["eng.fa_qual","FA Cup Qualifying","Inglaterra","","English FA Cup Qualifying",0],["sco.1.promotion.relegation","Premiership Promotion/Relegation Playoffs","Escócia","","Scottish Premiership Promotion/Relegation Playoffs",0],["sco.2","Championship","Escócia","","Scottish Championship",0],["sco.2.promotion.relegation","Championship Promotion/Relegation Playoffs","Escócia","","Scottish Championship Promotion/Relegation Playoffs",0],["sco.challenge","League Challenge Cup","Escócia","","Scottish League Challenge Cup",0],["sco.tennents_qual","Cup Qualifying","Escócia","","Scottish Cup Qualifying",0],["ned.playoff.relegation","Eredivisie Promotion/Relegation Playoffs","Holanda","","Dutch Eredivisie Promotion/Relegation Playoffs",0],["ned.2","Eerste Divisie","Holanda","105","Dutch Keuken Kampioen Divisie",0],["ned.3.promotion.relegation","Tweede Divisie Promotion/Relegation Playoffs","Holanda","","Dutch Tweede Divisie Promotion/Relegation Playoffs",0],["ned.w.knvb_cup","KNVB Beker Vrouwen","Holanda","","Dutch KNVB Beker Vrouwen",1],["ned.w.1","Vrouwen Eredivisie","Holanda","2453","Dutch Vrouwen Eredivisie",1],["swe.1","Allsvenskan","Suécia","16","Swedish Allsvenskan",0],["swe.1.promotion.relegation","Allsvenskan Promotion/Relegation Playoffs","Suécia","","Swedish Allsvenskan Promotion/Relegation Playoffs",0],["den.1","Superliga","Dinamarca","","Danish Superliga",0],["nor.1.promotion.relegation","Eliteserien Promotion/Relegation Playoffs","Noruega","","Norwegian Eliteserien Promotion/Relegation Playoffs",0],["nor.1","Eliteserien","Noruega","","Norwegian Eliteserien",0],["conmebol.sudamericana","Copa Sul-Americana","América do Sul","1208","CONMEBOL Sudamericana",0],["conmebol.recopa","Recopa Sul-Americana","América do Sul","2335","CONMEBOL Recopa",0],["arg.1","Liga Profesional","Argentina","1","Argentine Liga Profesional de Fútbol",0],["arg.copa","Copa Argentina","Argentina","2320","Copa Argentina",0],["arg.copa_de_la_superliga","Copa de la Superliga","Argentina","2407","Argentine Copa de la Superliga",0],["arg.trofeo_de_la_campeones","Trofeo de Campeones","Argentina","","Argentine Trofeo de Campeones",0],["arg.2","Primera Nacional","Argentina","2294","Argentine Nacional B",0],["arg.supercopa","Supercopa","Argentina","2343","Argentine Supercopa",0],["arg.supercopa.internacional","Supercopa Internacional","Argentina","","Argentine Supercopa Internacional",0],["arg.3","Primera B","Argentina","2308","Argentine Primera B",0],["bra.supercopa_do_brazil","Supercopa do Brasil","Brasil","","Brazilian Supercopa Rei",0],["bra.1","Brasileirão Série A","Brasil","85","Brazilian Serie A",0],["bra.2","Brasileirão Série B","Brasil","2299","Brazilian Serie B",0],["bra.copa_do_brazil","Copa do Brasil","Brasil","528","Copa do Brasil",0],["bra.camp.carioca","Campeonato Carioca","Brasil","2265","Brazilian Campeonato Carioca",0],["bra.camp.paulista","Campeonato Paulista","Brasil","2322","Brazilian Campeonato Paulista",0],["bra.camp.gaucho","Campeonato Gaúcho","Brasil","2272","Brazilian Campeonato Gaucho",0],["bra.camp.mineiro","Campeonato Mineiro","Brasil","2360","Brazilian Campeonato Mineiro",0],["chi.super_cup","Supercopa","Chile","","Chilean Supercopa",0],["chi.1","Primera División Chile","Chile","86","Chilean Primera División",0],["chi.1.promotion.relegation","Primera División Promotion/Relegation Playoffs","Chile","","Chilean Primera División Promotion/Relegation Playoffs",0],["chi.copa_chi","Copa Chile","Chile","2331","Copa Chile",0],["uru.1","Primera División Uruguai","Uruguai","1592","Liga AUF Uruguaya",0],["uru.2","Segunda División de Uruguay","Uruguai","","Segunda División de Uruguay",0],["col.superliga","Superliga","Colômbia","2405","Colombian Superliga",0],["col.1","Primera A","Colômbia","1543","Colombian Primera A",0],["col.copa","Copa Colombia","Colômbia","2332","Copa Colombia",0],["per.1","Liga 1 Peru","Peru","1813","Peruvian Liga 1",0],["par.1","Primera División Paraguai","Paraguai","1892","Paraguayan Primera División",0],["par.1.supercopa","Supercopa","Paraguai","","Paraguayan Supercopa",0],["ecu.1","LigaPro","Equador","1944","LigaPro Ecuador",0],["ven.1","Primera División Venezuela","Venezuela","1947","Venezuelan Primera División",0],["bol.ply.rel","Liga Profesional Promotion/Relegation Playoffs","Bolívia","","Bolivian Liga Profesional Promotion/Relegation Playoffs",0],["bol.copa","Copa Bolivia","Bolívia","","Copa Bolivia",0],["bol.1","División Profesional","Bolívia","1949","Bolivian Liga Profesional",0],["jpn.1","J1 League","Japão","2199","Japanese J.League",0],["mex.campeon","Campeón de Campeones","México","","Mexican Campeon de Campeones",0],["concacaf.central.american.cup","Concacaf Central American Cup","Concacaf","","Concacaf Central American Cup",0],["concacaf.champions_cup","CONCACAF Champions Cup","Concacaf","","CONCACAF Champions Cup",0],["concacaf.u23","CONCACAF U23 Tournament","Concacaf","","CONCACAF U23 Tournament",0],["hon.1","Liga Nacional","Honduras","2247","Honduran Liga Nacional",0],["crc.1","Primera División","Costa Rica","2245","Costa Rican Primera Division",0],["gua.1","Liga Nacional","Guatemala","2248","Guatemalan Liga Nacional",0],["slv.1","Primera División","El Salvador","2244","Salvadoran Primera Division",0],["fifa.intercontinental.cup","Intercontinental Cup (India)","Mundo","","Intercontinental Cup (India)",0],["afc.saff.championship","SAFF Championship","Ásia","","SAFF Championship",0],["chn.1.promotion.relegation","Super League Promotion/Relegation Playoffs","China","","Chinese Super League Promotion/Relegation Playoffs",0],["ind.1","Super League","Índia","2334","Indian Super League",0],["ind.2","Football League","Índia","","Indian Football League",0],["global.gulf_cup","Arabian Gulf Cup","Mundo","","Arabian Gulf Cup",0],["caf.cosafa","COSAFA Cup","África","","COSAFA Cup",0],["caf.champions","Liga dos Campeões da CAF","África","2391","CAF Champions League",0],["caf.confed","CAF Confederation Cup","África","","CAF Confederation Cup",0],["rsa.1","Premiership","África do Sul","","South African Premiership",0],["usa.ncaa.m.1","NCAA Men's Soccer","Estados Unidos","","NCAA Men's Soccer",0],["usa.ncaa.w.1","NCAA Women's Soccer","Estados Unidos","","NCAA Women's Soccer",1]];

  // Nomes das competições como aparecem no Sofascore (sem o nome do patrocinador)
  const SOFA_COMP = {
    "uefa.champions": "UEFA Champions League",
    "uefa.champions_qual": "UEFA Champions League, Qualification",
    "uefa.europa": "UEFA Europa League",
    "uefa.europa_qual": "UEFA Europa League, Qualification",
    "uefa.europa.conf": "UEFA Conference League",
    "uefa.europa.conf_qual": "UEFA Conference League, Qualification",
    "uefa.super_cup": "UEFA Super Cup",
    "uefa.nations": "UEFA Nations League",
    "uefa.euro": "EURO",
    "conmebol.libertadores": "CONMEBOL Libertadores",
    "conmebol.sudamericana": "CONMEBOL Sudamericana",
    "conmebol.recopa": "CONMEBOL Recopa",
    "conmebol.america": "Copa América",
    "fifa.world": "FIFA World Cup",
    "fifa.wwc": "FIFA Women's World Cup",
    "fifa.wwcq.ply": "FIFA Women's World Cup, Qualification",
    "fifa.cwc": "FIFA Club World Cup",
    "fifa.intercontinental_cup": "FIFA Intercontinental Cup",
    "fifa.world.u17": "U17 World Championship",
    "fifa.friendly": "International Friendly Games",
    "club.friendly": "Club Friendly Games",
    "eng.1": "Premier League",
    "eng.2": "Championship",
    "eng.3": "League One",
    "eng.4": "League Two",
    "eng.fa": "FA Cup",
    "eng.league_cup": "EFL Cup",
    "eng.charity": "Community Shield",
    "esp.1": "LaLiga",
    "esp.2": "LaLiga 2",
    "esp.copa_del_rey": "Copa del Rey",
    "esp.super_cup": "Supercopa de España",
    "ita.1": "Serie A",
    "ita.2": "Serie B",
    "ita.coppa_italia": "Coppa Italia",
    "ita.super_cup": "Supercoppa Italiana",
    "ger.1": "Bundesliga",
    "ger.2": "2. Bundesliga",
    "ger.dfb_pokal": "DFB Pokal",
    "ger.super_cup": "Franz Beckenbauer Supercup",
    "fra.1": "Ligue 1",
    "fra.2": "Ligue 2",
    "fra.coupe_de_france": "Coupe de France",
    "fra.super_cup": "Trophée des Champions",
    "ned.1": "Eredivisie",
    "por.1": "Liga Portugal",
    "por.taca.portugal": "Taça de Portugal",
    "ksa.1": "Saudi Pro League",
    "arg.1": "Liga Profesional de Fútbol",
    "col.1": "Primera A",
    "usa.1": "MLS",
    "mex.1": "Liga MX",
    "tur.1": "Trendyol Süper Lig",
    "bel.1": "Pro League",
    "sco.1": "Scottish Premiership",
    "jpn.1": "J1 League",
    "bra.1": "Brasileirão Série A",
    "bra.2": "Brasileirão Série B",
    "bra.copa_do_brazil": "Copa do Brasil",
    "bra.supercopa_do_brazil": "Supercopa do Brasil",
    "bra.camp.paulista": "Paulista Série A1",
    "bra.camp.gaucho": "Gaúcho",
    "bra.camp.carioca": "Carioca",
    "bra.camp.mineiro": "Mineiro, Módulo I",
    "bra.camp.paranaense": "Paranaense",
    "bra.camp.pernambucano": "Pernambucano",
    "bra.camp.baiano": "Baiano",
    "bra.camp.cearense": "Cearense",
    "bra.camp.goiano": "Goiano",
    "bra.camp.catarinense": "Catarinense",
    "bra.camp.paraense": "Paraense",
    "bra.saopaulo_youth_cup": "Copinha",
    "bra.3": "Brasileirão Série C",
    "bra.4": "Brasileirão Série D",
    "bra.copa_do_nordeste": "Copa do Nordeste",
    "gre.1": "Super League",
    "afc.champions": "AFC Champions League Elite"
  };
  ESPN_LEAGUES.forEach(l => SOFA_COMP[l[0]] && (l[1] = SOFA_COMP[l[0]]));

  const ESPN_SITE = "https://site.api.espn.com/apis/site/v2/sports/soccer/",
    ESPN_CORE = "https://sports.core.api.espn.com/v2/sports/soccer/leagues/";

  function normTeam(x) {
    return String(x || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/\b(fc|sc|cf|ac|afc|sk|fk|cd|sl|sv|bk|if|nk|kv|cp|as|ec|se|cr|ca)\b/g, "")
      .replace(/[^a-z0-9]/g, "");
  }

  function espnLogo(href) {
    const m = String(href || "").match(/\/i\/teamlogos\/soccer\/500\/[^?]+/);
    return m ? "https://a.espncdn.com/combiner/i?img=" + m[0] + "&w=256&h=256" : href || "";
  }

  function leagueLogo(id) {
    return id ? "https://a.espncdn.com/combiner/i?img=/i/leaguelogos/soccer/500/" + id + ".png&w=256&h=256" : "";
  }

  async function espnPede(u) {
    const ctl = window.AbortController ? new AbortController() : null;
    const t = setTimeout(() => ctl && ctl.abort(), 12000);
    const r = await fetch(u, ctl ? { signal: ctl.signal } : {}).finally(() => clearTimeout(t));
    if (!r.ok) throw Object.assign(new Error("espn " + r.status), { status: r.status });
    return r.json();
  }
  let espnReservaAte = 0;
  const na365 = sl => LIGAS.some(l => l.slug === sl && l.id_365);
  async function banco365(sl, u) {
    const p = new URL(u),
      ano = p.searchParams.get("season"),
      dia = p.searchParams.get("dates") || "",
      um = k => guardadoUm(k, d => !!d).then(x => x.d);
    if (/\/summary$/.test(p.pathname)) return um("j:" + p.searchParams.get("event"));
    if (/\/standings$/.test(p.pathname)) return um("t:" + sl + ":" + ano);
    if (/\/momentum$/.test(p.pathname)) return { items: [] };
    if (/\/roster$/.test(p.pathname)) return { athletes: [] };
    if (!/\/scoreboard$/.test(p.pathname)) throw new Error("365");
    if (/^\d{6}$/.test(dia)) return um("m:" + sl + ":" + dia);
    const r = await withTimeout(supabase.from("jogos").select("*").eq("slug", sl).eq("data", dia.replace(/^(\d{4})(\d\d)(\d\d)$/, "$1-$2-$3")), 8000);
    if (r.error) throw r.error;
    return {
      events: r.data.map(j => {
        const st = /FULL_TIME|FINAL|POSTPONED|CANCEL|ABANDON/.test(j.status || "") ? "post" : /HALF|OVERTIME|SHOOTOUT|SUSPEND/.test(j.status || "") ? "in" : "pre",
          lado = (q, id, n, g, pen) => ({ homeAway: q, score: g || "0", shootoutScore: pen || undefined, team: { id, displayName: n } });
        return { id: j.id, date: j.inicio, status: { type: { name: j.status, state: st } }, competitions: [{ competitors: [lado("home", j.mandante_id, j.mandante, j.gols_m, j.pen_m), lado("away", j.visitante_id, j.visitante, j.gols_v, j.pen_v)], details: [] }] };
      })
    };
  }
  async function espnJson(u) {
    u = u.replace(/^http:/, "https:");
    const sl = (/\/soccer\/(?:leagues\/)?([^/?]+)/.exec(u) || [])[1];
    if (sl && na365(sl)) return banco365(sl, u);
    const w = u.replace("//site.api.", "//site.web.api."),
      usa = Date.now() < espnReservaAte,
      recusou = e => e.name !== "AbortError" && navigator.onLine !== false && (!e.status || e.status === 403 || e.status >= 500);
    if (w === u) return espnPede(u);
    try {
      return await espnPede(usa ? w : u);
    } catch (e) {
      if (!recusou(e)) throw e;
      const j = await espnPede(usa ? u : w);
      espnReservaAte = usa ? 0 : Date.now() + 600000;
      return j;
    }
  }

  async function espnTeams(slug) {
    if (na365(slug)) {
      const r = await withTimeout(supabase.from("jogos").select("mandante_id,visitante_id").eq("slug", slug).range(0, 999), 12000);
      if (r.error) throw r.error;
      return [...new Set(r.data.flatMap(j => [j.mandante_id, j.visitante_id]))].map(i => ({ m: timeSofa(i), i })).filter(x => x.m).map(x => ({ name: x.m.nome, eid: String(x.i), logo: x.m.logo || "" })).sort((a, b) => a.name.localeCompare(b.name, "pt"));
    }
    const L = await espnJson(ESPN_CORE + slug);
    const y = L.season && L.season.year;
    const list = await espnJson(ESPN_CORE + slug + "/seasons/" + y + "/teams?limit=300");
    const items = (list.items || []).map(i => i.$ref);
    const out = [];
    for (let i = 0; i < items.length; i += 20) {
      const part = await Promise.all(items.slice(i, i + 20).map(u => espnJson(u).catch(() => null)));
      part.forEach(t => {
        if (t && t.displayName && !isTbd(t.displayName)) {
          const m = timeSofa(t.id);
          const nm = (m && m.nome) || t.displayName;
          out.push({ name: nomeCat(nm, slug), eid: String(t.id), logo: espnLogo(t.logos && t.logos[0] && t.logos[0].href) || (m && m.logo) || "" });
        }
      });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name, "pt"));
  }

  const DEFAULT_COMPS = ["eng.1", "eng.2", "esp.1", "esp.2", "ita.1", "ita.2", "ger.1", "ger.2", "fra.1", "fra.2", "bra.1", "bra.2", "conmebol.libertadores", "conmebol.sudamericana", "uefa.champions", "uefa.europa", "uefa.europa.conf"];
  let syncing = false;

  async function syncComps() {
    if (syncing || !state || !navigator.onLine) return;
    const week = 7 * 864e5;
    const defs = coveredSlugs();
    const missing = defs.filter(sl => !(state.comps || []).some(c => c.slug === sl) && !(state.compsRemoved || []).includes(sl));
    const stale = !state.compSync || Date.now() - state.compSync > week || state.compEidV !== 1;
    if (!missing.length && !stale) return;
    syncing = true;
    let changed = false;
    try {
      const slugs = stale ? [...new Set([...missing, ...(state.comps || []).filter(c => c.slug).map(c => c.slug)])] : missing;
      for (const sl of slugs) {
        const L = ESPN_LEAGUES.find(l => l[0] === sl) || ligaRow(sl);
        let list = [];
        try {
          list = await espnTeams(sl);
        } catch (e) {
          continue;
        }
        if (!list.length) continue;
        const names = [],
          eids = [];
        list.forEach(t => {
          const ex = findTeam(t);
          if (ex) {
            if (!ex.eid) ex.eid = t.eid;
            if (t.logo && (!ex.logo || ex.eid === t.eid)) ex.logo = t.logo;
            names.push(ex.name);
          } else {
            state.teams.push({ name: t.name, logo: t.logo, eid: t.eid });
            names.push(t.name);
          }
          eids.push(t.eid || "");
        });
        let c = (state.comps || []).find(x => x.slug === sl);
        if (!c && L) {
          const lg = (LIGAS.find(x => x.slug === sl) || {}).logo || L[3];
          c = { name: L[1], country: L[2], slug: sl, logo: /^https?:/.test(lg || "") ? lg : leagueLogo(lg), teams: [] };
          state.comps.push(c);
        }
        if (c) {
          c.teams = names;
          c.eids = eids;
        }
        changed = true;
      }
      if (stale) {
        state.compSync = Date.now();
        state.compEidV = 1;
      }
      if (changed) applyOverrides(state);
    } finally {
      syncing = false;
    }
    if (changed) {
      persist();
      if (currentTab === "config") renderConfig();
    }
  }

  function findTeam(t) {
    const ts = state.teams || [];
    return (t.eid && ts.find(x => x.eid === t.eid)) || ts.find(x => normTeam(x.name) === normTeam(t.name) && (!t.eid || !x.eid)) || null;
  }

  async function findGame(d) {
    const c = compOf(d.champ),
      h = teamOf(d.home),
      a = teamOf(d.away);
    if (!c || !c.slug) return null;
    const same = (tm, team, name) => (team && team.eid && String(tm.id) === team.eid) || normTeam(tm.displayName) === normTeam(name) || (normTeam(name).length > 3 && (normTeam(tm.displayName).includes(normTeam(name)) || normTeam(name).includes(normTeam(tm.displayName))));
    const base = todayIso();
    const days = [];
    if (d.date) days.push(d.date, addDays(d.date, 1), addDays(d.date, -1));
    for (let i = -1; i < 30; i++) days.push(addDays(base, i));
    const uniq = [...new Set(days)].map(x => x.replace(/-/g, ""));
    const get = async x => {
      for (let t = 0; t < 2; t++) {
        try {
          return await espnJson(ESPN_SITE + c.slug + "/scoreboard?dates=" + x);
        } catch (e) {
          await new Promise(r => setTimeout(r, 400));
        }
      }
      return null;
    };
    for (let i = 0; i < uniq.length; i += 4) {
      const res = await Promise.all(uniq.slice(i, i + 4).map(get));
      for (const r of res) {
        for (const e of (r && r.events) || []) {
          const cs = (e.competitions && e.competitions[0] && e.competitions[0].competitors) || [];
          const ho = cs.find(x => x.homeAway === "home"),
            aw = cs.find(x => x.homeAway === "away");
          if (ho && aw && same(ho.team, h, d.home) && same(aw.team, a, d.away)) {
            const dt = new Date(e.date);
            return { date: isoDate(dt.getFullYear(), dt.getMonth(), dt.getDate()), t: pad2(dt.getHours()) + ":" + pad2(dt.getMinutes()), path: "ok" };
          }
        }
      }
    }
    return null;
  }


  function evHead(o) {
    const x = o.date ? new Date(o.date + "T12:00") : null;
    const when = x ? WDAY[x.getDay()] + " | " + fmtDay(o.date) + (o.kick && (o.timeK || String(o.time || "") !== String(o.kick)) ? " - " + o.kick : "") : "";
    const sc = String(o.placar || "").split(/\s*x\s*/);
    const ps = o.pen ? String(o.pen).split(/\s*x\s*/) : null;
    // Gols, com os pênaltis da disputa entre parênteses, e os cartões vermelhos de cada time
    const gol = (g, k) => (g !== undefined && g !== "" ? `<span class="ang num${o.gl && o.gl[k === "home" ? "h" : "a"] ? " gol" : ""}">${ps ? `<small class="pen">(${escapeHtml(ps[k === "home" ? 0 : 1] || "")})</small>` : ""}${escapeHtml(g)}</span>` : "");
    const rc = k => redsHtml(k === "home" ? o.rh : o.ra);
    const P = !!o.pick;
    const tg = P ? "button" : "div";
    const tid = k => (k === "home" ? o.hid : o.aid);
    const team = (n, ph, g, k) =>
      !P && o.links && n && tid(k)
        ? `<button class="anm lk" type="button" data-tid="${escapeHtml(tid(k))}" data-tn="${escapeHtml(n)}" aria-label="Ver jogos de ${escapeHtml(n)}">${crest(n, 44, false, tid(k))}<b class="grow">${escapeHtml(n)}${rc(k)}</b>${gol(g, k)}</button>`
        : `<${tg} class="anm${n ? "" : " ph"}${P ? " pk" : ""}"${P ? ` type="button" data-k="${k}"` : ""}>${n ? crest(n, 44, false, tid(k)) : `<span class="crest" style="--s:${CREST_L}px"><b></b></span>`}<b class="grow">${escapeHtml(n || ph)}${n ? rc(k) : ""}</b>${gol(g, k)}${P ? `<span class="chev">${icon("down", 16)}</span>` : ""}</${tg}>`;
    const c = compLook(o.champ, o.slug);
    return `<div class="anh${o.home && o.away ? "" : " ph"}"${o.bar || kst(o.tag)}>
 <div class="ant"><span>${escapeHtml(when)}</span>${o.timeK ? `<button class="antb num" type="button" data-k="${o.timeK}">${o.time ? escapeHtml(o.time) : "--:--"}</button>` : (o.time ? `<b class="num">${o.gl && (o.gl.h || o.gl.a) ? `<i class="golt">GOL</i>` : ""}${minTxt(o.time)}</b>` : "")}</div>
 ${P ? `<button class="anc pk${o.champ ? "" : " ph"}" type="button" data-k="champ">${compLogo(c, 20)}<span class="grow">${escapeHtml(o.champ || "Escolher campeonato")}</span><span class="chev">${icon("down", 16)}</span></button>` : o.champ ? (o.links && o.slug ? `<button class="anc lk" type="button" data-cmp="${escapeHtml(o.slug)}" aria-label="Ver jogos de ${escapeHtml(o.champ)}">${compLogo(c, 30, true)}<span>${escapeHtml(o.champ)}</span></button>` : `<div class="anc">${compLogo(c, 30, true)}<span>${escapeHtml(o.champ)}</span></div>`) : ""}${!P && o.champ && o.fase ? `<div class="anfs">${escapeHtml(o.fase)}</div>` : ""}
 <div class="anl">${team(o.home, "Escolher mandante", o.placar ? sc[0] : undefined, "home")}${team(o.away, "Escolher visitante", o.placar ? sc[1] : undefined, "away")}</div>
 ${o.foot ? `<div class="ans">${o.foot}</div>` : ""}${o.extra || ""}</div>`;
  }

  function anHeader(d, r, lv) {
    const ok = d.home && d.away;
    return evHead({
      ...linkInfo(d),
      date: ok ? d.date : "",
      kick: horaRow(d),
      time: lv && lv.time ? lv.time : horaRow(d),
      placar: lv ? lv.placar : "",
      pen: lv ? lv.pen : "",
      rh: lv ? lv.rh : 0,
      ra: lv ? lv.ra : 0,
      home: d.home,
      away: d.away,
      champ: d.champ,
      tag: tagOf(d),
      extra: seguro(() => legsHtml(jogoOfRow(d)))
    });
  }

  function anFoot(d, r) {
    if (!d.home || !d.away) return "";
    const exact = /#id:\d+/.test(d.sofa || "");
    return sofaA({ home: d.home, away: d.away, date: d.date, sofa: d.sofa, jogo: d.jogo }, "sfl", `${exact ? `<span class="ok">${icon("check", 15)}</span>` : ""}Sofascore${EXT}`) + (apostOn() ? `<button class="sendb${r && r.linkedBetId ? " on" : ""}" type="button" data-sendan>${r && r.linkedBetId ? "Abrir entrada" : "Ir para entradas"}${icon("right", 16)}</button>` : "");
  }

  // Análise e entrada: cabeçalho, campos e ações num bloco só, ocupando a tela
  function peAoLado(el) {
    const pe = el.querySelector(".foot"),
      poe = () => {
        if (!el.isConnected) return deskMQ.removeEventListener("change", poe);
        el.querySelector(deskMQ.matches ? ".blk" : ".fbox").append(pe);
      };
    deskMQ.addEventListener("change", poe);
    poe();
  }

  function inBlock(el) {
    el.classList.add("inb");
    const h = el.querySelector("#an-h"),
      g = el.querySelector("#f-grid");
    const b = document.createElement("div");
    b.className = "blk";
    h.before(b);
    b.append(h, g);
    g.insertAdjacentHTML("afterend", `<div class="anh anfx"><div class="ans anf" id="an-f"></div></div>`);
  }

  function pickEvent(k, d, done, miss) {
    const comps = state.comps || [];
    if (k === "champ") {
      if (comps.length)
        return pickList(
          "Campeonato",
          comps.map(c => c.name),
          d.champ,
          v => {
            if (v !== d.champ) {
              d.champ = v;
              const c = compOf(v);
              if (c && d.home && !c.teams.includes(d.home)) d.home = "";
              if (c && d.away && !c.teams.includes(d.away)) d.away = "";
            }
            done("champ");
          },
          { search: true, icon: n => compLogo(compLook(n), 24) }
        );
      return pickList(
        "Campeonato",
        state.championships,
        d.champ,
        v => {
          d.champ = v;
          done("champ");
        },
        { search: true, kind: "campeonato" }
      );
    }
    const c = compOf(d.champ);
    const other = k === "home" ? d.away : d.home;
    if (c)
      return pickList(
        k === "home" ? "Mandante" : "Visitante",
        c.teams.filter(n => n !== other && !isTbd(n)),
        d[k],
        v => {
          d[k] = v;
          done(k);
        },
        { search: true, icon: n => crest(n, 24) }
      );
    if (comps.length && !d.champ) return miss && miss();
    const names = [...new Set([...(state.teams || []).map(t => t.name), ...(state.clubs || [])])].filter(n => n !== other && !isTbd(n));
    pickList(
      k === "home" ? "Mandante" : "Visitante",
      names,
      d[k],
      v => {
        d[k] = v;
        done(k);
      },
      { search: true, kind: "clube", icon: n => crest(n, 24) }
    );
  }

  function openAn(r, j, ja) {
    const jg = r ? jogoOfRow(r) : j;
    if (jg && JOGOS.some(x => x.id === jg.id)) return ja ? openJogo(jg.id) : openGame(jg.id);
    const edit = !!r;
    if (!r && !j) return;
    const d = r ? { ...r } : { ...jogoBase(j), sup: "", tags: [], sofa: "" };
    d.tags = tagIds(d).slice();
    delete d.tag;
    const el = openFull(formShell(edit ? "" : "Nova análise", edit ? "Salvar" : "Adicionar análise", edit, "Excluir análise"));
    el.querySelector(".ftop").insertAdjacentHTML("afterend", `<div id="an-h"></div>`);
    inBlock(el);
    el.classList.add("two", "anx");
    // Estádio logo abaixo das tags (tags ficam entre os times e o estádio)
    el.querySelector("#f-grid").insertAdjacentHTML("afterend", `<div id="an-v"></div>`);
    let LV = null,
      GL = null;
    const grid = () => {
      const g = el.querySelector("#f-grid");
      g.innerHTML =
        `<div class="jtg fw"><span class="fk">Tags</span><div class="jtgl pxtl">${(state.tags || []).length ? state.tags.map(t => tagBt(d, t, "data-tga")).join("") : `<span class="mut">Nenhuma tag. Crie em Ajustes.</span>`}</div></div>`;
      fixGrid(g);
      const hd = el.querySelector("#an-h");
      MV.run(hd, { n: ".ang", nms: 450, up: true }, () => remenda(hd, anHeader(d, r, LV), GL));
      hd.classList.toggle("jdlive", !!(LV && LV.live));
      remenda(el.querySelector("#an-v"), seguro(() => venueHtml(VN, jv)) + (jv ? seguro(() => tvHtml(jv.id)) : ""));
      el.querySelector("#an-f").innerHTML = anFoot(d, r);
    };
    let VN = null;
    const jv = jogoOfRow(d) || j;
    if (jv) VN = venueDb(jv) || VENUES[jv.id] || null;
    grid();
    if (jv && !VN)
      venueOf(jv).then(v => {
        VN = v;
        if (v && el.isConnected) grid();
      });
    liveInto(el, d, (lv, gl) => {
      LV = lv;
      GL = gl;
      grid();
    });
    if (!/#id:\d+/.test(d.sofa || "") && d.home && d.away) {
      const key = d.home + "|" + d.away;
      const jj = jogoOfRow(d);
      resolveSofa(d.home, d.away, d.date, jj && jj.mandante_id, jj && jj.visitante_id).then(u => {
        if (!u || key !== d.home + "|" + d.away) return;
        d.sofa = u;
        if (r && !r.sofa) {
          r.sofa = u;
          persist();
        }
        if (el.isConnected) grid();
      });
    }
    el.addEventListener("click", e => {
      if (e.target.closest("[data-sendan]")) {
        delete d.looking;
        delete d.found;
        delete d.horaManual;
        let a = r || (d.jogo ? starredOf(d.jogo) : null);
        if (a) Object.assign(a, d);
        else {
          a = { id: uid(), ...d, checked: false, linkedBetId: null };
          state.analyses.unshift(a);
          sortByDateDescInPlace(state.analyses, true);
        }
        persist();
        goEntrada(a, el);
        return;
      }
      const x = e.target.closest("[data-tga]");
      if (!x) return;
      const id = x.dataset.tga;
      d.tags = comTag(d, id);
      grid();
    });
    el.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) closeFull(el);
    });
    el.querySelector("#f-save").onclick = () => {
      delete d.looking;
      delete d.found;
      delete d.horaManual;
      const ex = !edit && d.jogo ? starredOf(d.jogo) : null;
      if (edit || ex) {
        snapshotForUndo();
        Object.assign(r || ex, d);
      } else state.analyses.unshift({ id: uid(), ...d, checked: false, linkedBetId: null });
      sortByDateDescInPlace(state.analyses, true);
      persist();
      agDay = d.date;
      saveDone(el, () => renderTabs());
    };
    if (edit)
      el.querySelector("#f-del").onclick = () => {
        snapshotForUndo();
        agSkip(r.jogo);
        state.analyses = state.analyses.filter(x => x.id !== r.id);
        persist();
        closeFull(el);
        renderTabs();
        notifyUndoable("Análise excluída");
      };
  }

  function openTags() {
    const sh = openSheet("Tags", `<div class="tgl"></div>`);
    const draw = () => {
      const used = id => state.analyses.filter(r => tagIds(r).includes(id)).length;
      const h = (state.tags || []).length
        ? `<div class="tgcards">${state.tags.map(t => `<button class="tgc" type="button" data-id="${t.id}"${kst(t)}><span class="tgbig">${TAG_SVG(40)}</span><b>${escapeHtml(t.name)}</b><small>${used(t.id)} ${used(t.id) === 1 ? "jogo" : "jogos"}</small></button>`).join("")}<button class="tgc add" type="button" data-new><span class="tgbig">${icon("plus", 28)}</span><b>Nova tag</b><small>&nbsp;</small></button></div>`
        : `<div class="tgcards"><button class="tgc add" type="button" data-new><span class="tgbig">${icon("plus", 28)}</span><b>Nova tag</b><small>&nbsp;</small></button></div>`;
      MV.run(sh, { k: ".tgc", id: x => x.dataset.id || "new", enter: "scale(.7)", leave: "scale(.7)" }, () => (sh.querySelector(".tgl").innerHTML = h));
    };
    draw();
    sh.addEventListener("click", e => {
      if (e.target.closest("[data-new]")) return editTag(null, draw);
      const b = e.target.closest(".tgl [data-id]");
      if (b) editTag(state.tags.find(t => t.id === b.dataset.id), draw);
    });
  }

  function editTag(t, after) {
    const isNew = !t;
    const d = t ? { ...t } : { id: uid(), name: "", color: TAG_COLORS[0][1] };
    const sh = openSheet(
      isNew ? "Nova tag" : "Editar tag",
      `<div class="tge"><div class="tgstage" id="tg-p"></div><label class="tgn"><span class="fk">Nome</span><input id="tg-n" maxlength="28" autocomplete="off" value="${escapeHtml(d.name)}" placeholder="Exemplo: valor no empate"></label><p class="fk tgck">Cor</p><div class="sw">${TAG_COLORS.map(c => `<button type="button" data-c="${c[1]}" class="${c[1] === d.color ? "on" : ""}" style="--k:${c[1]}" aria-label="${c[0]}"></button>`).join("")}<label class="swc" aria-label="Outra cor" style="--k:${d.color}">${icon("plus", 18)}<input type="color" id="tg-cc" value="${d.color}"></label></div></div><div class="shf"><button class="btn p" type="button" id="tg-s">${isNew ? "Criar tag" : "Salvar"}</button>${isNew ? "" : `<button class="btn r" type="button" id="tg-d">${icon("trash", 18)}Excluir tag</button>`}</div>`
    );
    const inp = sh.querySelector("#tg-n");
    const usos = isNew ? 0 : state.analyses.filter(r => tagIds(r).includes(t.id)).length;
    const uso = isNew ? "" : `<small>${usos ? (usos === 1 ? "Em 1 jogo" : `Em ${usos} jogos`) : "Ainda não está em nenhum jogo"}</small>`;
    const prev = () => {
      const st = sh.querySelector("#tg-p");
      st.style.setProperty("--k", d.color);
      if (st.firstElementChild) return void (st.querySelector("b").textContent = d.name || "Nome da tag");
      st.innerHTML = `<span class="tgbig">${TAG_SVG(84)}</span><b>${escapeHtml(d.name || "Nome da tag")}</b>${uso}`;
    };
    sh.querySelector("#tg-cc").oninput = e => {
      d.color = e.target.value;
      sh.querySelectorAll(".sw button").forEach(x => x.classList.remove("on"));
      e.target.parentNode.style.setProperty("--k", d.color);
      e.target.parentNode.classList.add("on");
      prev();
    };
    prev();
    inp.oninput = () => {
      d.name = inp.value;
      prev();
    };
    if (isDesk()) setTimeout(() => inp.focus(), 60);
    sh.querySelector(".sw").addEventListener("click", e => {
      const b = e.target.closest("[data-c]");
      if (!b) return;
      d.color = b.dataset.c;
      MV.slide(
        sh.querySelector(".sw"),
        ".on",
        () => {
          sh.querySelectorAll(".sw button").forEach(x => x.classList.toggle("on", x === b));
          sh.querySelector(".swc").classList.remove("on");
        },
        250,
        true
      );
      prev();
    });
    sh.querySelector("#tg-s").onclick = () => {
      d.name = d.name.trim();
      if (!d.name) return shakeBtn(sh.querySelector("#tg-s"));
      if (state.tags.some(x => x.id !== d.id && x.name.toLowerCase() === d.name.toLowerCase())) return showToast("Já existe uma tag com esse nome");
      if (isNew) state.tags.push(d);
      else Object.assign(t, d);
      persist();
      saveSheet(sh, sh.querySelector("#tg-s"), () => {
        after && after();
        renderTabs();
        showToast(isNew ? "Tag criada" : "Tag salva");
      });
    };
    if (!isNew)
      sh.querySelector("#tg-d").onclick = () => {
        const n = state.analyses.filter(r => tagIds(r).includes(t.id)).length;
        showConfirmModal({
          title: "Excluir tag?",
          message: n ? `Ela sai das ${n} análises que a usam. As análises continuam salvas.` : "Ela não está em nenhuma análise.",
          confirmLabel: "Excluir",
          onConfirm: () => {
            state.tags = state.tags.filter(x => x.id !== t.id);
            state.analyses.forEach(r => (r.tags = tagIds(r).filter(x => x !== t.id)));
            if (agTag === t.id) agTag = "";
            persist();
            closeSheet(sh);
            after && setTimeout(after, 220);
            renderTabs();
            showToast("Tag excluída");
          }
        });
      };
  }

  function metParts(m) {
    const x = String(m).match(/^(Mandante|Visitante)\s*\|\s*(.*)$/);
    return x ? { side: x[1], mk: x[2] } : { side: "", mk: String(m) };
  }

  function metHtml(m) {
    const p = metParts(m);
    return `${p.side ? `<span class="mside ${p.side === "Mandante" ? "h" : "a"}">${p.side}</span>` : `<span class="mside n">Jogo</span>`}<span class="grow">${escapeHtml(p.mk)}</span>`;
  }

  function isHT(m) {
    return /\(1º Tempo\)\s*$/i.test(String(m || ""));
  }

  function baseMk(mk) {
    return String(mk || "").replace(/\s*\(1º Tempo\)\s*$/i, "");
  }

  function marketList() {
    const out = [];
    methods().forEach(m => {
      const mk = metParts(m).mk;
      if (!out.includes(mk)) out.push(mk);
    });
    return out;
  }

  function openMethods() {
    const sh = openSheet("Mercados", `<div class="ls mtl"></div><div class="shf"><button class="btn o" type="button" data-new>${icon("plus", 18)}Novo mercado</button></div>`);
    const draw = () => {
      const l = marketList(),
        ft = l.filter(x => !isHT(x)),
        ht = l.filter(x => isHT(x));
      const row = mk => `<button class="si" type="button" data-m="${escapeHtml(mk)}"><span class="grow">${escapeHtml(baseMk(mk))}</span>${icon("right", 18)}</button>`;
      const h = (ft.length ? `<div class="pkh">Jogo todo</div>${ft.map(row).join("")}` : "") + (ht.length ? `<div class="pkh">1º tempo</div>${ht.map(row).join("")}` : "") || `<div class="empty">Nenhum mercado.</div>`;
      MV.run(sh, { k: ".mtl .si, .mtl .pkh", id: x => x.dataset.m || x.textContent }, () => (sh.querySelector(".mtl").innerHTML = h));
    };
    draw();
    sh.addEventListener("click", e => {
      if (e.target.closest("[data-new]")) return editMethod(null, draw);
      const b = e.target.closest(".mtl [data-m]");
      if (b) editMethod(b.dataset.m, draw);
    });
  }

  function editMethod(old, after) {
    const isNew = old === null;
    let mk = old ? baseMk(old) : "",
      ht = old ? isHT(old) : false;
    const sh = openSheet(
      isNew ? "Novo mercado" : "Editar mercado",
      `<div class="tge"><label class="tgn"><span class="fk">Mercado</span><input id="mt-n" maxlength="40" autocomplete="off" value="${escapeHtml(mk)}" placeholder="Exemplo: AH -0.5"></label><p class="fk" style="margin:18px 0 10px">Período</p><div class="seg3 seg2 mseg" role="tablist"><span class="k3"></span><button type="button" data-p="0">Jogo todo</button><button type="button" data-p="1">1º tempo</button></div></div><div class="shf"><button class="btn p" type="button" id="mt-s">${isNew ? "Criar mercado" : "Salvar"}</button>${isNew ? "" : `<button class="btn r" type="button" id="mt-d">${icon("trash", 18)}Excluir mercado</button>`}</div>`
    );
    const inp = sh.querySelector("#mt-n"),
      seg = sh.querySelector(".mseg");
    const paint = () => {
      seg.style.setProperty("--i", ht ? 1 : 0);
      seg.querySelector(".k3").style.setProperty("--i", ht ? 1 : 0);
      seg.querySelectorAll("button").forEach(b => b.classList.toggle("on", (b.dataset.p === "1") === ht));
    };
    paint();
    seg.onclick = e => {
      const b = e.target.closest("[data-p]");
      if (!b) return;
      ht = b.dataset.p === "1";
      paint();
    };
    inp.oninput = () => (mk = inp.value);
    if (isDesk()) setTimeout(() => inp.focus(), 60);
    const pair = x => ["Mandante | " + x, "Visitante | " + x];
    sh.querySelector("#mt-s").onclick = () => {
      const base = baseMk(mk.trim());
      if (!base) return shakeBtn(sh.querySelector("#mt-s"));
      const v = base + (ht ? " (1º Tempo)" : "");
      if (marketList().some(x => x !== old && x.toLowerCase() === v.toLowerCase())) return showToast("Esse mercado já existe");
      let list = methods().slice();
      if (isNew) list = list.concat(pair(v));
      else {
        list = list.map(m => {
          const p = metParts(m);
          if (p.mk !== old) return m;
          const nv = (p.side ? p.side + " | " : "") + v;
          state.bets.forEach(b => b.pick === m && (b.pick = nv));
          return nv;
        });
        pair(v).forEach(x => !list.includes(x) && list.push(x));
      }
      state.methods = list;
      state.methodsSet = true;
      persist();
      saveSheet(sh, sh.querySelector("#mt-s"), () => {
        after && after();
        renderTabs();
        showToast(isNew ? "Mercado criado" : "Mercado salvo");
      });
    };
    if (!isNew)
      sh.querySelector("#mt-d").onclick = () => {
        const n = state.bets.filter(b => b.pick && metParts(b.pick).mk === old).length;
        showConfirmModal({
          title: "Excluir mercado?",
          message: n ? `Ele continua nas ${n} entradas que já usam, mas some da lista de escolha.` : "Ele não está em nenhuma entrada.",
          confirmLabel: "Excluir",
          onConfirm: () => {
            state.methods = methods().filter(m => metParts(m).mk !== old);
            state.methodsSet = true;
            persist();
            closeSheet(sh);
            after && setTimeout(after, 220);
            renderTabs();
            showToast("Mercado excluído");
          }
        });
      };
  }

const SOFA_TEAMS = {"16":"river-plate/3211","15":"racing-club/3215","3":"argentinos-juniors/3216","17":"rosario-central/3217","9744":"independiente-rivadavia/36842","10060":"barracas-central/65668","5":"boca-juniors/3202","8":"estudiantes-de-la-plata/3206","12":"lanus/3218","18":"san-lorenzo/3201","83":"barcelona/2817","84":"mallorca/2826","85":"celta-vigo/2821","86":"real-madrid/2829","87":"racing-de-santander/2835","88":"espanyol/2814","89":"real-sociedad/2824","90":"deportivo-la-coruna/2832","92":"real-oviedo/2851","93":"athletic-club/2825","94":"valencia/2828","95":"real-valladolid/2831","96":"deportivo-alaves/2885","97":"osasuna/2820","98":"las-palmas/6577","99":"malaga/2830","101":"rayo-vallecano/2818","102":"villarreal/2819","103":"milan/2692","104":"roma/2702","105":"atalanta/2686","107":"bologna/2685","109":"fiorentina/2693","110":"inter/2697","111":"juventus/2687","112":"lazio/2699","113":"lecce/2689","114":"napoli/2714","115":"parma/2690","118":"udinese/2695","119":"hellas-verona/2701","120":"lr-vicenza/2722","121":"vfl-bochum-1848/2542","122":"1-fc-koln/2671","123":"energie-cottbus/2532","124":"borussia-dortmund/2673","125":"eintracht-frankfurt/2674","126":"sc-freiburg/2538","127":"hamburger-sv/2676","129":"hertha-bsc/2528","130":"1-fc-kaiserslautern/2675","131":"bayer-04-leverkusen/2681","132":"fc-bayern-munchen/2672","133":"fc-schalke-04/2530","134":"vfb-stuttgart/2677","137":"sv-werder-bremen/2534","138":"vfl-wolfsburg/2524","139":"ajax/2953","140":"az-alkmaar/2950","142":"feyenoord/2959","147":"nec-nijmegen/2962","148":"psv-eindhoven/2952","152":"fc-twente/2955","160":"paris-saint-germain/1644","165":"nantes/1647","166":"lille/1643","167":"olympique-lyonnais/1649","169":"stade-rennais/1658","170":"troyes/1652","171":"guingamp/1654","172":"auxerre/1646","174":"as-monaco/1653","175":"rc-lens/1648","176":"olympique-de-marseille/1641","177":"metz/1651","178":"saint-etienne/1678","179":"toulouse/1681","180":"rc-strasbourg/1659","239":"torino/2696","243":"sevilla/2833","244":"real-betis/2816","245":"tenerife/2822","256":"celtic/2352","262":"heart-of-midlothian/2353","268":"borussia-mgladbach/2527","269":"1-fc-nurnberg/2523","270":"fc-st-pauli/2526","272":"sochaux/1657","273":"lorient/1656","274":"montpellier/1642","306":"hull-city/96","314":"lincoln-city/92","318":"swansea-city/74","331":"brighton-and-hove-albion/30","333":"bristol-city/58","334":"queens-park-rangers/1","336":"stoke-city/29","337":"brentford/50","347":"cardiff-city/61","349":"bournemouth/60","352":"wrexham/64","357":"leeds-united/34","358":"bolton-wanderers/5","359":"arsenal/42","360":"manchester-united/35","361":"newcastle-united/39","362":"aston-villa/40","363":"chelsea/38","364":"liverpool/44","365":"blackburn-rovers/46","366":"sunderland/41","367":"tottenham-hotspur/33","368":"everton/48","369":"middlesbrough/36","370":"fulham/43","371":"west-ham-united/37","372":"charlton-athletic/47","373":"ipswich-town/32","374":"derby-county/27","376":"southampton/45","379":"burnley/6","380":"wolverhampton/3","381":"norwich-city/263","382":"manchester-city/17","383":"west-bromwich-albion/8","384":"crystal-palace/7","385":"portsmouth/2","388":"coventry-city/11","391":"millwall/25","392":"birmingham-city/9","393":"nottingham-forest/14","394":"preston-north-end/21","395":"watford/24","398":"sheffield-united/15","432":"galatasaray/3061","433":"sparta-praha/2218","435":"olympiacos-fc/3245","436":"fenerbahce/3052","437":"fc-porto/3002","441":"anderlecht/2900","443":"panathinaikos/3248","489":"hnk-hajduk-split/2036","490":"levski-sofia/3273","493":"shakhtar-donetsk/3313","494":"slavia-praha/2216","510":"viking-fk/1164","521":"sk-slovan-bratislava/2404","570":"club-brugge-kv/2888","572":"fc-midtjylland/1289","597":"gnk-dinamo-zagreb/2032","598":"1-fc-union-berlin/2547","617":"omonia-nicosia/3395","620":"sk-brann/1159","622":"ferencvaros-tc/1925","819":"flamengo/5981","874":"corinthians/1957","885":"universidad-catolica/3151","887":"aek-athens/3250","936":"sint-truidense-vv/2895","987":"lillestrom-sk/664","997":"trabzonspor/3051","1007":"defensor-sporting/3229","1010":"ofi-crete/3241","1068":"atletico-madrid/2836","1538":"levante-ud/2849","1895":"besiktas/3050","1929":"benfica/3006","1936":"internacional/1966","2022":"cruzeiro/1954","2026":"sao-paulo/1981","2029":"palmeiras/1963","2250":"sporting/3001","2290":"fk-crvena-zvezda/5149","2428":"hannover-96/2541","2502":"nice/1661","2506":"arminia-bielefeld/2540","2528":"kairat-almaty/5172","2572":"como/2704","2573":"modena/2706","2574":"empoli/2705","2670":"libertad/5996","2671":"cerro-porteno/5991","2673":"club-sporting-cristal/2302","2674":"santos/1968","2675":"olimpia/5997","2681":"bolivar/7059","2683":"penarol/3227","2684":"club-nacional-de-football/3230","2685":"universitario/2305","2686":"barcelona-sc/5250","2690":"independiente-medellin/6115","2697":"le-mans/1672","2734":"sampdoria/2711","2737":"albacete-balompie/2848","2790":"red-bull-salzburg/2046","2922":"getafe/2859","2923":"palermo/2715","2925":"cagliari/2719","2950":"1-fsv-mainz-05/2556","2980":"bodoglimt/656","2990":"lech-poznan/3121","2994":"sporting-braga/2999","3024":"fc-thun/2454","3067":"eintracht-braunschweig/2557","3070":"spvgg-greuther-furth/2551","3170":"dijon/1686","3171":"clermont-foot/1680","3236":"le-havre/1662","3243":"stade-de-reims/1682","3257":"catanzaro/2796","3263":"genoa/2713","3266":"stade-lavallois/1673","3267":"nancy/1675","3307":"sc-paderborn-07/2561","3337":"cesena/2742","3345":"arezzo/2731","3346":"ascoli/2707","3362":"nk-celje/2413","3372":"cienciano/2301","3395":"goias/1960","3445":"fluminense/1961","3454":"vasco-da-gama/1974","3456":"coritiba/1982","3457":"vitoria/1962","3458":"athletico/1967","3459":"ponte-preta/1969","3611":"kaa-gent/2903","3746":"sk-sturm-graz/2051","3747":"granada/33779","3751":"elche/2846","3752":"eibar/2839","3788":"sporting-gijon/2852","3812":"darmstadt-98/2576","3841":"fc-augsburg/2600","3842":"cadiz/4488","3952":"padova/2741","3956":"pisa/2737","3975":"juve-stabia/5324","3988":"carrarese/2745","3991":"mantova/2770","3997":"sassuolo/2793","4007":"monza/2729","4050":"cremonese/2761","4055":"avellino/2730","4057":"frosinone/2801","4059":"benevento/2759","4133":"cobresal/3167","4134":"huachipato/3164","4138":"audax-italiano/3162","4139":"universidad-de-chile/3161","4411":"lask/2058","4422":"palestino/3157","4438":"cd-castellon/5067","4471":"karlsruher-sc/2553","4811":"caracas-fc/6230","4812":"deportivo-cuenca/5251","4815":"junior-barranquilla/6105","4816":"ldu/5257","4818":"deportivo-tachira/6231","4936":"remo/2012","5264":"atletico-nacional/6106","5267":"alianza-atletico-de-sullana/2307","5404":"ad-ceuta/2869","5484":"millonarios/6117","5488":"independiente-santa-fe/6116","5489":"deportes-tolima/6111","5492":"liverpool-uy/6879","5584":"nacional-asuncion/33001","5807":"royale-union-saint-gilloise/4860","6037":"carabobo/6229","6041":"monagas/6233","6047":"blooming/6968","6079":"red-bull-bragantino/1999","6086":"botafogo/1958","6097":"cs-2-de-mayo/5992","6137":"atletico-bucaramanga/6103","6154":"america-mineiro/1973","6270":"juventude/1980","6272":"fortaleza/2020","6273":"gremio/5926","6418":"1-fc-heidenheim/5885","6832":"almeria/2858","6851":"paris-fc/6070","6994":"grenoble-foot-38/1671","6997":"stade-brestois/1715","7013":"vfl-osnabruck/2581","7017":"sg-dynamo-dresden/2595","7312":"melgar/2308","7320":"cd-eldense/47321","7466":"sportivo-trinidense/39722","7632":"atletico-mineiro/1977","7633":"nautico/2011","7635":"sport-recife/1959","7672":"fc-lugano/2443","7719":"rodez-af/6925","7732":"dunkerque/6918","7764":"platense/36837","7767":"tigre/7628","7853":"agf/1291","7868":"angers/1684","7869":"us-boulogne-cote-dopale/1711","7884":"holstein-kiel/2573","7911":"tsg-hoffenheim/2569","7922":"fk-jablonec/2205","8089":"cs-universitatea-craiova/116223","8109":"america-de-cali/6102","8169":"kups/2244","8186":"coquimbo-unido/3165","8416":"juventud-de-las-piedras/3224","8447":"cordoba/2850","9169":"mirassol/21982","9318":"chapecoense/21845","9497":"guabira/47701","9812":"girona-fc/24264","9903":"racing-de-montevideo/25010","9966":"avai/7315","9967":"bahia/1955","9969":"ceara/2001","9970":"crb/22032","9971":"criciuma/1984","9973":"vila-nova/2021","9999":"boston-river/174970","10094":"ucv-fc/249952","10281":"botafogo-sp/1979","10311":"nacional-potosi/47700","10357":"atletico-goianiense/7314","10382":"1-fc-magdeburg/2591","10388":"sv-07-elversberg/2598","10678":"pau-fc/1685","10834":"cska-sofia/3275","11137":"virtus-entella/43680","11139":"sudtirol/2760","11268":"sao-bernardo/47504","11420":"rb-leipzig/36360","11487":"ce-sabadell/24335","11505":"jagiellonia-bialystok/7691","11706":"viktoria-plzen/4502","11884":"red-star-fc/52874","11995":"cusco-fc/63760","12597":"burgos-club-de-futbol/2854","13083":"hapoel-beer-sheva/5202","13481":"metropolitanos/162480","17086":"independiente-del-valle/39723","17090":"deportivo-la-guaira/36437","17313":"cuiaba/49202","17333":"londrina/2022","17530":"venezia/2688","17534":"leganes/2845","17702":"deportivo-riestra/189723","17856":"lincoln-red-imps/126304","18066":"annecy-fc/210894","18127":"novorizontino/135514","18187":"operario-pr/39634","18439":"macara/6001","18995":"academia-puerto-cabello/230725","19002":"montevideo-city-torque/174972","19246":"riga-fc/162368","19425":"club-always-ready/268083","20024":"fc-ararat-armenia/262229","20025":"fc-iberia-1999/116312","20028":"fk-kauno-zalgiris/80741","20179":"fc-andorra/324871","20301":"mjallby-aif/1783","20695":"orense-sc/277525","20703":"inter-club-descaldes/37946","20710":"fk-borac-banja-luka/5235","20851":"athletic-club/342775","20889":"independiente-petrolero/372975","20983":"real-sociedad-b/24360","21615":"torreense/25787","21819":"deportivo-garcilaso/458584","21843":"libertad/394127","21922":"sabah-fk/267828","21943":"ks-egnatia/264619","22137":"san-antonio-bulo-bulo/396625","22281":"pafos-fc/171626","22517":"deportivo-recoleta/292595","131858":"celta-vigo-b/24336","7385":"guarani/5994","909":"fc-kobenhavn/1284","3101":"fc-nordsjaelland/1292","6072":"ohiggins/3163"};

  function sofaSlug(s) {
    return String(s || "")
      .replace(/\s+(?:Sub|U)-?(\d{2})\s*$/i, " U$1")
      .replace(/\s*\(F\)\s*$/, " Women")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }

  // Time do Sofascore pelo id da ESPN: primeiro a lista fixa, depois a tabela jogos_times (que tem o id do Sofascore de todos os times dos jogos)
  function sofaByEid(eid) {
    eid = String(eid || "");
    if (!eid) return "";
    if (SOFA_TEAMS[eid]) return "https://www.sofascore.com/pt/football/team/" + SOFA_TEAMS[eid];
    const m = TIMES[eid];
    return m && m.sofa_id ? "https://www.sofascore.com/pt/football/team/" + (sofaSlug(m.nome) || "team") + "/" + m.sofa_id : "";
  }

  // Id da ESPN pelo nome do time, para times salvos sem esse id
  function eidByName(name) {
    const k = normTeam(name || "");
    if (!k) return "";
    const id = Object.keys(TIMES).find(x => normTeam(TIMES[x].nome || "") === k);
    return id || "";
  }

  const SOFA_TEAM_RE = /^https:\/\/www\.sofascore\.com\/(?:[a-z]{2}\/)?football\/team\/[a-z0-9-]+\/\d+$/;

  function sofaTeamUrl(name, eid) {
    const t = teamOf(name);
    const saved = t && [t.sf, t.sofa].find(u => SOFA_TEAM_RE.test(u || ""));
    return sofaByEid(eid) || (t && sofaByEid(t.eid)) || saved || sofaByEid(eidByName(name)) || "";
  }

  // Regra: todo time cadastrado no app tem o Sofascore dele vinculado antes de qualquer outra coisa.
  // 1º a lista fixa e a tabela jogos_times (pelo id da ESPN do time, ou pelo nome); 2º o que já estava salvo no time;
  // 3º, só para quem ainda não tem, uma busca em segundo plano (poucos por vez). O link fica salvo no time (sf e sofa).
  const sofaTeamTried = new Set();
  let sofaTeamBusy = false;

  function syncTeamsSofa() {
    if (!state || !Array.isArray(state.teams)) return false;
    let ch = false;
    state.teams.forEach(t => {
      if (!t || !t.name) return;
      if (!t.eid) {
        const e = eidByName(t.name);
        if (e) {
          t.eid = e;
          ch = true;
        }
      }
      const u = sofaByEid(t.eid) || [t.sf, t.sofa].find(x => SOFA_TEAM_RE.test(x || "")) || "";
      if (!u) return;
      if (t.sf !== u) {
        t.sf = u;
        ch = true;
      }
      if (t.sofa !== u) {
        t.sofa = u;
        ch = true;
      }
    });
    // Sem busca em segundo plano: ela não funciona pelo app e chegava a achar o time errado
    const miss = [];
    if (miss.length && !sofaTeamBusy && supabase) {
      sofaTeamBusy = true;
      (async () => {
        let n = 0;
        for (const t of miss) {
          sofaTeamTried.add(t.name);
          let u = "";
          try {
            const r = await sofaTeamIdLive(t.name);
            u = r ? "https://www.sofascore.com/pt/football/team/" + r.slug + "/" + r.id : "";
          } catch (e) {}
          if (!u) u = await sofaCall({ action: "team", name: t.name });
          if (u && SOFA_TEAM_RE.test(u) && !t.sf) {
            t.sf = t.sofa = u;
            n++;
          }
        }
        sofaTeamBusy = false;
        if (n) persist();
      })();
    }
    return ch;
  }

  // Vincula no banco o Sofascore dos times dos jogos guardados (histórico desde 2025) que ainda não têm.
  // Roda pelo celular, que consegue pesquisar no Sofascore: até 30 times por vez, do jogo mais recente ao mais antigo,
  // um pedido a cada segundo e meio. Só grava quando o nome bate (ou o país da competição bate); senão deixa para depois.
  let sweepBusy = false,
    sweepAt = 0;
  const sweepSkip = new Set();
  function paisEn(pt) {
    const k = Object.keys(LUGAR_PT).find(x => LUGAR_PT[x] === pt && /^[A-Z]/.test(x) && x.length > 2);
    return k || "";
  }
  async function sweepSofa() {
    if (sweepBusy || !supabase || !sofaApiOk || Date.now() - sweepAt < 10 * 60000) return;
    sweepBusy = true;
    sweepAt = Date.now();
    try {
      const r = await withTimeout(supabase.rpc("times_sem_sofa", { limite: 40 }), 15000);
      const lista = ((r && r.data) || []).filter(x => !sweepSkip.has(x.espn_id)).slice(0, 30);
      let n = 0;
      for (const t of lista) {
        sweepSkip.add(t.espn_id);
        const sub = String(t.nome || "").match(/^(.+?) (?:Sub|U)-(\d{2})$/);
        const nat = sub ? paisEn(sub[1]) || sub[1] : "";
        const q = sub ? nat + " U" + sub[2] : t.nome;
        let j = null;
        try {
          j = await sofaApi("search/teams?q=" + encodeURIComponent(q));
        } catch (e) {
          break;
        }
        const all = (j.results || []).map(x => x.entity || x).filter(x => x && x.id && (!x.sport || x.sport.slug === "football") && x.gender !== "F");
        let best = null;
        if (sub) best = all.find(x => normTeam(x.name) === normTeam(q));
        else {
          const cl = all.filter(x => !x.national && !/\b(u-?\d{2}|women|w|ii|b|reserves?)$/i.test(x.name || ""));
          const cat = SOFA_CAT[t.pais] || "";
          best = cl.find(x => normTeam(x.name) === normTeam(t.nome) || normTeam(x.shortName || "") === normTeam(t.nome)) || (cat && cat !== "world" && cat !== "europe" ? cl.find(x => x.country && x.country.slug === cat && (normTeam(x.name).includes(normTeam(t.nome)) || normTeam(t.nome).includes(normTeam(x.name)))) : null);
        }
        if (best) {
          const nome = sub ? t.nome : best.name;
          const ok = await supabase.rpc("vincular_time", { p_espn_id: String(t.espn_id), p_nome: nome, p_sofa_id: String(best.id) }).catch(() => null);
          if (ok && ok.data) {
            TIMES[t.espn_id] = { espn_id: t.espn_id, nome, sofa_id: String(best.id), logo: "https://img.sofascore.com/api/v1/team/" + best.id + "/image" };
            n++;
          }
        }
        await new Promise(res => setTimeout(res, 1500));
      }
      if (n) {
        try {
          localStorage.setItem("ctrl.times", JSON.stringify(TIMES));
        } catch (e) {}
        if (syncTeamsSofa() || sofaNames()) persist();
      }
    } catch (e) {
    } finally {
      sweepBusy = false;
    }
  }

  function sofaTeamId(name, eid) {
    const u = sofaTeamUrl(name, eid);
    const m = u.match(/\/team\/([a-z0-9-]+)\/(\d+)/);
    return m ? { slug: m[1], id: Number(m[2]) } : null;
  }

  const SOFA_AL = "abcdefghijklmnopqrtuvwxyzABCDEFGHIJKLMNOPQRTUVWXYZ";

  function sofaEnc(n) {
    let o = "";
    do {
      o += SOFA_AL[n % 50];
      n = Math.floor(n / 50);
    } while (n > 0);
    return o;
  }

  function sofaMatchUrl(home, away, hid, aid) {
    const h = sofaTeamId(home, hid),
      a = sofaTeamId(away, aid);
    if (!h || !a || h.id === a.id) return "";
    const x = sofaEnc(Math.min(h.id, a.id)),
      y = sofaEnc(Math.max(h.id, a.id));
    return "https://www.sofascore.com/pt/football/match/" + h.slug + "-" + a.slug + "/" + x + (x.length === 1 && y.length === 1 ? "" : "s") + y;
  }

  function goUrl(w, u) {
    if (!u) {
      if (w && !w.closed) w.close();
      return;
    }
    if (w && !w.closed) w.location.href = u;
    else window.open(u, "_blank", "noopener");
  }

  async function sofaCall(body) {
    try {
      if (!supabase || !supabase.functions) return "";
      const { data, error } = await supabase.functions.invoke("sofa", { body });
      if (error || !data) return "";
      return /^https:\/\/www\.sofascore\.com\//.test(data.url || "") ? data.url : "";
    } catch (e) {
      return "";
    }
  }

  async function teamSofa(t) {
    const k = sofaTeamUrl(t.name, t.eid);
    if (k) return k;
    const u = await sofaCall({ action: "team", name: t.name });
    if (u && teamOf(t.name)) {
      teamOf(t.name).sf = teamOf(t.name).sofa = u;
      persist();
    }
    return u;
  }

  function openTeamSofa(name) {
    const direct = sofaTeamUrl(name);
    if (direct) return window.open(direct, "_blank", "noopener");
    teamSofa(teamOf(name) || { name }).then(u => u && window.open(u, "_blank", "noopener"));
  }

  // Equipe que saiu dos times cadastrados (sem jogos guardados) não aparece nas listas de equipes
  function timeSaiu(id, j) {
    return j.data < todayIso() && !timeCadastrado({ eid: id });
  }

  function timeCadastrado(t) {
    return !Object.keys(TIMES).length || !t.eid || !!TIMES[String(t.eid)];
  }

  // Seleção de vários itens de uma vez (Favoritos e aba Times da competição)
  function selBarHtml(on, n, todos, vazio, masc, dica) {
    const a = masc ? "o" : "a";
    const txt = !on ? (dica === undefined ? "Toque para abrir. Segure para favoritar." : dica) : !n ? "Toque para selecionar." : n === 1 ? "1 selecionad" + a : n + " selecionad" + a + "s";
    return `<div class="selbar"><p class="fvhint">${txt}</p>${on && !vazio ? `<button class="selb" type="button" data-selall>${todos ? "Desmarcar tod" + a + "s" : "Selecionar tod" + a + "s"}</button>` : ""}${vazio && !on ? "" : `<button class="selb" type="button" data-selm>${on ? "Cancelar" : "Selecionar"}</button>`}</div>`;
  }

  function selFoot(el, on, n) {
    let f = el.querySelector(".selft");
    if (!on) {
      if (f) {
        MV.ghost(f.parentElement, MV.snap(f), [{ transform: "none", opacity: 1 }, { transform: "translateY(100%)", opacity: 0 }], 200);
        f.remove();
      }
      return;
    }
    if (!f) {
      f = document.createElement("div");
      f.className = "foot selft";
      el.querySelector(".fbox").appendChild(f);
      MV.an(f, [{ transform: "translateY(100%)" }, { transform: "none" }], 250);
    }
    f.innerHTML = `<div class="selfr"><button class="btn o" type="button" data-sa="off"${n ? "" : " disabled"}>Desfavoritar</button><button class="btn p" type="button" data-sa="on"${n ? "" : " disabled"}>Favoritar</button></div>`;
  }

  function openFavs() {
    let q = "",
      qc = "",
      tab = "c",
      selOn = false,
      vis = [],
      longe = [];
    const vistas = new Set(),
      selC = new Set(),
      selT = new Map();
    const el = openFull(
      `<div class="body"><div class="wrap">${topBar(`<h1 class="ttl">Favoritos</h1>`)}<div id="fv-l"></div></div></div>`
    );
    el.classList.add("cpf");
    const draw = () => {
      const fc = state.favComps || [],
        ft = state.favTeams || [];
      const ligas = LIGAS.length
        ? LIGAS
        : coveredSlugs().map(sl => {
            const e = ESPN_LEAGUES.find(x => x[0] === sl);
            return { slug: sl, nome: e ? e[1] : sl, logo: e ? e[3] : "" };
          });
      const nq = buscaNorm(q);
      const seg = `<div class="seg3 seg2 cpseg" style="--i:${tab === "t" ? 1 : 0}"><span class="k3" style="--i:${tab === "t" ? 1 : 0}"></span><button type="button" data-tab="c" class="${tab === "c" ? "on" : ""}">Competições</button><button type="button" data-tab="t" class="${tab === "t" ? "on" : ""}">Equipes</button></div>`;
      // Blocos de três por linha, com o escudo em destaque
      const card = (attr, val, on, logo, name, sl) => `<button class="fvb${on ? " on" : ""}${selOn ? " selm" : ""}${sl ? " sel" : ""}" type="button" ${attr}="${escapeHtml(val)}"><span class="fvck">${icon("check", 13)}</span><span class="fvst">${STAR(on)}</span><span class="fvlg">${logo}</span><small>${escapeHtml(name)}</small></button>`;
      const grade = (l, f) => {
        const b = [];
        const n = isDesk() ? l.length || 1 : 36;
        for (let i = 0; i < l.length; i += n) b.push(l.slice(i, i + n));
        return b.map((x, i) => `<div class="fvg${i < b.length - 1 ? " blk cvb" : ""}">${x.map(f).join("")}</div>`).join("");
      };
      const cname = l => {
        const c = (state.comps || []).find(x => x.slug === l.slug);
        return (c && c.name) || ligaNome(l.slug) || l.nome;
      };
      const sortedLigas = ligas.slice().sort((a, b) => compCmp(a.slug, b.slug));
      const nqc = buscaNorm(qc);
      const ligasVis = nqc ? sortedLigas.filter(l => buscaBate(cname(l) + " " + (l.pais || "") + " " + (l.nome || ""), qc)) : sortedLigas;
      // Favoritas no topo, num bloco próprio (como "Seus times"); depois as outras
      const ccard = l => card("data-fc", l.slug, fc.includes(l.slug), compLogo(compRowOf(l.slug), 44), cname(l), selC.has(l.slug));
      const minhas = ligasVis.filter(l => fc.includes(l.slug)).sort((a, b) => cname(a).localeCompare(cname(b), "pt")),
        outras = ligasVis.filter(l => !fc.includes(l.slug));
      const compsBody = !ligasVis.length
        ? `<div class="empty">Nenhuma competição encontrada.</div>`
        : (minhas.length ? `<p class="fvh">Suas competições</p>${grade(minhas, ccard)}` : "") +
          (outras.length ? `${minhas.length ? `<p class="fvh">Outras competições</p>` : ""}${grade(outras, ccard)}` : "");
      if (tab === "c") vis = ligasVis.map(l => l.slug);
      const compsHtml = `<div class="srch">${icon("search", 18)}<input id="fv-qc" placeholder="Buscar competição" autocomplete="off" value="${escapeHtml(qc)}"></div>${tab === "c" ? selBarHtml(selOn, selC.size, vis.length > 0 && vis.every(k => selC.has(k)), !vis.length) : ""}${compsBody}`;
      const pool = new Map();
      (state.comps || [])
        .filter(c => c.slug && fc.includes(c.slug))
        .forEach(c =>
          (c.teams || []).forEach((n, i) => {
            if (isTbd(n)) return;
            const eid = String((c.eids || [])[i] || "");
            const k = favKeyOf(n, eid);
            if (!pool.has(k) && timeCadastrado({ eid })) pool.set(k, { k, n, eid });
          })
        );
      const tarde = fc.filter(sl => !vistas.has(sl) && !JOGOS.some(j => j.slug === sl && j.data < addDays(todayIso(), 60)));
      if (supabase && tarde.length) {
        tarde.forEach(sl => vistas.add(sl));
        supabase.from("jogos").select("*").in("slug", tarde).gte("data", todayIso()).limit(1000).then(r => {
          if (!r.data) return;
          longe = longe.concat(r.data);
          if (el.isConnected) draw();
        }, () => {});
      }
      JOGOS.concat(longe).filter(j => fc.includes(j.slug)).forEach(j =>
        timesDoJogo(j).forEach(t => {
          const k = favKeyOf(t.n, t.id);
          if (!pool.has(k)) pool.set(k, { k, n: t.n, eid: t.id });
        })
      );
      const tcard = t => `<button class="fvb${isFavTeam(t.n, t.eid) ? " on" : ""}${selOn ? " selm" : ""}${selT.has(t.k) ? " sel" : ""}" type="button" data-ft="${escapeHtml(t.k)}" data-tn="${escapeHtml(t.n)}" data-te="${escapeHtml(t.eid)}"><span class="fvck">${icon("check", 13)}</span><span class="fvst">${STAR(isFavTeam(t.n, t.eid))}</span><span class="fvlg">${crest(t.n, 44, false, t.eid)}</span><small>${escapeHtml(t.n)}</small></button>`;
      const byName = (a, b) => a.n.localeCompare(b.n, "pt");
      const mineL = ft.map(favTeamInfo).filter(t => t.n && timeCadastrado(t)).sort(byName);
      let vt = [];
      let teamsBody;
      if (nq) {
        const seen = new Set();
        const res = [...mineL, ...pool.values(), ...(state.teams || []).filter(t => !isTbd(t.name) && timeCadastrado(t)).map(t => ({ k: favKeyOf(t.name, t.eid), n: t.name, eid: String(t.eid || "") }))]
          .filter(t => buscaBate(t.n, q) && !seen.has(t.k) && seen.add(t.k))
          .sort(byName)
          .slice(0, 60);
        vt = res;
        teamsBody = res.length ? grade(res, tcard) : `<div class="empty">Nenhuma equipe encontrada.</div>`;
      } else {
        const outrasL = [...pool.values()].filter(t => !isFavTeam(t.n, t.eid)).sort(byName);
        vt = mineL.concat(outrasL);
        teamsBody =
          (mineL.length ? `<p class="fvh">Suas equipes</p>${grade(mineL, tcard)}` : "") +
          (outrasL.length ? `${mineL.length ? `<p class="fvh">Outras equipes</p>` : ""}${grade(outrasL, tcard)}` : "") ||
          `<div class="empty">Favorite uma competição para ver as equipes dela aqui.</div>`;
      }
      if (tab === "t") vis = vt;
      const teamsHtml = `<div class="srch">${icon("search", 18)}<input id="fv-q" placeholder="Buscar equipe" autocomplete="off" value="${escapeHtml(q)}"></div>${tab === "t" ? selBarHtml(selOn, selT.size, vt.length > 0 && vt.every(t => selT.has(t.k)), !vt.length) : ""}${teamsBody}`;
      const lista = el.querySelector("#fv-l"),
        mudou = lista.dataset.aba !== tab,
        de = lista.dataset.aba;
      lista.dataset.aba = tab;
      const put = () => {
        poeHtml(lista, seg + (tab === "c" ? compsHtml : teamsHtml));
        if (mudou && de) trocaFx(lista, ".cpseg", de === "t" ? 1 : 0, tab === "t" ? 1 : 0, true);
      };
      if (mudou || digitando()) put();
      else
        MV.run(
          el,
          {
            k: "#fv-l .fvb, #fv-l .fvh, #fv-l .empty",
            id: x => x.dataset.fc || x.dataset.ft || x.textContent,
            t: ".selbar .fvhint, .selbar [data-selm], .selbar [data-selall]",
            tid: x => (x.dataset.selm !== undefined ? "m" : x.dataset.selall !== undefined ? "a" : "h"),
            enter: "scale(.9)",
            max: 120
          },
          put
        );
      fixaBlocos(el.querySelector(".body"));
      selFoot(el, selOn, tab === "c" ? selC.size : selT.size);
      const i = el.querySelector("#fv-q");
      if (i) i.oninput = () => {
        q = i.value;
        clearTimeout(fvDeb);
        fvDeb = setTimeout(() => el.isConnected && draw(), 120);
      };
      const ic = el.querySelector("#fv-qc");
      if (ic) ic.oninput = () => {
        qc = ic.value;
        clearTimeout(fvDeb);
        fvDeb = setTimeout(() => el.isConnected && draw(), 120);
      };
    };
    const marca = c => {
      const k = c.dataset.fc || c.dataset.ft,
        on = tab === "c" ? selC.has(k) : selT.has(k),
        n = tab === "c" ? selC.size : selT.size,
        tmp = document.createElement("div");
      c.classList.toggle("sel", on);
      if (on) {
        MV.an(c.querySelector(".fvck"), [{ scale: 0.6 }, { scale: 1 }], 200, MV.POP);
        MV.trace(c.querySelector(".fvck"), 250, 30);
      }
      tmp.innerHTML = selBarHtml(true, n, vis.length > 0 && vis.every(x => (tab === "c" ? selC.has(x) : selT.has(x.k))), !vis.length);
      const h0 = el.querySelector(".selbar .fvhint"),
        h1 = tmp.querySelector(".fvhint").textContent,
        a0 = el.querySelector(".selbar [data-selall]"),
        a1 = tmp.querySelector("[data-selall]");
      if (h0) h0.textContent.length === h1.length && /^\d/.test(h1) ? MV.count(h0, h1, 200, on) : MV.text(h0, h1);
      if (a0 && a1) MV.text(a0, a1.textContent);
      el.querySelectorAll(".selft .btn").forEach(b => (b.disabled = !n));
    };
    const favFx = (attr, val, on) => {
      const c = el.querySelector(`[${attr}="${CSS.escape(val)}"]`);
      if (!c) return;
      c.classList.add(on ? "fvin" : "fvbye");
      starPop(c.querySelector(".fvst"), on);
    };
    draw();
    let held = false,
      hT = 0,
      hEl = null,
      hX = 0,
      hY = 0;
    const holdEnd = () => {
      clearTimeout(hT);
      if (hEl) hEl.classList.remove("fvhold");
      hEl = null;
    };
    el.addEventListener("pointerdown", e => {
      const b = e.target.closest("[data-fc],[data-ft]");
      if (!b || (e.button || 0) > 0 || selOn) return;
      held = false;
      hEl = b;
      hX = e.clientX;
      hY = e.clientY;
      b.classList.add("fvhold");
      hT = setTimeout(() => {
        const x = hEl;
        holdEnd();
        if (!x) return;
        held = true;
        try {
          navigator.vibrate && navigator.vibrate(25);
        } catch (er) {}
        let on, attr, val;
        if (x.dataset.fc) {
          const sl = x.dataset.fc,
            l = state.favComps || [];
          on = !l.includes(sl);
          state.favComps = on ? [...l, sl] : l.filter(y => y !== sl);
          state.favInit = true;
          attr = "data-fc";
          val = sl;
        } else {
          on = toggleFavTeam(x.dataset.tn, x.dataset.te);
          autoAgenda();
          attr = "data-ft";
          val = x.dataset.ft;
        }
        persist();
        draw();
        favFx(attr, val, on);
      }, 1500);
    });
    el.addEventListener("pointermove", e => {
      if (hEl && Math.hypot(e.clientX - hX, e.clientY - hY) > 10) holdEnd();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(ev => el.addEventListener(ev, holdEnd));
    el.addEventListener("contextmenu", e => {
      if (e.target.closest("[data-fc],[data-ft]")) e.preventDefault();
    });
    el.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) {
        closeFull(el);
        renderTabs();
        return;
      }
      const tb = e.target.closest("[data-tab]");
      if (tb) {
        if (tb.dataset.tab === tab) return;
        selOn = false;
        selC.clear();
        selT.clear();
        tab = tb.dataset.tab;
        const sc = el.querySelector(".body");
        if (sc.scrollTop > sc.clientHeight) sc.scrollTop = sc.clientHeight;
        draw();
        sobeTela(sc);
        return;
      }
      if (e.target.closest("[data-selm]")) {
        selOn = !selOn;
        selC.clear();
        selT.clear();
        return draw();
      }
      if (e.target.closest("[data-selall]")) {
        if (tab === "c") {
          const todos = vis.length && vis.every(k => selC.has(k));
          vis.forEach(k => (todos ? selC.delete(k) : selC.add(k)));
        } else {
          const todos = vis.length && vis.every(t => selT.has(t.k));
          vis.forEach(t => (todos ? selT.delete(t.k) : selT.set(t.k, t)));
        }
        return draw();
      }
      const sa = e.target.closest("[data-sa]");
      if (sa) {
        const on = sa.dataset.sa === "on";
        let n = 0;
        if (tab === "c") {
          const l = state.favComps || [];
          n = [...selC].filter(sl => l.includes(sl) !== on).length;
          state.favComps = on ? [...l, ...[...selC].filter(sl => !l.includes(sl))] : l.filter(sl => !selC.has(sl));
          state.favInit = true;
        } else {
          selT.forEach(t => {
            if (isFavTeam(t.n, t.eid) !== on) {
              toggleFavTeam(t.n, t.eid);
              n++;
            }
          });
          autoAgenda();
        }
        persist();
        const qual = tab === "c" ? (n === 1 ? "competição" : "competições") : n === 1 ? "equipe" : "equipes";
        selOn = false;
        selC.clear();
        selT.clear();
        draw();
        showToast(n ? `${n} ${qual} ${on ? (n === 1 ? "favoritada" : "favoritadas") : n === 1 ? "desfavoritada" : "desfavoritadas"}` : on ? "Já estavam nos favoritos" : "Já estavam fora dos favoritos");
        return;
      }
      if (selOn) {
        const c = e.target.closest("[data-fc],[data-ft]");
        if (!c) return;
        if (c.dataset.fc) selC.has(c.dataset.fc) ? selC.delete(c.dataset.fc) : selC.add(c.dataset.fc);
        else selT.has(c.dataset.ft) ? selT.delete(c.dataset.ft) : selT.set(c.dataset.ft, { k: c.dataset.ft, n: c.dataset.tn, eid: c.dataset.te });
        return marca(c);
      }
      const cm = e.target.closest("[data-cmp]");
      if (cm) return openCompJogos(cm.dataset.cmp);
      if (held) {
        held = false;
        return;
      }
      const c = e.target.closest("[data-fc]");
      if (c) return openCompJogos(c.dataset.fc);
      const t = e.target.closest("[data-ft]");
      if (t) {
        if (t.dataset.te) openTimeJogos(t.dataset.te, t.dataset.tn);
        return;
      }
    });
  }

  function openComps() {
    let tab = "c",
      open = null,
      q = "";
    const el = openFull(
      `<div class="body"><div class="wrap">${topBar(`<h1 class="ttl">Competições e times</h1>`)}<div id="cp-l"></div></div></div><div class="foot" id="cp-f"></div>`
    );
    el.classList.add("cpf");
    const prefetch = names => {
      names
        .map(n => teamOf(n))
        .filter(t => t && !t.sf)
        .slice(0, 4)
        .forEach(t => teamSofa(t));
    };
    const teamCard = (n, eid) => {
      eid = typeof eid === "string" ? eid : "";
      const u = sofaTeamUrl(n);
      return u ? `<a class="tmc" href="${u}" target="_blank" rel="noopener" data-tm="${escapeHtml(n)}">${crest(n, 44, false, eid)}<small>${escapeHtml(n)}</small></a>` : `<button class="tmc" type="button" data-tm="${escapeHtml(n)}">${crest(n, 44, false, eid)}<small>${escapeHtml(n)}</small></button>`;
    };
    const draw = () => {
      const box = el.querySelector("#cp-l"),
        foot = el.querySelector("#cp-f");
      if (open) {
        const c = compOf(open);
        if (!c) {
          open = null;
          return draw();
        }
        box.innerHTML = `<div class="cpd"><button class="ib flat" type="button" data-back aria-label="Voltar">${icon("left", 20)}</button><span class="cpbig">${compLogo(c, 44)}</span><span class="grow"><b>${escapeHtml(c.name)}</b><small>${escapeHtml(c.country || "")} | ${c.teams.length} ${ehSelecoes(c.teams) ? "seleções" : "times"}</small></span></div><div class="tmgrid">${c.teams.map((n, i) => [n, (c.eids || [])[i]]).filter(([n]) => !isTbd(n)).map(([n, e]) => teamCard(n, e)).join("")}</div><p class="cs-h">${ehSelecoes(c.teams) ? "Toque em uma seleção para abrir o perfil dela" : "Toque em um time para abrir o perfil dele"} no Sofascore.</p>`;
        foot.innerHTML = `<button class="btn r" type="button" id="cp-rm">${icon("trash", 18)}Remover competição</button>`;
        prefetch(c.teams);
        return;
      }
      const seg = `<div class="seg3 seg2 cpseg" style="--i:${tab === "t" ? 1 : 0}"><span class="k3" style="--i:${tab === "t" ? 1 : 0}"></span><button type="button" data-tab="c" class="${tab === "c" ? "on" : ""}">Competições</button><button type="button" data-tab="t" class="${tab === "t" ? "on" : ""}">Times</button></div>`;
      if (tab === "c") {
        box.innerHTML = `${seg}<div class="cpcards">${state.comps
          .map(c => `<button class="cpc" type="button" data-c="${escapeHtml(c.name)}"><span class="cpbig">${compLogo(c, 44)}</span><b>${escapeHtml(c.name)}</b><small>${escapeHtml(c.country || "")} | ${c.teams.length} ${ehSelecoes(c.teams) ? "seleções" : "times"}</small></button>`)
          .join("")}</div>`;
        foot.innerHTML = `<button class="btn p" id="cp-add" type="button">${icon("plus", 18)}Adicionar competição</button>`;
      } else {
        const nq = buscaNorm(q);
        const list = state.teams
          .filter(t => !isTbd(t.name) && (!nq || buscaBate(t.name, q)))
          .slice()
          .sort((x, y) => x.name.localeCompare(y.name, "pt"));
        poeHtml(box, `${seg}<div class="srch">${icon("search", 18)}<input id="cp-q" placeholder="Buscar time" autocomplete="off" value="${escapeHtml(q)}"></div><p class="cph">${list.length} times</p><div class="tmgrid">${list.slice(0, 300).map(t => teamCard(t.name, t.eid)).join("")}</div>`);
        foot.innerHTML = `<button class="btn p" id="cp-team" type="button">${icon("plus", 18)}Cadastrar time</button>`;
        const i = el.querySelector("#cp-q");
        i.oninput = () => {
          q = i.value;
          clearTimeout(fvDeb);
          fvDeb = setTimeout(() => el.isConnected && tab === "t" && draw(), 120);
        };
      }
    };
    const addTeam = () => {
      const comps = state.comps.map(c => c.name);
      let comp = "";
      const sh = openSheet("Cadastrar time", `<div class="tge"><label class="tgn"><span class="fk">Nome do time</span><input id="nt-n" maxlength="40" autocomplete="off" placeholder="Exemplo: Ponte Preta"></label><label class="fc fw ntc nsw" style="margin-top:14px"><span class="fk">Competição</span><span class="fv ph">Nenhuma</span>${nsel("comp", [["", ["", ...comps].map(x => [x, x || "Nenhuma"])]], "", "Competição")}</label></div><div class="shf"><button class="btn p" type="button" id="nt-s">Cadastrar time</button></div>`);
      const inp = sh.querySelector("#nt-n");
      if (isDesk()) setTimeout(() => inp.focus(), 60);
      sh.querySelector('[data-ns="comp"]').onchange = e => {
        comp = e.target.value;
        const f = sh.querySelector(".ntc .fv");
        f.textContent = comp || "Nenhuma";
        f.classList.toggle("ph", !comp);
      };
      sh.querySelector("#nt-s").onclick = () => {
        const name = inp.value.trim();
        if (!name) return shakeBtn(sh.querySelector("#nt-s"));
        if (!findTeam({ name })) state.teams.push({ name, logo: "" });
        const c = compOf(comp);
        if (c && !c.teams.includes(name)) c.teams.push(name);
        persist();
        closeSheet(sh);
        draw();
        showToast("Time cadastrado");
      };
    };
    draw();
    el.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) return closeFull(el);
      if (e.target.closest("[data-back]")) {
        open = null;
        draw();
        el.querySelector(".body").scrollTop = 0;
        return;
      }
      const tb = e.target.closest("[data-tab]");
      if (tb) {
        tab = tb.dataset.tab;
        return draw();
      }
      const tm = e.target.closest("[data-tm]");
      if (tm) {
        if (tm.tagName === "A") return;
        return openTeamSofa(tm.dataset.tm);
      }
      const c = e.target.closest("[data-c]");
      if (c) {
        open = c.dataset.c;
        draw();
        el.querySelector(".body").scrollTop = 0;
        return;
      }
      if (e.target.closest("#cp-add")) openCompSearch(draw);
      if (e.target.closest("#cp-team")) addTeam();
      if (e.target.closest("#cp-rm"))
        showConfirmModal({
          title: "Remover competição?",
          message: "Os times continuam salvos no Ctrl.",
          confirmLabel: "Remover",
          onConfirm: () => {
            const rc = compOf(open);
            if (rc && rc.slug) state.compsRemoved = [...new Set([...(state.compsRemoved || []), rc.slug])];
            state.comps = state.comps.filter(x => x.name !== open);
            open = null;
            persist();
            draw();
          }
        });
    });
  }

  function openCompSearch(after) {
    let q = "",
      pick = null,
      teams = null,
      busy = false;
    const sh = openSheet("Adicionar competição", `<div class="srch">${icon("search", 18)}<input id="cs-q" placeholder="Buscar competição ou país" autocomplete="off" aria-label="Buscar competição ou país"></div><div class="cs-r"></div>`);
    sh.classList.add("cs");
    const inp = sh.querySelector("#cs-q"),
      box = sh.querySelector(".cs-r");
    const norm = x => String(x).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const has = l => (state.comps || []).some(c => c.slug === l[0] || c.name === l[1]);
    const lg = l => ({ slug: l[0], logo: (compOverride(l[0], l[1]) || {}).logo || ((LIGAS.find(x => x.slug === l[0]) || {}).logo || "").replace(/^(?!https?:).*$/, "") || leagueLogo(l[3]) });
    const row = l => `<button class="si" type="button" data-r="${l[0]}"${has(l) ? " disabled" : ""}>${compLogo(lg(l), 28)}<span class="grow">${escapeHtml((compOverride(l[0], l[1]) || {}).name || l[1])}<small>${escapeHtml(l[2])}</small></span>${has(l) ? `<span class="agb">já no Ctrl</span>` : icon("right", 18)}</button>`;
    const crestRaw = t => {
      return crest(t.name, CREST_L, true, t.eid || t.id, t.logo);
    };
    const draw = () => {
      if (pick) {
        if (!teams) {
          box.innerHTML = `<div class="csp">${compLogo(lg(pick), 40)}<span class="grow"><b>${escapeHtml(pick[1])}</b><small>${escapeHtml(pick[2])}</small></span></div><p class="cs-h"><span class="ld"><i></i></span>Buscando os times...</p>`;
          return;
        }
        if (!teams.length) {
          box.innerHTML = `<div class="csp">${compLogo(lg(pick), 40)}<span class="grow"><b>${escapeHtml(pick[1])}</b><small>${escapeHtml(pick[2])}</small></span></div><p class="cs-h">Não encontrei times nessa competição agora. Tente de novo mais tarde.</p><div class="shf"><button class="btn o" type="button" id="cs-back">Voltar</button></div>`;
          return;
        }
        const novos = teams.filter(t => !findTeam(t)).length;
        box.innerHTML = `<div class="csp">${compLogo(lg(pick), 40)}<span class="grow"><b>${escapeHtml(pick[1])}</b><small>${escapeHtml(pick[2])} | ${teams.length} ${ehSelecoes(teams.map(t => t.name)) ? "seleções" : "times"}</small></span></div><div class="tgrid">${teams.map(t => `<span class="${findTeam(t) ? "has" : ""}">${crestRaw(t)}<small>${escapeHtml(t.name)}</small>${findTeam(t) ? `<em>já no Ctrl</em>` : ""}</span>`).join("")}</div><div class="shf"><button class="btn p" type="button" id="cs-ok">${novos === teams.length ? `Importar ${novos} times` : novos ? `Importar ${novos} times novos` : "Adicionar competição"}</button><button class="btn o" type="button" id="cs-back">Voltar</button></div>`;
        return;
      }
      const all = ESPN_LEAGUES.slice().sort((x, y) => x[5] - y[5]);
      const qq = norm(q.trim());
      const res = qq ? all.filter(l => buscaBate(l[1] + " " + l[2] + " " + l[4] + " " + l[0], qq)) : all.filter(l => !has(l));
      box.innerHTML = res.length ? `<p class="csh">Competições</p><div class="ls">${res.map(row).join("")}</div>` : `<p class="cs-h">Nada encontrado para "${escapeHtml(q.trim())}".</p>`;
    };
    draw();
    if (isDesk()) setTimeout(() => inp.focus(), 60);
    inp.oninput = () => {
      q = inp.value;
      clearTimeout(fvDeb);
      fvDeb = setTimeout(() => inp.isConnected && draw(), 120);
    };
    box.addEventListener("click", e => {
      const r = e.target.closest("[data-r]");
      if (r && !r.disabled) {
        pick = ESPN_LEAGUES.find(l => l[0] === r.dataset.r);
        teams = null;
        inp.parentNode.style.display = "none";
        draw();
        const want = pick;
        espnTeams(pick[0])
          .catch(() => [])
          .then(t => {
            if (pick !== want) return;
            teams = t;
            draw();
          });
        return;
      }
      if (e.target.closest("#cs-back")) {
        pick = null;
        teams = null;
        inp.parentNode.style.display = "";
        return draw();
      }
      if (e.target.closest("#cs-ok") && !busy) {
        busy = true;
        let n = 0;
        const names = [];
        teams.forEach(t => {
          const ex = findTeam(t);
          if (ex) {
            if (!ex.eid) ex.eid = t.eid;
            if (!ex.logo) ex.logo = t.logo;
            names.push(ex.name);
          } else {
            state.teams.push({ name: t.name, logo: t.logo, eid: t.eid });
            names.push(t.name);
            n++;
          }
        });
        const plg = (LIGAS.find(x => x.slug === pick[0]) || {}).logo;
        state.comps.push({ name: pick[1], country: pick[2], slug: pick[0], logo: /^https?:/.test(plg || "") ? plg : leagueLogo(pick[3]), teams: names });
        state.compsRemoved = (state.compsRemoved || []).filter(x => x !== pick[0]);
        applyOverrides(state);
        persist();
        closeSheet(sh);
        after && after();
        renderTabs();
        showToast(`${pick[1]} adicionada com ${n} times novos`);
      }
    });
  }



  const PF_CROP_CSS = `.pfcrop{position:fixed;inset:0;z-index:9000;background:#000;color:#fff;display:flex;flex-direction:column;align-items:center;padding:calc(env(safe-area-inset-top) + 18px) 24px calc(env(safe-area-inset-bottom) + 18px);opacity:0;transition:opacity .3s}
.pfcrop.on{opacity:1}.pfcrop.off{opacity:0;pointer-events:none}
.pfcrop-h{font-size:17px;font-weight:700;margin:6px 0 18px}
.pfcrop-st{position:relative;width:100%;flex:1;min-height:0;overflow:hidden;touch-action:none;cursor:grab;display:grid;place-items:center;transform:scale(.94);transition:transform .45s cubic-bezier(.34,1.56,.64,1)}
.pfcrop.on .pfcrop-st{transform:none}
.pfcrop-st img{position:absolute;left:50%;top:50%;max-width:none;user-select:none;-webkit-user-select:none;pointer-events:none;transform-origin:50% 50%}
.pfcrop-ring{position:relative;width:min(300px,78vw);aspect-ratio:1;border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.9),0 0 0 9999px rgba(0,0,0,.62);pointer-events:none}
.pfcrop-z{display:flex;align-items:center;gap:14px;width:min(320px,100%);margin-top:22px;font-size:20px;color:#9C9AA6}
.pfcrop-z input{flex:1;-webkit-appearance:none;appearance:none;height:4px;border-radius:2px;background:linear-gradient(90deg,#fff var(--p,0%),#3a3a40 var(--p,0%));outline:none}
.pfcrop-z input::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.4)}
.pfcrop-z input::-moz-range-thumb{width:24px;height:24px;border:0;border-radius:50%;background:#fff}
.pfcrop-t{font-size:13px;color:#9C9AA6;margin:14px 0 18px;text-align:center}
.pfcrop-f{display:flex;gap:10px;width:min(360px,100%)}
.pfcrop-f button{flex:1;height:52px;border-radius:999px;font-size:16px;font-weight:700;font-family:inherit;border:0;transition:transform .2s cubic-bezier(.34,1.56,.64,1)}
.pfcrop-f button:active{transform:scale(.96)}
.pfcrop-no{color:#fff;background:none;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.25)}.pfcrop-ok{background:#fff;color:#000}`;

  function pfPhotoFrom(file) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => {
        const img = new Image();
        img.onload = () => pfCrop(img).then(res);
        img.onerror = rej;
        img.src = r.result;
      };
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  }

  function pfCrop(img) {
    if (!document.getElementById("pfcrop-css")) {
      const st = document.createElement("style");
      st.id = "pfcrop-css";
      st.textContent = PF_CROP_CSS;
      document.head.appendChild(st);
    }
    return new Promise(res => {
      const W = img.naturalWidth,
        H = img.naturalHeight,
        ZMAX = 4;
      const ov = document.createElement("div");
      ov.className = "pfcrop";
      ov.setAttribute("role", "dialog");
      ov.setAttribute("aria-label", "Ajustar foto");
      ov.innerHTML = `<div class="pfcrop-h">Ajustar foto</div><div class="pfcrop-st"><img alt="" draggable="false"><i class="pfcrop-ring"></i></div>
      <div class="pfcrop-z"><span aria-hidden="true">−</span><input type="range" min="1" max="${ZMAX}" step="0.01" value="1" aria-label="Zoom"><span aria-hidden="true">+</span></div>
      <p class="pfcrop-t">Arraste para mover e use dois dedos para aproximar</p>
      <div class="pfcrop-f"><button type="button" class="pfcrop-no">Cancelar</button><button type="button" class="pfcrop-ok">Usar foto</button></div>`;
      document.body.appendChild(ov);
      const q = s => ov.querySelector(s);
      const st = q(".pfcrop-st"),
        im = q("img"),
        rg = q("input");
      im.src = img.src;
      let D = 0,
        s0 = 1,
        z = 1,
        x = 0,
        y = 0;
      const clamp = () => {
        const s = s0 * z,
          mx = Math.max(0, (W * s - D) / 2),
          my = Math.max(0, (H * s - D) / 2);
        x = Math.max(-mx, Math.min(mx, x));
        y = Math.max(-my, Math.min(my, y));
      };
      const paint = anim => {
        clamp();
        im.style.transition = anim ? "transform .35s cubic-bezier(.34,1.56,.64,1)" : "none";
        im.style.width = W * s0 + "px";
        im.style.height = H * s0 + "px";
        im.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) scale(${z})`;
        rg.value = z;
        rg.style.setProperty("--p", ((z - 1) / (ZMAX - 1)) * 100 + "%");
      };
      const fit = () => {
        D = q(".pfcrop-ring").offsetWidth;
        s0 = Math.max(D / W, D / H);
        paint(false);
      };
      requestAnimationFrame(() => {
        fit();
        ov.classList.add("on");
      });
      const onRs = () => fit();
      addEventListener("resize", onRs);
      const P = new Map();
      let g = null,
        lastTap = 0;
      const snap = () => {
        const pts = [...P.values()];
        if (pts.length === 1) g = { k: 1, px: pts[0].x, py: pts[0].y, x, y };
        else if (pts.length >= 2) {
          const [p, r] = pts;
          g = { k: 2, d: Math.hypot(p.x - r.x, p.y - r.y), z, x, y, cx: (p.x + r.x) / 2, cy: (p.y + r.y) / 2 };
        } else g = null;
      };
      st.addEventListener("pointerdown", e => {
        try {
          st.setPointerCapture(e.pointerId);
        } catch (_) {}
        P.set(e.pointerId, { x: e.clientX, y: e.clientY });
        snap();
        const now = performance.now();
        if (P.size === 1 && now - lastTap < 300) {
          z = z > 1.05 ? 1 : 2;
          x = y = 0;
          paint(true);
        }
        lastTap = now;
      });
      st.addEventListener("pointermove", e => {
        if (!P.has(e.pointerId) || !g) return;
        P.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const pts = [...P.values()];
        if (g.k === 1) {
          x = g.x + pts[0].x - g.px;
          y = g.y + pts[0].y - g.py;
        } else if (pts.length >= 2) {
          const [p, r] = pts,
            nz = Math.max(1, Math.min(ZMAX, (g.z * Math.hypot(p.x - r.x, p.y - r.y)) / g.d)),
            k = nz / g.z;
          z = nz;
          x = g.x * k + ((p.x + r.x) / 2 - g.cx);
          y = g.y * k + ((p.y + r.y) / 2 - g.cy);
        }
        paint(false);
      });
      const up = e => {
        P.delete(e.pointerId);
        snap();
      };
      st.addEventListener("pointerup", up);
      st.addEventListener("pointercancel", up);
      st.addEventListener(
        "wheel",
        e => {
          e.preventDefault();
          const nz = Math.max(1, Math.min(ZMAX, z * Math.exp(-e.deltaY * 0.002)));
          x *= nz / z;
          y *= nz / z;
          z = nz;
          paint(false);
        },
        { passive: false }
      );
      rg.addEventListener("input", () => {
        const nz = +rg.value;
        x *= nz / z;
        y *= nz / z;
        z = nz;
        paint(false);
      });
      const close = v => {
        removeEventListener("resize", onRs);
        ov.classList.remove("on");
        ov.classList.add("off");
        setTimeout(() => ov.remove(), 320);
        res(v);
      };
      q(".pfcrop-no").onclick = () => close(null);
      q(".pfcrop-ok").onclick = () => {
        const O = 320,
          c = document.createElement("canvas");
        c.width = c.height = O;
        const s = s0 * z,
          size = D / s;
        const cx = W / 2 - x / s,
          cy = H / 2 - y / s,
          ctx = c.getContext("2d");
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, O, O);
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size, 0, 0, O, O);
        close(c.toDataURL("image/jpeg", 0.85));
      };
    });
  }

  function profName() {
    const p = (state && state.profile) || {};
    return (
      (p.nome || "").trim() ||
      ((currentUser && currentUser.user_metadata) || {}).nome ||
      ((currentUser && currentUser.user_metadata) || {}).name ||
      ""
    );
  }

  function profPhoto() {
    return (state && state.profile && state.profile.photo) || "";
  }

  function initialsOf(n) {
    const w = String(n || "")
      .replace(/\s*\(F\)\s*$/, "")
      .replace(/\s+(U-?\d{2}|S\d{2}|Sub-?\d{2})\s*$/i, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return ((w[0] || "")[0] || "").toUpperCase() + (w.length > 1 ? (w[w.length - 1][0] || "").toUpperCase() : "");
  }

  function avatarHtml(cls) {
    const ph = profPhoto();
    return `<span class="pav ${cls || ""}" aria-hidden="true">${ph ? `<img src="${ph}" alt="">` : escapeHtml(initialsOf(profName()))}</span>`;
  }

  function saveProfile(patch) {
    state.profile = Object.assign({}, state.profile || {}, patch);
    persist();
  }

  function pwInput(k, id, ph) {
    return `<label class="fc fw pwf"><span class="fk">${k}</span><input class="fv" id="${id}" type="password" autocomplete="new-password" placeholder="${ph}"><button class="eye" type="button" data-eye="${id}" aria-label="Mostrar senha">${icon("eye", 20)}</button></label>`;
  }

  function openProfile() {
    const email = (currentUser && currentUser.email) || "";
    const el =
      openFull(`<div class="body"><div class="wrap">${topBar(`<h1 class="ttl">Perfil</h1>`)}
  <div class="pf-top" id="pf-top"></div>
  <div class="fg pf-fg">${finp("Nome", "pf-nome", profName(), "Seu nome", "text", true)}${finp("E-mail", "pf-mail", email, "seu@email.com", "email", true)}</div>
  <div class="card grp pf-grp"><button class="row" type="button" id="pf-pw"><span class="sic">${icon("lock", 22)}</span><span class="grow"><span class="rt">Alterar senha</span></span><span class="chev">${icon("right", 20)}</span></button><button class="row hold dng" type="button" id="pf-del"><span class="sic">${icon("trash", 22)}</span><span class="grow"><span class="rt hold-lbl">Excluir conta</span></span></button></div>
  <input type="file" accept="image/*" hidden id="pf-file"></div></div>
  <div class="foot"><button class="btn p" id="f-save" type="button">Salvar</button></div>`);
    el.classList.add("tall");
    const top = () => {
      el.querySelector("#pf-top").innerHTML =
        `<button class="pf-av" type="button" id="pf-pic" aria-label="${profPhoto() ? "Trocar foto" : "Escolher foto"}">${avatarHtml("xl")}<span class="pf-cam" aria-hidden="true">${icon("cam", 18)}</span></button><div class="pf-id"><b class="pf-nm" id="pf-nm">${escapeHtml(profName() || email)}</b>${profName() && email ? `<small class="pf-em">${escapeHtml(email)}</small>` : ""}${profPhoto() ? `<button class="pf-rm" type="button" id="pf-rmpic">Remover foto</button>` : ""}</div>`;
    };
    top();
    const mailInp = el.querySelector("#pf-mail");
    mailInp.setAttribute("autocapitalize", "off");
    mailInp.setAttribute("spellcheck", "false");
    mailInp.classList.remove("num");
    el.querySelector("#pf-nome").classList.remove("num");
    el.querySelector("#pf-nome").setAttribute("autocomplete", "name");
    el.querySelector("#pf-nome").addEventListener("input", e => (el.querySelector("#pf-nm").textContent = e.target.value.trim() || profName() || email));
    el.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) {
        closeFull(el);
        return;
      }
      if (e.target.closest("#pf-pic")) {
        el.querySelector("#pf-file").click();
        return;
      }
      if (e.target.closest("#pf-rmpic")) {
        saveProfile({ photo: "" });
        top();
        renderConfig();
        showToast("Foto removida");
        return;
      }
      if (e.target.closest("#pf-pw")) {
        openPasswordSheet();
        return;
      }
    });
    bindHold(el.querySelector("#pf-del"), () => deleteAccount(el));
    el.querySelector("#pf-file").addEventListener("change", async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const ph = await pfPhotoFrom(f);
        e.target.value = "";
        if (ph) {
          saveProfile({ photo: ph });
          top();
          renderConfig();
          showToast("Foto salva");
        }
      } catch (err) {
        e.target.value = "";
        console.warn(err);
        showToast("Não deu para abrir essa imagem. Tente outra");
      }
    });
    el.addEventListener("input", e => {
      const c = e.target.closest(".fc");
      if (c) c.classList.remove("miss");
    });
    el.querySelector("#f-save").onclick = async () => {
      const btn = el.querySelector("#f-save");
      const nome = el.querySelector("#pf-nome").value.replace(/\s+/g, " ").trim();
      const novo = mailInp.value.trim().toLowerCase();
      if (!nome) {
        el.querySelector("#pf-nome").closest(".fc").classList.add("miss");
        shakeBtn(btn);
        return;
      }
      if (!/^\S+@\S+\.\S+$/.test(novo)) {
        mailInp.closest(".fc").classList.add("miss");
        shakeBtn(btn);
        showToast("Confira o e-mail");
        return;
      }
      let msg = "Perfil salvo";
      if (novo !== String(email).toLowerCase()) {
        if (!supabase || !isOnline()) {
          shakeBtn(btn);
          showToast("Sem internet. Conecte-se para trocar o e-mail");
          return;
        }
        btn.disabled = true;
        try {
          const { data, error } = await supabase.auth.updateUser(
            { email: novo },
            { emailRedirectTo: DESTINO() }
          );
          if (error) throw error;
          const u = data && data.user;
          if (u && String(u.email).toLowerCase() === novo) {
            currentUser = u;
            msg = "Perfil salvo";
          } else msg = "Enviamos um link para " + novo + ". O e-mail muda quando você abrir o link";
        } catch (err) {
          btn.disabled = false;
          console.warn(err);
          shakeBtn(btn);
          showToast(
            /already|registered|exists/i.test(String(err && err.message))
              ? "Esse e-mail já tem conta"
              : "Não deu para trocar o e-mail. Tente de novo"
          );
          return;
        }
      }
      if (nome !== profName()) saveProfile({ nome: nome.slice(0, 60) });
      saveDone(el, () => {
        renderConfig();
        showToast(msg);
      });
    };
  }

  // Segurar por 3 segundos para confirmar (igual ao FLUX)
  function bindHold(btn, onDone, ms) {
    if (!btn) return;
    ms = ms || 3000;
    btn.classList.add("hold");
    const fill = document.createElement("span");
    fill.className = "hold-fill";
    fill.setAttribute("aria-hidden", "true");
    btn.prepend(fill);
    const lbl = btn.querySelector(".hold-lbl"),
      orig = lbl ? lbl.textContent : "";
    btn.setAttribute("aria-label", orig + ": segure por 3 segundos");
    let raf = 0,
      t0 = 0,
      on = false,
      busy = false;
    const set = p => (fill.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0)`);
    set(0);
    const back = () => {
      fill.style.transition = "clip-path .35s ease";
      set(0);
      if (lbl) lbl.textContent = orig;
    };
    const step = t => {
      if (!t0) t0 = t;
      const p = Math.min(1, (t - t0) / ms);
      set(p);
      if (p < 1) {
        raf = requestAnimationFrame(step);
        return;
      }
      on = false;
      busy = true;
      try {
        navigator.vibrate && navigator.vibrate(25);
      } catch (e) {}
      setTimeout(() => {
        busy = false;
        fill.style.transition = "none";
        set(0);
        if (lbl) lbl.textContent = orig;
      }, 700);
      onDone();
    };
    const start = e => {
      if (on || busy || btn.disabled || (e.button || 0) > 0) return;
      on = true;
      t0 = 0;
      fill.style.transition = "none";
      if (lbl) lbl.textContent = "Continue segurando";
      raf = requestAnimationFrame(step);
    };
    const stop = () => {
      if (!on) return;
      on = false;
      cancelAnimationFrame(raf);
      back();
    };
    btn.addEventListener("pointerdown", e => {
      start(e);
      if (on)
        try {
          btn.setPointerCapture(e.pointerId);
        } catch (x) {}
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => btn.addEventListener(ev, stop));
    btn.addEventListener("contextmenu", e => e.preventDefault());
    btn.addEventListener("keydown", e => {
      if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
        e.preventDefault();
        start(e);
      }
    });
    btn.addEventListener("keyup", e => {
      if (e.key === "Enter" || e.key === " ") stop();
    });
  }

  // Excluir conta: apaga os dados do Ctrl e sai. O login continua valendo nos outros apps.
  async function deleteAccount(el) {
    if (!supabase || !isOnline() || !currentUser) {
      showToast("Sem internet. Conecte-se para excluir a conta");
      return;
    }
    try {
      const id = currentUser.id,
        copia = await supabase.from("ctrl_resgate").delete().eq("user_id", id),
        { error } = await supabase.from("app_state").delete().eq("user_id", id);
      if (error || copia.error) throw error || copia.error;
      const resto = await supabase.from("app_state").select("user_id").eq("user_id", id).maybeSingle();
      if (resto.error || resto.data) throw resto.error || new Error("conta não apagada");
    } catch (e) {
      console.warn(e);
      showToast("Não deu para excluir a conta agora. Tente de novo");
      return;
    }
    if (el) closeFull(el);
    manualSignOut = true;
    clearCache();
    try {
      localStorage.removeItem(PEND_KEY);
    } catch (e) {}
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch (e) {}
    if (currentUser) handleSignedOut();
    showToast("Conta excluída");
  }

  function openPasswordSheet() {
    const sh = openSheet(
      "Alterar senha",
      `<div class="mvs"><div class="fg">${pwInput("Nova senha", "pw-1", "Mínimo de 6 caracteres")}${pwInput("Confirmar senha", "pw-2", "Repita a nova senha")}</div><button class="btn p" id="pw-ok" type="button" style="margin-top:16px">Salvar</button></div>`
    );
    sh.addEventListener("click", e => {
      const b = e.target.closest("[data-eye]");
      if (!b) return;
      const i = sh.querySelector("#" + b.dataset.eye);
      const show = i.type === "password";
      i.type = show ? "text" : "password";
      b.setAttribute("aria-label", show ? "Esconder senha" : "Mostrar senha");
      b.style.color = show ? "var(--text)" : "";
      MV.icon(b, icon(show ? "eyeoff" : "eye", 20));
      MV.an(i, [{ color: "transparent" }, { color: getComputedStyle(i).color }], 150);
    });
    sh.addEventListener("input", e => {
      const c = e.target.closest(".fc");
      if (c) c.classList.remove("miss");
    });
    sh.querySelector("#pw-ok").onclick = async () => {
      const btn = sh.querySelector("#pw-ok"),
        a = sh.querySelector("#pw-1").value,
        b = sh.querySelector("#pw-2").value;
      if (a.length < 6) {
        sh.querySelector("#pw-1").closest(".fc").classList.add("miss");
        shakeBtn(btn);
        showToast("A senha precisa ter pelo menos 6 caracteres");
        return;
      }
      if (a !== b) {
        sh.querySelector("#pw-2").closest(".fc").classList.add("miss");
        shakeBtn(btn);
        showToast("As senhas não são iguais");
        return;
      }
      if (!supabase || !isOnline()) {
        shakeBtn(btn);
        showToast("Sem internet. Conecte-se para trocar a senha");
        return;
      }
      btn.disabled = true;
      const { error } = await supabase.auth.updateUser({ password: a });
      btn.disabled = false;
      if (error) {
        console.warn(error);
        shakeBtn(btn);
        showToast(
          /same|different from the old/i.test(String(error.message))
            ? "A nova senha precisa ser diferente da atual"
            : "Não deu para trocar a senha. Tente de novo"
        );
        return;
      }
      closeSheet(sh);
      showToast("Senha alterada");
    };
  }

  const THEME_LBL = { system: "Sistema", light: "Claro", dark: "Escuro" };

  function renderConfig() {
    const el = byId("view-config");
    if (!el) return;
    const mode = window.__themeMode ? window.__themeMode() : "system";
    const srow = (id, ic, t, sub, val, red) =>
      `<button class="row" type="button" id="${id}"${red ? ' style="color:var(--neg)"' : ""}><span class="sic">${icon(ic, 22)}</span><span class="grow"><span class="rt">${t}</span>${sub ? `<span class="rs" style="margin-top:3px">${sub}</span>` : ""}</span>${val !== "" && val !== undefined ? `<span class="mut" style="font-weight:500">${val}</span>` : ""}${red ? "" : `<span class="chev">${icon("right", 20)}</span>`}</button>`;
    const put = () => (el.innerHTML = `
 ${precisaEntrar ? `<div class="card grp cfin">${srow("cfg-in", "in", "Entrar de novo", "Para voltar a salvar na nuvem", "")}</div>` : ""}
 <div class="phead"><button class="pme" type="button" id="cfg-me" aria-label="Editar perfil">${avatarHtml()}<span class="grow"><span class="pname" style="display:block">${escapeHtml(profName())}</span>${currentUser && currentUser.email ? `<span class="mut" style="display:block;margin-top:4px;font-size:15px;overflow-wrap:anywhere">${escapeHtml(currentUser.email)}</span>` : ""}</span><span class="chev">${icon("right", 20)}</span></button></div>
 <div class="card grp"><div class="row cfrow"><span class="sic">${icon("moon", 22)}</span><span class="grow"><span class="rt">Tema</span></span><div class="seg3 thseg" style="--i:${["system", "light", "dark"].indexOf(mode)}"><span class="k3" style="--i:${["system", "light", "dark"].indexOf(mode)}"></span>${["system", "light", "dark"].map(m => `<button type="button" data-th="${m}" class="${m === mode ? "on" : ""}">${m === "system" ? "Sistema" : THEME_LBL[m]}</button>`).join("")}</div></div>
 <div class="row cfrow"><span class="sic">${icon("chart", 22)}</span><span class="grow"><span class="rt">Modo punter/trader</span></span><button class="tgsw${apostOn() ? " on" : ""}" type="button" role="switch" id="cfg-pt" aria-checked="${apostOn()}" aria-label="Modo punter/trader"><i></i></button></div>
 ${apostOn() ? `<div class="row cfrow bkrow" id="cfg-bk"><span class="sic">${icon("wallet", 22)}</span><div class="bkin"><label><span>Investimento inicial</span><input class="num" id="cfg-bi" inputmode="decimal" value="${escapeHtml(moneyTxt(state.bankrollInicial))}" placeholder="R$ 0,00"><small class="rs" id="cfg-bk-sub">${bankLine()}</small></label><label><span>Stake</span><input class="num" id="cfg-st" inputmode="decimal" value="${escapeHtml(moneyTxt(state.stakeUnit))}" placeholder="R$ 0,00"></label></div></div>` : ""}
 ${srow("cfg-tags", "tag", "Tags", (state.tags || []).length ? `<span class="tgrow">${state.tags.map(t => tagIco(t, 16)).join("")}</span>` : "", "")}
 ${apostOn() ? srow("cfg-met", "list", "Mercados", `${marketList().length} mercados`, "") : ""}
 ${srow("cfg-fav", "star", "Favoritos", `${(state.favComps || []).length} ${(state.favComps || []).length === 1 ? "competição" : "competições"} | ${(state.favTeams || []).length} ${(state.favTeams || []).length === 1 ? "equipe" : "equipes"}`, "")}
 ${srow("cfg-inst", "inst", "Instalar o app", "", "")}
 ${srow("cfg-fale", "msg", "Fale conosco", "", "")}</div>

 <div class="card grp cfout">${srow("cfg-out", "out", "Sair", "", "", true)}</div>`);
    const idRow = x => x.id || x.querySelector(".rt").textContent;
    if (trocaModo && !isDesk()) MV.rows(el, ".row", idRow, put, TROCA.ms, TROCA.ease);
    else MV.run(el, { k: ".pme, .row", id: idRow, box: "#view-config .card.grp:has(#cfg-pt)", mid: true, ...TROCA }, put);
    byId("cfg-me").onclick = openProfile;
    el.querySelector(".thseg").onclick = e => {
      const b = e.target.closest("[data-th]");
      if (!b) return;
      const i = ["system", "light", "dark"].indexOf(b.dataset.th);
      el.querySelector(".thseg .k3").style.setProperty("--i", i);
      el.querySelectorAll(".thseg button").forEach(x => x.classList.toggle("on", x === b));
      setTimeout(() => setThemeMode(b.dataset.th), 180);
    };
    const bk = (id, key) => {
      const i = byId(id);
      let t = 0;
      const save = () => {
        clearTimeout(t);
        const v = parseBRL(i.value);
        if (!(v >= 0) || v === state[key]) return;
        state[key] = v;
        persist();
        const sub = byId("cfg-bk-sub");
        if (sub) sub.innerHTML = bankLine();
      };
      i.addEventListener("focus", () => setTimeout(() => i.select(), 0));
      i.addEventListener("input", () => {
        clearTimeout(t);
        t = setTimeout(save, 500);
      });
      i.addEventListener("blur", () => {
        save();
        i.value = moneyTxt(state[key]);
      });
      i.addEventListener("keydown", e => {
        if (e.key === "Enter") i.blur();
      });
    };
    if (byId("cfg-bi")) {
      bk("cfg-bi", "bankrollInicial");
      bk("cfg-st", "stakeUnit");
      byId("cfg-met").onclick = openMethods;
    }
    byId("cfg-pt").onclick = e => {
      const chave = () => [byId("cfg-pt"), byId("cfg-pt").firstElementChild, byId("navInd"), byId("sbInd")],
        foto = (x, i) => {
          const c = getComputedStyle(x);
          return i === 0 ? { backgroundColor: c.backgroundColor } : i === 1 ? { transform: c.transform } : i === 2 ? { left: c.left, width: c.width } : { top: c.top };
        },
        antes = chave().map(foto);
      state.punter = !apostOn();
      persist();
      trocaModo = true;
      renderTabs();
      trocaModo = false;
      chave().forEach((x, i) => {
        x.style.transition = "none";
        const a = MV.an(x, [antes[i], foto(x, i)], TROCA.ms, TROCA.ease);
        if (a) a.onfinish = a.oncancel = () => (x.style.transition = "");
        else x.style.transition = "";
      });
    };
    byId("cfg-tags").onclick = openTags;
    byId("cfg-fav").onclick = openFavs;
    byId("cfg-inst").onclick = openInstall;
    byId("cfg-fale").onclick = () => contatoJanela("", "", true);
    byId("cfg-out").onclick = signOut;
    if (byId("cfg-in")) byId("cfg-in").onclick = entrarDeNovo;
  }

  function bankLine() {
    return `Atual <b class="num">${fmtBRL(computeStats().atual)}</b>`;
  }

  function bankSummary() {
    const st = computeStats();
    const pct = st.atual > 0 && state.stakeUnit > 0 ? (state.stakeUnit / st.atual) * 100 : 0;
    const cell = (k, v, cls) => `<div class="bkc"><span>${k}</span><b class="num ${cls || ""}">${v}</b></div>`;
    return `<div class="bkhero"><span>Investimento atual</span><b class="num">${fmtBRL(st.atual)}</b><small class="num ${st.lucroReais > 0 ? "up" : st.lucroReais < 0 ? "dn" : ""}">${sBRL(st.lucroReais)} desde o início</small></div>
  <div class="bkgrid">${cell("Lucro em unidades", (st.lucroUnidades > 0 ? "+" : "") + st.lucroUnidades.toFixed(2) + " u", st.lucroUnidades > 0 ? "up" : st.lucroUnidades < 0 ? "dn" : "")}${cell("ROI", (st.roi * 100).toFixed(1) + "%", st.roi > 0 ? "up" : st.roi < 0 ? "dn" : "")}${cell("Taxa de acerto", (st.taxaAcerto * 100).toFixed(0) + "%")}${cell("Odd média", st.oddMedia ? fmtOdd(st.oddMedia) : "-")}${cell("Total investido", fmtBRL(st.apostado))}${cell("Em jogo agora", fmtBRL(st.emJogo))}${cell("Entradas", String(st.wins + st.losses + st.pushes))}${cell("Stake atual", pct ? pct.toFixed(1) + "% do investimento" : "-")}</div>`;
  }

  function openBank() {
    const el =
      openFull(`<div class="body"><div class="wrap">${topBar(`<h1 class="ttl">Investimento e stake</h1>`)}
  ${bankSummary()}
  <p class="bkh">Configuração</p>
  <div class="fg">${finp("Investimento inicial", "b-ini", moneyTxt(state.bankrollInicial), "R$ 0,00", "decimal")}${finp("Stake (1 unidade)", "b-stk", moneyTxt(state.stakeUnit), "R$ 0,00", "decimal")}</div>
  <p class="cs-h" id="b-pct"></p>
  <div id="mv-list" hidden></div><div hidden><button id="mv-dep" type="button"></button><button id="mv-saq" type="button"></button></div></div></div>
  <div class="foot"><button class="btn p" id="b-save" type="button">Salvar</button></div>`);
    el.classList.add("tall");
    el.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) {
        window.__onUndo = null;
        closeFull(el);
      }
    });
    const drawMov = () => {
      const l = [...(state.movs || [])].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      el.querySelector("#mv-list").innerHTML = l.length
        ? l
            .map(
              m =>
                `<div class="mvr"><span class="grow"><b>${m.tipo === "saq" ? "Saque" : "Depósito"}</b><span>${shortDate(m.date)}</span></span><span class="num" style="font-weight:600;color:var(--${m.tipo === "saq" ? "neg" : "pos"})">${m.tipo === "saq" ? "-" : "+"}${fmtBRL(Number(m.valor) || 0)}</span><button class="ib" type="button" data-mv="${m.id}" aria-label="Excluir">${icon("trash", 18)}</button></div>`
            )
            .join("")
        : `<p class="empty" style="padding:22px 0">Nenhum depósito ou saque.</p>`;
    };
    drawMov();
    window.__onUndo = () => {
      if (el.isConnected) drawMov();
    };
    el.querySelector("#mv-list").onclick = e => {
      const b = e.target.closest("[data-mv]");
      if (!b) return;
      const m = (state.movs || []).find(x => x.id === b.dataset.mv);
      if (!m) return;
      snapshotForUndo();
      state.movs = state.movs.filter(x => x.id !== m.id);
      persist();
      drawMov();
      renderTabs();
      notifyUndoable(m.tipo === "saq" ? "Saque excluído" : "Depósito excluído");
    };
    const addMov = tipo => {
      let dt = todayIso();
      const sh = openSheet(
        tipo === "saq" ? "Sacar" : "Depositar",
        `<div class="mvs"><div class="fg">${finp("Valor", "mv-v", "", "R$ 0,00", "decimal", true)}<button class="fc fw" type="button" data-k="date"><span class="fk">Data</span><span class="fv" id="mv-d">${shortDate(dt)}</span></button></div><button class="btn p" id="mv-ok" type="button" style="margin-top:16px">${tipo === "saq" ? "Sacar" : "Depositar"}</button></div>`
      );
      if (isDesk())
        setTimeout(() => {
          const i = sh.querySelector("#mv-v");
          if (i) i.focus();
        }, 80);
      sh.querySelector("[data-k=date]").onclick = () =>
        pickDate(
          dt,
          v => {
            dt = v;
            sh.querySelector("#mv-d").textContent = shortDate(dt);
          }
        );
      sh.querySelector("#mv-ok").onclick = () => {
        const v = parseBRL(sh.querySelector("#mv-v").value);
        if (!(v > 0)) {
          sh.querySelector(".fc").classList.add("miss");
          shakeBtn(sh.querySelector("#mv-ok"));
          return;
        }
        if (!Array.isArray(state.movs)) state.movs = [];
        state.movs.push({ id: uid(), date: dt, tipo, valor: v });
        persist();
        closeSheet(sh);
        drawMov();
        renderTabs();
        showToast(tipo === "saq" ? "Saque registrado" : "Depósito registrado");
      };
    };
    el.querySelector("#mv-dep").onclick = () => addMov("dep");
    el.querySelector("#mv-saq").onclick = () => addMov("saq");
    const pctTxt = () => {
      const st = computeStats(),
        stk = parseBRL(el.querySelector("#b-stk").value);
      el.querySelector("#b-pct").textContent = st.atual > 0 && stk > 0 ? `1 unidade equivale a ${((stk / st.atual) * 100).toFixed(1)}% do investimento atual.` : "";
    };
    pctTxt();
    el.querySelector("#b-stk").addEventListener("input", pctTxt);
    el.querySelector("#b-save").onclick = () => {
      state.bankrollInicial = parseBRL(el.querySelector("#b-ini").value);
      state.stakeUnit = parseBRL(el.querySelector("#b-stk").value);
      persist();
      window.__onUndo = null;
      closeFull(el);
      renderTabs();
      showToast("Investimento e stake salvos");
    };
  }

  function openNames(kind) {
    const isC = kind === "campeonato",
      arr = () => (isC ? state.championships : state.clubs),
      title = isC ? "Campeonatos" : "Clubes";
    let q = isC ? champSearch : clubSearch;
    const el =
      openFull(`<div class="body"><div class="wrap">${topBar(`<h1 class="ttl">${title}</h1>`, `<button class="ib flat mut" id="n-clr" type="button" aria-label="Limpar todos os ${title.toLowerCase()}">${icon("trash", 20)}</button>`)}
  <div class="nadd"><input class="inp" id="n-new" autocomplete="off" placeholder="Novo ${kind}" aria-label="Novo ${kind}"><button class="pill on" id="n-add" type="button">Adicionar</button></div>
  <div class="srch">${icon("search", 18)}<input id="n-q" autocomplete="off" placeholder="Buscar ${kind}" aria-label="Buscar ${kind}" value="${escapeHtml(q)}"></div>
  <div id="n-list" class="nlist"></div></div></div>`);
    el.classList.add("tall");
    const draw = () => {
      const l = arr().filter(x => buscaBate(x, q));
      const h = l.length
        ? l
            .map(
              x =>
                `<div class="row nrow"><span class="grow rt" style="font-weight:500">${escapeHtml(x)}</span><button class="ib flat mut" type="button" data-del="${escapeHtml(x)}" aria-label="Excluir ${escapeHtml(x)}">${icon("x", 18)}</button></div>`
            )
            .join("")
        : `<div class="empty">Nada encontrado.</div>`;
      const put = () => (el.querySelector("#n-list").innerHTML = h);
      if (digitando()) put();
      else MV.run(el, { k: "#n-list > *", id: x => x.textContent, max: 120 }, put);
    };
    draw();
    window.__onUndo = draw;
    const add = () => {
      const i = el.querySelector("#n-new");
      const v = i.value.trim();
      if (!v) return;
      const added = ensureListed(arr(), v);
      if (!added) {
        showToast(`O ${kind} "${v}" já está cadastrado`);
        return;
      }
      i.value = "";
      persist();
      draw();
      showToast(`"${v}" cadastrado`);
    };
    el.querySelector("#n-add").onclick = add;
    el.querySelector("#n-new").addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        add();
      }
    });
    el.querySelector("#n-q").oninput = e => {
      q = e.target.value;
      if (isC) champSearch = q;
      else clubSearch = q;
      clearTimeout(fvDeb);
      fvDeb = setTimeout(() => el.isConnected && draw(), 120);
    };
    el.querySelector("#n-list").addEventListener("click", e => {
      const b = e.target.closest("[data-del]");
      if (!b) return;
      snapshotForUndo();
      const a = arr(),
        i = a.indexOf(b.dataset.del);
      if (i < 0) return;
      a.splice(i, 1);
      persist();
      draw();
      notifyUndoable(`${isC ? "Campeonato" : "Clube"} excluído`);
    });
    el.querySelector("#n-clr").onclick = () => {
      const list = arr();
      const plural = title.toLowerCase();
      if (!list.length) {
        showToast(`Não há ${plural} cadastrados`);
        return;
      }
      const alvo = list.length === 1 ? `o único ${kind} cadastrado` : `os ${list.length} ${plural} cadastrados`;
      showConfirmModal({
        title: `Limpar todos os ${plural}?`,
        message: `Isso vai excluir ${alvo}. Você poderá desfazer logo em seguida.`,
        confirmLabel: "Limpar tudo",
        onConfirm: () => {
          snapshotForUndo();
          if (isC) state.championships = [];
          else state.clubs = [];
          persist();
          draw();
          notifyUndoable(isC ? "Campeonatos excluídos" : "Clubes excluídos");
        }
      });
    };
    el.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) {
        window.__onUndo = null;
        closeFull(el);
        renderTabs();
      }
    });
  }

  const EDGE_W = 20;

  function removeLayerNow(t) {
    t.remove();
    if (!document.querySelector("#layer .full:not(.out)")) document.documentElement.classList.remove("fopen");
    if (!byId("layer") || !byId("layer").children.length) document.documentElement.classList.remove("ov-open");
    healSoon();
    if (window.__onUndo && t.querySelector && t.querySelector("#n-list")) {
      window.__onUndo = null;
      renderTabs();
    }
  }

  function backTarget() {
    const l = byId("layer");
    if (!l || !l.lastElementChild) return null;
    const t = l.lastElementChild;
    if (t.classList.contains("out")) return null;
    if (t.classList.contains("ovl")) return { el: t.querySelector(".sheet"), wrap: t, go: () => removeLayerNow(t) };
    return { el: t, wrap: t, go: () => removeLayerNow(t) };
  }

  let EDGE = null;

  document.addEventListener(
    "touchstart",
    e => {
      if (EDGE && EDGE.axis === "x") {
        edgeEnd();
        return;
      }
      EDGE = null;
      if (isDesk() || e.touches.length !== 1) return;
      const t = e.touches[0];
      if (t.clientX >= EDGE_W) return;
      const bt = backTarget();
      if (!bt) return;
      EDGE = { ...bt, x0: t.clientX, y0: t.clientY, dx: 0, axis: null, v: 0, lx: t.clientX, lt: performance.now() };
      document.documentElement.classList.remove("fundo-off");
    },
    { passive: true, capture: true }
  );

  function bordaMove(e) {
    if (!EDGE) return;
    const t = e.touches[0],
      dx = t.clientX - EDGE.x0,
      dy = t.clientY - EDGE.y0;
    if (!EDGE.axis) {
      if (Math.abs(dx) + Math.abs(dy) < 8) return;
      EDGE.axis = dx > 0 && Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (EDGE.axis !== "x") {
        EDGE = null;
        return;
      }
      EDGE.el.style.animation = "none";
      EDGE.el.style.transition = "none";
      if (EDGE.wrap._back && EDGE.wrap.classList.contains("full")) {
        EDGE.wrap._back();
        const u = EDGE.wrap.previousElementSibling;
        if (u && u.classList.contains("under")) EDGE.under = u;
      }
      EDGE.back =
        !EDGE.el.classList.contains("sheet") &&
        document.querySelectorAll("#layer .full:not(.out)").length === 1 &&
        matchMedia("(max-width:899px)").matches
          ? [...document.querySelectorAll(".shell")]
          : [];
      EDGE.back.forEach(b => {
        b.style.transition = "none";
      });
    }
    e.stopPropagation();
    const now = performance.now();
    EDGE.v = (t.clientX - EDGE.lx) / Math.max(1, now - EDGE.lt);
    EDGE.lx = t.clientX;
    EDGE.lt = now;
    EDGE.dx = Math.max(0, dx);
    EDGE.el.style.transform = `translate3d(${EDGE.dx}px,0,0)`;
    edgeBack(EDGE, EDGE.dx / innerWidth);
    if (EDGE.wrap !== EDGE.el) EDGE.wrap.style.opacity = String(Math.max(0.2, 1 - EDGE.dx / innerWidth));
  }

  function edgeBack(E, p) {
    if (!E.back || !E.back.length) return;
    p = Math.max(0, Math.min(1, p));
    const claro = document.documentElement.getAttribute("data-theme") === "light";
    E.back.forEach(b => {
      b.style.transform = `translate3d(${(-28 * (1 - p)).toFixed(2)}%,0,0)`;
      b.style.filter = claro ? "" : `brightness(${(0.45 + 0.55 * p).toFixed(3)})`;
    });
  }

  let EDGE_ANIM = 0,
    fundoT = 0;

  function armaFundo() {
    clearTimeout(fundoT);
    fundoT = setTimeout(() => {
      const h = document.documentElement;
      if (!h.classList.contains("fopen")) return;
      if (EDGE || EDGE_ANIM) return armaFundo();
      h.classList.add("fundo-off");
    }, 650);
  }

  new MutationObserver(() => {
    const h = document.documentElement;
    if (!h.classList.contains("fopen")) {
      clearTimeout(fundoT);
      if (h.classList.contains("fundo-off")) h.classList.remove("fundo-off");
    } else if (!h.classList.contains("fundo-off")) armaFundo();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  function edgeEnd(e) {
    const E = EDGE;
    EDGE = null;
    if (!E || E.axis !== "x") return;
    EDGE_ANIM++;
    const w = innerWidth,
      commit = !(e && e.type === "touchcancel") && (E.dx > w * 0.33 || (E.v > 0.35 && E.dx > 30));
    const left = commit ? w - E.dx : E.dx,
      ms = Math.round(Math.max(160, Math.min(340, (left / Math.max(0.9, Math.abs(E.v))) * 1.4))),
      ease = "cubic-bezier(.25,.9,.3,1)";
    E.el.style.transition = `transform ${ms}ms ${ease}`;
    E.el.style.transform = `translate3d(${commit ? w : 0}px,0,0)`;
    if (E.back && E.back.length) {
      E.back.forEach(b => {
        b.style.transition = `transform ${ms}ms ${ease},filter ${ms}ms ${ease}`;
      });
      edgeBack(E, commit ? 1 : 0);
    }
    if (E.wrap !== E.el) {
      E.wrap.style.transition = `opacity ${ms}ms ease`;
      E.wrap.style.opacity = commit ? "0" : "";
    }
    setTimeout(() => {
      if (commit) {
        if (E.back)
          E.back.forEach(b => {
            b.style.transition = "none";
          });
        E.go();
      } else {
        if (E.under) E.under.remove();
        E.el.style.transition = "";
        E.el.style.transform = "";
        E.el.style.animation = "";
        if (E.wrap !== E.el) {
          E.wrap.style.transition = "";
          E.wrap.style.opacity = "";
        }
      }
      if (E.back && E.back.length)
        requestAnimationFrame(() =>
          requestAnimationFrame(() =>
            E.back.forEach(b => {
              b.style.transition = "";
              b.style.transform = "";
              b.style.filter = "";
            })
          )
        );
      EDGE_ANIM = Math.max(0, EDGE_ANIM - 1);
      healSoon();
    }, ms + 20);
  }

  document.addEventListener("touchend", edgeEnd, { capture: true });
  document.addEventListener("touchcancel", edgeEnd, { capture: true });

  // Proteção geral: se algum gesto ou animação for interrompido, a tela de trás
  // nunca pode ficar deslocada ou escurecida sem nenhuma tela aberta por cima.
  function healShell() {
    if ((EDGE && EDGE.axis) || EDGE_ANIM) return;
    const html = document.documentElement;
    const layer = byId("layer");
    const w = innerWidth;
    if (layer)
      [...layer.children].forEach(t => {
        if (t.classList.contains("out")) return;
        const el = t.classList.contains("ovl") ? t.querySelector(".sheet") || t : t;
        const tr = el.style.transform;
        if (!tr && !t.style.opacity) return;
        const m = /translate3d\(\s*(-?[\d.]+)px/.exec(tr || "");
        if (m && parseFloat(m[1]) >= w * 0.9) return removeLayerNow(t);
        el.style.transition = "";
        el.style.transform = "";
        el.style.animation = "";
        t.style.transition = "";
        t.style.opacity = "";
      });
    if (!document.querySelector("#layer .full:not(.out)")) html.classList.remove("fopen");
    if (!layer || !layer.children.length) html.classList.remove("ov-open");
    document.querySelectorAll(".shell,.nav").forEach(b => {
      if (b.style.transform || b.style.filter) {
        b.style.transition = "";
        b.style.transform = "";
        b.style.filter = "";
      }
    });
  }

  let healT = 0;
  function healSoon(ms = 450) {
    clearTimeout(healT);
    healT = setTimeout(healShell, ms);
  }

  document.addEventListener("touchend", () => healSoon(), { passive: true });
  document.addEventListener("touchcancel", () => healSoon(), { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return healSoon(50);
    const nav = byId("nav");
    if (navDrag.g) {
      navDrag.g = null;
      if (nav) {
        nav.classList.remove("dragging");
        nav.querySelectorAll(".bn.hot").forEach(b => b.classList.remove("hot"));
      }
      byId("navInd") && (byId("navInd").style.transform = "");
      placeInd();
    }
    if (EDGE) edgeEnd({ type: "touchcancel" });
  });
  addEventListener("pageshow", () => healSoon(50));
  addEventListener("resize", () => healSoon(200));

  function formatHoraLivre(raw) {
    const digits = String(raw || "")
      .replace(/\D/g, "")
      .slice(0, 4);
    if (!digits) return "00:00";
    let hh, mm;
    if (digits.length <= 2) {
      hh = digits;
      mm = "00";
    } else {
      hh = digits.slice(0, digits.length - 2);
      mm = digits.slice(-2);
    }
    let h = Math.min(23, parseInt(hh, 10) || 0);
    let m = Math.min(59, parseInt(mm, 10) || 0);
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  }

  function attachFreeHoraInput(input) {
    if (!input || input.dataset.freeHoraBound) return;
    input.dataset.freeHoraBound = "1";
    input.addEventListener("keydown", e => {
      if (e.key === "Enter") input.blur();
    });
    input.addEventListener("blur", () => {
      const formatted = formatHoraLivre(input.value);
      if (formatted !== input.value) {
        input.value = formatted;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
  }

  function escapeHtml(str) {
    if (str === undefined || str === null) return "";
    return String(str).replace(
      /[&<>"']/g,
      ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]
    );
  }

  document.getElementById("auth-form").addEventListener("submit", e => {
    e.preventDefault();
    handleAuthSubmit();
  });

  document.getElementById("auth-eye").addEventListener("click", () => {
    const p = document.getElementById("auth-password");
    p.type = p.type === "password" ? "text" : "password";
    MV.icon(document.getElementById("auth-eye"), icon(p.type === "text" ? "eyeoff" : "eye", 20));
    MV.an(p, [{ color: "transparent" }, { color: getComputedStyle(p).color }], 150);
  });

  document.getElementById("auth-ajuda").addEventListener("click", () => {
    const err = document.getElementById("auth-error");
    contatoJanela(err.style.color ? "" : err.textContent, document.getElementById("auth-email").value.trim());
  });

  document
    .getElementById("auth-switch-btn")
    .addEventListener("click", () => setAuthMode(authMode === "login" ? "signup" : "login"));

  document.getElementById("auth-forgot-btn").addEventListener("click", async () => {
    if (authMode === "reset") {
      passwordRecoveryPending = false;
      if (supabase) {
        try {
          await supabase.auth.signOut({ scope: "local" });
        } catch (e) {}
      }
      try {
        history.replaceState(null, "", window.location.pathname);
      } catch (e) {}
    }
    setAuthMode(authMode === "login" ? "forgot" : "login");
  });

  async function boot() {
    updateNetBanner();
    let showedCache = false;
    const cache = readCache();
    if (cache && !passwordRecoveryPending) {
      currentUser = { id: cache.userId, email: cache.email };
      state = stateFromCache(cache);
      hideAuthScreen();
      renderShell();
      showedCache = true;
      abreComLogos();
    }
    try {
      await loadSupabaseLib();
    } catch (e) {
      libFailed = true;
    }
    initSupabase();
    if (!supabase) {
      if (!showedCache) showAuthScreen("login", "Sem internet. Conecte-se para entrar.");
      updateNetBanner();
      const tenta = setInterval(() => {
        if (!isOnline()) return;
        loadSupabaseLib().then(() => {
          clearInterval(tenta);
          window.location.reload();
        }, () => {});
      }, 8000);
      return;
    }
    if (showedCache && !isOnline()) {
      updateNetBanner();
      return;
    }
    let session = null,
      sessErr = null;
    try {
      const r = await withTimeout(supabase.auth.getSession(), showedCache ? 8000 : 20000);
      session = r.data && r.data.session;
      sessErr = r.error;
    } catch (e) {
      sessErr = e;
    }
    if (passwordRecoveryPending) {
      currentUser = (session && session.user) || null;
      showAuthScreen("reset");
      return;
    }
    if (session && session.user) {
      const sameAsShown = showedCache && currentUser && currentUser.id === session.user.id;
      if (showedCache && !sameAsShown) clearCache();
      currentUser = session.user;
      const before = JSON.stringify(state);
      await syncAfterLogin();
      if (sameAsShown) {
        if (JSON.stringify(state) !== before) renderTabs();
      } else {
        hideAuthScreen();
        renderShell();
      }
      subscribeRealtime();
      updateNetBanner();
      return;
    }
    if (showedCache && (!isOnline() || (sessErr && isNetworkError(sessErr)))) {
      updateNetBanner();
      return;
    }
    if (showedCache) {
      ficaComCopia();
      return;
    }
    currentUser = null;
    showAuthScreen("login");
    try {
      const retryEmail = sessionStorage.getItem(AUTH_RETRY_EMAIL_KEY);
      if (retryEmail) {
        sessionStorage.removeItem(AUTH_RETRY_EMAIL_KEY);
        document.getElementById("auth-email").value = retryEmail;
        document.getElementById("auth-error").textContent =
          "A conexão travou e a página foi recarregada. Digite sua senha para entrar.";
      }
    } catch (e) {}
  }

  function bindAuthEvents() {
    supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        passwordRecoveryPending = true;
        currentUser = (session && session.user) || currentUser;
        document.getElementById("auth-email").value = "";
        document.getElementById("auth-password").value = "";
        showAuthScreen("reset");
        return;
      }
      if (event === "SIGNED_IN" && !passwordRecoveryPending && (!currentUser || currentUser.id !== session.user.id)) {
        currentUser = session.user;
        hideAuthScreen();
        document.getElementById("auth-email").value = "";
        document.getElementById("auth-password").value = "";
        (async () => {
          await syncAfterLogin();
          renderShell();
          subscribeRealtime();
          updateNetBanner();
        })();
      } else if (
        (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") &&
        session &&
        currentUser &&
        currentUser.id === session.user.id &&
        !sessionReady &&
        !passwordRecoveryPending
      ) {
        currentUser = session.user;
        sessionReady = true;
        marcaEntrar(false);
        hideAuthScreen();
        document.getElementById("auth-back").style.display = "none";
        subscribeRealtime();
        if (cacheIsDirty()) pushCache();
        else pullLatest();
      } else if (event === "SIGNED_OUT") {
        if (!manualSignOut && readCache()) {
          ficaComCopia();
          return;
        }
        if (currentUser || manualSignOut) handleSignedOut();
        else showAuthScreen("login");
      }
    });
  }

  document.body.addEventListener("animationend", function onBodyAnim(e) {
    if (e.target === document.body) {
      document.body.classList.add("loaded");
      document.body.removeEventListener("animationend", onBodyAnim);
    }
  });

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  toTop();

  const SPLASH_MIN = (() => {
    if (document.documentElement.classList.contains("nosplash")) return 0;
    try {
      if (sessionStorage.getItem("app.upd")) {
        sessionStorage.removeItem("app.upd");
        return 0;
      }
    } catch {}
    return 2000;
  })();

  let SPLASH_WAIT = false;
  let SPLASH_T = setTimeout(() => hideSplash(), 12000);

  function hideSplash() {
    const falta = SPLASH_MIN - performance.now();
    if (falta > 0) {
      if (!SPLASH_WAIT) {
        SPLASH_WAIT = true;
        setTimeout(() => {
          SPLASH_WAIT = false;
          hideSplash();
        }, falta);
      }
      return;
    }
    clearTimeout(SPLASH_T);
    try {
      sessionStorage.setItem("ctrl.aberto", "1");
    } catch (e) {}
    const el = document.getElementById("splash");
    if (!el || el.classList.contains("hide")) return;
    el.classList.add("hide");
    setTimeout(() => el.remove(), 500);
  }

  function abreComLogos() {
    const hoje = todayIso();
    preloadLogos([addDays(hoje, -1), addDays(hoje, 1)]);
    return preloadLogos([hoje], document.documentElement.classList.contains("nosplash") ? 1200 : 2000).then(hideSplash, hideSplash);
  }

  function navMouse(A) {
    const fino = matchMedia("(hover:hover) and (pointer:fine)"),
      K = A.chave;
    let abertos = [],
      volta = [],
      frente = [],
      prof = A.prof(),
      aba = A.aba(),
      nosso = false,
      clique = null,
      feito = { t: -1e9, f: "" },
      armado = false,
      agenda = 0;
    const texto = el => (el.textContent || "").trim().slice(0, 80);
    const caminho = el => {
      const p = [];
      for (let n = el; n && n.parentElement && n !== document.body; n = n.parentElement) p.unshift([...n.parentElement.children].indexOf(n));
      return { el, p, tx: texto(el) };
    };
    const acha = c => {
      if (c.el.isConnected) return c.el;
      let n = document.body;
      for (const i of c.p) if (!(n = n.children[i])) return null;
      return texto(n) === c.tx ? n : null;
    };
    const sync = () => {
      agenda = 0;
      const d = A.prof(),
        t = A.aba();
      if (d > prof) {
        const c = clique && performance.now() - clique.t < 4000 ? clique.c : null;
        for (let i = prof; i < d; i++) abertos[i] = c;
        if (!nosso) frente = [];
      } else if (d < prof) {
        if (nosso) for (let i = prof - 1; i >= d; i--) if (abertos[i]) frente.push({ c: abertos[i] });
        abertos.length = d;
      }
      prof = d;
      if (t !== aba) {
        if (!nosso) {
          volta.push(aba);
          frente = [];
        }
        aba = t;
      }
    };
    const voltar = () => {
      sync();
      nosso = true;
      if (prof > 0) return A.voltar();
      if (!volta.length) return;
      frente.push({ aba });
      A.irAba(volta.pop());
    };
    const avancar = () => {
      sync();
      const x = frente.pop();
      if (!x) return;
      nosso = true;
      if (x.aba !== undefined) {
        volta.push(aba);
        return A.irAba(x.aba);
      }
      const el = acha(x.c);
      if (el) el.click();
    };
    const agir = (ir, f) => {
      const agora = performance.now();
      if (feito.f !== f && agora - feito.t < (feito.f === "g" ? 1500 : 700)) return;
      feito = { t: agora, f };
      if (menuAberto) return menuAberto.fecha();
      ir ? avancar() : voltar();
    };
    const armar = () => {
      if (armado || !fino.matches) return;
      armado = true;
      const s = history.state;
      if (s && s[K] !== undefined) return;
      try {
        history.replaceState({ ...(s || {}), [K]: 0 }, "");
        history.pushState({ [K]: 1 }, "");
        history.pushState({ [K]: 2 }, "");
        history.back();
      } catch (e) {}
    };
    document.addEventListener(
      "click",
      e => {
        if (e.target instanceof Element && e.target.isConnected) clique = { c: caminho(e.target), t: performance.now() };
      },
      true
    );
    ["pointerdown", "mousedown", "pointerup", "mouseup", "auxclick"].forEach(n =>
      addEventListener(
        n,
        e => {
          if (e.button !== 3 && e.button !== 4) return;
          if (n[0] !== "p") e.preventDefault();
          e.stopImmediatePropagation();
          armar();
          if (n === "mouseup") agir(e.button === 4, "m");
        },
        true
      )
    );
    ["pointerdown", "keydown"].forEach(n =>
      addEventListener(
        n,
        e => {
          if (!e.isTrusted) return;
          nosso = false;
          armar();
        },
        true
      )
    );
    addEventListener("popstate", e => {
      const p = e.state && e.state[K];
      if (p !== 0 && p !== 2) return;
      history.go(p === 0 ? 1 : -1);
      agir(p === 2, "h");
    });
    let gesto = null;
    const rola = (el, dx) => {
      for (let n = el instanceof Element ? el : null; n && n !== document.documentElement; n = n.parentElement) {
        if (A.livre && n.matches(A.livre)) return true;
        const max = n.scrollWidth - n.clientWidth;
        if (max > 1 && /auto|scroll/.test(getComputedStyle(n).overflowX) && (dx < 0 ? n.scrollLeft > 0.5 : n.scrollLeft < max - 0.5)) return true;
      }
      return false;
    };
    addEventListener(
      "wheel",
      e => {
        if (!fino.matches || e.ctrlKey || e.deltaMode) return;
        const agora = performance.now();
        if (!gesto || agora - gesto.t > 350) gesto = { x: 0, y: 0, feito: false, livre: null };
        gesto.t = agora;
        gesto.x += e.deltaX;
        gesto.y += e.deltaY;
        if (gesto.feito) return;
        if (gesto.livre === null && Math.abs(gesto.x) + Math.abs(gesto.y) >= 6) gesto.livre = Math.abs(gesto.y) >= Math.abs(gesto.x) || rola(e.target, gesto.x);
        if (gesto.livre !== false || Math.abs(gesto.x) < 90 || Math.abs(gesto.x) < Math.abs(gesto.y) * 2) return;
        gesto.feito = true;
        agir(gesto.x > 0, "g");
      },
      { passive: true, capture: true }
    );
    new MutationObserver(() => {
      if (!agenda) agenda = requestAnimationFrame(sync);
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  }

  navMouse({
    chave: "ctrlNav",
    prof: () => (byId("layer") ? [...byId("layer").children].filter(x => !x.classList.contains("out")).length : 0),
    voltar: () => {
      const t = [...byId("layer").children].filter(x => !x.classList.contains("out")).pop(),
        b = t && t.querySelector(t.classList.contains("ovl") ? "[data-x]" : "[data-close]");
      b ? b.click() : closeTopLayer();
    },
    aba: () => currentTab,
    irAba: goTab
  });

  const NOME_CURTO = {
    "Marseille Endoume Catalans": "Endoume",
    "Independente São Joseense": "São Joseense",
    "US Boulogne Côte-d'Opale": "Boulogne",
    "Royale Union Saint-Gilloise": "Union SG",
    "Americano Futebol Clube": "Americano",
    "Jeonbuk Hyundai Motors": "Jeonbuk",
    "New England Revolution": "New England",
    "Eintracht Braunschweig": "Braunschweig",
    "Olympique de Marseille": "Marseille",
    "Brasil de Pelotas": "Brasil-RS",
    "Brighton & Hove Albion": "Brighton",
    "Leeds United": "Leeds",
    "Deportivo de A Coruña": "La Coruña",
    "Atromitos Athinon": "Atromitos",
    "West Bromwich Albion": "West Brom",
    "Racing Club de France": "Racing",
    "San Jose Earthquakes": "San Jose",
    "Vancouver Whitecaps": "Vancouver",
    "Burgos Club de Fútbol": "Burgos",
    "Oud-Heverlee Leuven": "OH Leuven",
    "Greuther Fürth": "Fürth",
    "ABECAT Ouvidorense": "Abecat",
    "Queens Park Rangers": "QPR",
    "Yokohama F. Marinos": "Yokohama",
    "Urawa Red Diamonds": "Urawa Reds",
    "Daejeon Hana Citizen": "Daejeon",
    "Shabab Al-Ahli Dubai": "Shabab Al-Ahli",
    "Bayer Leverkusen": "Leverkusen",
    "St Pryvé St Hilaire": "St Pryvé",
    "Sporting Kansas City": "Kansas City",
    "Borussia M'gladbach": "M'gladbach",
    "Sanfrecce Hiroshima": "Hiroshima",
    "Dynamo Dresden": "Dresden",
    "Académico Viseu": "Viseu",
    "Aviron Bayonnais": "Bayonnais",
    "Slovan Bratislava": "Slovan",
    "Jagiellonia Białystok": "Jagiellonia",
    "Dinamo Zagreb": "Din. Zagreb",
    "Seattle Sounders": "Seattle",
    "Olympique Lyonnais": "Lyon",
    "Bayern München": "Bayern",
    "Académica Coimbra": "Académica",
    "Paris Saint-Germain": "PSG",
    "Pays de Saint-Omer": "Saint-Omer",
    "Milton Keynes Dons": "MK Dons",
    "Kaiserslautern": "K'lautern",
    "Pakhtakor Tashkent": "Pakhtakor",
    "Estrela Amadora": "E. Amadora",
    "Sampaio Corrêa-RJ": "Sampaio-RJ",
    "Saint-Pierre Milizac": "Milizac",
    "Fúria Novorizontino": "Novorizontino",
    "Red Bull Bragantino": "Bragantino",
    "Hapoel Be'er Sheva": "Be'er Sheva",
    "New York Red Bulls": "NY Red Bulls",
    "Borussia Dortmund": "Dortmund",
    "Al-Quwa Al-Jawiya": "Al-Quwa",
    "Tottenham Hotspur": "Tottenham",
    "Heart of Midlothian": "Hearts",
    "Rayo Majadahonda": "Majadahonda",
    "Manchester United": "Man. United",
    "Manchester City": "Man. City",
    "Werder Bremen": "Bremen",
    "St-Ouen L'Aumone": "St-Ouen",
    "Johor Darul Ta'zim": "Johor",
    "Ararat-Armenia": "Ararat",
    "Eintracht Frankfurt": "Frankfurt",
    "Albacete Balompié": "Albacete",
    "Zulte Waregem": "Waregem",
    "Philadelphia Union": "Philadelphia",
    "Nottingham Forest": "Nottingham",
    "Sporting Charleroi": "Charleroi",
    "Kawasaki Frontale": "Kawasaki",
    "Sint-Truidense": "St. Truiden",
    "Preston North End": "Preston",
    "Shrewsbury Town": "Shrewsbury",
    "Rotherham United": "Rotherham",
    "V-Varen Nagasaki": "Nagasaki",
    "Bolton Wanderers": "Bolton",
    "Atlético Piauiense": "Atlético-PI",
    "Shakhtar Donetsk": "Shakhtar",
    "Royal Antwerp": "Antwerp",
    "Fagiano Okayama": "Okayama",
    "VfL Bochum 1848": "Bochum",
    "RAAL La Louvière": "La Louvière",
    "Nîmes Olympique": "Nîmes",
    "Newcastle United": "Newcastle",
    "Minnesota United": "Minnesota",
    "Sparta Rotterdam": "Sparta",
    "Red Bull Salzburg": "Salzburg",
    "Blackburn Rovers": "Blackburn",
    "1. FC Union Berlin": "Union Berlin",
    "New York City FC": "NYCFC",
    "West Ham United": "West Ham",
    "Racing Besançon": "Besançon",
    "Portland Timbers": "Portland",
    "Panathinaikos FC": "Panathinaikos",
    "Nagoya Grampus": "Nagoya",
    "Houston Dynamo": "Houston",
    "Grenoble Foot 38": "Grenoble",
    "Chambly Oise": "Chambly",
    "Aris Thessaloniki": "Aris",
    "1. FC Heidenheim": "Heidenheim",
    "SV 07 Elversberg": "Elversberg",
    "JEF United Chiba": "JEF United",
    "Guarany de Bagé": "Guarany",
    "Viktoria Plzeň": "Plzeň",
    "Deportivo Alavés": "Alavés",
    "Crewe Alexandra": "Crewe",
    "SC Paderborn 07": "Paderborn",
    "Go Ahead Eagles": "Go Ahead",
    "Arminia Bielefeld": "Bielefeld",
    "Real Racing Club": "Racing",
    "Charlton Athletic": "Charlton",
    "Pouso Alegre FC": "Pouso Alegre",
    "Porto Sport Club": "Porto SC",
    "Capitão Poço EC": "Capitão Poço",
    "Birmingham City": "Birmingham",
    "Çaykur Rizespor": "Rizespor",
    "TSG Hoffenheim": "Hoffenheim",
    "Newport County": "Newport",
    "Kashima Antlers": "Kashima",
    "Fleetwood Town": "Fleetwood",
    "Colorado Rapids": "Colorado",
    "CN Marcílio Dias": "Marcílio Dias",
    "América Mineiro": "América-MG",
    "AC Sparta Praha": "Sparta Praha",
    "Shimizu S-Pulse": "Shimizu",
    "Pohang Steelers": "Pohang",
    "GFS Panetolikos": "Panetolikos",
    "APO Levadiakos": "Levadiakos",
    "Willem II Tilburg": "Willem II",
    "US Avellino 1912": "Avellino",
    "Erzurumspor FK": "Erzurumspor",
    "Real Sociedad B": "Sociedad B",
    "Orlando City SC": "Orlando City",
    "FC Versailles 78": "Versailles",
    "Energie Cottbus": "Cottbus",
    "Wolverhampton": "Wolves",
    "RSC Anderlecht": "Anderlecht",
    "Neftchi Fergana": "Neftchi",
    "Mansfield Town": "Mansfield",
    "Kyoto Sanga FC": "Kyoto Sanga",
    "Columbus Crew": "Columbus",
    "Club Brugge KV": "Club Brugge",
    "Mainz 05": "Mainz",
    "Union Cosnoise": "Cosnoise",
    "US Concarneau": "Concarneau",
    "Omonia Nicosia": "Omonia",
    "Kashiwa Reysol": "Kashiwa",
    "Ferencváros TC": "Ferencváros",
    "Công An Hà Nội": "CA Hà Nội",
    "Avispa Fukuoka": "Fukuoka",
    "Atlético Mineiro": "Atlético-MG",
    "SK Slavia Praha": "Slavia Praha",
    "Reus FC Reddis": "Reus",
    "Los Angeles FC": "LAFC",
    "Vasco da Gama": "Vasco",
    "USL Dunkerque": "Dunkerque",
    "Stade de Reims": "Reims",
    "SC Heerenveen": "Heerenveen",
    "Rayo Vallecano": "Rayo",
    "Newcastle Jets": "Newcastle J.",
    "Melbourne City": "Melb. City",
    "Melbourne Victory": "Melb. Victory",
    "Western Sydney Wanderers": "WS Wanderers",
    "Central Coast Mariners": "Central Coast",
    "Wellington Phoenix": "Wellington",
    "Adelaide United": "Adelaide",
    "Brisbane Roar": "Brisbane",
    "Atlético Madrid": "Atl. Madrid",
    "PSV Eindhoven": "PSV",
    "Olympiacos FC": "Olympiacos",
    "Machida Zelvia": "Machida",
    "Standard Liège": "Standard",
    "Stade Lavallois": "Laval",
    "Mito Hollyhock": "Mito",
    "VfL Osnabrück": "Osnabrück",
    "Sporting Braga": "Braga",
    "Dundee United": "Dundee Utd",
    "ADO Den Haag": "Den Haag",
    "1. FC Nürnberg": "Nürnberg",
    "UD Las Palmas": "Las Palmas",
    "Fortuna Sittard": "Sittard",
    "Wigan Athletic": "Wigan",
    "SK Sturm Graz": "Sturm Graz",
    "Real Valladolid": "Valladolid",
    "Hamburger SV": "Hamburgo",
    "Volta Redonda": "V. Redonda",
    "Stade Brestois": "Brest",
    "RC Strasbourg": "Strasbourg",
    "Inter Miami CF": "Inter Miami",
    "Schalke 04": "Schalke",
    "Athletic Bilbao": "Athletic",
    "VfL Wolfsburg": "Wolfsburg",
    "NEC Nijmegen": "NEC",
    "Grimsby Town": "Grimsby",
    "Crystal Palace": "C. Palace",
    "Stade Rennais": "Rennes",
    "Sporting Gijón": "Gijón",
    "Real Zaragoza": "Zaragoza",
    "Real Sociedad": "R. Sociedad",
    "Genêts Anglet": "Anglet",
    "Clermont Foot": "Clermont",
    "Atlanta United": "Atlanta",
    "Karlsruher SC": "Karlsruher",
    "KVC Westerlo": "Westerlo",
    "Gamba Osaka": "G. Osaka",
    "Cerezo Osaka": "C. Osaka",
    "Derby County": "Derby",
    "Leicester City": "Leicester",
    "Hellas Verona": "Verona",
    "Coventry City": "Coventry",
    "Beijing Guoan": "Beijing",
    "Swansea City": "Swansea",
    "Ipswich Town": "Ipswich",
    "Darmstadt 98": "Darmstadt",
    "Betim Futebol": "Betim",
    "Asteras Aktor": "Asteras",
    "Leyton Orient": "L. Orient",
    "Celta Fortuna": "C. Fortuna",
    "Paraná Clube": "Paraná",
    "Virtus Entella": "Entella",
    "Bradford City": "Bradford",
    "Huddersfield Town": "Huddersfield",
    "Accrington Stanley": "Accrington",
    "Peterborough United": "Peterborough",
    "Northampton Town": "Northampton",
    "Doncaster Rovers": "Doncaster",
    "Wycombe Wanderers": "Wycombe",
    "Plymouth Argyle": "Plymouth",
    "Cambridge United": "Cambridge",
    "Colchester United": "Colchester",
    "Cheltenham Town": "Cheltenham",
    "Stockport County": "Stockport",
    "Tranmere Rovers": "Tranmere",
    "Sheffield Wednesday": "Sheff. Wed.",
    "Sheffield United": "Sheff. Utd",
    "Coreia do Norte": "Cor. do Norte",
    "Coreia do Sul": "Cor. do Sul",
    "Estados Unidos": "EUA",
    "Nova Zelândia": "N. Zelândia"
  };
  const SIGLA_INI = /^(?:1\. )?(?:FC|SC|SV|AC|AA|US|UD|CF|CD|RC|KV|SK|EC|CN|VfL|VfB|ACD|AFC)\s+(?=\S{4})/,
    SIGLA_FIM = /(\S{4})\s+(?:FC|SC|CF|KV|VV|TC|FK|EC|AC|SK)$/;
  const BASE = / U-\d{2}$/;
  function curtos(n) {
    const e = n.parentElement,
      t = nomesTela.get(n);
    if (e && e.dataset.nj !== undefined) return e.dataset.nj.split("|").filter(Boolean);
    return [nomeCurto(t)];
  }
  function nomeCurto(n) {
    if (BASE.test(n)) return nomeCurto(n.replace(BASE, "")) + BASE.exec(n)[0];
    const f = / \(F\)$/.test(n) ? " (F)" : "",
      b = f ? n.slice(0, -4) : n;
    return (Object.hasOwn(NOME_CURTO, b) ? NOME_CURTO[b] : b.replace(SIGLA_INI, "").replace(SIGLA_FIM, "$1")) + f;
  }
  const nomesTela = new Map(),
    nomesRO = window.ResizeObserver ? new ResizeObserver(l => {
          const s = new Set(l.map(x => x.target));
          encurtaNomes([...nomesTela.keys()].filter(n => n.parentElement && s.has(n.parentElement.parentElement)));
        }) : null;
  function nomeNaoCabe(n) {
    const e = n.parentElement,
      r = document.createRange();
    r.selectNodeContents(n);
    const l = [...r.getClientRects()].filter(x => x.width);
    if (!l.length) return false;
    if (l.some(x => x.top - l[0].top > l[0].height / 2)) return true;
    if (e.clientWidth && e.scrollWidth > e.clientWidth + 1) return true;
    const d = Math.max(...l.map(x => x.right));
    const t = e.closest(".tbr:not(.tbh) > .tbt");
    if (t && t.nextElementSibling) {
      const p = t.nextElementSibling,
        u = t.lastElementChild;
      r.selectNodeContents(p);
      if (t.offsetWidth + (p.offsetWidth - r.getBoundingClientRect().width) / 2 - u.offsetWidth - u.offsetLeft + (u.offsetParent === t ? 0 : t.offsetLeft) < 10) return true;
    }
    return [e, e.parentElement].some(x => x && getComputedStyle(x).display !== "inline" && d > x.getBoundingClientRect().right + 1);
  }
  function encurtaNomes(ns) {
    ns = ns.filter(n => n.isConnected || !nomesTela.delete(n));
    if (!ns.length) return;
    ns.forEach(n => {
      if (n.data !== nomesTela.get(n)) n.data = nomesTela.get(n);
      if (n.parentElement.style.fontSize) n.parentElement.style.fontSize = "";
    });
    const vez = new Map(ns.map(n => [n, 0]));
    for (let i = 0; i < 8 && vez.size; i++) {
      const nao = [...vez.keys()].filter(nomeNaoCabe);
      if (!nao.length) break;
      nao.forEach(n => {
        const c = curtos(n),
          k = vez.get(n),
          e = n.parentElement;
        vez.set(n, k + 1);
        if (k < c.length) return (n.data = c[k]);
        vez.delete(n);
        if (e.dataset.nj !== undefined && e.scrollWidth > e.clientWidth) e.style.fontSize = Math.max(8.5, Math.floor((parseFloat(getComputedStyle(e).fontSize) * 10 * (e.clientWidth - 1)) / e.scrollWidth) / 10) + "px";
      });
    }
    nomesMO.takeRecords();
  }
  function achaNomes(raiz, ns) {
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    for (let n = raiz.nodeType === 3 ? raiz : w.nextNode(); n; n = w.nextNode()) {
      const t = n.data,
        e = n.parentElement;
      if (nomesTela.has(n) && (t === nomesTela.get(n) || curtos(n).includes(t))) {
        ns.add(n);
        continue;
      }
      nomesTela.delete(n);
      if (!e || (e.dataset.nj === undefined && (t.length < 5 || t.length > 40 || !/^(EM|B|SPAN|H1|H2|SMALL)$/.test(e.tagName) || nomeCurto(t) === t))) continue;
      nomesTela.set(n, t);
      ns.add(n);
      if (nomesRO && e.parentElement) nomesRO.observe(e.parentElement);
    }
  }
  const nomesMO = new MutationObserver(l => {
    const ns = new Set();
    l.forEach(m => {
      if (m.type === "characterData") return achaNomes(m.target, ns);
      m.addedNodes.forEach(x => (x.nodeType === 1 || x.nodeType === 3) && achaNomes(x, ns));
      nomesTela.size && m.target.childNodes.forEach(x => x.nodeType === 3 && nomesTela.has(x) && ns.add(x));
    });
    if (nomesTela.size > 400) [...nomesTela.keys()].forEach(n => n.isConnected || nomesTela.delete(n));
    encurtaNomes([...ns]);
  });
  nomesMO.observe(document.body, { childList: true, subtree: true, characterData: true });
  const todosNomes = () => encurtaNomes([...nomesTela.keys()]);
  window.addEventListener("resize", todosNomes);
  if (document.fonts) {
    document.fonts.ready.then(todosNomes);
    document.fonts.addEventListener && document.fonts.addEventListener("loadingdone", todosNomes);
  }

  boot().finally(abreComLogos);
})();
