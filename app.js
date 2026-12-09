(function () {
  const q = new URLSearchParams(location.search);
  if (!q.has("confirmado")) return;
  const h = new URLSearchParams(location.hash.slice(1));
  const erro = h.get("error_description") || q.get("error_description");
  history.replaceState(null, "", location.pathname);

  const [titulo, texto] = erro
    ? ["Esse link venceu", "Peça um novo e-mail e tente de novo."]
    : ["E-mail confirmado", "Tudo certo! Agora é só entrar com seu e-mail e senha."];

  const marca = erro ? '<path d="M7 7l10 10M17 7L7 17"/>' : '<path d="M5 12.5l4.5 4.5L19 7.5"/>';
  const tela = document.createElement("div");
  tela.className = erro ? "cf cf-bad" : "cf";
  tela.style.setProperty("--cf-acc", "#3b6fe0");
  tela.innerHTML = `<div class="cf-ic"><img src="icons/icon-rounded-192.png" alt="Ctrl"><span class="cf-ok"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${marca}</svg></span></div><h1>${titulo}</h1><p>${texto}</p><button type="button">Entrar</button>`;
  tela.querySelector("button").addEventListener("click", () => tela.remove());
  document.body.appendChild(tela);
})();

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
    bindAuthEvents();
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
    "1. FC Köln",
    "1. FC Union Berlin",
    "1. FSV Mainz 05",
    "AC Milan",
    "AS Monaco",
    "AS Roma",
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
    "Bayer 04 Leverkusen",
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
    "FC Augsburg",
    "FC Barcelona",
    "FC Bayern München",
    "FC Schalke 04",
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
    "Levante UD",
    "Lille",
    "Liverpool FC",
    "Lorient",
    "Manchester City",
    "Manchester United",
    "Mirassol",
    "Monza",
    "Málaga CF",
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
    "RC Lens",
    "RC Strasbourg",
    "Rayo Vallecano",
    "Real Betis",
    "Real Madrid",
    "Real Racing Club",
    "Real Sociedad",
    "Red Bull Bragantino",
    "Remo",
    "SC Freiburg",
    "SC Paderborn 07",
    "SSC Napoli",
    "SV 07 Elversberg",
    "SV Werder Bremen",
    "Santos",
    "Sassuolo",
    "Sevilla",
    "Stade Brestois",
    "Stade Rennais",
    "Sunderland",
    "São Paulo",
    "TSG Hoffenheim",
    "Torino",
    "Tottenham Hotspur",
    "Toulouse",
    "Troyes",
    "Udinese",
    "Valencia",
    "Vasco da Gama",
    "Venezia",
    "VfB Stuttgart",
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

  const DOW = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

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
      championships: DEFAULT_CHAMPIONSHIPS.slice(),
      clubs: DEFAULT_CLUBS.slice()
    };
  }

  let state = null;
  let currentTab = "dashboard";

  try {
    var __lastTab = sessionStorage.getItem("lastTab");
    if (__lastTab && ["dashboard", "entradas", "analises", "config"].indexOf(__lastTab) !== -1) currentTab = __lastTab;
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

  function repairOrphanChecks(s) {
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

  function writeCache(data, dirty) {
    if (!currentUser || !currentUser.id) return;
    cacheRev++;
    try {
      window.localStorage.setItem(
        OFFLINE_CACHE_KEY,
        JSON.stringify({
          userId: currentUser.id,
          email: currentUser.email || "",
          data: data,
          savedAt: new Date().toISOString(),
          dirty: !!dirty
        })
      );
    } catch (e) {
      console.error("Falha ao guardar cópia no aparelho:", e);
    }
    updateNetBanner();
  }

  function markCacheClean() {
    const c = readCache();
    if (!c) return;
    c.dirty = false;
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
        .select("data")
        .eq("user_id", currentUser.id)
        .maybeSingle();
      if (error) throw error;
      const s = data && data.data ? repairOrphanChecks(Object.assign(defaultState(), data.data)) : defaultState();
      writeCache(s, false);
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
      requireLogin("Sua sessão expirou. Entre novamente para sincronizar.");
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
          const { error } = await supabase
            .from("app_state")
            .upsert(
              { user_id: c.userId, data: c.data, updated_at: c.savedAt || new Date().toISOString() },
              { onConflict: "user_id" }
            );
          if (error) throw error;
          lastLocalChangeAt = Date.now();
          if (rev === cacheRev) {
            markCacheClean();
            return true;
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
        .select("data")
        .eq("user_id", currentUser.id)
        .maybeSingle();
      if (error) throw error;
      if (cacheIsDirty() || !data || !data.data) return;
      const incoming = repairOrphanChecks(Object.assign(defaultState(), data.data));
      const changed = JSON.stringify(incoming) !== JSON.stringify(state);
      state = incoming;
      writeCache(state, false);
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
          writeCache(state, false);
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
          "Se este e-mail tiver uma conta, enviamos um link de recuperação. Verifique a caixa de entrada e o spam.";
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
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: location.href.split("#")[0].split("?")[0] + "?confirmado" }
        });
        settled = true;
        clearTimeout(watchdog);
        if (error) throw error;
        setAuthMode("login");
        errEl.style.color = "var(--pos-text)";
        errEl.textContent =
          "Conta criada. Enviamos um e-mail de confirmação: abra o link recebido (verifique também o spam) e depois entre aqui.";
        btn.disabled = false;
        return;
      }
    } catch (e) {
      settled = true;
      clearTimeout(watchdog);
      errEl.style.color = "";
      errEl.textContent = traduzErroAuth(e.message);
      btn.disabled = false;
    }
  }

  function traduzErroAuth(msg) {
    if (/invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos.";
    if (/email not confirmed/i.test(msg))
      return "Confirme seu e-mail antes de entrar. Verifique a caixa de entrada e o spam.";
    if (/already registered|already exists/i.test(msg)) return "Este e-mail já tem uma conta.";
    if (/password.*least/i.test(msg)) return "A senha precisa ter pelo menos 6 caracteres.";
    if (/same.*password|different from the old/i.test(msg)) return "A nova senha precisa ser diferente da atual.";
    if (/token.*expired|invalid.*token|otp.*expired/i.test(msg))
      return "Este link expirou ou já foi usado. Solicite um novo.";
    return msg;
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
    return (n * 100).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%";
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
    const atual = state.bankrollInicial + profitTotal + mov;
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
    return state.bankrollInicial + profitAntes + movNet(iso);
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
      return { key, label: `${MONTHS[m - 1].slice(0, 3)}/${String(y).slice(2)}`, profit: map[key] };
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

  function applyTeamSearch(list, term, mandante, visitante) {
    const q = (term || "").trim().toLowerCase();
    if (!q) return list;
    return list.filter(item => {
      const home = (item.home || "").toLowerCase();
      const away = (item.away || "").toLowerCase();
      if (mandante && !visitante) return home.includes(q);
      if (visitante && !mandante) return away.includes(q);
      return home.includes(q) || away.includes(q);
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
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"/>',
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
    expand:
      '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    cam: '<path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z"/><circle cx="12" cy="13" r="3.2"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
  };

  function icon(n, s) {
    s = s || 22;
    return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICN[n]}</svg>`;
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function pageY() {
    return window.pageYOffset || document.body.scrollTop || 0;
  }

  function toTop() {
    window.scrollTo(0, 0);
    document.body.scrollTop = 0;
  }

  const deskMQ = window.matchMedia("(min-width:900px)");

  function isDesk() {
    return deskMQ.matches;
  }

  const MS3 = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const WDAY = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const LEIT_TAG = { "Leitura pró favorito": "t-blue", "Favorito sob risco": "t-red", "Leitura dinâmica": "t-yel" };

  const TABS = [
    ["dashboard", "Painel", "home"],
    ["entradas", "Entradas", "star"],
    ["analises", "Análises", "book"],
    ["config", "Ajustes", "sliders"]
  ];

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
    if (d === t) return "Hoje, " + fmtDay(d);
    if (d === addDaysIso(-1)) return "Ontem, " + fmtDay(d);
    if (d === addDaysIso(1)) return "Amanhã, " + fmtDay(d);
    const x = new Date(d + "T12:00");
    return WDAY[x.getDay()] + ", " + fmtDay(d);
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
    const app = byId("app");
    app.innerHTML = `
 <header class="dtop" id="dtop"><div class="lg"><span class="ball" style="width:24px;height:24px"></span>Ctrl</div><div id="topTabs"><span class="ind" id="topInd"></span>${TABS.map(t => `<button class="it" data-t="${t[0]}" type="button">${t[1]}</button>`).join("")}</div><div class="dtop-r">${isMobileDevice() ? "" : `<button class="ib flat" id="fs-btn" type="button" title="Tela cheia" aria-label="Tela cheia">${icon("expand", 20)}</button>`}</div></header>
 <div class="shell">
  <section class="view" id="view-dashboard"></section>
  <section class="view" id="view-entradas"></section>
  <section class="view" id="view-analises"></section>
  <section class="view" id="view-config"></section>
 </div>
 <div class="fadeb"></div>
 <nav class="nav" id="nav" aria-label="Navegação principal"><span class="nav-ind" id="navInd"></span>${TABS.map((t, i) => (i === 2 ? `<button class="bplus" id="fab" type="button" aria-label="Nova entrada">${icon("plus", 24)}</button>` : "") + `<button class="bn" data-t="${t[0]}" type="button" aria-label="${t[1]}">${icon(t[2], 25)}</button>`).join("")}</nav>
 <div id="layer"></div>`;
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
    byId("fab").addEventListener("click", () => (currentTab === "analises" ? openAn(null) : openBet(null)));
    if (byId("fs-btn")) byId("fs-btn").addEventListener("click", toggleFullscreen);
    setupNavDrag();
    renderTabs();
  }

  function goTab(t) {
    if (t === currentTab) return;
    currentTab = t;
    renderTabs();
    toTop();
  }

  function renderTabs() {
    if (!byId("nav")) return;
    try {
      sessionStorage.setItem("lastTab", currentTab);
    } catch (e) {}
    document.querySelectorAll(".bn,.it").forEach(b => b.classList.toggle("on", b.dataset.t === currentTab));
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("on", v.id === "view-" + currentTab));
    if (currentTab === "dashboard") renderDashboard();
    if (currentTab === "entradas") renderEntradas();
    if (currentTab === "analises") renderAnalises();
    if (currentTab === "config") renderConfig();
    const f = byId("fab");
    f.setAttribute("aria-label", currentTab === "analises" ? "Nova análise" : "Nova entrada");
    if (currentTab !== lastAnimTab) {
      lastAnimTab = currentTab;
      enterAnim();
    }
    placeInd();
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
      if (e.button > 0 || e.target.closest(".bplus")) {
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
    const end = () => {
      const g = navDrag.g;
      navDrag.g = null;
      if (!g || !g.drag) return;
      const t = g.hot;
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
    return `<span class="propbar" aria-hidden="true"><i style="flex:${s.wins};background:var(--pos)"></i><i style="flex:${s.pushes};background:var(--zero)"></i><i style="flex:${s.losses};background:var(--neg)"></i></span>`;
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
      ["Banca inicial", s.inicio, "brl"],
      [
        "Banca atual",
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
        `<span class="nw">${s.wins} ${s.wins === 1 ? "ganha" : "ganhas"}</span> · <span class="nw">${s.pushes} ${s.pushes === 1 ? "devolvida" : "devolvidas"}</span> · <span class="nw">${s.losses} ${s.losses === 1 ? "perdida" : "perdidas"}</span>` +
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
            )}${!D && l.length > 5 ? `<button class="rkmore" type="button">${rkMore ? "Mostrar menos" : "Ver os " + l.length}</button>` : ""}</div>`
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
        const col = `var(--${x.p >= 0 ? "pos" : "neg"})`;
        const bar = pos => `<div class="bd" style="background:${col};height:${hp}%;${pos};--i:${i}"></div>`;
        const lb = pos => `<span class="num mut bl" style="${pos}">${fmtNum(x.p, 0)}</span>`;
        return `<div class="cbd${x.cur ? " cur" : ""}"><div class="h1">${x.p > 0 ? bar("bottom:0") + lb(`bottom:calc(${hp}% + 5px)`) : ""}</div><div class="ax"></div><div class="h2">${x.p < 0 ? bar("top:0") + lb(`top:calc(${hp}% + 5px)`) : ""}</div><span class="mut cm">${x.l}</span></div>`;
      })
      .join("");
    const head = `<div class="top"><h1 class="ttl">Painel</h1><div class="pnav"><button id="cal-prev" type="button" aria-label="Mês anterior">${icon("left", 18)}</button><span class="msl">${MONTHS[m]}${y !== new Date().getFullYear() ? " " + y : ""}</span><button id="cal-next" type="button" aria-label="Próximo mês">${icon("right", 18)}</button></div></div>`;
    const mainCls = dotCls(ms.profit);
    const isCur = y === new Date().getFullYear() && m === new Date().getMonth();
    const result = `<div class="card pres"><div class="ptop"><p class="lbl">Resultado do mês</p><div class="seg" id="seg-v" role="group" aria-label="Ver em"><span class="k"></span><button id="v-brl" type="button" class="${calView === "brl" ? "on" : ""}">R$</button><button id="v-pct" type="button" class="${calView === "pct" ? "on" : ""}">%</button></div></div><span class="pval num ${mainCls}" id="pval"></span><span class="badge num cv ${mainCls}">${side}</span>${s.nOpen ? `<p class="emj"><span class="nw"><b class="num">${fmtBRL(s.emJogo)}</b> em jogo</span> · <span class="nw">${s.nOpen} ${s.nOpen > 1 ? "entradas em aberto" : "entrada em aberto"}</span></p>` : ""}<div class="spk${fx === "vals" || fx === "rank" ? " still" : ""}" id="spk"></div><div class="spcap"><span>Banca no mês</span><span>dia ${isCur ? new Date().getDate() : dim}</span></div></div>`;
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
    el.classList.toggle("go", fx !== "vals");
    if (fx === "prev" || fx === "next")
      el.querySelectorAll(".msl").forEach(x => x.classList.add(fx === "next" ? "slL" : "slR"));
    if (fx === "vals") el.querySelectorAll(".cv").forEach(x => x.classList.add("fl"));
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
          dashFx = "vals";
          renderDashboard();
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

  const NUMF = { brl: n => fmtBRL(n), odd: n => fmtOdd(n), n2: n => fmtNum(n, 2), pct: n => fmtPct(n) };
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
        dur = 850;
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
          s.style.transitionDelay = i * 55 + "ms";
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
    const col = prof < 0 ? "var(--neg)" : "var(--pos)";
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
    w.onpointercancel = end;
  }

  let entradasSearchOpen = false,
    analisesSearchOpen = false;

  function filterBar(p, date, mand, vis, search) {
    const today = todayIso();
    const dt = date && date !== today;
    return `<div class="fbar">${dt ? `<button class="pill sq on" id="${p}-clear" type="button" aria-label="Limpar data">${date.slice(8, 10) + "/" + date.slice(5, 7)}${icon("x", 14)}</button>` : `<button class="pill sq" id="${p}-date" type="button" aria-label="Filtrar por data">${icon("cal", 18)}</button>`}<button class="pill fit${date === today ? " on" : ""}" id="${p}-today" type="button">Hoje</button><button class="pill${mand ? " on" : ""}" id="${p}-mand" type="button">Mandante</button><button class="pill${vis ? " on" : ""}" id="${p}-vis" type="button">Visitante</button></div>`;
  }

  function searchBox(p, open, val) {
    return open
      ? `<div class="srch top-srch">${icon("search", 18)}<input id="${p}-q" placeholder="Buscar clube" autocomplete="off" aria-label="Buscar clube" value="${escapeHtml(val)}"></div>`
      : "";
  }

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
      else if (D)
        body = `<div class="card tblw"><table class="tbl"><thead><tr><th>Data</th><th>Jogo</th><th>Placar</th><th>Aposta</th><th class="n">Stake</th><th class="n">Retorno</th><th class="n">Odd</th><th class="n">Resultado</th></tr></thead><tbody>${days
          .map(
            d =>
              `<tr class="dr"><td colspan="7"><span class="lbl">${dayLabel(d)}</span></td><td class="n"><span class="num mut" style="font-size:13px;font-weight:600">${sBRL(groups[d].reduce((a, b) => a + betCalc(b).profit, 0))}</span></td></tr>` +
              groups[d]
                .map(b => {
                  const c = betCalc(b);
                  return `<tr class="r" data-id="${b.id}"><td class="num nw">${d ? d.slice(8) + "/" + d.slice(5, 7) : ""}</td><td class="b">${escapeHtml(b.home || "")}<span class="vs">x</span>${escapeHtml(b.away || "")}${b.champ ? `<span class="sub">${escapeHtml(b.champ)}</span>` : ""}</td><td class="num nw">${escapeHtml(b.placar || "")}</td><td class="w">${escapeHtml(b.pick ? apostaLabel(b.pick, b.home, b.away) : "")}</td><td class="n num">${fmtBRL(Number(b.stake) || 0)}</td><td class="n num">${c.open ? "" : fmtBRL(Number(b.retorno) || 0)}</td><td class="n num mut">${c.odd !== null ? fmtOdd(c.odd) : ""}</td><td class="n num">${c.open ? resBtns() : `<span class="dot ${dotCls(c.profit)}"></span>${sBRL(c.profit)}`}</td></tr>`;
                })
                .join("")
          )
          .join("")}</tbody></table></div>`;
      else
        body = days
          .map(d => {
            const dp = groups[d].reduce((a, b) => a + betCalc(b).profit, 0);
            return (
              `<div class="sec dh"><p class="lbl">${dayLabel(d)}</p><span class="num mut" style="font-size:13px;font-weight:600">${sBRL(dp)}</span></div><div class="card grp">` +
              groups[d]
                .map(b => {
                  const c = betCalc(b);
                  return `<div class="row er" role="button" tabindex="0" data-id="${b.id}">
  <span class="l1"><span class="grow rt"><span class="tm">${escapeHtml(b.home)}</span><span class="tm">${escapeHtml(b.away)}</span></span>${c.open ? `<span class="opn">em aberto</span>` : `<span class="rv num"><span class="dot ${dotCls(c.profit)}"></span>${sBRL(c.profit)}</span>`}</span>
  <span class="l1"><span class="grow rs">${escapeHtml(b.pick ? apostaLabel(b.pick, b.home, b.away) : "Sem aposta")}${b.placar ? " · " + escapeHtml(b.placar) : ""}${pendIco(b.id)}</span><span class="rs num">${c.odd !== null ? "odd " + fmtOdd(c.odd) : ""}</span></span>
  <span class="rs">${escapeHtml(b.champ || "")}${c.open ? ` · <span class="nw">stake ${fmtBRL(Number(b.stake) || 0)}</span>` : ""}</span>${c.open ? resBtns() : ""}</div>`;
                })
                .join("") +
              `</div>`
            );
          })
          .join("");
      el.innerHTML = `
 <div class="top"><h1 class="ttl">Entradas</h1><button class="btn p dsk" id="ent-new" type="button">${icon("plus", 18)}Nova entrada</button><button class="ib" id="ent-s" type="button" aria-label="Buscar clube"${entradasSearchOpen ? ' style="background:var(--pill);color:var(--ic)"' : ""}>${icon("search", 20)}</button></div>
 ${searchBox("ent", entradasSearchOpen, entradasTeamSearch)}
 ${filterBar("ent", entradasFilterDate, entradasMandante, entradasVisitante, entradasTeamSearch)}
 <div class="bk${s.nOpen ? " b3" : ""}"><div class="card"><p class="lbl">Banca atual</p><span class="num">${fmtBRL(s.atual)}</span></div>${s.nOpen ? `<div class="card"><p class="lbl">Em jogo</p><span class="num">${fmtBRL(s.emJogo)}</span></div>` : ""}<div class="card"><p class="lbl">${s.nOpen ? "Apostado" : "Total apostado"}</p><span class="num">${fmtBRL(s.apostado)}</span></div></div>
 <div class="lst" id="ent-list">${body}</div>`;
      byId("ent-new").onclick = () => openBet(null);
      byId("ent-s").onclick = () => {
        entradasSearchOpen = !entradasSearchOpen;
        if (!entradasSearchOpen) entradasTeamSearch = "";
        renderEntradas();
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
            },
            "Filtrar por data"
          );
      byId("ent-today").onclick = () => {
        entradasFilterDate = entradasFilterDate === todayIso() ? null : todayIso();
        renderEntradas();
      };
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

  function openFull(html) {
    const el = document.createElement("div");
    el.className = "full";
    el.innerHTML = `<div class="fbox">${html}</div>`;
    byId("layer").appendChild(el);
    document.documentElement.classList.add("ov-open", "fopen");
    el.addEventListener("click", e => {
      if (e.target === el && isDesk()) closeFull(el);
    });
    return el;
  }

  function closeFull(el) {
    if (el.classList.contains("out")) return;
    el.classList.add("out");
    if (!document.querySelector("#layer .full:not(.out)")) document.documentElement.classList.remove("fopen");
    setTimeout(
      () => {
        el.remove();
        if (!byId("layer").children.length) document.documentElement.classList.remove("ov-open");
      },
      isDesk() ? 220 : 400
    );
  }

  function saveDone(el, fn) {
    const b = el.querySelector("#f-save");
    if (b) {
      b.classList.add("done");
      b.innerHTML = icon("check", 24);
    }
    setTimeout(
      () => {
        closeFull(el);
        fn();
      },
      isDesk() ? 120 : 380
    );
  }

  function openSheet(title, inner) {
    const o = document.createElement("div");
    o.className = "ovl";
    o.innerHTML = `<div class="sheet" role="dialog" aria-label="${escapeHtml(title)}"><div class="hd"><h2>${escapeHtml(title)}</h2><button class="ib flat" data-x type="button" aria-label="Fechar">${icon("x", 22)}</button></div>${inner}</div>`;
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
    }, 300);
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
          !q ||
          String(o.label ? o.label(x) : x)
            .toLowerCase()
            .includes(q)
      );
      let h = "";
      if (o.kind && q && !opts.some(x => x.toLowerCase() === q))
        h += `<button class="si" type="button" data-new="1" data-v="${escapeHtml(inp.value.trim())}" style="color:var(--ic)">${icon("plus", 20)}Cadastrar "${escapeHtml(inp.value.trim())}"</button>`;
      h += items
        .map(
          (x, i) =>
            (o.divider && i === o.divider && !q ? `<div class="si dis"></div>` : "") +
            `<button class="si${x === cur ? " on" : ""}" type="button" data-v="${escapeHtml(x)}"><span class="grow">${escapeHtml(o.label ? o.label(x) : x)}</span>${x === cur ? icon("check", 20) : ""}</button>`
        )
        .join("");
      ls.innerHTML = h || `<div class="empty">Nada encontrado.</div>`;
    };
    draw("");
    if (inp) {
      inp.oninput = () => draw(inp.value);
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

  function pickDate(cur, cb, title) {
    let v = new Date((cur || todayIso()) + "T12:00");
    v = new Date(v.getFullYear(), v.getMonth(), 1);
    const today = todayIso();
    const sh = openSheet(title || "Data", `<div class="mcal"></div>`);
    const box = sh.querySelector(".mcal");
    const draw = () => {
      const y = v.getFullYear(),
        m = v.getMonth(),
        f = (new Date(y, m, 1).getDay() + 6) % 7,
        n = new Date(y, m + 1, 0).getDate();
      let g = "";
      for (let i = 0; i < f; i++) g += "<i></i>";
      for (let d = 1; d <= n; d++) {
        const ds = isoDate(y, m, d);
        g += `<button type="button" data-d="${ds}" class="${ds === cur ? "s" : ""}${ds === today ? " t" : ""}">${d}</button>`;
      }
      box.innerHTML = `<div class="h"><b>${MONTHS[m]} de ${y}</b><button class="ib flat" type="button" data-m="-1" aria-label="Mês anterior">${icon("left", 20)}</button><button class="ib flat" type="button" data-m="1" aria-label="Próximo mês">${icon("right", 20)}</button></div><div class="g">${["S", "T", "Q", "Q", "S", "S", "D"].map(x => `<span>${x}</span>`).join("")}${g}</div><button class="btn o" type="button" data-d="${today}" style="margin-top:12px">Hoje</button>`;
    };
    draw();
    box.addEventListener("click", e => {
      const mb = e.target.closest("[data-m]");
      if (mb) {
        v = new Date(v.getFullYear(), v.getMonth() + Number(mb.dataset.m), 1);
        draw();
        return;
      }
      const d = e.target.closest("[data-d]");
      if (d) {
        cb(d.dataset.d);
        closeSheet(sh);
      }
    });
  }

  function formShell(title, saveLbl, edit, delLbl) {
    return `<div class="body"><div class="wrap"><div class="top ftop"><h1 class="ttl">${title}</h1><button class="ib" data-close type="button" aria-label="Fechar">${icon("x", 20)}</button></div><div class="fg" id="f-grid"></div></div></div>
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

  function fcell(k, key, v, ph, full) {
    return `<button class="fc${full ? " fw" : ""}" type="button" data-k="${key}"><span class="fk">${k}</span><span class="fv${v ? "" : " ph"}">${escapeHtml(v || ph)}</span></button>`;
  }

  function finp(k, id, v, ph, mode, full, ro) {
    return `<label class="fc${full ? " fw" : ""}${ro ? " ro" : ""}"><span class="fk">${k}</span><input class="fv num" id="${id}" inputmode="${mode}" autocomplete="off" placeholder="${ph}" value="${escapeHtml(v)}"${ro ? ' readonly tabindex="-1"' : ""}></label>`;
  }

  function markMiss(el, miss) {
    el.querySelectorAll("#f-grid .fc").forEach(c => {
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

  function openBet(b) {
    const edit = !!b;
    const d = b
      ? { ...b }
      : {
          date: entradasFilterDate || todayIso(),
          champ: "",
          home: "",
          away: "",
          placar: PLACAR_OPTIONS[0],
          pick: "",
          stake: state.stakeUnit,
          retorno: "",
          oddManual: ""
        };
    let stakeTxt = moneyTxt(d.stake),
      retTxt = d.retorno === "" || d.retorno === null || d.retorno === undefined ? "" : moneyTxt(d.retorno),
      oddTxt =
        d.oddManual !== undefined && d.oddManual !== null && d.oddManual !== "" ? Number(d.oddManual).toFixed(2) : "";
    const el = openFull(
      formShell(
        edit ? "Editar entrada" : "Nova entrada",
        edit ? "Salvar" : "Adicionar entrada",
        edit,
        "Excluir entrada"
      )
    );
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
      g.innerHTML =
        fcell("Data", "date", shortDate(d.date)) +
        fcell("Placar", "placar", d.placar) +
        fcell("Campeonato", "champ", d.champ, "Escolher", true) +
        fcell("Mandante", "home", d.home, "Escolher") +
        fcell("Visitante", "away", d.away, "Escolher") +
        fcell("Aposta", "pick", d.pick ? apostaLabel(d.pick, d.home, d.away) : "", "Escolher", true) +
        finp("Stake", "f-stake", stakeTxt, "R$ 0,00", "decimal") +
        finp("Retorno", "f-ret", retTxt, "R$ 0,00", "decimal") +
        `<div id="f-odd-w" style="display:contents">${oddCell()}</div><div id="f-res-w" style="display:contents">${resCell()}</div>`;
      fixGrid2(g);
      bindInputs();
      if (tried) markMiss(el, missNow());
    };
    let tried = false;
    const missNow = () =>
      [!d.home && "home", !d.away && "away", !(parseBRL(stakeTxt) > 0) && "f-stake"].filter(Boolean);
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
    el.querySelector("#f-grid").addEventListener("click", e => {
      const r = e.target.closest("[data-k]");
      if (!r) return;
      const k = r.dataset.k;
      if (k === "date")
        pickDate(d.date, v => {
          d.date = v;
          grid();
        });
      if (k === "champ")
        pickList(
          "Campeonato",
          state.championships,
          d.champ,
          v => {
            d.champ = v;
            grid();
          },
          { search: true, kind: "campeonato" }
        );
      if (k === "home" || k === "away")
        pickList(
          k === "home" ? "Mandante" : "Visitante",
          state.clubs,
          d[k],
          v => {
            d[k] = v;
            grid();
          },
          { search: true, kind: "clube" }
        );
      if (k === "placar")
        pickList("Placar", PLACAR_OPTIONS, d.placar, v => {
          d.placar = v;
          grid();
        });
      if (k === "pick")
        pickList(
          "Aposta",
          APOSTA_OPTIONS,
          d.pick,
          v => {
            d.pick = v;
            grid();
          },
          { label: x => apostaLabel(x, d.home, d.away), divider: 6 }
        );
    });
    el.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) closeFull(el);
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
      const v = validateTeamFields(d);
      if (!v.ok) {
        showToast(v.msg);
        return;
      }
      if (edit) {
        snapshotForUndo();
        Object.assign(b, d);
        sortByDateDescInPlace(state.bets);
        persist();
      } else {
        state.bets.unshift({ id: uid(), ...d });
        sortByDateDescInPlace(state.bets);
        persist();
      }
      saveDone(el, () => {
        renderTabs();
        showToast(edit ? "Entrada salva" : "Entrada adicionada");
      });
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
    if (!r.linkedBetId) return "";
    const b = state.bets.find(x => x.id === r.linkedBetId);
    if (!b) return "";
    const c = betCalc(b);
    if (c.open) return `<span class="opn">em aberto</span>`;
    return `<span class="ares num" style="color:var(--${c.profit > 0 ? "pos" : c.profit < 0 ? "neg" : "muted"})">${sBRL(c.profit)}</span>`;
  }

  function renderAnalises() {
    const el = byId("view-analises");
    if (!el) return;
    keepFocus(() => {
      const today = todayIso(),
        D = isDesk();
      let base = analisesFilterDate ? state.analyses.filter(r => r.date === analisesFilterDate) : state.analyses;
      let rows = applyTeamSearch(base, analisesTeamSearch, analisesMandante, analisesVisitante);
      let hasOld = false;
      if (analisesFilterDate) rows = sortRowsByDate(rows, true, true);
      else if (!analisesShowAll) {
        hasOld = rows.some(r => (r.date || "") < today);
        rows = sortRowsByDate(
          rows.filter(r => (r.date || "") >= today),
          true,
          true
        );
      } else rows = [...rows].sort(dateDescHourAscCompare);
      const groups = {},
        order = [];
      rows.forEach(r => {
        const k = r.date || "";
        if (!groups[k]) {
          groups[k] = [];
          order.push(k);
        }
        groups[k].push(r);
      });
      const sendBtn = r =>
        `<button class="send${r.linkedBetId ? " on" : ""}" type="button" data-send="${r.id}" aria-label="${r.linkedBetId ? "Remover de Entradas" : "Enviar para Entradas"}">${icon(r.linkedBetId ? "check" : "send", 18)}</button>`;
      const tag = r =>
        r.leitura ? `<span class="tag ${LEIT_TAG[r.leitura] || ""}">${escapeHtml(r.leitura)}</span>` : "";
      let body;
      if (!order.length)
        body = `<div class="empty">${analisesFilterDate || analisesTeamSearch ? "Nenhuma análise encontrada para essa busca." : "Nenhuma análise registrada para hoje em diante."}</div>`;
      else if (D)
        body = `<div class="card tblw"><table class="tbl"><thead><tr><th>Data</th><th>Jogo</th><th>Superioridade no jogo</th><th>Leitura de mercado</th><th class="n" aria-label="Enviar para Entradas"></th></tr></thead><tbody>${order.map(d => groups[d].map(r => `<tr class="r" data-id="${r.id}"><td class="num nw">${d ? d.slice(8) + "/" + d.slice(5, 7) : ""}<span class="sub">${escapeHtml(r.hora || "00:00")}</span></td><td class="b">${escapeHtml(r.home || "")}<span class="vs">x</span>${escapeHtml(r.away || "")}${r.champ ? `<span class="sub">${escapeHtml(r.champ || "")}</span>` : ""}</td><td class="w">${escapeHtml(r.sup ? superioridadeLabel(r.sup, r.home, r.away) : "")}</td><td>${tag(r)}</td><td class="n"><span style="display:inline-flex;align-items:center;gap:12px">${anRes(r)}${sendBtn(r)}</span></td></tr>`).join("")).join("")}</tbody></table></div>`;
      else
        body = order
          .map(
            d =>
              `<div class="sec dh"><p class="lbl">${dayLabel(d)}</p></div><div class="card grp">` +
              groups[d]
                .map(
                  r =>
                    `<div class="row ar"><button class="arb" type="button" data-id="${r.id}"><span class="num mut ah">${escapeHtml(r.hora || "00:00")}</span><span class="grow ac"><span class="rt"><span class="tm">${escapeHtml(r.home || "")}</span><span class="tm">${escapeHtml(r.away || "")}</span></span><span class="rs">${escapeHtml(r.champ || "")}${r.sup ? " · " + escapeHtml(superioridadeLabel(r.sup, r.home, r.away)) : ""}${pendIco(r.id)}</span>${r.leitura ? `<span>${tag(r)}</span>` : ""}</span></button>${anRes(r)}${sendBtn(r)}</div>`
                )
                .join("") +
              `</div>`
          )
          .join("");
      el.innerHTML = `
 <div class="top"><h1 class="ttl">Análises</h1><button class="btn p dsk" id="an-new" type="button">${icon("plus", 18)}Nova análise</button><button class="ib" id="an-s" type="button" aria-label="Buscar clube"${analisesSearchOpen ? ' style="background:var(--pill);color:var(--ic)"' : ""}>${icon("search", 20)}</button></div>
 ${searchBox("an", analisesSearchOpen, analisesTeamSearch)}
 ${filterBar("an", analisesFilterDate, analisesMandante, analisesVisitante, analisesTeamSearch)}
 <div class="lst" id="an-list">${body}</div>
 ${hasOld ? `<div class="more"><button class="btn o" id="an-more" type="button">Ver análises anteriores</button></div>` : ""}${analisesShowAll && !analisesFilterDate ? `<div class="more"><button class="btn o" id="an-less" type="button">Ver só de hoje em diante</button></div>` : ""}`;
      byId("an-new").onclick = () => openAn(null);
      byId("an-s").onclick = () => {
        analisesSearchOpen = !analisesSearchOpen;
        if (!analisesSearchOpen) analisesTeamSearch = "";
        renderAnalises();
        if (analisesSearchOpen) byId("an-q").focus();
      };
      if (byId("an-q"))
        byId("an-q").oninput = e => {
          analisesTeamSearch = e.target.value;
          clearTimeout(analisesSearchDebounce);
          analisesSearchDebounce = setTimeout(renderAnalises, 120);
        };
      if (byId("an-date"))
        byId("an-date").onclick = () =>
          pickDate(
            analisesFilterDate || today,
            d => {
              analisesFilterDate = d;
              renderAnalises();
            },
            "Filtrar por data"
          );
      byId("an-today").onclick = () => {
        analisesFilterDate = analisesFilterDate === today ? null : today;
        renderAnalises();
      };
      byId("an-mand").onclick = () => {
        analisesMandante = !analisesMandante;
        renderAnalises();
      };
      byId("an-vis").onclick = () => {
        analisesVisitante = !analisesVisitante;
        renderAnalises();
      };
      if (byId("an-clear"))
        byId("an-clear").onclick = () => {
          analisesFilterDate = null;
          renderAnalises();
        };
      if (byId("an-more"))
        byId("an-more").onclick = () => {
          analisesShowAll = true;
          renderAnalises();
        };
      if (byId("an-less"))
        byId("an-less").onclick = () => {
          analisesShowAll = false;
          renderAnalises();
        };
      byId("an-list").onclick = e => {
        const s = e.target.closest("[data-send]");
        if (s) {
          const item = state.analyses.find(x => x.id === s.dataset.send);
          if (!item) return;
          if (!item.linkedBetId) {
            const nb = {
              id: uid(),
              date: item.date || todayIso(),
              champ: item.champ || "",
              home: item.home || "",
              away: item.away || "",
              pick: "",
              stake: state.stakeUnit,
              retorno: "",
              oddManual: ""
            };
            state.bets.unshift(nb);
            sortByDateDescInPlace(state.bets);
            item.linkedBetId = nb.id;
            item.checked = true;
            showToast("Enviado para Entradas");
          } else {
            const existia = state.bets.some(b => b.id === item.linkedBetId);
            state.bets = state.bets.filter(b => b.id !== item.linkedBetId);
            item.linkedBetId = null;
            item.checked = false;
            if (existia) showToast("Removido de Entradas");
          }
          persist();
          renderAnalises();
          return;
        }
        const o = e.target.closest("[data-id]");
        if (o) {
          const r = state.analyses.find(x => x.id === o.dataset.id);
          if (r) openAn(r);
        }
      };
    });
  }

  function openAn(r) {
    const edit = !!r;
    const d = r
      ? { ...r }
      : { date: analisesFilterDate || todayIso(), hora: "", champ: "", home: "", away: "", sup: "", leitura: "" };
    let tried = false;
    const el = openFull(
      formShell(
        edit ? "Editar análise" : "Nova análise",
        edit ? "Salvar" : "Adicionar análise",
        edit,
        "Excluir análise"
      )
    );
    const grid = () => {
      const g = el.querySelector("#f-grid");
      g.innerHTML =
        fcell("Data", "date", shortDate(d.date)) +
        finp("Horário", "f-hora", d.hora, "00:00", "numeric") +
        fcell("Campeonato", "champ", d.champ, "Escolher", true) +
        fcell("Mandante", "home", d.home, "Escolher") +
        fcell("Visitante", "away", d.away, "Escolher") +
        fcell(
          "Superioridade no jogo",
          "sup",
          d.sup ? superioridadeLabel(d.sup, d.home, d.away) : "",
          "Escolher",
          true
        ) +
        fcell("Leitura de mercado", "leitura", d.leitura, "Escolher", true);
      fixGrid(g);
      if (tried) markMiss(el, [!d.home && "home", !d.away && "away"].filter(Boolean));
      const h = el.querySelector("#f-hora");
      h.maxLength = 5;
      h.oninput = () => {
        let v = h.value.replace(/\D/g, "").slice(0, 4);
        if (v.length > 2) v = v.slice(0, 2) + ":" + v.slice(2);
        h.value = v;
        d.hora = v;
      };
    };
    grid();
    el.querySelector("#f-grid").addEventListener("click", e => {
      const x = e.target.closest("[data-k]");
      if (!x) return;
      const k = x.dataset.k;
      if (k === "date")
        pickDate(d.date, v => {
          d.date = v;
          grid();
        });
      if (k === "champ")
        pickList(
          "Campeonato",
          state.championships,
          d.champ,
          v => {
            d.champ = v;
            grid();
          },
          { search: true, kind: "campeonato" }
        );
      if (k === "home" || k === "away")
        pickList(
          k === "home" ? "Mandante" : "Visitante",
          state.clubs,
          d[k],
          v => {
            d[k] = v;
            grid();
          },
          { search: true, kind: "clube" }
        );
      if (k === "sup")
        pickList(
          "Superioridade no jogo",
          SUPERIORIDADE_OPTIONS,
          d.sup,
          v => {
            d.sup = v;
            grid();
          },
          { label: o => superioridadeLabel(o, d.home, d.away) }
        );
      if (k === "leitura")
        pickList("Leitura de mercado", LEITURA_OPTIONS, d.leitura, v => {
          d.leitura = v;
          grid();
        });
    });
    el.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) closeFull(el);
    });
    el.querySelector("#f-save").onclick = () => {
      d.hora = formatHoraLivre(d.hora);
      if (!d.home || !d.away) {
        tried = true;
        markMiss(el, [!d.home && "home", !d.away && "away"].filter(Boolean));
        shakeBtn(el.querySelector("#f-save"));
        return;
      }
      const v = validateTeamFields(d);
      if (!v.ok) {
        showToast(v.msg);
        return;
      }
      if (edit) {
        snapshotForUndo();
        Object.assign(r, d);
      } else {
        state.analyses.unshift({ id: uid(), ...d, checked: false, linkedBetId: null });
      }
      sortByDateDescInPlace(state.analyses, true);
      persist();
      saveDone(el, () => {
        renderTabs();
        showToast(edit ? "Análise salva" : "Análise adicionada");
      });
    };
    if (edit)
      el.querySelector("#f-del").onclick = () => {
        snapshotForUndo();
        state.analyses = state.analyses.filter(x => x.id !== r.id);
        persist();
        closeFull(el);
        renderTabs();
        notifyUndoable("Análise excluída");
      };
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
      (currentUser && currentUser.user_metadata && currentUser.user_metadata.name) ||
      "Eduardo Levy"
    );
  }

  function profPhoto() {
    return (state && state.profile && state.profile.photo) || "";
  }

  function initialsOf(n) {
    const w = String(n || "")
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
      openFull(`<div class="body"><div class="wrap"><div class="top ftop"><button class="ib" data-close type="button" aria-label="Voltar">${icon("left", 20)}</button><h1 class="ttl">Perfil</h1></div>
  <div class="pf-top" id="pf-top"></div>
  <div class="fg pf-fg">${finp("Nome", "pf-nome", profName(), "Seu nome", "text", true)}${finp("E-mail", "pf-mail", email, "seu@email.com", "email", true)}</div>
  <div class="card grp pf-grp"><button class="row" type="button" id="pf-pw"><span class="sic">${icon("lock", 22)}</span><span class="grow"><span class="rt">Alterar senha</span></span><span class="chev">${icon("right", 20)}</span></button></div>
  <input type="file" accept="image/*" hidden id="pf-file"></div></div>
  <div class="foot"><button class="btn p" id="f-save" type="button">Salvar</button></div>`);
    el.classList.add("tall");
    const top = () => {
      el.querySelector("#pf-top").innerHTML =
        `<button class="pf-av" type="button" id="pf-pic" aria-label="${profPhoto() ? "Trocar foto" : "Escolher foto"}">${avatarHtml("xl")}<span class="pf-cam" aria-hidden="true">${icon("cam", 17)}</span></button>${profPhoto() ? `<button class="pf-rm" type="button" id="pf-rmpic">Remover foto</button>` : ""}`;
    };
    top();
    const mailInp = el.querySelector("#pf-mail");
    mailInp.setAttribute("autocapitalize", "off");
    mailInp.setAttribute("spellcheck", "false");
    mailInp.classList.remove("num");
    el.querySelector("#pf-nome").classList.remove("num");
    el.querySelector("#pf-nome").setAttribute("autocomplete", "name");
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
            { emailRedirectTo: location.href.split("#")[0].split("?")[0] + "?confirmado" }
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
    el.innerHTML = `
 <div class="phead"><button class="pme" type="button" id="cfg-me" aria-label="Editar perfil">${avatarHtml()}<span class="grow"><span class="pname" style="display:block">${escapeHtml(profName())}</span>${currentUser && currentUser.email ? `<span class="mut" style="display:block;margin-top:4px;font-size:15px;overflow-wrap:anywhere">${escapeHtml(currentUser.email)}</span>` : ""}</span><span class="chev">${icon("right", 20)}</span></button></div>
 <div class="card grp">${srow("cfg-theme", "moon", "Tema", "", THEME_LBL[mode])}
 ${srow("cfg-bank", "wallet", "Banca e stake", `Banca inicial ${fmtBRL(state.bankrollInicial)} · stake ${fmtBRL(state.stakeUnit)}`, "")}
 ${srow("cfg-champs", "trophy", "Campeonatos", "", state.championships.length)}
 ${srow("cfg-clubs", "shield", "Clubes", "", state.clubs.length)}</div>
 <div class="card grp" style="margin-top:24px">${srow("cfg-out", "out", "Sair", "", "", true)}</div>`;
    byId("cfg-me").onclick = openProfile;
    byId("cfg-theme").onclick = () =>
      pickList(
        "Tema",
        ["system", "light", "dark"],
        mode,
        v => {
          setThemeMode(v);
          renderConfig();
        },
        { label: x => THEME_LBL[x] }
      );
    byId("cfg-bank").onclick = openBank;
    byId("cfg-champs").onclick = () => openNames("campeonato");
    byId("cfg-clubs").onclick = () => openNames("clube");
    byId("cfg-out").onclick = signOut;
  }

  function openBank() {
    const el =
      openFull(`<div class="body"><div class="wrap"><div class="top ftop"><button class="ib" data-close type="button" aria-label="Voltar">${icon("left", 20)}</button><h1 class="ttl">Banca e stake</h1></div>
  <div class="fg">${finp("Banca inicial", "b-ini", moneyTxt(state.bankrollInicial), "R$ 0,00", "decimal", true)}${finp("Stake (unidade)", "b-stk", moneyTxt(state.stakeUnit), "R$ 0,00", "decimal", true)}</div>
  <div class="sec"><p class="lbl">Depósitos e saques</p></div><div id="mv-list"></div>
  <div class="mvb"><button class="pill" id="mv-dep" type="button">Depositar</button><button class="pill" id="mv-saq" type="button">Sacar</button></div></div></div>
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
          },
          "Data"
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
    el.querySelector("#b-save").onclick = () => {
      state.bankrollInicial = parseBRL(el.querySelector("#b-ini").value);
      state.stakeUnit = parseBRL(el.querySelector("#b-stk").value);
      persist();
      window.__onUndo = null;
      closeFull(el);
      renderTabs();
      showToast("Banca e stake salvos");
    };
  }

  function openNames(kind) {
    const isC = kind === "campeonato",
      arr = () => (isC ? state.championships : state.clubs),
      title = isC ? "Campeonatos" : "Clubes";
    let q = isC ? champSearch : clubSearch;
    const el =
      openFull(`<div class="body"><div class="wrap"><div class="top ftop"><button class="ib" data-close type="button" aria-label="Voltar">${icon("left", 20)}</button><h1 class="ttl">${title}</h1><button class="ib flat mut" id="n-clr" type="button" aria-label="Limpar todos os ${title.toLowerCase()}">${icon("trash", 20)}</button></div>
  <div class="nadd"><input class="inp" id="n-new" autocomplete="off" placeholder="Novo ${kind}" aria-label="Novo ${kind}"><button class="pill on" id="n-add" type="button">Adicionar</button></div>
  <div class="srch">${icon("search", 18)}<input id="n-q" autocomplete="off" placeholder="Buscar ${kind}" aria-label="Buscar ${kind}" value="${escapeHtml(q)}"></div>
  <div id="n-list" class="nlist"></div></div></div>`);
    el.classList.add("tall");
    const draw = () => {
      const l = arr().filter(x => x.toLowerCase().includes(q.trim().toLowerCase()));
      el.querySelector("#n-list").innerHTML = l.length
        ? l
            .map(
              x =>
                `<div class="row nrow"><span class="grow rt" style="font-weight:500">${escapeHtml(x)}</span><button class="ib flat mut" type="button" data-del="${escapeHtml(x)}" aria-label="Excluir ${escapeHtml(x)}">${icon("x", 18)}</button></div>`
            )
            .join("")
        : `<div class="empty">Nada encontrado.</div>`;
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
      draw();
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

  const EDGE_W = 24;

  function removeLayerNow(t) {
    t.remove();
    if (!document.querySelector("#layer .full:not(.out)")) document.documentElement.classList.remove("fopen");
    if (!byId("layer") || !byId("layer").children.length) document.documentElement.classList.remove("ov-open");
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
      EDGE = null;
      if (isDesk() || e.touches.length !== 1) return;
      const t = e.touches[0];
      if (t.clientX >= EDGE_W) return;
      const bt = backTarget();
      if (!bt) return;
      EDGE = { ...bt, x0: t.clientX, y0: t.clientY, dx: 0, axis: null, v: 0, lx: t.clientX, lt: performance.now() };
    },
    { passive: true, capture: true }
  );

  document.addEventListener(
    "touchmove",
    e => {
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
        EDGE.back =
          !EDGE.el.classList.contains("sheet") &&
          document.querySelectorAll("#layer .full:not(.out)").length === 1 &&
          matchMedia("(max-width:899px)").matches
            ? [...document.querySelectorAll(".shell,.nav")]
            : [];
        EDGE.back.forEach(b => {
          b.style.transition = "none";
        });
      }
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      EDGE.v = (t.clientX - EDGE.lx) / Math.max(1, now - EDGE.lt);
      EDGE.lx = t.clientX;
      EDGE.lt = now;
      EDGE.dx = Math.max(0, dx);
      EDGE.el.style.transform = `translate3d(${EDGE.dx}px,0,0)`;
      edgeBack(EDGE, EDGE.dx / innerWidth);
      if (EDGE.wrap !== EDGE.el) EDGE.wrap.style.opacity = String(Math.max(0.2, 1 - EDGE.dx / innerWidth));
    },
    { passive: false, capture: true }
  );

  function edgeBack(E, p) {
    if (!E.back || !E.back.length) return;
    p = Math.max(0, Math.min(1, p));
    E.back.forEach(b => {
      b.style.transform = `translate3d(${(-28 * (1 - p)).toFixed(2)}%,0,0)`;
      b.style.filter = `brightness(${(0.45 + 0.55 * p).toFixed(3)})`;
    });
  }

  function edgeEnd() {
    const E = EDGE;
    EDGE = null;
    if (!E || E.axis !== "x") return;
    const w = innerWidth,
      commit = E.dx > w * 0.33 || (E.v > 0.35 && E.dx > 30);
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
    }, ms + 20);
  }

  document.addEventListener("touchend", edgeEnd, { capture: true });
  document.addEventListener("touchcancel", edgeEnd, { capture: true });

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
      hideSplash();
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
      return;
    }
    if (showedCache && !isOnline()) {
      updateNetBanner();
      return;
    }
    let session = null,
      sessErr = null;
    try {
      const r = await supabase.auth.getSession();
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
      requireLogin("Sua sessão expirou. Entre novamente para sincronizar.");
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
        subscribeRealtime();
        if (cacheIsDirty()) pushCache();
        else pullLatest();
      } else if (event === "SIGNED_OUT") {
        if (!manualSignOut && !isOnline() && readCache()) {
          sessionReady = false;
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
    const el = document.getElementById("splash");
    if (!el || el.classList.contains("hide")) return;
    el.classList.add("hide");
    setTimeout(() => el.remove(), 500);
  }

  boot().finally(hideSplash);
})();
(() => {
  const A = {
    items: ".row, .tile, .card, .sec, .bk, .fbar, .top, .pme, .grp, .cc, .tiles",
    nums: ".num, .msl, .badge, .emj b, .sm .nw",
    bars: ".propbar i",
    sheets: ".sheet, .full .fbox, .full .wrap",
    rows: ".row, .fc, .nrow, .btn, .si, .hd",
    views: ".view.on"
  };
  const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
  const vis = r => r.bottom > -40 && r.top < innerHeight + 40 && r.width > 0 && r.height > 0;
  const norm = t => (t || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const key = el => (typeof el.className === "string" ? el.className.split(" ")[0] : el.tagName) + "|" + norm(el.textContent);
  const path = el => {
    const p = [];
    let n = el;
    for (let d = 0; n && n.nodeType === 1 && d < 6; d++) {
      let i = 0,
        s = n;
      while ((s = s.previousElementSibling)) if (s.tagName === n.tagName) i++;
      p.unshift(n.tagName + (n.id ? "#" + n.id : "") + "." + (typeof n.className === "string" ? n.className.trim().split(/\s+/)[0] : "") + ":" + i);
      if (n.id) break;
      n = n.parentElement;
    }
    return p.join(">");
  };
  const done = new WeakSet();
  let snap = { items: new Map(), nums: new Map() },
    until = Date.now() + 2500;
  const take = () => {
    const items = new Map(),
      nums = new Map();
    document.querySelectorAll(A.items).forEach(el => {
      const r = el.getBoundingClientRect(),
        k = key(el);
      if (vis(r) && !items.has(k)) items.set(k, { r, el });
    });
    document.querySelectorAll(A.nums).forEach(el => {
      if (vis(el.getBoundingClientRect())) nums.set(path(el), norm(el.textContent));
    });
    snap = { items, nums, t: Date.now() };
  };
  const arm = () => (until = Date.now() + 1400);
  document.addEventListener("pointerdown", () => (take(), arm()), true);
  document.addEventListener("click", () => ((!snap.t || Date.now() - snap.t > 1000) && take(), arm()), true);
  document.addEventListener("keydown", e => e.key === "Enter" && (take(), arm()), true);
  const anim = (el, f, o) => {
    try {
      return el.animate(f, { easing: EASE, fill: "backwards", ...o });
    } catch {}
  };
  const rise = (el, dur, delay, dy) =>
    anim(el, [{ opacity: 0, transform: `translateY(${dy}px)`, filter: "blur(4px)" }, { opacity: 1, transform: "translateY(0)", filter: "blur(0)" }], { duration: dur, delay });
  const grow = (scope, base) => {
    const list = scope.matches && scope.matches(A.bars) ? [scope] : [];
    if (scope.querySelectorAll) list.push(...scope.querySelectorAll(A.bars));
    list.forEach((b, i) => {
      if (done.has(b)) return;
      done.add(b);
      if (vis(b.getBoundingClientRect())) anim(b, [{ transform: "scaleX(0)", transformOrigin: "left center" }, { transform: "scaleX(1)", transformOrigin: "left center" }], { duration: 650, delay: base + i * 30 });
    });
    if (!scope.querySelectorAll) return;
    scope.querySelectorAll("svg path, svg polyline").forEach(p => {
      if (done.has(p)) return;
      const s = getComputedStyle(p),
        svg = p.ownerSVGElement;
      if (s.fill !== "none" || s.stroke === "none" || !p.getTotalLength || !svg || svg.getBoundingClientRect().width < 120) return;
      done.add(p);
      let L = 0;
      try {
        L = p.getTotalLength();
      } catch {}
      if (L) anim(p, [{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }], { duration: 800, delay: base });
    });
  };
  const run = added => {
    if (Date.now() < until) {
      const cand = [],
        fresh = [],
        moved = [],
        seen = new Set();
      added.forEach(n => {
        if (n.nodeType !== 1) return;
        if (n.matches(A.items)) cand.push(n);
        cand.push(...n.querySelectorAll(A.items));
      });
      cand.forEach(el => {
        if (done.has(el)) return;
        const up = el.parentElement && el.parentElement.closest(A.items);
        if (up && cand.includes(up)) return;
        const r = el.getBoundingClientRect();
        if (!vis(r)) return;
        done.add(el);
        const k = key(el),
          old = snap.items.get(k);
        if (old && !seen.has(k)) {
          seen.add(k);
          moved.push({ el, dx: old.r.left - r.left, dy: old.r.top - r.top });
        } else fresh.push(el);
      });
      moved.forEach(m => {
        if (Math.abs(m.dx) > 1 || Math.abs(m.dy) > 1) anim(m.el, [{ transform: `translate(${m.dx}px,${m.dy}px)` }, { transform: "translate(0,0)" }], { duration: 420 });
      });
      if (moved.length && fresh.length < 40)
        snap.items.forEach((o, k) => {
          if (seen.has(k) || document.contains(o.el)) return;
          const g = o.el.cloneNode(true);
          g.style.cssText += `;position:fixed;margin:0;left:${o.r.left}px;top:${o.r.top}px;width:${o.r.width}px;height:${o.r.height}px;pointer-events:none;z-index:9999;box-sizing:border-box`;
          document.body.appendChild(g);
          anim(g, [{ opacity: 1, filter: "blur(0)", transform: "scale(1)" }, { opacity: 0, filter: "blur(4px)", transform: "scale(0.98)" }], { duration: 240, fill: "forwards" });
          setTimeout(() => g.remove(), 260);
        });
      fresh.slice(0, 24).forEach((el, i) => rise(el, 320, Math.min(i, 8) * 32, 10));
      const nums = new Set();
      added.forEach(n => {
        const el = n.nodeType === 1 ? n : n.parentElement;
        if (!el) return;
        const t = el.closest(A.nums);
        if (t) nums.add(t);
        el.querySelectorAll(A.nums).forEach(x => nums.add(x));
      });
      nums.forEach(el => {
        if (el.querySelector(".od") || !vis(el.getBoundingClientRect())) return;
        const p = path(el),
          prev = snap.nums.get(p),
          cur = norm(el.textContent);
        if (prev === undefined || prev === cur || !/\d/.test(cur)) return;
        snap.nums.set(p, cur);
        if (getComputedStyle(el).display === "inline") el.style.display = "inline-block";
        anim(el, [{ transform: "translateY(55%)", opacity: 0, filter: "blur(3px)" }, { transform: "translateY(0)", opacity: 1, filter: "blur(0)" }], { duration: 340 });
      });
      fresh.forEach((el, i) => grow(el, Math.min(i, 8) * 32 + 100));
      added.forEach(n => n.nodeType === 1 && !n.closest(A.items) && grow(n, 120));
    }
    added.forEach(n => {
      if (n.nodeType !== 1) return;
      (n.matches(A.sheets) ? [n] : [...n.querySelectorAll(A.sheets)]).forEach(s => {
        if (done.has(s)) return;
        done.add(s);
        [...s.querySelectorAll(A.rows)]
          .filter(r => !r.parentElement.closest(A.rows))
          .slice(0, 14)
          .forEach((r, i) => {
            done.add(r);
            rise(r, 420, 90 + i * 45, 12);
          });
        grow(s, 200);
      });
    });
  };
  const mo = new MutationObserver(list => {
    const added = [];
    list.forEach(m => {
      if (m.type === "characterData") added.push(m.target);
      if (m.type === "attributes" && A.views && m.target.matches(A.views) && !/\bon\b/.test(m.oldValue || "")) added.push(m.target);
      m.addedNodes.forEach(n => added.push(n));
    });
    if (added.length) run(added);
  });
  const go = () => mo.observe(document.body, A.views ? { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true } : { childList: true, subtree: true, characterData: true });
  if (document.body) go();
  else document.addEventListener("DOMContentLoaded", go);
})();
