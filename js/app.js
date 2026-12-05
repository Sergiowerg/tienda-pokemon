import { SITE, FIREBASE_CONFIG, ADMIN_UIDS } from "./config.js?v=478274";

/* =====================================================================
   CardPrix · mercado de cartas Pokémon entre particulares de Jaén
   ===================================================================== */
if (window.top !== window.self) { try { window.top.location = window.location.href; } catch(e) { document.body.textContent = ""; } }

/* ---------------- utilidades ---------------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const eur = n => n == null ? "—" : Number(n).toLocaleString("es-ES", {style:"currency", currency:"EUR"});
const ls = {get(k, d){ try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } },
            set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} },
            del(k){ try { localStorage.removeItem(k); } catch(e){} }};
const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
function toast(t){ const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2600); }
const str = (v, max) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, max) : "";
const num = (v, min, max, d) => { v = Number(v); return Number.isFinite(v) && v >= min && v <= max ? v : d; };
const ID_RE = /^[A-Za-z0-9._-]{1,40}$/;
const NICK_RE = /^[A-Za-z0-9_ñÑáéíóúÁÉÍÓÚüÜ-]{3,20}$/;
function ago(ts){
  const d = ts?.toDate ? ts.toDate() : ts instanceof Date ? ts : null; if (!d) return "";
  const s = (Date.now() - d) / 1000;
  if (s < 3600) return `hace ${Math.max(1, Math.round(s / 60))} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  if (s < 86400 * 30) return `hace ${Math.round(s / 86400)} d`;
  return d.toLocaleDateString("es-ES", {day:"numeric", month:"short", year:"numeric"});
}
const stars = (avg, n) => n ? `<span class="stars" aria-label="${avg.toFixed(1)} de 5">${"★".repeat(Math.round(avg))}${"☆".repeat(5 - Math.round(avg))}</span> <span class="muted">${avg.toFixed(1)} (${n})</span>` : `<span class="muted small">Sin reseñas</span>`;

/* ---------------- constantes ---------------- */
const LANGS = ["Español","Inglés","Japonés","Francés","Alemán","Italiano","Portugués","Coreano","Chino"];
const CONDS = ["Mint","Near Mint","Excellent","Good","Light Played","Played","Poor"];
const MODES = {venta:"Venta", cambio:"Intercambio", ambos:"Venta o cambio"};
const JAEN = ["Albanchez de Mágina","Alcalá la Real","Alcaudete","Aldeaquemada","Andújar","Arjona","Arjonilla","Arquillos","Arroyo del Ojanco","Baeza","Bailén","Baños de la Encina","Beas de Segura","Bedmar y Garcíez","Begíjar","Bélmez de la Moraleda","Benatae","Cabra del Santo Cristo","Cambil","Campillo de Arenas","Canena","Carboneros","Cárcheles","La Carolina","Castellar","Castillo de Locubín","Cazalilla","Cazorla","Chiclana de Segura","Chilluévar","Escañuela","Espeluy","Frailes","Fuensanta de Martos","Fuerte del Rey","Génave","La Guardia de Jaén","Guarromán","Higuera de Calatrava","Hinojares","Hornos","Huelma","Huesa","Ibros","La Iruela","Iznatoraf","Jabalquinto","Jaén","Jamilena","Jimena","Jódar","Lahiguera","Larva","Linares","Lopera","Lupión","Mancha Real","Marmolejo","Martos","Mengíbar","Montizón","Navas de San Juan","Noalejo","Orcera","Peal de Becerro","Pegalajar","Porcuna","Pozo Alcón","Puente de Génave","La Puerta de Segura","Quesada","Rus","Sabiote","Santa Elena","Santiago de Calatrava","Santiago-Pontones","Santisteban del Puerto","Santo Tomé","Segura de la Sierra","Siles","Sorihuela del Guadalimar","Torreblascopedro","Torredelcampo","Torredonjimeno","Torreperogil","Torres","Torres de Albánchez","Úbeda","Valdepeñas de Jaén","Vilches","Villacarrillo","Villanueva de la Reina","Villanueva del Arzobispo","Villardompardo","Los Villares","Villarrodrigo","Villatorres"].sort((a, b) => a.replace(/^(La|Los) /, "").localeCompare(b.replace(/^(La|Los) /, ""), "es"));
const RAR = {"common":"Común","uncommon":"Infrecuente","rare":"Rara","rare holo":"Rara holo","double rare":"Doble rara","ultra rare":"Ultra rara",
  "illustration rare":"Ilustración rara","special illustration rare":"Ilustración especial rara","hyper rare":"Hiper rara","secret rare":"Secreta",
  "pikachu rare":"Pikachu rara","futuristic rare":"Futurista rara","amazing rare":"Asombrosa","radiant rare":"Radiante","shiny rare":"Shiny rara","promo":"Promo","none":""};
const rar = r => RAR[String(r || "").toLowerCase()] ?? r ?? "";
const avatarUrl = n => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${num(n, 1, 1025, 25)}.png`;
const avatar = (n, cls = "") => `<img class="av ${cls}" src="${avatarUrl(n)}" alt="" loading="lazy">`;

/* ---------------- imágenes de cartas ---------------- */
const ALT_IMG = {
"30th-c-001": "https://assets.tcgdex.net/en/base/base1/4",
"30th-c-002": "https://assets.tcgdex.net/en/ex/ex1/5",
"30th-c-003": "https://assets.tcgdex.net/en/ex/ex11/11",
"30th-c-004": "https://assets.tcgdex.net/en/bw/bw10/11",
"30th-c-005": "https://assets.tcgdex.net/en/gym/gym1/18",
"30th-c-006": "https://assets.tcgdex.net/en/ex/ex7/19",
"30th-c-007": "https://assets.tcgdex.net/en/neo/neo1/25",
"30th-c-008": "https://assets.tcgdex.net/en/sm/sm9/33",
"30th-c-009": "https://assets.tcgdex.net/en/xy/xy9/41",
"30th-c-010": "https://assets.tcgdex.net/en/dp/dp6/43",
"30th-c-011": "https://assets.tcgdex.net/en/pl/pl1/47",
"30th-c-012": "https://assets.tcgdex.net/en/swsh/swsh4/50",
"30th-c-013": "https://assets.tcgdex.net/en/sm/sm4/57",
"30th-c-014": "https://assets.tcgdex.net/en/base/base1/58",
"30th-c-015": "https://assets.tcgdex.net/en/gym/gym2/69",
"30th-c-016": "https://assets.tcgdex.net/en/bw/bw6/85",
"30th-c-017": "https://assets.tcgdex.net/en/sm/sm1/89",
"30th-c-018": "https://assets.tcgdex.net/en/hgss/hgss4/94",
"30th-c-019": "https://assets.tcgdex.net/en/hgss/hgss4/99",
"30th-c-020": "https://assets.tcgdex.net/en/hgss/hgss4/100",
"30th-c-021": "https://assets.tcgdex.net/en/bw/bw3/101",
"30th-c-022": "https://assets.tcgdex.net/en/dp/dp4/106",
"30th-c-023": "https://assets.tcgdex.net/en/xy/xy5/106",
"30th-c-024": "https://assets.tcgdex.net/en/neo/neo4/106",
"30th-c-025": "https://assets.tcgdex.net/en/ex/ex10/108",
"30th-c-026": "https://assets.tcgdex.net/en/swsh/swsh8/114",
"30th-c-027": "https://assets.tcgdex.net/en/swsh/swsh9/123",
"30th-c-028": "https://assets.tcgdex.net/en/swsh/swsh1/138",
"30th-c-029": "https://assets.tcgdex.net/en/ecard/ecard2/149",
"30th-c-030": "https://assets.tcgdex.net/en/sv/sv02/203"
};
let FIXES = {};
const safeImg = u => typeof u === "string" && /^https:\/\/(assets\.tcgdex\.net|images\.pokemontcg\.io)\/[A-Za-z0-9._\/-]+$/.test(u) ? u : "";
const imgFor = (id, img) => safeImg(img) || safeImg(ALT_IMG[id]) || safeImg(FIXES[id]) || "";
function imgSrc(img, q){
  if (!img) return "";
  if (img.startsWith("https://images.pokemontcg.io/")) return q === "high" ? img.replace(/\.png$/, "_hires.png") : img;
  return `${img}/${q}.webp`;
}
function art(c, q){
  const alt = `${c.name} ${c.n || c.num || ""}`.trim();
  return c.img ? `<img src="${esc(imgSrc(c.img, q))}" alt="${esc(alt)}" loading="lazy" decoding="async" data-fallback>` :
    `<div class="ph">${esc(c.name)}<small>${esc(c.n || c.num || "")}</small></div>`;
}
document.addEventListener("error", e => {
  const im = e.target; if (im.tagName !== "IMG") return;
  if (im.classList.contains("av")) { im.style.visibility = "hidden"; return; }
  if (!im.hasAttribute("data-fallback")) return;
  if (!im.dataset.tried && /\/(low|high)\.webp$/.test(im.src)) { im.dataset.tried = 1; im.src = im.src.replace(/webp$/, "png"); return; }
  const d = document.createElement("div"); d.className = "ph"; d.textContent = im.alt; im.replaceWith(d);
}, true);
document.addEventListener("pointermove", e => {
  const a = e.target.closest?.(".art"); if (!a) return;
  const r = a.getBoundingClientRect();
  a.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
  a.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
});

/* ---------------- catálogo TCGdex ---------------- */
const API = "https://api.tcgdex.net/v2/en";
const mem = new Map(); let active = 0; const queue = [];
function limited(fn){ return new Promise((res, rej) => { const run = () => { active++; fn().then(res, rej).finally(() => { active--; if (queue.length) queue.shift()(); }); }; active < 6 ? run() : queue.push(run); }); }
function api(path, slim){
  if (mem.has(path)) return mem.get(path);
  const key = "tcg3:" + path;
  try { const s = sessionStorage.getItem(key); if (s) { const v = Promise.resolve(JSON.parse(s)); mem.set(path, v); return v; } } catch(e) {}
  const get = opt => fetch(API + path, opt).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  const p = limited(() => get({}).catch(() => get({cache:"reload"}))).then(v => { v = slim ? slim(v) : v; try { sessionStorage.setItem(key, JSON.stringify(v)); } catch(e) {} return v; });
  mem.set(path, p); p.catch(() => mem.delete(path)); return p;
}
const pos = v => typeof v === "number" && v > 0 ? v : null;
const CARDS = {};
const getCard = id => api("/cards/" + encodeURIComponent(id), d => {
  const cm = d.pricing?.cardmarket || {};
  return {id:d.id, name:d.name, n:d.localId, img:d.image || "", rar:d.rarity || "", ill:d.illustrator || "",
    set:{id:d.set?.id, name:d.set?.name, total:d.set?.cardCount?.official},
    cm:{low:pos(cm.low) ?? pos(cm["low-holo"]), trend:pos(cm.trend) ?? pos(cm["trend-holo"]), avg30:pos(cm.avg30) ?? pos(cm["avg30-holo"])}};
}).then(c => { c = {...c, img:imgFor(c.id, c.img)}; CARDS[id] = c; return c; });
const getSet = id => api("/sets/" + encodeURIComponent(id), d => ({id:d.id, name:d.name, logo:d.logo || "", date:d.releaseDate || "", serie:d.serie,
  cards:(d.cards || []).map(c => ({id:c.id, name:c.name, n:c.localId, img:c.image || ""}))})).then(s => ({...s, cards:s.cards.map(c => ({...c, img:imgFor(c.id, c.img)}))}));
const getSeries = () => api("/series");
const getSerie = id => api("/series/" + encodeURIComponent(id), d => ({id:d.id, name:d.name, date:d.releaseDate || "",
  sets:(d.sets || []).map(s => ({id:s.id, name:s.name, logo:s.logo || "", total:s.cardCount?.total}))}));
const searchCards = (q, page) => api(`/cards?name=like:${encodeURIComponent(q)}&pagination:page=${page}&pagination:itemsPerPage=60`,
  d => d.map(c => ({id:c.id, name:c.name, n:c.localId, img:c.image || ""}))).then(r => r.map(c => ({...c, img:imgFor(c.id, c.img)})));
const refPrice = c => c?.cm?.trend ?? c?.cm?.avg30 ?? c?.cm?.low ?? null;

/* ---------------- Firebase ---------------- */
const SDK = "https://www.gstatic.com/firebasejs/13.2.0/";
let fb = null;             // {auth, db, fs: funciones de Firestore, au: funciones de Auth}
let user = null;           // usuario de Firebase
let profile = null;        // users/{uid}
let isAdmin = false;
const users = new Map();   // caché de perfiles públicos
async function initFirebase(){
  if (!FIREBASE_CONFIG) return;
  const [app, au, fs] = await Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-auth.js"), import(SDK + "firebase-firestore.js")]);
  const a = app.initializeApp(FIREBASE_CONFIG);
  const auth = au.getAuth(a); auth.languageCode = "es";
  const db = fs.getFirestore(a);
  fb = {auth, db, au, fs};
  au.onAuthStateChanged(auth, async u => {
    user = u; profile = null; isAdmin = !!u && ADMIN_UIDS.includes(u.uid);
    if (u) { try { profile = await getUser(u.uid, true); } catch(e) { profile = null; } }
    renderHeader();
    if (u && !profile && !/^#\/(perfil|privacidad|cookies|aviso-legal|normas)/.test(location.hash)) location.hash = "#/perfil";
    else route();
  });
}
const F = () => fb.fs;
const ref = (...p) => F().doc(fb.db, ...p);
const col = c => F().collection(fb.db, c);
async function getUser(uid, fresh){
  if (!fresh && users.has(uid)) return users.get(uid);
  const s = await F().getDoc(ref("users", uid));
  const v = s.exists() ? {uid, ...s.data()} : null;
  users.set(uid, v); return v;
}
function needLogin(){ if (user && profile) return false; if (!fb) { toast("El mercado aún se está configurando"); return true; } if (!user) login(); else location.hash = "#/perfil"; return true; }
async function login(){
  if (!fb) return toast("El inicio de sesión aún no está disponible");
  try { await fb.au.signInWithPopup(fb.auth, new fb.au.GoogleAuthProvider()); toast("Sesión iniciada"); }
  catch(e) { if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") toast("No se pudo iniciar sesión. Permite las ventanas emergentes e inténtalo otra vez."); }
}
async function logout(){ await fb.au.signOut(fb.auth); cartReset(); location.hash = "#/"; toast("Sesión cerrada"); }

/* anuncios: últimos 400, filtrados en el navegador (suficiente para Jaén) */
let LISTINGS = null, listingsAt = 0;
async function loadListings(force){
  if (!fb) return [];
  if (LISTINGS && !force && Date.now() - listingsAt < 60000) return LISTINGS;
  const q = F().query(col("listings"), F().orderBy("createdAt", "desc"), F().limit(400));
  const s = await F().getDocs(q).catch(() => new Promise(r => setTimeout(r, 1500)).then(() => F().getDocs(q)));
  LISTINGS = s.docs.map(d => cleanListing(d.id, d.data())).filter(Boolean); listingsAt = Date.now();
  return LISTINGS;
}
function cleanListing(id, d){
  if (!d || !ID_RE.test(d.cardId || "")) return null;
  return {id, uid:d.uid, cardId:d.cardId, name:str(d.name, 80), num:str(d.num, 12), setId:str(d.setId, 40), setName:str(d.setName, 80),
    img:imgFor(d.cardId, d.img), rar:str(d.rar, 40), qty:num(d.qty, 1, 99, 1), price:d.price == null ? null : num(d.price, 0, 100000, null),
    mode:MODES[d.mode] ? d.mode : "venta", lang:str(d.lang, 20), cond:str(d.cond, 20), note:str(d.note, 200),
    localidad:str(d.localidad, 40), nick:str(d.nick, 20), avatar:num(d.avatar, 1, 1025, 25), createdAt:d.createdAt};
}
async function listingsWhere(field, value){
  const s = await F().getDocs(F().query(col("listings"), F().where(field, "==", value)));
  return s.docs.map(d => cleanListing(d.id, d.data())).filter(Boolean).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
}

/* ---------------- interfaz común ---------------- */
const view = $("#view");
function renderHeader(){
  const box = $("#account");
  if (!fb) { box.innerHTML = ""; return; }
  if (!user) { box.innerHTML = `<button class="btn light" type="button" id="loginBtn">${googleIcon()} <span class="lg-full">Entrar con Google</span><span class="lg-short">Entrar</span></button>`; $("#loginBtn").onclick = login; syncTab(); return; }
  box.innerHTML = `<button class="me" type="button" id="meBtn" aria-haspopup="true" aria-expanded="false">${profile ? avatar(profile.avatar) : ""}<span>${esc(profile?.nick || "Mi cuenta")}</span><b class="dot" id="reqDot" hidden></b></button>
    <div class="menu" id="meMenu" hidden>
      ${profile ? `<a href="#/vendedor/${esc(user.uid)}">Mi perfil público</a><a href="#/mis-anuncios">Mis anuncios</a><a href="#/listas">Listas de deseos</a><a href="#/solicitudes">Solicitudes <b class="dot" id="reqDot2" hidden></b></a><a href="#/perfil">Editar perfil</a>` : `<a href="#/perfil">Crear mi perfil</a>`}
      ${isAdmin ? `<a href="#/admin">Moderación</a>` : ""}
      <button type="button" id="logoutBtn">Cerrar sesión</button></div>`;
  syncTab();
  $("#meBtn").onclick = e => { const m = $("#meMenu"); m.hidden = !m.hidden; e.currentTarget.setAttribute("aria-expanded", String(!m.hidden)); };
  $("#logoutBtn").onclick = logout;
  checkPending();
}
document.addEventListener("click", e => { const m = $("#meMenu"); if (m && !m.hidden && !e.target.closest("#account,#tbAcc")) m.hidden = true; });
function syncTab(){
  const t = $("#tbAccTxt"), av = $("#tbAcc .tbav");
  if (user && profile) { t.textContent = "Yo"; av.innerHTML = avatar(profile.avatar); }
  else { t.textContent = user ? "Perfil" : "Entrar"; av.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>`; }
}
$("#tbAcc").addEventListener("click", e => {
  e.stopPropagation();
  if (!fb) return toast("Las cuentas aún no están disponibles");
  if (!user) return login();
  const m = $("#meMenu"); if (m) m.hidden = !m.hidden;
});
$("#tbCart").addEventListener("click", () => openCart());
const googleIcon = () => `<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`;
async function checkPending(){
  if (!fb || !user || !profile) return;
  try {
    const s = await F().getDocs(F().query(col("requests"), F().where("to", "==", user.uid), F().where("status", "==", "pendiente"), F().limit(20)));
    const n = s.size; ["#reqDot", "#reqDot2", "#tbDot"].forEach(i => { const el = $(i); if (el) { el.hidden = !n; el.textContent = n || ""; } });
  } catch(e) {}
}

function setNav(k){ $$("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === k)); }
let routeToken = 0;
async function route(){
  const token = ++routeToken;
  const [k, ...rest] = decodeURIComponent(location.hash.replace(/^#\/?/, "")).split("/");
  const arg = rest.join("/");
  $$(".modal").forEach(m => closeModal(m));
  window.scrollTo(0, 0);
  const R = {
    "": () => (setNav("mercado"), viewMarket(token)),
    "explorar": () => (setNav("explorar"), viewCollections(token)),
    "set": () => (setNav("explorar"), viewSet(arg, token)),
    "buscar": () => (setNav(""), viewSearch(arg, token)),
    "vendedores": () => (setNav("vendedores"), viewSellers(token)),
    "vendedor": () => (setNav(""), viewSeller(arg, token)),
    "mis-anuncios": () => (setNav("cuenta"), viewMine(token)),
    "solicitudes": () => (setNav("cuenta"), viewRequests(token)),
    "perfil": () => (setNav("cuenta"), viewProfileEdit()),
    "privacidad": () => (setNav(""), viewLegal("privacidad")),
    "cookies": () => (setNav(""), viewLegal("cookies")),
    "aviso-legal": () => (setNav(""), viewLegal("aviso-legal")),
    "normas": () => (setNav(""), viewLegal("normas")),
    "admin": () => (setNav(""), viewAdmin(token)),
    "listas": () => (setNav("cuenta"), viewWishlists(token)),
    "lista": () => (setNav(""), viewWishlist(arg, token)),
  };
  (R[k] || R[""])();
  if (k === "carta" && ID_RE.test(arg)) openCard(arg);
  if (k === "anuncio" && ID_RE.test(arg)) openListing(arg);
}
window.addEventListener("hashchange", route);

let lastFocus = null;
function openModal(m){ if (!m.hidden) return; lastFocus = document.activeElement; m.hidden = false; document.body.classList.add("noscroll"); m.querySelector(".x")?.focus(); }
function closeModal(m){ if (!m || m.hidden) return; m.hidden = true; if ($$(".modal").every(x => x.hidden)) document.body.classList.remove("noscroll"); lastFocus?.focus?.(); }
document.addEventListener("keydown", e => { if (e.key === "Escape") $$(".modal:not([hidden])").forEach(closeModal); });
document.addEventListener("click", e => {
  if (e.target.classList?.contains("modal")) closeModal(e.target);
  const c = e.target.closest("[data-close]"); if (c) closeModal(c.closest(".modal"));
});
function sheet(html){ $("#sheetBody").innerHTML = html; openModal($("#sheet")); return $("#sheetBody"); }

/* ---------------- tarjetas de anuncio ---------------- */
function listingTile(l){
  return `<article class="tile">
    <button class="art" type="button" data-listing="${esc(l.id)}" aria-label="Ver ${esc(l.name)}">${art(l, "low")}<span class="mode m-${esc(l.mode)}">${esc(MODES[l.mode])}</span></button>
    <div class="t-name" title="${esc(l.name)}">${esc(l.name)}</div>
    <div class="t-sub">${esc(["#" + l.num, l.setName].filter(Boolean).join(" · "))}</div>
    <div class="t-row"><span class="price">${l.mode === "cambio" ? `<span class="swap">Cambio</span>` : eur(l.price)}</span><span class="badge no">${esc(l.cond || "")}</span></div>
    <a class="seller" href="#/vendedor/${esc(l.uid)}">${avatar(l.avatar)}<span>${esc(l.nick)}</span><small>${esc(l.localidad)}</small></a>
  </article>`;
}
function cardTile(c, count){
  return `<article class="tile">
    <button class="art" type="button" data-card="${esc(c.id)}" aria-label="Ver ${esc(c.name)}">${art(c, "low")}</button>
    <div class="t-name" title="${esc(c.name)}">${esc(c.name)}</div>
    <div class="t-sub">${esc("#" + (c.n || ""))}${c.setName ? " · " + esc(c.setName) : ""}</div>
    <div class="t-row"><span class="price load" data-price="${esc(c.id)}"></span>${count ? `<span class="badge ok">${count} anuncio${count > 1 ? "s" : ""}</span>` : ""}</div>
    <button class="btn sm ghost" type="button" data-sell="${esc(c.id)}">Publicar la mía</button>
  </article>`;
}
const priceObserver = new IntersectionObserver(entries => {
  for (const en of entries) {
    if (!en.isIntersecting) continue;
    const el = en.target; priceObserver.unobserve(el);
    getCard(el.dataset.price).then(c => {
      const p = refPrice(c); el.className = p == null ? "price na" : "price ref"; el.textContent = p == null ? "Sin precio" : eur(p);
      el.title = "Precio de referencia en Cardmarket";
      const sub = el.closest(".tile")?.querySelector(".t-sub");
      if (sub) sub.textContent = ["#" + c.n, c.set?.name, rar(c.rar)].filter(Boolean).join(" · ");
    }).catch(() => { el.className = "price na"; el.textContent = "Sin precio"; });
  }
}, {rootMargin:"300px"});
const watchPrices = root => root.querySelectorAll("[data-price]").forEach(el => priceObserver.observe(el));

document.addEventListener("click", e => {
  const t = e.target.closest("[data-listing],[data-card],[data-sell],[data-add],[data-login]"); if (!t) return;
  if (t.dataset.listing) openListing(t.dataset.listing);
  else if (t.dataset.card) openCard(t.dataset.card);
  else if (t.dataset.sell) openSell(t.dataset.sell);
  else if (t.dataset.add) cartAdd(t.dataset.add);
  else if (t.dataset.login !== undefined) login();
});

/* ======================= MERCADO (inicio) ======================= */
async function viewMarket(token){
  view.innerHTML = `
  <section class="hero"><div class="hero-in">
    <div>
      <p class="eyebrow">Mercado de cartas Pokémon · ${esc(SITE.zona)}</p>
      <h1>Compra, vende y cambia cartas con gente de tu zona</h1>
      <p class="lead">Anuncios de coleccionistas de la provincia de ${esc(SITE.zona)}, con precios de referencia de Cardmarket. Quedad en persona y valoraos después del trato.</p>
      <div class="cta">${user && profile ? `<a class="btn y" href="#/explorar">+ Publicar una carta</a>` : fb ? `<button class="btn y" type="button" data-login>${googleIcon()} Entrar con Google</button>` : `<a class="btn y" href="#/explorar">Explorar colecciones</a>`}<a class="btn light" href="#/vendedores">Ver vendedores</a></div>
    </div>
    <div class="fan" id="fan" aria-hidden="true"></div>
  </div></section>
  <section class="wrap">
    <div class="head"><div><h2>En el mercado</h2><p id="mCount">Cargando anuncios…</p></div></div>
    <div class="filters">
      <input id="fq" type="search" placeholder="Buscar en anuncios: nombre, colección, vendedor…" aria-label="Buscar en anuncios">
      <select id="floc" aria-label="Localidad"><option value="">Toda la provincia</option>${JAEN.map(x => `<option>${esc(x)}</option>`).join("")}</select>
      <select id="fmode" aria-label="Tipo"><option value="">Venta y cambio</option><option value="venta">Solo venta</option><option value="cambio">Solo intercambio</option></select>
      <select id="fset" aria-label="Colección"><option value="">Todas las colecciones</option></select>
      <select id="fsort" aria-label="Ordenar"><option value="new">Novedades</option><option value="pa">Precio: menor a mayor</option><option value="pd">Precio: mayor a menor</option></select>
    </div>
    <div class="grid" id="mgrid"></div>
    <div class="empty" id="mempty" hidden></div>
  </section>`;
  if (!fb) { $("#mCount").textContent = ""; $("#mempty").hidden = false; $("#mempty").innerHTML = `<b>El mercado abre muy pronto</b>Mientras tanto puedes <a href="#/explorar">explorar todas las colecciones</a> con sus precios.`; fanDefault(); return; }
  let L;
  try { L = await loadListings(); } catch(e) { if (token === routeToken) { $("#mCount").textContent = "No se pudieron cargar los anuncios. Recarga la página."; } return; }
  if (token !== routeToken) return;
  const sets = [...new Map(L.map(l => [l.setId, l.setName])).entries()].filter(([id]) => id).sort((a, b) => a[1].localeCompare(b[1]));
  $("#fset").insertAdjacentHTML("beforeend", sets.map(([id, n]) => `<option value="${esc(id)}">${esc(n)}</option>`).join(""));
  if (profile?.localidad) $("#floc").value = ls.get("f-loc", "") ;
  const fanCards = L.filter(l => l.img).slice(0, 3);
  fanCards.length === 3 ? fan(fanCards) : fanDefault();
  const draw = () => {
    const q = $("#fq").value.trim().toLowerCase(), loc = $("#floc").value, mode = $("#fmode").value, set = $("#fset").value, sort = $("#fsort").value;
    ls.set("f-loc", loc);
    let l = L.filter(x => (!loc || x.localidad === loc) && (!set || x.setId === set)
      && (!mode || x.mode === mode || x.mode === "ambos")
      && (!q || `${x.name} ${x.setName} ${x.nick} ${x.num}`.toLowerCase().includes(q)));
    if (sort === "pa") l.sort((a, b) => (a.price ?? 1e9) - (b.price ?? 1e9));
    if (sort === "pd") l.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    $("#mgrid").innerHTML = l.map(listingTile).join("");
    $("#mCount").textContent = `${l.length} anuncio${l.length === 1 ? "" : "s"}${loc ? " en " + loc : " en la provincia"}`;
    $("#mempty").hidden = l.length > 0;
    $("#mempty").innerHTML = L.length ? `<b>Nada coincide</b>Prueba con otros filtros.` : `<b>Aún no hay anuncios</b>¡Sé el primero! ${user && profile ? `<a href="#/explorar">Publica una carta</a>.` : `Entra con Google y publica tus cartas.`}`;
  };
  $("#floc").value = ls.get("f-loc", "");
  ["#fq", "#floc", "#fmode", "#fset", "#fsort"].forEach(s => $(s).addEventListener("input", debounce(draw, 80)));
  draw();
}
function fan(cards){ const f = $("#fan"); if (f) f.innerHTML = [cards[1], cards[0], cards[2]].map(c => `<div class="fc"><img src="${esc(imgSrc(c.img, "high"))}" alt="" data-fallback></div>`).join(""); }
function fanDefault(){ Promise.all(["base1-4", "30th-149", "swsh7-215"].map(id => getCard(id).catch(() => null))).then(cs => { cs = cs.filter(Boolean); if (cs.length === 3) fan(cs); }); }

/* ======================= VENDEDORES ======================= */
async function viewSellers(token){
  view.innerHTML = `<section class="wrap"><div class="head"><div><h2>Vendedores</h2><p>Coleccionistas con anuncios activos en la provincia.</p></div></div><div class="sellers" id="slist"><p class="loading">Cargando…</p></div></section>`;
  if (!fb) { $("#slist").innerHTML = `<div class="empty"><b>Muy pronto</b></div>`; return; }
  const L = await loadListings().catch(() => []); if (token !== routeToken) return;
  const by = new Map(); for (const l of L) { const x = by.get(l.uid) || {n:0}; x.n++; by.set(l.uid, x); }
  const list = (await Promise.all([...by.keys()].map(uid => getUser(uid).catch(() => null)))).filter(Boolean);
  if (token !== routeToken) return;
  list.sort((a, b) => (b.ratingCount ? b.ratingSum / b.ratingCount : 0) - (a.ratingCount ? a.ratingSum / a.ratingCount : 0) || by.get(b.uid).n - by.get(a.uid).n);
  $("#slist").innerHTML = list.length ? list.map(u => `<a class="scard" href="#/vendedor/${esc(u.uid)}">${avatar(u.avatar, "lg")}<div><b>${esc(u.nick)}</b><span class="muted">${esc(u.localidad)}</span>
    <span>${stars(u.ratingCount ? u.ratingSum / u.ratingCount : 0, u.ratingCount)}</span><span class="small">${by.get(u.uid).n} anuncio${by.get(u.uid).n > 1 ? "s" : ""}</span></div></a>`).join("")
    : `<div class="empty"><b>Aún no hay vendedores</b>Cuando alguien publique, aparecerá aquí.</div>`;
}

async function viewSeller(uid, token){
  view.innerHTML = `<section class="wrap"><p class="loading">Cargando perfil…</p></section>`;
  if (!fb || !ID_RE.test(uid || "")) { view.innerHTML = `<section class="wrap"><div class="empty"><b>Perfil no encontrado</b></div></section>`; return; }
  const [u, L, R] = await Promise.all([getUser(uid, true).catch(() => null), listingsWhere("uid", uid).catch(() => []),
    F().getDocs(F().query(col("reviews"), F().where("target", "==", uid), F().limit(100))).then(s => s.docs.map(d => d.data())).catch(() => [])]);
  if (token !== routeToken) return;
  if (!u) { view.innerHTML = `<section class="wrap"><div class="empty"><b>Este perfil no existe o se ha borrado</b></div></section>`; return; }
  R.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  const avg = u.ratingCount ? u.ratingSum / u.ratingCount : 0, mine = user?.uid === uid;
  view.innerHTML = `<section class="wrap">
    <div class="profile">${avatar(u.avatar, "xl")}<div>
      <h2>${esc(u.nick)}</h2><p class="muted">${esc(u.localidad)} · en ${esc(SITE.nombre)} desde ${u.createdAt?.toDate ? u.createdAt.toDate().toLocaleDateString("es-ES", {month:"long", year:"numeric"}) : ""}</p>
      <p>${stars(avg, u.ratingCount)}</p>${u.bio ? `<p class="bio">${esc(u.bio)}</p>` : ""}
      <div class="acts">${mine ? `<button class="btn y sm" type="button" data-lote-go>Añadir cartas en lote</button><a class="btn ghost sm" href="#/perfil">Editar perfil</a><a class="btn ghost sm" href="#/mis-anuncios">Gestionar anuncios</a>` : user ? `<button class="btn ghost sm" type="button" id="repUser">Denunciar perfil</button>` : ""}</div>
    </div></div>
    <h3 class="sec">Anuncios (${L.length})</h3>
    <div class="grid">${L.map(listingTile).join("") || `<p class="muted">No tiene anuncios ahora mismo.</p>`}</div>
    <div id="uWish"></div>
    <h3 class="sec">Reseñas (${R.length})</h3>
    <div class="reviews">${R.map(r => `<div class="review">${avatar(r.authorAvatar)}<div><b>${esc(str(r.authorNick, 20))}</b> <span class="stars">${"★".repeat(num(r.stars, 1, 5, 1))}${"☆".repeat(5 - num(r.stars, 1, 5, 1))}</span> <span class="muted small">${esc(ago(r.createdAt))}</span><p>${esc(str(r.text, 500))}</p></div></div>`).join("") || `<p class="muted">Todavía no tiene reseñas. Las reseñas solo se pueden dejar después de completar un trato.</p>`}</div>
  </section>`;
  $("#repUser")?.addEventListener("click", () => report("user", uid));
  myWishlists(uid).then(W => { if (token !== routeToken || !W.length) return; $("#uWish").innerHTML = `<h3 class="sec">Listas de deseos (${W.length})</h3><div class="wlists">${W.map(wishCard).join("")}</div>`; });
}

/* ======================= DETALLE DE ANUNCIO Y DE CARTA ======================= */
async function openListing(id){
  const body = sheet(`<p class="loading">Cargando anuncio…</p>`);
  let l = LISTINGS?.find(x => x.id === id);
  if (!l && fb) { try { const s = await F().getDoc(ref("listings", id)); l = s.exists() ? cleanListing(s.id, s.data()) : null; } catch(e) {} }
  if (!l) { body.innerHTML = `<div class="empty"><b>Este anuncio ya no existe</b>Puede que se haya vendido.</div>`; return; }
  const c = await getCard(l.cardId).catch(() => null);
  const seller = await getUser(l.uid).catch(() => null);
  const mine = user?.uid === l.uid, ref0 = refPrice(c);
  body.innerHTML = `<div class="cd">
    <div class="art">${art(l, "high")}</div>
    <div>
      <p class="crumbs">${l.setId ? `<a href="#/set/${encodeURIComponent(l.setId)}">${esc(l.setName)}</a>` : esc(l.setName)}</p>
      <h2>${esc(l.name)}</h2>
      <p class="meta">${esc(["#" + l.num, rar(l.rar || c?.rar), c?.ill && "Ilustración de " + c.ill].filter(Boolean).join(" · "))}</p>
      <div class="pbox"><div class="big">${l.mode === "cambio" ? "Solo intercambio" : eur(l.price)}</div>
        <p>${esc(MODES[l.mode])} · ${l.qty} disponible${l.qty > 1 ? "s" : ""}</p>
        ${ref0 != null ? `<p>Referencia Cardmarket (tendencia): <b>${eur(ref0)}</b></p>` : ""}</div>
      <div class="tags">${l.lang ? `<span class="badge no">${esc(l.lang)}</span>` : ""}${l.cond ? `<span class="badge no">${esc(l.cond)}</span>` : ""}<span class="badge no">${esc(l.localidad)}</span></div>
      ${l.note ? `<p class="note">“${esc(l.note)}”</p>` : ""}
      <a class="seller big" href="#/vendedor/${esc(l.uid)}">${avatar(l.avatar)}<span>${esc(l.nick)}</span><small>${seller ? stars(seller.ratingCount ? seller.ratingSum / seller.ratingCount : 0, seller.ratingCount) : ""}</small></a>
      <div class="acts">
        ${mine ? `<button class="btn ghost" type="button" data-sell="${esc(l.cardId)}" data-edit="${esc(l.id)}">Editar mi anuncio</button>`
          : `<button class="btn red" type="button" data-add="${esc(l.id)}">Añadir a mi solicitud</button>`}
        <button class="btn ghost" type="button" data-card="${esc(l.cardId)}">Ver más anuncios de esta carta</button>
      </div>
      ${!mine && user ? `<button class="linkbtn" type="button" id="repL">Denunciar anuncio</button>` : ""}
    </div></div>`;
  $("#repL")?.addEventListener("click", () => report("listing", l.id));
}
async function openCard(id){
  const body = sheet(`<p class="loading">Cargando carta…</p>`);
  let c; try { c = await getCard(id); } catch(e) { body.innerHTML = `<div class="empty"><b>No se pudo cargar la carta</b></div>`; return; }
  const L = fb ? await listingsWhere("cardId", id).catch(() => []) : [];
  const rows = [["Más barato", c.cm.low], ["Tendencia", c.cm.trend], ["Media 30 días", c.cm.avg30]].filter(r => r[1] != null);
  body.innerHTML = `<div class="cd">
    <div class="art">${art(c, "high")}</div>
    <div>
      <p class="crumbs">${c.set?.id ? `<a href="#/set/${encodeURIComponent(c.set.id)}">${esc(c.set.name)}</a>` : ""}</p>
      <h2>${esc(c.name)}</h2>
      <p class="meta">${esc(["#" + c.n + (c.set?.total ? "/" + c.set.total : ""), rar(c.rar), c.ill && "Ilustración de " + c.ill].filter(Boolean).join(" · "))}</p>
      ${rows.length ? `<div class="pbox"><table class="ptable"><tbody>${rows.map(r => `<tr><td>Cardmarket · ${r[0]}</td><td>${eur(r[1])}</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">Cardmarket aún no tiene precio para esta carta.</p>`}
      <h3 class="sec sm">En el mercado (${L.length})</h3>
      <ul class="offers">${L.map(l => `<li><button type="button" data-listing="${esc(l.id)}">${avatar(l.avatar)}<span><b>${esc(l.nick)}</b><small>${esc(l.localidad)} · ${esc(l.cond)} · ${esc(l.lang)}</small></span><b class="p">${l.mode === "cambio" ? "Cambio" : eur(l.price)}</b></button></li>`).join("") || `<li class="muted">Nadie la ofrece ahora mismo.</li>`}</ul>
      <div class="acts"><button class="btn red" type="button" data-sell="${esc(c.id)}">Vender o cambiar la mía</button><button class="btn ghost" type="button" data-wish="${esc(c.id)}">♥ Añadir a una lista de deseos</button></div>
      <p class="small"><a href="https://www.cardmarket.com/es/Pokemon/Products/Search?searchString=${encodeURIComponent(c.name)}" target="_blank" rel="noopener noreferrer">Ver en Cardmarket ↗</a></p>
    </div></div>`;
}

/* ======================= PUBLICAR / EDITAR ANUNCIO ======================= */
document.addEventListener("click", e => { const t = e.target.closest("[data-edit]"); if (t) { e.stopImmediatePropagation(); openSell(t.dataset.sell, t.dataset.edit); } }, true);
async function openSell(cardId, editId){
  if (needLogin()) return;
  const body = sheet(`<p class="loading">Cargando…</p>`);
  let c; try { c = await getCard(cardId); } catch(e) { body.innerHTML = `<div class="empty"><b>No se pudo cargar la carta</b></div>`; return; }
  let l = null;
  if (editId) { const s = await F().getDoc(ref("listings", editId)).catch(() => null); l = s?.exists() ? cleanListing(s.id, s.data()) : null; if (l && l.uid !== user.uid) l = null; }
  const sug = refPrice(c) != null ? Math.ceil(refPrice(c) * 1.05 * 100) / 100 : "";
  const opt = (arr, v) => arr.map(x => `<option${x === v ? " selected" : ""}>${esc(x)}</option>`).join("");
  body.innerHTML = `<div class="cd">
    <div class="art">${art(c, "high")}</div>
    <form id="sellForm" novalidate>
      <p class="crumbs">${esc(c.set?.name || "")}</p>
      <h2>${l ? "Editar anuncio" : "Publicar carta"}</h2>
      <p class="meta">${esc(c.name)} · #${esc(c.n)}</p>
      <fieldset class="seg"><legend>¿Qué quieres hacer?</legend>
        ${Object.entries(MODES).map(([k, t]) => `<label><input type="radio" name="mode" value="${k}"${(l?.mode || "ambos") === k ? " checked" : ""}> ${esc(t)}</label>`).join("")}</fieldset>
      <div class="two">
        <label class="f" id="priceRow">Precio (€) <input id="sPrice" type="number" min="0" max="100000" step="0.01" inputmode="decimal" value="${l?.price ?? sug}">
          <small class="muted">${refPrice(c) != null ? `Cardmarket (tendencia): ${eur(refPrice(c))}. Sugerido +5 %: ${eur(sug)}` : "Sin precio de referencia"}</small></label>
        <label class="f">Cantidad <input id="sQty" type="number" min="1" max="99" step="1" value="${l?.qty || 1}"></label>
        <label class="f">Idioma <select id="sLang">${opt(LANGS, l?.lang || "Español")}</select></label>
        <label class="f">Estado <select id="sCond">${opt(CONDS, l?.cond || "Near Mint")}</select></label>
      </div>
      <label class="f">Nota (opcional) <input id="sNote" maxlength="200" value="${esc(l?.note || "")}" placeholder="Ej: con funda, solo en mano en Linares…"></label>
      <p class="err" id="sErr" hidden></p>
      <div class="acts"><button class="btn red" type="submit" id="sBtn">${l ? "Guardar cambios" : "Publicar"}</button>
        ${l ? `<button class="btn ghost" type="button" id="sDel">Borrar anuncio</button>` : ""}</div>
      <p class="muted small">Se mostrará con tu apodo y tu localidad (${esc(profile.localidad)}). Tu WhatsApp nunca aparece en el anuncio.</p>
    </form></div>`;
  const togglePrice = () => { $("#priceRow").hidden = $("input[name=mode]:checked").value === "cambio"; };
  $$("input[name=mode]").forEach(r => r.addEventListener("input", togglePrice)); togglePrice();
  $("#sDel")?.addEventListener("click", async () => {
    if (!confirmBox("¿Borrar este anuncio?")) return;
    try { await F().deleteDoc(ref("listings", l.id)); LISTINGS = null; closeModal($("#sheet")); toast("Anuncio borrado"); route(); } catch(e) { toast("No se pudo borrar"); }
  });
  $("#sellForm").addEventListener("submit", async e => {
    e.preventDefault();
    const mode = $("input[name=mode]:checked").value;
    const price = mode === "cambio" ? null : num($("#sPrice").value, 0, 100000, NaN);
    const qty = Math.floor(num($("#sQty").value, 1, 99, NaN));
    const err = t => { $("#sErr").hidden = !t; $("#sErr").textContent = t; };
    if (mode !== "cambio" && !Number.isFinite(price)) return err("Pon un precio válido (0 a 100.000 €).");
    if (!Number.isFinite(qty)) return err("La cantidad debe estar entre 1 y 99.");
    $("#sBtn").disabled = true; err("");
    const d = {uid:user.uid, cardId:c.id, name:str(c.name, 80), num:str(String(c.n), 12), setId:str(c.set?.id || "", 40), setName:str(c.set?.name || "", 80),
      img:safeImg(c.img) && c.img.length <= 200 ? c.img : "", rar:str(c.rar, 40), qty, price:price == null ? null : Math.round(price * 100) / 100, mode,
      lang:$("#sLang").value, cond:$("#sCond").value, note:str($("#sNote").value, 200),
      localidad:profile.localidad, nick:profile.nick, avatar:profile.avatar, updatedAt:F().serverTimestamp()};
    try {
      if (l) await F().updateDoc(ref("listings", l.id), d);
      else await F().addDoc(col("listings"), {...d, createdAt:F().serverTimestamp()});
      LISTINGS = null; closeModal($("#sheet")); toast(l ? "Anuncio actualizado" : "¡Carta publicada!");
      if (location.hash.startsWith("#/mis-anuncios")) route(); else location.hash = "#/mis-anuncios";
    } catch(x) { err("No se pudo guardar. " + (x.code === "permission-denied" ? "Revisa los datos o tu perfil." : "Inténtalo otra vez.")); $("#sBtn").disabled = false; }
  });
}
function confirmBox(t){ return window.confirm(t); }

document.addEventListener("click", e => { if (!e.target.closest("[data-lote-go]")) return; if (needLogin()) return; ls.set("lote", true); location.hash = "#/explorar"; });
/* ======================= MIS ANUNCIOS ======================= */
async function viewMine(token){
  if (needLogin()) { view.innerHTML = `<section class="wrap"><div class="empty"><b>Entra para ver tus anuncios</b></div></section>`; return; }
  view.innerHTML = `<section class="wrap"><div class="head"><div><h2>Mis anuncios</h2><p>Toca uno para editarlo, cambiar el precio o borrarlo.</p></div><div class="acts"><button class="btn y" type="button" data-lote-go>Añadir cartas en lote</button><a class="btn red" href="#/explorar">+ Publicar otra carta</a></div></div><div class="grid" id="mine"><p class="loading">Cargando…</p></div></section>`;
  const L = await listingsWhere("uid", user.uid).catch(() => []); if (token !== routeToken) return;
  $("#mine").innerHTML = L.length ? L.map(listingTile).join("") : `<div class="empty"><b>Aún no tienes anuncios</b>Busca tu carta arriba o entra en <a href="#/explorar">Explorar</a> y pulsa «Publicar la mía».</div>`;
}

/* ======================= COLECCIONES / BÚSQUEDA ======================= */
async function listingCounts(){ const L = fb ? await loadListings().catch(() => []) : []; const m = {}; for (const l of L) m[l.cardId] = (m[l.cardId] || 0) + 1; return m; }
async function viewCollections(token){
  view.innerHTML = `<section class="wrap"><div class="head"><div><h2>Explorar colecciones</h2><p>Todas las colecciones con precios de Cardmarket. Entra en una para publicar tus cartas o ver quién las tiene.</p></div></div>
    ${ls.get("lote", false) && user ? `<div class="batchbar"><p><b>Modo lote activado.</b> Elige una colección y toca las cartas que tienes para añadirlas de golpe.</p><button class="btn ghost sm" type="button" id="loteOff">Desactivar</button></div>` : ""}
    <div class="filters"><input id="cq" type="search" placeholder="Buscar colección (151, Evolving Skies, Base…)" aria-label="Buscar colección"></div><div id="series"><p class="loading">Cargando colecciones…</p></div></section>`;
  $("#loteOff")?.addEventListener("click", e => { ls.set("lote", false); e.target.closest(".batchbar").remove(); });
  let series;
  try { series = await Promise.all((await getSeries()).filter(s => s.id !== "tcgp").map(s => getSerie(s.id).catch(() => null))); }
  catch(e) { if (token === routeToken) $("#series").innerHTML = `<div class="empty"><b>No se pudieron cargar</b>Revisa tu conexión.</div>`; return; }
  if (token !== routeToken) return;
  series = series.filter(Boolean).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const L = fb ? await loadListings().catch(() => []) : []; const bySet = {}; for (const l of L) bySet[l.setId] = (bySet[l.setId] || 0) + 1;
  if (token !== routeToken) return;
  const draw = () => {
    const q = $("#cq").value.trim().toLowerCase();
    $("#series").innerHTML = series.map(s => {
      const sets = s.sets.filter(x => !q || x.name.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)).slice().reverse();
      if (!sets.length) return "";
      return `<div class="serie"><h3>${esc(s.name)} <small>${sets.length} colecciones</small></h3><div class="sets">${sets.map(x => `<a class="set" href="#/set/${encodeURIComponent(x.id)}">
        <div class="logo">${x.logo ? `<img src="${esc(x.logo)}.webp" alt="" loading="lazy" data-fallback>` : `<span class="nologo">${esc(x.name)}</span>`}</div>
        <b>${esc(x.name)}</b><span>${x.total ? esc(x.total) + " cartas" : ""}${bySet[x.id] ? ` · <span class="have">${bySet[x.id]} anuncios</span>` : ""}</span></a>`).join("")}</div></div>`;
    }).join("") || `<div class="empty"><b>No hay colecciones con ese nombre</b></div>`;
  };
  $("#cq").addEventListener("input", debounce(draw, 150)); draw();
}
async function viewSet(id, token){
  view.innerHTML = `<section class="wrap"><p class="loading">Cargando colección…</p></section>`;
  let s; try { s = await getSet(id); } catch(e) { if (token === routeToken) view.innerHTML = `<section class="wrap"><div class="empty"><b>No se encontró la colección</b><a href="#/explorar">Volver</a></div></section>`; return; }
  const counts = await listingCounts(); if (token !== routeToken) return;
  const have = s.cards.filter(c => counts[c.id]).length;
  view.innerHTML = `<section class="wrap"><p class="crumbs"><a href="#/explorar">Colecciones</a> › ${esc(s.serie?.name || "")}</p>
    <div class="sethead">${s.logo ? `<img src="${esc(s.logo)}.webp" alt="" data-fallback>` : ""}<div><h2>${esc(s.name)}</h2><p class="muted">${s.cards.length} cartas${s.date ? " · " + new Date(s.date + "T12:00").toLocaleDateString("es-ES", {year:"numeric", month:"long"}) : ""}${have ? ` · <b class="have">${have} en el mercado</b>` : ""}</p></div>
      <button class="btn y batch-btn" type="button" id="batchBtn">Añadir cartas en lote</button></div>
    <div class="batchbar" id="batchBar" hidden><p><b>Modo lote activado.</b> Toca una carta para añadir una copia a tus anuncios; tócala otra vez para añadir más. Con <b>−</b> quitas una. Se guardan al momento con el precio de mercado (Cardmarket) y luego puedes editarlas en <a href="#/mis-anuncios">Mis anuncios</a>.</p><span id="batchStatus" class="muted small"></span><button class="btn red sm" type="button" id="batchOff">Terminar</button></div>
    <div class="filters"><input id="sq" type="search" placeholder="Filtrar por nombre o número" aria-label="Filtrar cartas"><label class="chk"><input type="checkbox" id="sav"> Solo con anuncios</label></div>
    <div class="grid" id="sgrid"></div><div class="empty" id="sempty" hidden><b>Ninguna carta coincide</b></div></section>`;
  let batch = false, mine = {};          // cardId -> mi anuncio
  const pending = {}, timers = {}, saving = new Set();
  const myQty = cid => Math.max(0, (mine[cid]?.qty || 0) + (pending[cid] || 0));
  const batchTile = c => `<article class="tile btile${myQty(c.id) ? " got" : ""}" data-bt="${esc(c.id)}">
    <button class="art" type="button" data-lote="${esc(c.id)}" aria-label="Añadir una ${esc(c.name)}">${art(c, "low")}<span class="bcount">${myQty(c.id) || ""}</span></button>
    <div class="t-name" title="${esc(c.name)}">${esc(c.name)}</div>
    <div class="t-sub">#${esc(c.n)}</div>
    <div class="t-row"><span class="price load" data-price="${esc(c.id)}"></span>
      <span class="qty"><button type="button" data-lmin="${esc(c.id)}" aria-label="Quitar una"${myQty(c.id) ? "" : " disabled"}>−</button><button type="button" data-lote="${esc(c.id)}" aria-label="Añadir una">+</button></span></div>
  </article>`;
  const refreshTile = cid => {
    const t = $(`#sgrid [data-bt="${CSS.escape(cid)}"]`); if (!t) return;
    const n = myQty(cid); t.classList.toggle("got", n > 0);
    t.querySelector(".bcount").textContent = n || ""; t.querySelector("[data-lmin]").disabled = !n;
  };
  const status = () => {
    const busy = Object.values(pending).some(v => v) || saving.size;
    const total = [...new Set([...Object.keys(mine), ...Object.keys(pending)])].reduce((a, k) => a + myQty(k), 0);
    $("#batchStatus").textContent = busy ? "Guardando…" : `Tienes ${total} carta${total === 1 ? "" : "s"} de esta colección en venta · todo guardado`;
  };
  async function flush(cid){
    if (saving.has(cid)) { timers[cid] = setTimeout(() => flush(cid), 400); return; }
    const delta = pending[cid] || 0; if (!delta) return;
    saving.add(cid); pending[cid] = 0; status();
    try {
      const l = mine[cid], qty = Math.min(99, (l?.qty || 0) + delta);
      if (l && qty <= 0) { await F().deleteDoc(ref("listings", l.id)); delete mine[cid]; }
      else if (l) { await F().updateDoc(ref("listings", l.id), {...pickListing(l), qty, localidad:profile.localidad, nick:profile.nick, avatar:profile.avatar, updatedAt:F().serverTimestamp()}); l.qty = qty; }
      else if (qty > 0) {
        const c = await getCard(cid), p = refPrice(c);
        const d = {uid:user.uid, cardId:c.id, name:str(c.name, 80), num:str(String(c.n), 12), setId:str(c.set?.id || s.id, 40), setName:str(c.set?.name || s.name, 80),
          img:safeImg(c.img) && c.img.length <= 200 ? c.img : "", rar:str(c.rar, 40), qty, price:p == null ? null : Math.round(p * 100) / 100, mode:"ambos",
          lang:"Español", cond:"Near Mint", note:"", localidad:profile.localidad, nick:profile.nick, avatar:profile.avatar, updatedAt:F().serverTimestamp(), createdAt:F().serverTimestamp()};
        const r = await F().addDoc(col("listings"), d);
        mine[cid] = cleanListing(r.id, d) || {...d, id:r.id};
      }
      LISTINGS = null;
    } catch(e) { pending[cid] = (pending[cid] || 0) + delta; toast("No se pudo guardar. Reintentando…"); timers[cid] = setTimeout(() => flush(cid), 2500); }
    saving.delete(cid); refreshTile(cid); status();
  }
  const bump = (cid, d) => {
    if (d < 0 && !myQty(cid)) return;
    if (d > 0 && myQty(cid) >= 99) return toast("Máximo 99 copias");
    pending[cid] = (pending[cid] || 0) + d; refreshTile(cid); status();
    clearTimeout(timers[cid]); timers[cid] = setTimeout(() => flush(cid), 700);
  };
  const draw = () => {
    const q = $("#sq").value.trim().toLowerCase(), av = $("#sav").checked;
    const l = s.cards.filter(c => (!av || counts[c.id] || (batch && myQty(c.id))) && (!q || c.name.toLowerCase().includes(q) || String(c.n).toLowerCase() === q));
    $("#sgrid").innerHTML = l.map(c => batch ? batchTile(c) : cardTile({...c, setName:s.name}, counts[c.id])).join(""); $("#sempty").hidden = l.length > 0; watchPrices($("#sgrid"));
  };
  const setBatch = async on => {
    if (on && needLogin()) return;
    if (on) {
      $("#batchBtn").disabled = true;
      const L = await listingsWhere("uid", user.uid).catch(() => []);
      mine = {}; for (const l of L) if (l.setId === s.id || s.cards.some(c => c.id === l.cardId)) mine[l.cardId] ||= l;
      $("#batchBtn").disabled = false;
    } else { for (const k of Object.keys(timers)) { clearTimeout(timers[k]); flush(k); } }
    batch = on; ls.set("lote", on);
    $("#batchBar").hidden = !on; $("#batchBtn").hidden = on; $("#sgrid").classList.toggle("batch", on);
    if (on) status(); draw();
  };
  $("#sgrid").addEventListener("click", e => {
    if (!batch) return;
    const a = e.target.closest("[data-lote]"), m = e.target.closest("[data-lmin]");
    if (a) bump(a.dataset.lote, 1); else if (m) bump(m.dataset.lmin, -1);
  });
  $("#batchBtn").addEventListener("click", () => setBatch(true));
  $("#batchOff").addEventListener("click", () => { setBatch(false); toast("Lote guardado. Puedes editar precios en Mis anuncios."); });
  $("#sq").addEventListener("input", debounce(draw, 120)); $("#sav").addEventListener("input", draw);
  if (ls.get("lote", false) && user && profile) setBatch(true); else draw();
}
async function viewSearch(q, token){
  $("#searchQ").value = q;
  view.innerHTML = `<section class="wrap"><div class="head"><div><h2>Resultados: ${esc(q)}</h2><p>Anuncios del mercado y cartas de todas las colecciones.</p></div></div>
    <div id="rlist"></div><h3 class="sec">Todas las cartas</h3><div class="grid" id="rgrid"></div><p class="loading" id="rload">Buscando…</p><div class="more"><button class="btn ghost" id="rmore" hidden type="button">Ver más</button></div></section>`;
  if (q.trim().length < 2) { $("#rload").textContent = "Escribe al menos 2 letras."; return; }
  const L = fb ? await loadListings().catch(() => []) : []; if (token !== routeToken) return;
  const ql = q.toLowerCase(), hits = L.filter(l => `${l.name} ${l.setName}`.toLowerCase().includes(ql));
  $("#rlist").innerHTML = hits.length ? `<h3 class="sec">En el mercado (${hits.length})</h3><div class="grid">${hits.map(listingTile).join("")}</div>` : "";
  const counts = {}; for (const l of L) counts[l.cardId] = (counts[l.cardId] || 0) + 1;
  let page = 1;
  const load = async () => {
    $("#rload").hidden = false; $("#rmore").hidden = true;
    let r; try { r = await searchCards(q.trim(), page); } catch(e) { r = null; }
    if (token !== routeToken) return;
    $("#rload").hidden = true;
    if (!r) { $("#rload").hidden = false; $("#rload").textContent = "No se pudo buscar. Prueba otra vez."; return; }
    if (!r.length && page === 1) { $("#rload").hidden = false; $("#rload").textContent = "No hay cartas con ese nombre. Prueba en inglés (ej. «Charizard», «Umbreon»)."; return; }
    $("#rgrid").insertAdjacentHTML("beforeend", r.map(c => cardTile(c, counts[c.id])).join("")); watchPrices($("#rgrid"));
    $("#rmore").hidden = r.length < 60; page++;
  };
  $("#rmore").addEventListener("click", load); load();
}
$("#searchForm").addEventListener("submit", e => { e.preventDefault(); const q = $("#searchQ").value.trim(); if (q) location.hash = "#/buscar/" + encodeURIComponent(q); });

/* ======================= SOLICITUD (carrito por vendedor) ======================= */
let cart = loadCart();
function loadCart(){
  const c = ls.get("cart2", {}); const out = {};
  for (const [uid, g] of Object.entries(c || {})) {
    if (!ID_RE.test(uid) || !g || typeof g !== "object") continue;
    const items = {}; for (const [lid, q] of Object.entries(g.items || {})) if (ID_RE.test(lid)) items[lid] = Math.floor(num(q, 1, 99, 1));
    const offer = {}; for (const [cid, q] of Object.entries(g.offer || {})) if (ID_RE.test(cid)) offer[cid] = Math.floor(num(q, 1, 99, 1));
    if (Object.keys(items).length) out[uid] = {items, offer};
  }
  return out;
}
const saveCart = () => { ls.set("cart2", cart); updateCartN(); };
function cartReset(){ cart = {}; saveCart(); }
function updateCartN(){ const n = Object.values(cart).reduce((s, g) => s + Object.values(g.items).reduce((a, b) => a + b, 0), 0); $("#cartN").textContent = n; const t = $("#tbCartN"); t.textContent = n; t.hidden = !n; }
async function cartAdd(lid){
  if (needLogin()) return;
  const l = LISTINGS?.find(x => x.id === lid) || await F().getDoc(ref("listings", lid)).then(s => s.exists() ? cleanListing(s.id, s.data()) : null).catch(() => null);
  if (!l) return toast("Este anuncio ya no existe");
  if (l.uid === user.uid) return toast("Es tu propio anuncio");
  const g = cart[l.uid] ||= {items:{}, offer:{}};
  if ((g.items[lid] || 0) >= l.qty) return toast("No hay más unidades");
  g.items[lid] = (g.items[lid] || 0) + 1; saveCart();
  toast(`${l.name} añadida a tu solicitud para ${l.nick}`);
}
$("#cartBtn").addEventListener("click", () => openCart());
async function openCart(){
  if (needLogin()) return;
  const body = sheet(`<h2>Mis solicitudes</h2><p class="loading">Cargando…</p>`);
  const L = await loadListings(true).catch(() => LISTINGS || []);
  // quita anuncios que ya no existen
  for (const [uid, g] of Object.entries(cart)) { for (const lid of Object.keys(g.items)) { const l = L.find(x => x.id === lid); if (!l) delete g.items[lid]; else g.items[lid] = Math.min(g.items[lid], l.qty); } if (!Object.keys(g.items).length) delete cart[uid]; }
  saveCart();
  const groups = Object.entries(cart);
  if (!groups.length) { body.innerHTML = `<h2>Mis solicitudes</h2><div class="empty"><b>No has elegido ninguna carta</b>Pulsa «Añadir a mi solicitud» en un anuncio del mercado.</div>`; return; }
  const contact = await F().getDoc(ref("contacts", user.uid)).then(s => s.exists() ? str(s.data().whatsapp, 15) : "").catch(() => "");
  body.innerHTML = `<h2>Mis solicitudes</h2><p class="muted">Se envía una solicitud a cada vendedor. Cuando la acepte, podréis hablar por WhatsApp para quedar.</p>` +
    groups.map(([uid, g]) => {
      const ls0 = Object.entries(g.items).map(([lid, q]) => ({l:L.find(x => x.id === lid), q})).filter(x => x.l);
      const nick = ls0[0].l.nick, tot = ls0.reduce((s, {l, q}) => s + (l.price || 0) * q, 0);
      return `<form class="group" data-group="${esc(uid)}" novalidate>
        <h3>${avatar(ls0[0].l.avatar)} Para ${esc(nick)}</h3>
        <ul class="lines">${ls0.map(({l, q}) => `<li>${l.img ? `<img src="${esc(imgSrc(l.img, "low"))}" alt="">` : `<div class="mini"></div>`}<div><div class="nm">${esc(l.name)}</div><div class="sub">${esc(l.setName)} · ${l.mode === "cambio" ? "solo cambio" : eur(l.price)}</div></div>
          <div class="qty"><button type="button" data-cq="${esc(uid)}|${esc(l.id)}|-1" aria-label="Uno menos">−</button><span>${q}</span><button type="button" data-cq="${esc(uid)}|${esc(l.id)}|1" aria-label="Uno más"${q >= l.qty ? " disabled" : ""}>+</button></div></li>`).join("")}</ul>
        <p class="sum">Total a precio de anuncio <b>${eur(tot)}</b></p>
        <fieldset class="seg"><legend>¿Qué propones?</legend>
          <label><input type="radio" name="kind-${esc(uid)}" value="compra" checked> Comprar</label><label><input type="radio" name="kind-${esc(uid)}" value="cambio"> Intercambiar</label><label><input type="radio" name="kind-${esc(uid)}" value="mixto"> Cartas + dinero</label></fieldset>
        <div class="offerbox" hidden>
          <ul class="lines offers-l">${Object.entries(g.offer).map(([cid, q]) => `<li data-oc="${esc(cid)}"><div class="mini"></div><div><div class="nm">${esc(CARDS[cid]?.name || cid)}</div><div class="sub">${esc(CARDS[cid]?.set?.name || "")}</div></div><div class="qty"><button type="button" data-oq="${esc(uid)}|${esc(cid)}|-1" aria-label="Quitar">−</button><span>${q}</span><button type="button" data-oq="${esc(uid)}|${esc(cid)}|1" aria-label="Añadir">+</button></div></li>`).join("")}</ul>
          <input type="search" class="pickq" placeholder="Busca las cartas que ofreces (cualquier colección)" aria-label="Buscar carta que ofreces">
          <div class="pick-grid"></div>
          <label class="f">Otras cosas que ofreces <input class="otext" maxlength="300" placeholder="Sobres, cartas gradeadas…"></label>
          <label class="f money">Dinero que añades (€) <input class="omoney" type="number" min="0" max="100000" step="0.5"></label>
        </div>
        <label class="f">Mensaje para ${esc(nick)} <input class="omsg" maxlength="500" placeholder="Ej: puedo quedar en el centro por las tardes"></label>
        <label class="f">Tu WhatsApp (solo lo verá ${esc(nick)}, opcional) <input class="owa" inputmode="tel" maxlength="15" value="${esc(contact)}" placeholder="34600111222"></label>
        <p class="err" hidden></p>
        <div class="acts"><button class="btn red" type="submit">Enviar solicitud a ${esc(nick)}</button><button class="btn ghost" type="button" data-cdel="${esc(uid)}">Quitar</button></div>
      </form>`;
    }).join("");
  // hidratar nombres de cartas ofrecidas
  body.querySelectorAll("[data-oc]").forEach(li => getCard(li.dataset.oc).then(c => { li.querySelector(".nm").textContent = c.name; li.querySelector(".sub").textContent = `${c.set?.name || ""} · #${c.n}`; if (c.img) li.querySelector(".mini").outerHTML = `<img src="${esc(imgSrc(c.img, "low"))}" alt="">`; }).catch(() => {}));
  body.querySelectorAll(".group").forEach(form => {
    const uid = form.dataset.group;
    const sync = () => { const k = form.querySelector(`input[name="kind-${CSS.escape(uid)}"]:checked`).value; form.querySelector(".offerbox").hidden = k === "compra"; form.querySelector(".money").hidden = k !== "mixto"; };
    form.querySelectorAll("input[type=radio]").forEach(r => r.addEventListener("input", sync)); sync();
    if (Object.keys(cart[uid].offer).length) { form.querySelector(`input[value=cambio]`).checked = true; sync(); }
    const pq = form.querySelector(".pickq"), pg = form.querySelector(".pick-grid");
    pq.addEventListener("input", debounce(async () => {
      const q = pq.value.trim(); if (q.length < 3) { pg.innerHTML = ""; return; }
      pg.innerHTML = `<p class="muted small">Buscando…</p>`;
      const r = await searchCards(q, 1).catch(() => []); if (pq.value.trim() !== q) return;
      pg.innerHTML = r.map(c => `<button type="button" data-oadd="${esc(uid)}|${esc(c.id)}"><div class="art">${art(c, "low")}</div>${esc(c.name)}<br><span class="muted">#${esc(c.n)}</span></button>`).join("") || `<p class="muted small">Sin resultados (prueba en inglés).</p>`;
    }, 300));
    form.addEventListener("submit", e => { e.preventDefault(); sendRequest(form, uid, L); });
  });
}
document.addEventListener("click", e => {
  const t = e.target.closest("[data-cq],[data-oq],[data-oadd],[data-cdel]"); if (!t) return;
  if (t.dataset.cq) { const [uid, lid, d] = t.dataset.cq.split("|"); const g = cart[uid]; if (!g) return; const l = LISTINGS?.find(x => x.id === lid); g.items[lid] = Math.min((g.items[lid] || 0) + Number(d), l?.qty || 99); if (g.items[lid] <= 0) delete g.items[lid]; if (!Object.keys(g.items).length) delete cart[uid]; saveCart(); openCart(); }
  if (t.dataset.oq) { const [uid, cid, d] = t.dataset.oq.split("|"); const g = cart[uid]; if (!g) return; g.offer[cid] = (g.offer[cid] || 0) + Number(d); if (g.offer[cid] <= 0) delete g.offer[cid]; saveCart(); openCart(); }
  if (t.dataset.oadd) { const [uid, cid] = t.dataset.oadd.split("|"); const g = cart[uid]; if (!g) return; if (Object.keys(g.offer).length >= 20) return toast("Máximo 20 cartas"); g.offer[cid] = (g.offer[cid] || 0) + 1; saveCart(); toast("Añadida a tu oferta"); getCard(cid).finally(openCart); }
  if (t.dataset.cdel) { delete cart[t.dataset.cdel]; saveCart(); openCart(); }
});
async function sendRequest(form, uid, L){
  const err = t => { const e = form.querySelector(".err"); e.hidden = !t; e.textContent = t; };
  const kind = form.querySelector(`input[name="kind-${CSS.escape(uid)}"]:checked`).value, g = cart[uid];
  const items = Object.entries(g.items).map(([lid, q]) => { const l = L.find(x => x.id === lid); return l && {listingId:l.id, cardId:l.cardId, name:l.name, num:l.num, setName:l.setName, img:l.img, qty:q, price:l.price}; }).filter(Boolean).slice(0, 20);
  const offer = kind === "compra" ? [] : (await Promise.all(Object.entries(g.offer).slice(0, 20).map(([cid, q]) => getCard(cid).then(c => ({cardId:c.id, name:str(c.name, 80), num:str(String(c.n), 12), setName:str(c.set?.name || "", 80), img:c.img || "", qty:q})).catch(() => null)))).filter(Boolean);
  const offerText = kind === "compra" ? "" : str(form.querySelector(".otext").value, 300);
  const money = kind === "mixto" ? num(form.querySelector(".omoney").value || 0, 0, 100000, 0) : 0;
  let wa = form.querySelector(".owa").value.replace(/\D/g, "").replace(/^00/, ""); if (/^[67]\d{8}$/.test(wa)) wa = "34" + wa; wa = wa.slice(0, 15);
  if (!items.length) return err("Elige al menos una carta.");
  if (kind !== "compra" && !offer.length && !offerText) return err("Indica qué ofreces a cambio.");
  const seller = await getUser(uid).catch(() => null); if (!seller) return err("Este vendedor ya no existe.");
  const btn = form.querySelector("button[type=submit]"); btn.disabled = true; err("");
  try {
    await F().addDoc(col("requests"), {from:user.uid, to:uid, fromNick:profile.nick, toNick:seller.nick, fromAvatar:profile.avatar, toAvatar:seller.avatar,
      items, offer, offerText, money, kind, message:str(form.querySelector(".omsg").value, 500), fromContact:wa, toContact:"", status:"pendiente",
      createdAt:F().serverTimestamp(), updatedAt:F().serverTimestamp()});
    if (wa) F().setDoc(ref("contacts", user.uid), {whatsapp:wa}).catch(() => {});
    delete cart[uid]; saveCart(); toast(`Solicitud enviada a ${seller.nick}`);
    closeModal($("#sheet")); location.hash = "#/solicitudes";
  } catch(e) { err("No se pudo enviar. Inténtalo otra vez."); btn.disabled = false; }
}

/* ======================= SOLICITUDES (bandeja) ======================= */
const ST = {pendiente:"Pendiente", aceptada:"Aceptada", rechazada:"Rechazada", cancelada:"Cancelada", completada:"Completada"};
async function viewRequests(token){
  if (needLogin()) { view.innerHTML = `<section class="wrap"><div class="empty"><b>Entra para ver tus solicitudes</b></div></section>`; return; }
  view.innerHTML = `<section class="wrap"><div class="head"><div><h2>Solicitudes</h2><p>Lo que te piden y lo que has pedido. Al completar un trato podréis dejaros una reseña.</p></div></div>
    <div class="tabs" role="tablist"><button type="button" class="on" data-tab="in">Recibidas</button><button type="button" data-tab="out">Enviadas</button></div><div id="reqs"><p class="loading">Cargando…</p></div></section>`;
  const q = f => F().getDocs(F().query(col("requests"), F().where(f, "==", user.uid), F().limit(100))).then(s => s.docs.map(d => ({id:d.id, ...d.data()})));
  let IN, OUT; try { [IN, OUT] = await Promise.all([q("to"), q("from")]); } catch(e) { if (token === routeToken) $("#reqs").innerHTML = `<div class="empty"><b>No se pudieron cargar</b></div>`; return; }
  if (token !== routeToken) return;
  const myReviews = new Set((await F().getDocs(F().query(col("reviews"), F().where("author", "==", user.uid))).then(s => s.docs.map(d => d.id)).catch(() => [])));
  const sort = a => a.sort((x, y) => (y.updatedAt?.seconds || 0) - (x.updatedAt?.seconds || 0));
  let tab = "in";
  const draw = () => {
    const list = sort(tab === "in" ? IN : OUT);
    $("#reqs").innerHTML = list.length ? list.map(r => reqCard(r, tab, myReviews)).join("") : `<div class="empty"><b>${tab === "in" ? "Nadie te ha enviado solicitudes todavía" : "No has enviado solicitudes"}</b></div>`;
  };
  $$("[data-tab]").forEach(b => b.addEventListener("click", () => { tab = b.dataset.tab; $$("[data-tab]").forEach(x => x.classList.toggle("on", x === b)); draw(); }));
  $("#reqs").addEventListener("click", async e => {
    const t = e.target.closest("[data-act]"); if (!t) return;
    const [act, id] = t.dataset.act.split("|"); const r = [...IN, ...OUT].find(x => x.id === id); if (!r) return;
    if (act === "review") return openReview(r);
    let patch = {updatedAt:F().serverTimestamp()};
    if (act === "accept") {
      let wa = ($("#wa-" + CSS.escape(id))?.value || "").replace(/\D/g, "").replace(/^00/, ""); if (/^[67]\d{8}$/.test(wa)) wa = "34" + wa;
      patch = {...patch, status:"aceptada", toContact:wa.slice(0, 15)};
      if (wa) F().setDoc(ref("contacts", user.uid), {whatsapp:wa.slice(0, 15)}).catch(() => {});
    } else patch.status = {reject:"rechazada", cancel:"cancelada", done:"completada"}[act];
    if (!patch.status) return;
    t.disabled = true;
    try { await F().updateDoc(ref("requests", id), patch); Object.assign(r, patch, {updatedAt:{seconds:Date.now() / 1000}}); draw(); checkPending(); toast("Solicitud " + ST[patch.status].toLowerCase()); }
    catch(x) { toast("No se pudo actualizar"); t.disabled = false; }
  });
  draw();
  const myWa = await F().getDoc(ref("contacts", user.uid)).then(s => s.exists() ? str(s.data().whatsapp, 15) : "").catch(() => "");
  $$("[id^=wa-]").forEach(i => { if (!i.value) i.value = myWa; });
}
function reqCard(r, tab, myReviews){
  const other = tab === "in" ? {uid:r.from, nick:r.fromNick, av:r.fromAvatar} : {uid:r.to, nick:r.toNick, av:r.toAvatar};
  const otherWa = tab === "in" ? r.fromContact : r.toContact;
  const items = (r.items || []).slice(0, 20), offer = (r.offer || []).slice(0, 20);
  const tot = items.reduce((s, i) => s + (num(i.price, 0, 100000, 0) * num(i.qty, 1, 99, 1)), 0);
  const thumbs = arr => arr.map(i => `<li>${safeImg(i.img) ? `<img src="${esc(imgSrc(i.img, "low"))}" alt="">` : `<div class="mini"></div>`}<div><div class="nm">${esc(str(i.name, 80))}</div><div class="sub">${esc(str(i.setName, 80))} · x${num(i.qty, 1, 99, 1)}${i.price != null ? " · " + eur(num(i.price, 0, 100000, 0)) : ""}</div></div></li>`).join("");
  const id = esc(r.id), st = ST[r.status] ? r.status : "pendiente";
  const waLink = otherWa && /^\d{6,15}$/.test(otherWa) ? `<a class="btn wa" href="https://wa.me/${otherWa}?text=${encodeURIComponent(`Hola ${other.nick}, te escribo por la solicitud de cartas en ${SITE.nombre}.`)}" target="_blank" rel="noopener noreferrer">Abrir WhatsApp con ${esc(other.nick)}</a>` : "";
  let acts = "";
  if (tab === "in" && st === "pendiente") acts = `<label class="f">Tu WhatsApp para que ${esc(other.nick)} te escriba (opcional) <input id="wa-${id}" inputmode="tel" maxlength="15" placeholder="34600111222"></label>
     <div class="acts"><button class="btn red" type="button" data-act="accept|${id}">Aceptar</button><button class="btn ghost" type="button" data-act="reject|${id}">Rechazar</button></div>`;
  if (tab === "out" && st === "pendiente") acts = `<div class="acts"><button class="btn ghost" type="button" data-act="cancel|${id}">Cancelar solicitud</button></div>`;
  if (st === "aceptada") acts = `<div class="acts">${waLink || `<span class="muted small">${tab === "in" ? `${esc(other.nick)} no dejó WhatsApp: espera su mensaje o deja un comentario.` : `${esc(other.nick)} no compartió su WhatsApp.`}</span>`}
     <button class="btn y" type="button" data-act="done|${id}">Trato hecho</button><button class="btn ghost" type="button" data-act="cancel|${id}">No se hizo</button></div>`;
  if (st === "completada") acts = myReviews.has(r.id + "_" + user.uid) ? `<p class="muted small">Ya dejaste tu reseña. ¡Gracias!</p>` : `<div class="acts"><button class="btn y" type="button" data-act="review|${id}">Valorar a ${esc(other.nick)}</button></div>`;
  return `<article class="req st-${st}">
    <header><a class="seller" href="#/vendedor/${esc(other.uid)}">${avatar(other.av)}<span>${tab === "in" ? "De" : "Para"} ${esc(other.nick)}</span></a><span class="badge st">${ST[st]}</span><span class="muted small">${esc(ago(r.updatedAt || r.createdAt))}</span></header>
    <p class="kind">${{compra:"Compra", cambio:"Intercambio", mixto:"Cartas + dinero"}[r.kind] || ""}${tot ? " · total anuncios " + eur(tot) : ""}</p>
    <div class="cols"><div><h4>${tab === "in" ? "Te pide" : "Pides"}</h4><ul class="lines">${thumbs(items)}</ul></div>
    ${offer.length || r.offerText || r.money ? `<div><h4>${tab === "in" ? "Te ofrece" : "Ofreces"}</h4><ul class="lines">${thumbs(offer)}</ul>${r.offerText ? `<p>+ ${esc(str(r.offerText, 300))}</p>` : ""}${r.money ? `<p>+ ${eur(num(r.money, 0, 100000, 0))} en dinero</p>` : ""}</div>` : ""}</div>
    ${r.message ? `<p class="note">“${esc(str(r.message, 500))}”</p>` : ""}
    ${acts}</article>`;
}
function openReview(r){
  const targetUid = r.from === user.uid ? r.to : r.from, nick = r.from === user.uid ? r.toNick : r.fromNick;
  const body = sheet(`<h2>Valorar a ${esc(nick)}</h2><form id="revForm" novalidate>
    <fieldset class="rate"><legend>Puntuación</legend>${[5, 4, 3, 2, 1].map(n => `<input type="radio" name="stars" id="st${n}" value="${n}"${n === 5 ? " checked" : ""}><label for="st${n}" title="${n} estrellas">★</label>`).join("")}</fieldset>
    <label class="f">Comentario (opcional) <textarea id="revText" rows="3" maxlength="500" placeholder="¿Cómo fue el trato? Puntualidad, estado de las cartas…"></textarea></label>
    <p class="err" id="revErr" hidden></p><button class="btn red" type="submit" id="revBtn">Publicar reseña</button>
    <p class="muted small">La reseña es pública, aparece con tu apodo y no se puede editar.</p></form>`);
  $("#revForm").addEventListener("submit", async e => {
    e.preventDefault(); $("#revBtn").disabled = true;
    const starsN = Math.floor(num($("input[name=stars]:checked").value, 1, 5, 5)), rid = r.id + "_" + user.uid;
    try {
      const target = await getUser(targetUid, true); if (!target) throw new Error("no");
      const b = F().writeBatch(fb.db);
      b.set(ref("reviews", rid), {author:user.uid, target:targetUid, requestId:r.id, stars:starsN, text:str($("#revText").value, 500), authorNick:profile.nick, authorAvatar:profile.avatar, createdAt:F().serverTimestamp()});
      b.update(ref("users", targetUid), {ratingSum:(target.ratingSum || 0) + starsN, ratingCount:(target.ratingCount || 0) + 1, lastReview:rid});
      await b.commit(); users.delete(targetUid);
      closeModal($("#sheet")); toast("¡Gracias por tu reseña!"); route();
    } catch(x) { $("#revErr").hidden = false; $("#revErr").textContent = "No se pudo publicar (¿ya la habías dejado?). Recarga e inténtalo otra vez."; $("#revBtn").disabled = false; }
  });
}

/* ======================= PERFIL (crear / editar / borrar) ======================= */
let POKE = null;
async function pokeNames(){
  if (POKE) return POKE;
  POKE = ls.get("poke-names", null);
  if (!POKE) { try { const d = await fetch("https://pokeapi.co/api/v2/pokemon-species?limit=1025").then(r => r.json()); POKE = d.results.map((x, i) => [i + 1, str(x.name, 30)]); ls.set("poke-names", POKE); } catch(e) { POKE = Array.from({length:1025}, (_, i) => [i + 1, "#" + (i + 1)]); } }
  return POKE;
}
async function viewProfileEdit(){
  if (!fb) { view.innerHTML = `<section class="wrap"><div class="empty"><b>Muy pronto</b></div></section>`; return; }
  if (!user) { view.innerHTML = `<section class="wrap narrow"><div class="panel center"><h2>Entra para crear tu perfil</h2><p class="muted">Usamos tu cuenta de Google solo para identificarte. Nunca mostramos tu nombre ni tu email.</p><button class="btn red" type="button" data-login>${googleIcon()} Entrar con Google</button></div></section>`; return; }
  const p = profile || {nick:"", avatar:25, localidad:"", bio:""};
  const wa = await F().getDoc(ref("contacts", user.uid)).then(s => s.exists() ? str(s.data().whatsapp, 15) : "").catch(() => "");
  view.innerHTML = `<section class="wrap narrow"><form class="panel" id="pForm" novalidate>
    <h2>${profile ? "Tu perfil" : "Crea tu perfil"}</h2>
    <p class="muted">${profile ? "Así te ven los demás en el mercado." : "Solo falta esto para publicar cartas y enviar solicitudes."}</p>
    <div class="avpick"><img class="av xl" id="avPrev" src="${avatarUrl(p.avatar)}" alt="Tu avatar">
      <div><label class="f">Tu Pokémon de perfil <input id="avQ" type="search" placeholder="Busca: pikachu, eevee, 150…" autocomplete="off"></label><div class="avgrid" id="avGrid"></div></div></div>
    <label class="f">Apodo (3–20 letras, números, - o _) <input id="pNick" maxlength="20" value="${esc(p.nick)}" autocomplete="nickname" required></label>
    <label class="f">Localidad <select id="pLoc" required><option value="">Elige tu localidad</option>${JAEN.map(x => `<option${x === p.localidad ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></label>
    <label class="f">Sobre ti (opcional) <textarea id="pBio" rows="2" maxlength="280" placeholder="Colecciono Eevee, busco cartas de 151…">${esc(p.bio || "")}</textarea></label>
    <label class="f">WhatsApp (privado, opcional) <input id="pWa" inputmode="tel" maxlength="15" value="${esc(wa)}" placeholder="34600111222">
      <small class="muted">Nunca se publica. Solo se rellena en tus solicitudes para que tú decidas compartirlo con cada persona.</small></label>
    ${profile ? "" : `<label class="chk terms"><input type="checkbox" id="pTerms"> Tengo 14 años o más y acepto las <a href="#/normas" target="_blank">normas</a> y la <a href="#/privacidad" target="_blank">política de privacidad</a>.</label>`}
    <p class="err" id="pErr" hidden></p>
    <div class="acts"><button class="btn red" type="submit" id="pBtn">${profile ? "Guardar" : "Crear perfil"}</button></div>
    ${profile ? `<details class="danger"><summary>Privacidad y cuenta</summary>
      <p>Puedes descargar una copia de tus datos o borrar tu cuenta. Al borrarla se eliminan tu perfil, tus anuncios y tu WhatsApp guardado. Las solicitudes y reseñas que intercambiaste con otras personas se conservan para ellas con tu apodo.</p>
      <div class="acts"><button class="btn ghost sm" type="button" id="pExport">Descargar mis datos</button><button class="btn ghost sm danger-b" type="button" id="pDelete">Borrar mi cuenta</button></div></details>` : ""}
  </form></section>`;
  let chosen = num(p.avatar, 1, 1025, 25);
  const names = await pokeNames();
  const drawAv = () => {
    const q = $("#avQ").value.trim().toLowerCase();
    const l = (q ? names.filter(([n, nm]) => nm.includes(q) || String(n) === q) : names.filter(([n]) => [1, 4, 7, 25, 133, 150, 151, 197, 196, 249, 384, 448, 658, 700, 778, 887, 1000, 906, 909, 912].includes(n))).slice(0, 30);
    $("#avGrid").innerHTML = l.map(([n, nm]) => `<button type="button" data-av="${n}" class="${n === chosen ? "on" : ""}" title="${esc(nm)}"><img src="${avatarUrl(n)}" alt="${esc(nm)}" loading="lazy"></button>`).join("") || `<p class="muted small">Ninguno coincide.</p>`;
  };
  $("#avQ").addEventListener("input", debounce(drawAv, 150)); drawAv();
  $("#avGrid").addEventListener("click", e => { const b = e.target.closest("[data-av]"); if (!b) return; chosen = Number(b.dataset.av); $("#avPrev").src = avatarUrl(chosen); $$("#avGrid [data-av]").forEach(x => x.classList.toggle("on", x === b)); });
  $("#pForm").addEventListener("submit", async e => {
    e.preventDefault();
    const err = t => { $("#pErr").hidden = !t; $("#pErr").textContent = t; };
    const nick = $("#pNick").value.trim(), loc = $("#pLoc").value, bio = str($("#pBio").value, 280);
    let wa = $("#pWa").value.replace(/\D/g, "").replace(/^00/, ""); if (/^[67]\d{8}$/.test(wa)) wa = "34" + wa; wa = wa.slice(0, 15);
    if (!NICK_RE.test(nick)) return err("El apodo debe tener de 3 a 20 caracteres: letras, números, - o _ (sin espacios).");
    if (!JAEN.includes(loc)) return err("Elige tu localidad.");
    if (!profile && !$("#pTerms").checked) return err("Debes confirmar la edad y aceptar las normas.");
    $("#pBtn").disabled = true; err("");
    const lower = nick.toLowerCase();
    try {
      const b = F().writeBatch(fb.db);
      const nickChanged = !profile || profile.nickLower !== lower;
      if (nickChanged) {
        const taken = await F().getDoc(ref("nicks", lower));
        if (taken.exists() && taken.data().uid !== user.uid) { $("#pBtn").disabled = false; return err("Ese apodo ya está cogido. Prueba otro."); }
        if (!taken.exists()) b.set(ref("nicks", lower), {uid:user.uid});
        if (profile) b.delete(ref("nicks", profile.nickLower));
      }
      const base = {nick, nickLower:lower, avatar:chosen, localidad:loc, bio, updatedAt:F().serverTimestamp()};
      if (profile) b.update(ref("users", user.uid), base);
      else b.set(ref("users", user.uid), {...base, createdAt:F().serverTimestamp(), ratingSum:0, ratingCount:0});
      await b.commit();
      if (wa) await F().setDoc(ref("contacts", user.uid), {whatsapp:wa}); else await F().deleteDoc(ref("contacts", user.uid)).catch(() => {});
      const first = !profile;
      profile = await getUser(user.uid, true);
      // actualiza el apodo/avatar/localidad en tus anuncios
      if (!first) { const mine = await listingsWhere("uid", user.uid).catch(() => []); for (const l of mine) await F().updateDoc(ref("listings", l.id), {...pickListing(l), nick, avatar:chosen, localidad:loc, updatedAt:F().serverTimestamp()}).catch(() => {}); LISTINGS = null; }
      renderHeader(); toast(first ? "¡Perfil creado! Ya puedes publicar cartas." : "Perfil guardado");
      location.hash = first ? "#/explorar" : "#/vendedor/" + user.uid;
    } catch(x) { err("No se pudo guardar. Inténtalo otra vez."); $("#pBtn").disabled = false; }
  });
  $("#pExport")?.addEventListener("click", exportData);
  $("#pDelete")?.addEventListener("click", deleteAccount);
}
function pickListing(l){ return {uid:l.uid, cardId:l.cardId, name:l.name, num:l.num, setId:l.setId, setName:l.setName, img:l.img, rar:l.rar, qty:l.qty, price:l.price, mode:l.mode, lang:l.lang, cond:l.cond, note:l.note}; }
async function exportData(){
  const [contact, L, rin, rout, rev] = await Promise.all([
    F().getDoc(ref("contacts", user.uid)).then(s => s.data() || null).catch(() => null), listingsWhere("uid", user.uid).catch(() => []),
    F().getDocs(F().query(col("requests"), F().where("to", "==", user.uid))).then(s => s.docs.map(d => d.data())).catch(() => []),
    F().getDocs(F().query(col("requests"), F().where("from", "==", user.uid))).then(s => s.docs.map(d => d.data())).catch(() => []),
    F().getDocs(F().query(col("reviews"), F().where("author", "==", user.uid))).then(s => s.docs.map(d => d.data())).catch(() => [])]);
  const data = {cuenta:{uid:user.uid, email:user.email}, perfil:profile, contacto:contact, anuncios:L, solicitudesRecibidas:rin, solicitudesEnviadas:rout, reseñasEscritas:rev, listasDeDeseos:await myWishlists(user.uid).catch(() => [])};
  const blob = new Blob([JSON.stringify(data, (k, v) => v?.toDate ? v.toDate().toISOString() : v, 2)], {type:"application/json"});
  const a = Object.assign(document.createElement("a"), {href:URL.createObjectURL(blob), download:"mis-datos-cardprix.json"}); a.click(); URL.revokeObjectURL(a.href);
}
async function deleteAccount(){
  if (!confirmBox("¿Seguro que quieres borrar tu cuenta? Se borrarán tu perfil, tus anuncios y tu WhatsApp guardado. No se puede deshacer.")) return;
  try {
    await fb.au.reauthenticateWithPopup(user, new fb.au.GoogleAuthProvider());
    const L = await listingsWhere("uid", user.uid).catch(() => []);
    for (const l of L) await F().deleteDoc(ref("listings", l.id));
    for (const w of await myWishlists(user.uid).catch(() => [])) await F().deleteDoc(ref("wishlists", w.id)).catch(() => {});
    for (const d of (await F().getDocs(F().query(col("wishhave"), F().where("uid", "==", user.uid))).catch(() => ({docs:[]}))).docs) await F().deleteDoc(d.ref).catch(() => {});
    await F().deleteDoc(ref("contacts", user.uid)).catch(() => {});
    const b = F().writeBatch(fb.db); b.delete(ref("users", user.uid)); if (profile?.nickLower) b.delete(ref("nicks", profile.nickLower)); await b.commit();
    await fb.au.deleteUser(user);
    cartReset(); ls.del("poke-names"); toast("Cuenta borrada. ¡Hasta pronto!"); location.hash = "#/";
  } catch(e) { toast("No se pudo borrar la cuenta. Vuelve a intentarlo."); }
}

/* ======================= LISTAS DE DESEOS ======================= */
const SITE_URL = location.origin + location.pathname;
function cleanWish(id, d){
  if (!d) return null;
  const cards = (Array.isArray(d.cards) ? d.cards : []).filter(c => c && ID_RE.test(c.id || "")).slice(0, 200)
    .map(c => ({id:c.id, name:str(c.name, 80), n:str(String(c.n ?? ""), 12), setName:str(c.setName, 80), img:imgFor(c.id, c.img)}));
  return {id, uid:d.uid, nick:str(d.nick, 20), avatar:num(d.avatar, 1, 1025, 25), title:str(d.title, 60) || "Lista de deseos", cards, createdAt:d.createdAt, updatedAt:d.updatedAt};
}
function cleanHave(d){
  if (!d || !ID_RE.test(d.uid || "")) return null;
  return {uid:d.uid, nick:str(d.nick, 20), avatar:num(d.avatar, 1, 1025, 25), localidad:str(d.localidad, 40),
    cards:new Set((Array.isArray(d.cards) ? d.cards : []).filter(x => typeof x === "string" && ID_RE.test(x)))};
}
async function myWishlists(uid){
  if (!fb) return [];
  const s = await F().getDocs(F().query(col("wishlists"), F().where("uid", "==", uid), F().limit(50)));
  return s.docs.map(d => cleanWish(d.id, d.data())).filter(Boolean).sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
}
const wishLink = id => `${SITE_URL}#/lista/${id}`;
function wishCard(w){
  const imgs = w.cards.filter(c => c.img).slice(0, 4);
  return `<a class="wcard" href="#/lista/${esc(w.id)}"><div class="wthumbs">${imgs.map(c => `<img src="${esc(imgSrc(c.img, "low"))}" alt="" loading="lazy" data-fallback>`).join("") || `<span class="muted small">Vacía</span>`}</div>
    <b>${esc(w.title)}</b><span class="muted small">${w.cards.length} carta${w.cards.length === 1 ? "" : "s"} · ${esc(w.nick)}</span></a>`;
}
async function createWishlist(title){
  const r = await F().addDoc(col("wishlists"), {uid:user.uid, nick:profile.nick, avatar:profile.avatar, title:str(title, 60) || "Mi lista de deseos", cards:[], createdAt:F().serverTimestamp(), updatedAt:F().serverTimestamp()});
  return r.id;
}
function wishEntry(c){ return {id:c.id, name:str(c.name, 80), n:str(String(c.n ?? ""), 12), setName:str(c.set?.name || c.setName || "", 80), img:safeImg(c.img) && c.img.length <= 200 ? c.img : ""}; }
async function saveWishCards(w){ await F().updateDoc(ref("wishlists", w.id), {cards:w.cards.map(c => ({id:c.id, name:c.name, n:c.n, setName:c.setName, img:safeImg(c.img) && c.img.length <= 200 ? c.img : ""})), nick:profile.nick, avatar:profile.avatar, updatedAt:F().serverTimestamp()}); }

async function viewWishlists(token){
  if (needLogin()) { view.innerHTML = `<section class="wrap"><div class="empty"><b>Entra para crear listas de deseos</b></div></section>`; return; }
  view.innerHTML = `<section class="wrap"><div class="head"><div><h2>Listas de deseos</h2><p>Apunta las cartas que buscas y comparte el enlace. Quien las tenga podrá marcarlas y verás quién tiene cada una.</p></div></div>
    <form class="newlist" id="newList"><input id="nlTitle" maxlength="60" placeholder="Nombre de la lista (ej: Me faltan de 151)" aria-label="Nombre de la nueva lista"><button class="btn red" type="submit">+ Crear lista</button></form>
    <div class="wlists" id="wl"><p class="loading">Cargando…</p></div></section>`;
  const W = await myWishlists(user.uid).catch(() => []); if (token !== routeToken) return;
  $("#wl").innerHTML = W.length ? W.map(wishCard).join("") : `<div class="empty"><b>Aún no tienes listas</b>Crea una arriba y añade las cartas que buscas.</div>`;
  $("#newList").addEventListener("submit", async e => {
    e.preventDefault(); const b = e.submitter || $("#newList button"); b.disabled = true;
    try { const id = await createWishlist($("#nlTitle").value); location.hash = "#/lista/" + id; }
    catch(x) { toast("No se pudo crear la lista"); b.disabled = false; }
  });
}

// botón "♥ Añadir a una lista de deseos" en el detalle de una carta
document.addEventListener("click", e => { const t = e.target.closest("[data-wish]"); if (t) pickWishlist(t.dataset.wish); });
async function pickWishlist(cardId){
  if (needLogin()) return;
  const body = sheet(`<h2>Añadir a una lista</h2><p class="loading">Cargando…</p>`);
  const [c, W] = await Promise.all([getCard(cardId), myWishlists(user.uid).catch(() => [])]);
  body.innerHTML = `<h2>Añadir a una lista</h2><p class="muted">${esc(c.name)} · ${esc(c.set?.name || "")} #${esc(c.n)}</p>
    <ul class="offers">${W.map(w => `<li><button type="button" data-wpick="${esc(w.id)}"><span><b>${esc(w.title)}</b><small>${w.cards.length} cartas${w.cards.some(x => x.id === c.id) ? " · ya está en esta lista" : ""}</small></span><b class="p">+</b></button></li>`).join("")}</ul>
    <form class="newlist" id="pwNew"><input id="pwTitle" maxlength="60" placeholder="O crea una lista nueva" aria-label="Nombre de la lista nueva"><button class="btn red" type="submit">Crear y añadir</button></form>`;
  const add = async w => {
    if (w.cards.some(x => x.id === c.id)) return toast("Ya estaba en la lista");
    if (w.cards.length >= 200) return toast("La lista ya tiene 200 cartas");
    w.cards.push(wishEntry(c)); await saveWishCards(w); closeModal($("#sheet")); toast(`Añadida a «${w.title}»`);
  };
  body.addEventListener("click", async e => { const b = e.target.closest("[data-wpick]"); if (!b) return; b.disabled = true; try { await add(W.find(w => w.id === b.dataset.wpick)); } catch(x) { toast("No se pudo añadir"); b.disabled = false; } });
  $("#pwNew").addEventListener("submit", async e => {
    e.preventDefault();
    try { const id = await createWishlist($("#pwTitle").value); await add({id, title:str($("#pwTitle").value, 60) || "Mi lista de deseos", cards:[]}); }
    catch(x) { toast("No se pudo crear la lista"); }
  });
}

let wishClick = null;
async function viewWishlist(id, token){
  view.innerHTML = `<section class="wrap"><p class="loading">Cargando lista…</p></section>`;
  if (!fb || !ID_RE.test(id || "")) { view.innerHTML = `<section class="wrap"><div class="empty"><b>Lista no encontrada</b></div></section>`; return; }
  let w, haves, L;
  try {
    const [ws, hs] = await Promise.all([F().getDoc(ref("wishlists", id)), F().getDocs(F().query(col("wishhave"), F().where("listId", "==", id), F().limit(300)))]);
    w = ws.exists() ? cleanWish(ws.id, ws.data()) : null; haves = hs.docs.map(d => cleanHave(d.data())).filter(Boolean);
    L = await loadListings().catch(() => []);
  } catch(e) { if (token === routeToken) view.innerHTML = `<section class="wrap"><div class="empty"><b>No se pudo cargar la lista</b>Recarga la página.</div></section>`; return; }
  if (token !== routeToken) return;
  if (!w) { view.innerHTML = `<section class="wrap"><div class="empty"><b>Esta lista ya no existe</b></div></section>`; return; }
  const owner = user?.uid === w.uid;
  let mine = new Set(haves.find(h => h.uid === user?.uid)?.cards || []);
  const others = () => haves.filter(h => h.uid !== w.uid);
  const whoHas = cid => others().filter(h => h.uid === user?.uid ? mine.has(cid) : h.cards.has(cid));
  const forSale = cid => L.filter(l => l.cardId === cid && l.uid !== w.uid);

  view.innerHTML = `<section class="wrap"><div id="whead"></div>${owner ? `<div class="wadd" id="wpick"></div>`
      : user && profile ? `<div class="batchbar"><p><b>¿Tienes alguna de estas cartas?</b> Pulsa «La tengo» en las que tengas. ${esc(w.nick)} verá que las tienes y podrá escribirte.</p></div>`
      : `<div class="batchbar"><p><b>¿Tienes alguna de estas cartas?</b> Entra con Google y márcalas para que ${esc(w.nick)} pueda escribirte.</p><button class="btn y sm" type="button" data-login>Entrar</button></div>`}<div id="wmain"></div></section>`;

  const draw = () => {
    const people = others().map(h => ({...h, n:w.cards.filter(c => (h.uid === user?.uid ? mine : h.cards).has(c.id)).length})).filter(h => h.n).sort((a, b) => b.n - a.n);
    const covered = w.cards.filter(c => whoHas(c.id).length || forSale(c.id).length).length;
    $("#whead").innerHTML = `<div class="whead">
        <div><p class="crumbs">${owner ? `<a href="#/listas">Mis listas</a> ›` : "Lista de deseos de"} <a href="#/vendedor/${esc(w.uid)}" class="inl">${avatar(w.avatar)} ${esc(w.nick)}</a></p>
          <h2 id="wTitle">${esc(w.title)}</h2>
          <p class="muted">${w.cards.length} carta${w.cards.length === 1 ? "" : "s"} · <b class="have">${covered} con alguien que la tiene</b> · ${people.length} persona${people.length === 1 ? "" : "s"} han marcado cartas</p></div>
        <div class="acts">
          <button class="btn y" type="button" id="wShare">Compartir enlace</button>
          ${owner ? `<button class="btn ghost sm" type="button" id="wRename">Renombrar</button><button class="btn ghost sm danger-b" type="button" id="wDel">Borrar lista</button>` : ""}
        </div>
      </div>`;
    $("#wmain").innerHTML = `${owner && people.length ? `<h3 class="sec sm">Quién tiene cartas de tu lista</h3><div class="people">${people.map(h => `<div class="person">
          <a class="seller" href="#/vendedor/${esc(h.uid)}">${avatar(h.avatar)}<span>${esc(h.nick)}</span><small>${esc(h.localidad)}</small></a>
          <span class="muted small">Tiene ${h.n} de ${w.cards.length}</span>
          <button class="btn red sm" type="button" data-talk="${esc(h.uid)}">Hablar con ${esc(h.nick)}</button></div>`).join("")}</div>` : ""}
      ${owner && w.cards.length ? `<h3 class="sec sm">Cartas de la lista (${w.cards.length})</h3>` : ""}
      <div class="grid wgrid">${w.cards.map(c => {
        const who = whoHas(c.id), sale = forSale(c.id), got = mine.has(c.id);
        return `<article class="tile${who.length || sale.length ? " got" : ""}">
          <button class="art" type="button" data-card="${esc(c.id)}" aria-label="Ver ${esc(c.name)}">${art(c, "low")}${who.length ? `<span class="bcount">${who.length}</span>` : ""}</button>
          <div class="t-name" title="${esc(c.name)}">${esc(c.name)}</div>
          <div class="t-sub">#${esc(c.n)}${c.setName ? " · " + esc(c.setName) : ""}</div>
          <div class="who">${who.length ? `<span class="avs">${who.slice(0, 4).map(h => `<a href="#/vendedor/${esc(h.uid)}" title="${esc(h.nick)} (${esc(h.localidad)})">${avatar(h.avatar)}</a>`).join("")}</span><small>${who.length === 1 ? esc(who[0].nick) + " la tiene" : who.length + " la tienen"}</small>` : `<small class="muted">Nadie la ha marcado aún</small>`}</div>
          ${sale.length ? `<button class="linkbtn small" type="button" data-listing="${esc(sale[0].id)}">${sale.length} en venta en el mercado</button>` : ""}
          ${owner ? `<button class="btn ghost sm" type="button" data-wtog="${esc(c.id)}">Quitar de la lista</button>`
            : `<button class="btn sm ${got ? "ok" : "ghost"}" type="button" data-have="${esc(c.id)}" aria-pressed="${got}">${got ? "✓ La tengo" : "La tengo"}</button>`}
        </article>`;
      }).join("") || `<div class="empty"><b>La lista está vacía</b>${owner ? "Elige una expansión arriba y toca las cartas que buscas." : ""}</div>`}</div>`;
    bind();
  };

  let saveT;
  const saveMine = () => { clearTimeout(saveT); saveT = setTimeout(async () => {
    const hid = id + "_" + user.uid, cards = [...mine].filter(cid => w.cards.some(c => c.id === cid)).slice(0, 200);
    try {
      if (cards.length) await F().setDoc(ref("wishhave", hid), {listId:id, uid:user.uid, nick:profile.nick, avatar:profile.avatar, localidad:profile.localidad, cards, updatedAt:F().serverTimestamp()});
      else await F().deleteDoc(ref("wishhave", hid));
      toast(cards.length ? `Guardado: tienes ${cards.length} de esta lista` : "Guardado");
    } catch(e) { toast("No se pudo guardar. Inténtalo otra vez."); }
  }, 600); };

  // ---- selector rápido (solo el dueño): por expansión o por nombre ----
  const pickMap = new Map();           // cardId -> entrada para la lista
  let pickMode = "set", curSet = null, allSets = null, wSaveT, drawT;
  const inList = cid => w.cards.some(c => c.id === cid);
  const queueSave = () => {
    clearTimeout(wSaveT); clearTimeout(drawT);
    drawT = setTimeout(draw, 350);
    wSaveT = setTimeout(async () => { try { await saveWishCards(w); } catch(e) { toast("No se pudo guardar la lista. Revisa tu conexión."); } }, 900);
  };
  const toggle = cid => {
    const i = w.cards.findIndex(c => c.id === cid);
    if (i >= 0) w.cards.splice(i, 1);
    else { if (w.cards.length >= 200) return toast("Máximo 200 cartas por lista"); const e = pickMap.get(cid); if (!e) return; w.cards.push(e); }
    $$(`[data-wtog="${CSS.escape(cid)}"]`).forEach(b => { if (b.closest("#wpick")) { b.classList.toggle("on", inList(cid)); b.setAttribute("aria-pressed", String(inList(cid))); } });
    pickCount(); queueSave();
  };
  const pickCount = () => { const el = $("#wpCount"); if (el && curSet) { const n = curSet.cards.filter(c => inList(c.id)).length; el.textContent = n ? `${n} de esta expansión en tu lista` : ""; } };
  const pickTile = c => { pickMap.set(c.id, c); const on = inList(c.id);
    return `<button type="button" class="ptile${on ? " on" : ""}" data-wtog="${esc(c.id)}" aria-pressed="${on}" title="${esc(c.name)} #${esc(c.n)}"><div class="art">${art(c, "low")}</div><span>${esc(c.name)}</span><small>#${esc(c.n)}</small></button>`; };
  const loadAllSets = async () => {
    if (allSets) return allSets;
    const series = await Promise.all((await getSeries()).filter(s => s.id !== "tcgp").map(s => getSerie(s.id).catch(() => null)));
    allSets = series.filter(Boolean).flatMap(s => s.sets.map(x => ({...x, serie:s.name, date:s.date || ""}))).reverse();
    allSets.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    return allSets;
  };
  const drawPicker = async () => {
    const box = $("#wpick"); if (!box) return;
    const tabs = `<div class="tabs"><button type="button" data-pm="set" class="${pickMode === "set" ? "on" : ""}">Por expansión</button><button type="button" data-pm="name" class="${pickMode === "name" ? "on" : ""}">Por nombre</button></div>`;
    if (pickMode === "name") {
      box.innerHTML = `${tabs}<input id="wq" type="search" placeholder="Escribe un nombre (Umbreon, Charizard ex…)" aria-label="Buscar cartas para añadir" autocomplete="off"><p class="muted small">Toca una carta para añadirla; tócala otra vez para quitarla.</p><div class="pick-grid wpg" id="wres"></div>`;
      const q = $("#wq"), res = $("#wres");
      q.addEventListener("input", debounce(async () => {
        const v = q.value.trim(); if (v.length < 3) { res.innerHTML = ""; return; }
        res.innerHTML = `<p class="muted small">Buscando…</p>`;
        const r = await searchCards(v, 1).catch(() => []); if (q.value.trim() !== v) return;
        res.innerHTML = r.map(c => pickTile({id:c.id, name:c.name, n:String(c.n), setName:"", img:c.img})).join("") || `<p class="muted small">Sin resultados (prueba en inglés).</p>`;
        r.forEach(c => getCard(c.id).then(full => { const e = pickMap.get(c.id); if (e) e.setName = str(full.set?.name || "", 80); }).catch(() => {}));
      }, 300));
      q.focus(); return;
    }
    if (curSet) {
      box.innerHTML = `${tabs}<div class="wpset">${curSet.logo ? `<img src="${esc(curSet.logo)}.webp" alt="" data-fallback>` : ""}<div><b>${esc(curSet.name)}</b><span class="muted small" id="wpCount"></span></div>
          <button class="btn ghost sm" type="button" id="wpBack">Cambiar expansión</button></div>
        <div class="wptools"><input id="wpf" type="search" placeholder="Filtrar por nombre o número" aria-label="Filtrar cartas de la expansión"><button class="btn ghost sm" type="button" id="wpAll">Añadir todas</button></div>
        <p class="muted small">Toca una carta para añadirla a la lista; tócala otra vez para quitarla. Se guarda solo.</p>
        <div class="pick-grid wpg" id="wpg">${curSet.cards.map(pickTile).join("")}</div>`;
      pickCount();
      $("#wpBack").onclick = () => { curSet = null; drawPicker(); };
      $("#wpf").addEventListener("input", debounce(() => { const v = $("#wpf").value.trim().toLowerCase();
        $$("#wpg .ptile").forEach(b => { const c = pickMap.get(b.dataset.wtog); b.hidden = !!v && !(c.name.toLowerCase().includes(v) || String(c.n).toLowerCase() === v); }); }, 120));
      $("#wpAll").onclick = () => {
        const add = curSet.cards.filter(c => !inList(c.id));
        if (!add.length) return toast("Ya están todas en tu lista");
        if (w.cards.length + add.length > 200) return toast(`No caben: la lista admite 200 cartas y añadirías ${add.length}`);
        if (!confirmBox(`¿Añadir las ${add.length} cartas de ${curSet.name} a la lista?`)) return;
        w.cards.push(...add); drawPicker(); queueSave();
      };
      return;
    }
    box.innerHTML = `${tabs}<input id="wsq" type="search" placeholder="Busca la expansión: 151, Evolving Skies, Base Set…" aria-label="Buscar expansión" autocomplete="off"><div class="wsets" id="wsets"><p class="muted small">Cargando expansiones…</p></div>`;
    const sets = await loadAllSets().catch(() => []);
    const drawSets = () => {
      const v = ($("#wsq")?.value || "").trim().toLowerCase();
      const l = (v ? sets.filter(x => x.name.toLowerCase().includes(v) || x.id.toLowerCase() === v || x.serie.toLowerCase().includes(v)) : sets).slice(0, v ? 40 : 12);
      const el = $("#wsets"); if (!el) return;
      el.innerHTML = (v ? "" : `<p class="muted small">Últimas expansiones (escribe para buscar cualquier otra):</p>`) +
        (l.map(x => `<button type="button" class="wset" data-wset="${esc(x.id)}">${x.logo ? `<img src="${esc(x.logo)}.webp" alt="" loading="lazy" data-fallback>` : ""}<b>${esc(x.name)}</b><small>${esc(x.serie)}${x.total ? " · " + esc(x.total) + " cartas" : ""}</small></button>`).join("") || `<p class="muted small">No hay expansiones con ese nombre.</p>`);
    };
    $("#wsq")?.addEventListener("input", debounce(drawSets, 120)); drawSets();
  };

  const bind = () => {
    $("#wShare").onclick = async () => {
      const url = wishLink(id), text = `Busco estas cartas Pokémon: «${w.title}». Si tienes alguna, márcala aquí:`;
      if (navigator.share) { try { await navigator.share({title:w.title, text, url}); return; } catch(e) { if (e.name === "AbortError") return; } }
      const box = sheet(`<h2>Compartir lista</h2><p class="muted">Cualquiera con el enlace puede ver la lista y marcar las cartas que tiene.</p>
        <div class="newlist"><input id="shUrl" readonly value="${esc(url)}" aria-label="Enlace de la lista"><button class="btn red" type="button" id="shCopy">Copiar</button></div>
        <div class="acts"><a class="btn wa" href="https://wa.me/?text=${encodeURIComponent(text + " " + url)}" target="_blank" rel="noopener noreferrer">Enviar por WhatsApp</a></div>`);
      box.querySelector("#shCopy").onclick = async () => { try { await navigator.clipboard.writeText(url); } catch(e) { $("#shUrl").select(); document.execCommand?.("copy"); } toast("Enlace copiado"); };
    };
    if (owner) {
      $("#wRename").onclick = async () => {
        const t = str(window.prompt("Nuevo nombre de la lista", w.title) || "", 60); if (!t) return;
        try { await F().updateDoc(ref("wishlists", id), {title:t, updatedAt:F().serverTimestamp()}); w.title = t; draw(); } catch(e) { toast("No se pudo renombrar"); }
      };
      $("#wDel").onclick = async () => {
        if (!confirmBox("¿Borrar esta lista de deseos? Se perderán también las marcas de quién tiene cada carta.")) return;
        clearTimeout(wSaveT);
        try { await F().deleteDoc(ref("wishlists", id)); toast("Lista borrada"); location.hash = "#/listas"; } catch(e) { toast("No se pudo borrar"); }
      };
    }
  };

  view.removeEventListener("click", wishClick);
  view.addEventListener("click", wishClick = async e => {
    if (token !== routeToken) return;
    const tg = e.target.closest("[data-wtog]"), hv = e.target.closest("[data-have]"), tk = e.target.closest("[data-talk]");
    const pm = e.target.closest("[data-pm]"), ws = e.target.closest("[data-wset]");
    if (pm && owner) { pickMode = pm.dataset.pm; drawPicker(); return; }
    if (ws && owner) {
      ws.disabled = true;
      try { const s = await getSet(ws.dataset.wset); curSet = {...s, cards:s.cards.map(c => ({id:c.id, name:str(c.name, 80), n:str(String(c.n), 12), setName:str(s.name, 80), img:c.img}))}; drawPicker(); $("#wpick").scrollIntoView({block:"start"}); }
      catch(x) { toast("No se pudo cargar la expansión"); ws.disabled = false; }
      return;
    }
    if (tg && owner) {
      if (!pickMap.has(tg.dataset.wtog)) { const c = w.cards.find(x => x.id === tg.dataset.wtog); if (c) pickMap.set(c.id, c); }
      toggle(tg.dataset.wtog); return;
    }
    if (hv) {
      if (needLogin()) return;
      const cid = hv.dataset.have; mine.has(cid) ? mine.delete(cid) : mine.add(cid);
      const me = haves.find(h => h.uid === user.uid); if (me) me.cards = new Set(mine); else haves.push({uid:user.uid, nick:profile.nick, avatar:profile.avatar, localidad:profile.localidad, cards:new Set(mine)});
      draw(); saveMine();
    }
    if (tk && owner) talkTo(w, haves.find(h => h.uid === tk.dataset.talk));
  });
  draw(); if (owner) drawPicker();
}

// el dueño de la lista contacta con quien tiene sus cartas (crea una solicitud normal)
async function talkTo(w, h){
  if (!h || needLogin()) return;
  const cards = w.cards.filter(c => h.cards.has(c.id)).slice(0, 20);
  const wa = await F().getDoc(ref("contacts", user.uid)).then(s => s.exists() ? str(s.data().whatsapp, 15) : "").catch(() => "");
  const body = sheet(`<h2>Hablar con ${esc(h.nick)}</h2><p class="muted">${esc(h.nick)} (${esc(h.localidad)}) tiene ${cards.length} carta${cards.length === 1 ? "" : "s"} de tu lista. Le llegará como solicitud; si la acepta, podréis hablar por WhatsApp.</p>
    <form id="tkForm" novalidate>
      <ul class="lines">${cards.map(c => `<li>${c.img ? `<img src="${esc(imgSrc(c.img, "low"))}" alt="">` : `<div class="mini"></div>`}<div><div class="nm">${esc(c.name)}</div><div class="sub">${esc(c.setName)} · #${esc(c.n)}</div></div><label class="chk"><input type="checkbox" value="${esc(c.id)}" checked> Pedir</label></li>`).join("")}</ul>
      <fieldset class="seg"><legend>¿Qué propones?</legend><label><input type="radio" name="tkKind" value="compra" checked> Comprar</label><label><input type="radio" name="tkKind" value="cambio"> Intercambiar</label><label><input type="radio" name="tkKind" value="mixto"> Cartas + dinero</label></fieldset>
      <label class="f">Mensaje <input id="tkMsg" maxlength="500" value="Hola, vi que tienes cartas de mi lista «${esc(w.title)}». ¿Hablamos?"></label>
      <label class="f">Tu WhatsApp (solo lo verá ${esc(h.nick)}, opcional) <input id="tkWa" inputmode="tel" maxlength="15" value="${esc(wa)}" placeholder="34600111222"></label>
      <p class="err" id="tkErr" hidden></p>
      <button class="btn red" type="submit" id="tkBtn">Enviar a ${esc(h.nick)}</button></form>`);
  $("#tkForm").addEventListener("submit", async e => {
    e.preventDefault();
    const err = t => { $("#tkErr").hidden = !t; $("#tkErr").textContent = t; };
    const pick = [...body.querySelectorAll(".lines input:checked")].map(i => i.value);
    const items = cards.filter(c => pick.includes(c.id)).map(c => ({listingId:"", cardId:c.id, name:c.name, num:c.n, setName:c.setName, img:safeImg(c.img) ? c.img : "", qty:1, price:null}));
    if (!items.length) return err("Marca al menos una carta.");
    let phone = $("#tkWa").value.replace(/\D/g, "").replace(/^00/, ""); if (/^[67]\d{8}$/.test(phone)) phone = "34" + phone; phone = phone.slice(0, 15);
    const other = await getUser(h.uid).catch(() => null); if (!other) return err("Este usuario ya no existe.");
    $("#tkBtn").disabled = true; err("");
    try {
      await F().addDoc(col("requests"), {from:user.uid, to:h.uid, fromNick:profile.nick, toNick:other.nick, fromAvatar:profile.avatar, toAvatar:other.avatar,
        items, offer:[], offerText:"", money:0, kind:body.querySelector("input[name=tkKind]:checked").value, message:str($("#tkMsg").value, 500),
        fromContact:phone, toContact:"", status:"pendiente", createdAt:F().serverTimestamp(), updatedAt:F().serverTimestamp()});
      if (phone) F().setDoc(ref("contacts", user.uid), {whatsapp:phone}).catch(() => {});
      closeModal($("#sheet")); toast(`Solicitud enviada a ${other.nick}`); location.hash = "#/solicitudes";
    } catch(x) { err("No se pudo enviar. Inténtalo otra vez."); $("#tkBtn").disabled = false; }
  });
}

/* ======================= DENUNCIAS Y MODERACIÓN ======================= */
function report(kind, targetId){
  if (needLogin()) return;
  const body = sheet(`<h2>Denunciar</h2><form id="repForm" novalidate><label class="f">¿Qué pasa? <textarea id="repText" rows="3" maxlength="300" placeholder="Estafa, contenido ofensivo, carta falsa…"></textarea></label><p class="err" id="repErr" hidden></p><button class="btn red" type="submit">Enviar denuncia</button><p class="muted small">La revisará la moderación. Es anónima para la persona denunciada.</p></form>`);
  $("#repForm").addEventListener("submit", async e => {
    e.preventDefault(); const t = str($("#repText").value, 300);
    if (t.length < 3) { $("#repErr").hidden = false; $("#repErr").textContent = "Cuéntanos brevemente el motivo."; return; }
    try { await F().addDoc(col("reports"), {by:user.uid, kind, targetId, reason:t, createdAt:F().serverTimestamp()}); closeModal($("#sheet")); toast("Denuncia enviada. Gracias."); }
    catch(x) { $("#repErr").hidden = false; $("#repErr").textContent = "No se pudo enviar."; }
  });
}
async function viewAdmin(token){
  if (!isAdmin) { view.innerHTML = `<section class="wrap"><div class="empty"><b>Sin acceso</b></div></section>`; return; }
  view.innerHTML = `<section class="wrap"><div class="head"><div><h2>Moderación</h2><p>Denuncias recibidas.</p></div></div><div id="reps"><p class="loading">Cargando…</p></div></section>`;
  const s = await F().getDocs(F().query(col("reports"), F().orderBy("createdAt", "desc"), F().limit(100))).catch(() => null); if (token !== routeToken) return;
  const R = s ? s.docs.map(d => ({id:d.id, ...d.data()})) : [];
  $("#reps").innerHTML = R.length ? R.map(r => `<article class="req"><header><b>${esc(r.kind)}</b> <code>${esc(r.targetId)}</code><span class="muted small">${esc(ago(r.createdAt))}</span></header><p>${esc(str(r.reason, 300))}</p>
    <div class="acts">${r.kind === "listing" ? `<button class="btn ghost sm" data-ad="openl|${esc(r.targetId)}">Ver anuncio</button><button class="btn red sm" data-ad="dell|${esc(r.targetId)}|${esc(r.id)}">Borrar anuncio</button>` : ""}
    ${r.kind === "user" ? `<a class="btn ghost sm" href="#/vendedor/${esc(r.targetId)}">Ver perfil</a><button class="btn red sm" data-ad="ban|${esc(r.targetId)}|${esc(r.id)}">Bloquear usuario</button>` : ""}
    <button class="btn ghost sm" data-ad="close|${esc(r.id)}">Archivar</button></div></article>`).join("") : `<div class="empty"><b>No hay denuncias</b></div>`;
  $("#reps").addEventListener("click", async e => {
    const t = e.target.closest("[data-ad]"); if (!t) return; const [a, x, rid] = t.dataset.ad.split("|");
    try {
      if (a === "openl") return openListing(x);
      if (a === "dell") { await F().deleteDoc(ref("listings", x)); await F().deleteDoc(ref("reports", rid)); }
      if (a === "ban") { if (!confirmBox("¿Bloquear a este usuario? No podrá publicar ni enviar solicitudes.")) return; await F().setDoc(ref("banned", x), {at:F().serverTimestamp()}); for (const l of await listingsWhere("uid", x)) await F().deleteDoc(ref("listings", l.id)); await F().deleteDoc(ref("reports", rid)); }
      if (a === "close") await F().deleteDoc(ref("reports", x));
      LISTINGS = null; toast("Hecho"); route();
    } catch(err) { toast("No se pudo completar"); }
  });
}

/* ======================= TEXTOS LEGALES ======================= */
function viewLegal(k){
  const c = SITE.contactoAdmin, n = SITE.nombre, upd = "3 de diciembre de 2026";
  const T = {
    "privacidad": `<h2>Política de privacidad</h2><p class="muted">Última actualización: ${upd}</p>
      <h3>Quién es responsable</h3><p>${n} es un proyecto particular, sin ánimo de lucro, para que coleccionistas de la provincia de Jaén intercambien cartas. Responsable del tratamiento: el administrador de ${n}. Contacto: <span class="mono">${esc(c)}</span>.</p>
      <h3>Qué datos tratamos y para qué</h3><ul>
        <li><b>Cuenta de Google</b> (identificador, email): solo para iniciar sesión y proteger tu cuenta. Nunca se muestran a otros usuarios.</li>
        <li><b>Perfil público</b>: apodo, Pokémon de perfil, localidad, descripción, valoraciones. Para que los demás sepan con quién tratan.</li>
        <li><b>Anuncios y solicitudes</b>: las cartas que publicas o pides y los mensajes que envías.</li>
        <li><b>WhatsApp</b> (opcional): se guarda en privado; solo se comparte con otra persona cuando tú lo incluyes en una solicitud o al aceptarla.</li></ul>
      <h3>Base legal</h3><p>Tu consentimiento al crear el perfil y la ejecución del servicio que pides (publicar, solicitar, valorar). Puedes retirarlo borrando tu cuenta.</p>
      <h3>Dónde se guardan</h3><p>En Google Firebase (Google Ireland Ltd.), con servidores en la Unión Europea. La web se sirve desde GitHub Pages. Los precios e imágenes de cartas vienen de TCGdex y pokemontcg.io, y los avatares de PokéAPI: tu navegador se conecta a esos servicios para mostrarlos, sin enviarles datos de tu cuenta.</p>
      <h3>Cuánto tiempo</h3><p>Mientras tengas la cuenta. Al borrarla eliminamos tu perfil, anuncios y WhatsApp. Las solicitudes y reseñas compartidas con otras personas se conservan para ellas con tu apodo.</p>
      <h3>Tus derechos</h3><p>Acceso, rectificación, supresión, oposición, limitación y portabilidad: desde <a href="#/perfil">tu perfil</a> puedes editar, descargar tus datos y borrar tu cuenta. Para cualquier otra petición escribe a <span class="mono">${esc(c)}</span>. Si no estás conforme, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
      <h3>Menores</h3><p>Necesitas tener al menos 14 años. Si eres menor de esa edad, pide a tu padre, madre o tutor que gestione la cuenta.</p>`,
    "cookies": `<h2>Política de cookies</h2><p class="muted">Última actualización: ${upd}</p>
      <p>${n} <b>no usa cookies de publicidad ni de analítica</b>, ni propias ni de terceros. Solo usamos almacenamiento técnico imprescindible para que la web funcione, que no requiere consentimiento según el artículo 22.2 de la LSSI:</p>
      <table class="ptable"><tbody>
        <tr><td><b>Sesión de Firebase</b> (IndexedDB, firebase.com)</td><td>Mantener tu sesión iniciada</td></tr>
        <tr><td><b>Inicio de sesión de Google</b> (cookies de google.com)</td><td>Solo cuando pulsas «Entrar con Google», en la ventana de Google</td></tr>
        <tr><td><b>cart2, f-loc</b> (localStorage)</td><td>Recordar tu solicitud en curso y tu filtro de localidad</td></tr>
        <tr><td><b>poke-names, cookies-ok</b> (localStorage)</td><td>Lista de Pokémon para el avatar y recordar que viste este aviso</td></tr>
        <tr><td><b>tcg3:*</b> (sessionStorage)</td><td>Guardar precios de cartas mientras navegas; se borra al cerrar la pestaña</td></tr>
      </tbody></table>
      <p>Puedes borrar todo esto desde la configuración de tu navegador; si lo haces, se cerrará tu sesión.</p>`,
    "aviso-legal": `<h2>Aviso legal</h2><p class="muted">Última actualización: ${upd}</p>
      <p>${n} es una web particular y gratuita que pone en contacto a coleccionistas. Contacto: <span class="mono">${esc(c)}</span>.</p>
      <p>${n} <b>no vende ni compra cartas, no cobra comisiones y no interviene en los pagos</b>. Los tratos se cierran directamente entre las personas usuarias, que son responsables de lo que publican y acuerdan.</p>
      <p>Pokémon y los nombres e imágenes de las cartas son marcas y obras de Nintendo, Creatures, GAME FREAK y The Pokémon Company. ${n} no está afiliada ni patrocinada por ellas. Los precios de Cardmarket se muestran como referencia a través de TCGdex y pueden no estar al día.</p>`,
    "normas": `<h2>Normas de la comunidad</h2>
      <ul class="rules">
        <li><b>Solo cartas reales.</b> Nada de falsificaciones o proxies sin avisar.</li>
        <li><b>Describe bien el estado.</b> Si la carta tiene defectos, dilo en la nota.</li>
        <li><b>Quedad en sitios públicos</b> y, si eres menor, ve acompañado de un adulto.</li>
        <li><b>Revisa las cartas antes de pagar</b> y no adelantes dinero a desconocidos.</li>
        <li><b>Respeto siempre.</b> Insultos, acoso o spam suponen el bloqueo de la cuenta.</li>
        <li><b>Reseñas honestas</b> y solo tras un trato real (la web solo deja valorar tratos completados).</li>
        <li><b>Denuncia</b> cualquier anuncio o perfil sospechoso con el botón «Denunciar».</li>
        <li>Debes tener <b>14 años o más</b> para crear un perfil.</li></ul>`
  };
  view.innerHTML = `<section class="wrap narrow legal">${T[k]}<p><a href="#/">← Volver al mercado</a></p></section>`;
}

/* ======================= COOKIES (aviso) ======================= */
function cookieBanner(){
  if (ls.get("cookies-ok", false)) return;
  const b = document.createElement("div"); b.className = "cookie"; b.setAttribute("role", "region"); b.setAttribute("aria-label", "Aviso de cookies");
  b.innerHTML = `<p><b>Sin cookies de publicidad ni de seguimiento.</b> Solo usamos el almacenamiento técnico imprescindible para tu sesión y tus preferencias. <a href="#/cookies">Más información</a></p><button class="btn y sm" type="button">Entendido</button>`;
  b.querySelector("button").onclick = () => { ls.set("cookies-ok", true); b.remove(); };
  document.body.append(b);
}

/* ======================= arranque ======================= */
(async () => {
  updateCartN(); cookieBanner();
  try { const r = await fetch("data/img-fixes.json", {cache:"force-cache"}); if (r.ok) { const j = await r.json(); for (const [k, v] of Object.entries(j)) if (ID_RE.test(k) && safeImg(v)) FIXES[k] = v; } } catch(e) {}
  try { await initFirebase(); } catch(e) { console.error(e); fb = null; }
  renderHeader();
  if (!fb) route();
})();
