{
/* ================= utilidades ================= */
const API = "https://api.tcgdex.net/v2/en";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const eur = n => n == null ? "—" : n.toLocaleString("es-ES", {style:"currency", currency:"EUR"});
const ls = {get(k, d){ try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } },
            set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} },
            del(k){ try { localStorage.removeItem(k); } catch(e){} }};
const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
function toast(t){ const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2000); }

const DEF_CFG = {nombre:"Mi tienda Pokémon", whatsapp:"", email:"", margen:0.05, precioBase:"low", precioMinimo:0.10, aviso:"", repo:""};
const BASE_TXT = {low:"precio más barato", trend:"precio tendencia", avg30:"media 30 días"};
const LANGS = ["Español","Inglés","Japonés","Francés","Alemán","Italiano","Portugués","Coreano","Chino"];
const CONDS = ["Mint","Near Mint","Excellent","Good","Light Played","Played","Poor"];
const RAR = {"common":"Común","uncommon":"Infrecuente","rare":"Rara","rare holo":"Rara holo","double rare":"Doble rara","ultra rare":"Ultra rara",
  "illustration rare":"Ilustración rara","special illustration rare":"Ilustración especial rara","hyper rare":"Hiper rara","secret rare":"Secreta",
  "pikachu rare":"Pikachu rara","futuristic rare":"Futurista rara","amazing rare":"Asombrosa","radiant rare":"Radiante","shiny rare":"Shiny rara",
  "promo":"Promo","none":""};
const rar = r => RAR[String(r || "").toLowerCase()] ?? r ?? "";

let CFG = {...DEF_CFG}, INV = {items:{}}, LIVE_INV = null, LIVE_CFG = null;
let seller = false;   // solo true con el panel desbloqueado (contraseña)
try { localStorage.removeItem("gh-token"); localStorage.removeItem("vendedor"); } catch(e) {}   // restos de la versión anterior

/* ---- validación de datos: nada de fuera se usa sin limpiar ---- */
const REPO_RE = /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/;
const ID_RE = /^[A-Za-z0-9._-]{1,40}$/;
const safeImg = u => typeof u === "string" && /^https:\/\/assets\.tcgdex\.net\/[A-Za-z0-9._\/-]+$/.test(u) ? u : "";
// Classic Collection (30 aniversario): TCGdex aún no tiene sus fotos; se usa la de la carta original reimpresa (misma ilustración)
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
const imgFor = (id, img) => safeImg(img) || ALT_IMG[id] || "";
const str = (v, max) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max) : "";
const num = (v, min, max, d) => { v = Number(v); return Number.isFinite(v) && v >= min && v <= max ? v : d; };
// número de WhatsApp: solo dígitos; un móvil español de 9 cifras recibe el prefijo 34
function waNum(v){ let d = String(v ?? "").replace(/\D/g, "").replace(/^00/, ""); if (/^[67]\d{8}$/.test(d)) d = "34" + d; return d.slice(0, 15); }
function cleanCfg(c){
  c = c && typeof c === "object" ? c : {};
  const email = str(c.email, 120);
  return {nombre:str(c.nombre, 60) || DEF_CFG.nombre, whatsapp:waNum(c.whatsapp),
    email:/^[^\s@<>"']+@[^\s@<>"']+\.[A-Za-z]{2,}$/.test(email) ? email : "",
    margen:num(c.margen, 0, 2, DEF_CFG.margen), precioBase:["low", "trend", "avg30"].includes(c.precioBase) ? c.precioBase : "low",
    precioMinimo:num(c.precioMinimo, 0, 1000, DEF_CFG.precioMinimo), aviso:str(c.aviso, 200), repo:REPO_RE.test(c.repo || "") ? c.repo : ""};
}
function cleanInv(inv){
  const out = Object.create(null), items = inv && typeof inv.items === "object" && inv.items ? inv.items : {};
  for (const [id, v] of Object.entries(items)) {
    if (!ID_RE.test(id) || !v || typeof v !== "object") continue;
    out[id] = {q:Math.floor(num(v.q, 0, 999, 0)), name:str(v.name, 80), n:str(v.n, 12), img:imgFor(id, v.img), set:str(v.set, 80),
      setId:ID_RE.test(v.setId || "") ? v.setId : "", lang:LANGS.includes(v.lang) ? v.lang : "", cond:CONDS.includes(v.cond) ? v.cond : "",
      precio:num(v.precio, 0.01, 100000, null)};
  }
  return {items:out};
}

/* ================= API con caché y límite de peticiones ================= */
const mem = new Map();
let active = 0; const queue = [];
function limited(fn){ return new Promise((res, rej) => { const run = () => { active++; fn().then(res, rej).finally(() => { active--; if (queue.length) queue.shift()(); }); }; active < 6 ? run() : queue.push(run); }); }
function api(path, slim){
  if (mem.has(path)) return mem.get(path);
  const key = "tcg2:" + path;
  try { const s = sessionStorage.getItem(key); if (s) { const v = Promise.resolve(JSON.parse(s)); mem.set(path, v); return v; } } catch(e) {}
  const get = opt => fetch(API + path, opt).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  const p = limited(() => get({}).catch(() => get({cache:"reload"})))
    .then(v => { v = slim ? slim(v) : v; try { sessionStorage.setItem(key, JSON.stringify(v)); } catch(e) {} return v; });
  mem.set(path, p); p.catch(() => mem.delete(path));
  return p;
}
const pos = v => typeof v === "number" && v > 0 ? v : null;
function slimCard(d){
  const cm = d.pricing?.cardmarket || {};
  return {id:d.id, name:d.name, n:d.localId, img:imgFor(d.id, d.image), rar:d.rarity || "", ill:d.illustrator || "",
    set:{id:d.set?.id, name:d.set?.name, total:d.set?.cardCount?.official}, cmId:cm.idProduct || null,
    cm:{low:pos(cm.low) ?? pos(cm["low-holo"]), trend:pos(cm.trend) ?? pos(cm["trend-holo"]), avg30:pos(cm.avg30) ?? pos(cm["avg30-holo"]), avg7:pos(cm.avg7) ?? pos(cm["avg7-holo"])},
    upd:cm.updated || ""};
}
const CARDS = {};
const getCard = id => api("/cards/" + encodeURIComponent(id), slimCard).then(c => (CARDS[id] = c, c));
const getSet = id => api("/sets/" + encodeURIComponent(id), d => ({id:d.id, name:d.name, logo:safeImg(d.logo), date:d.releaseDate || "", serie:d.serie,
  count:d.cardCount, cards:(d.cards || []).map(c => ({id:c.id, name:c.name, n:c.localId, img:imgFor(c.id, c.image)}))}));
const getSeries = () => api("/series", d => d);
const getSerie = id => api("/series/" + encodeURIComponent(id), d => ({id:d.id, name:d.name, date:d.releaseDate || "",
  sets:(d.sets || []).map(s => ({id:s.id, name:s.name, logo:safeImg(s.logo), total:s.cardCount?.total, official:s.cardCount?.official}))}));
const search = (q, page) => api(`/cards?name=like:${encodeURIComponent(q)}&pagination:page=${page}&pagination:itemsPerPage=60`, d =>
  d.map(c => ({id:c.id, name:c.name, n:c.localId, img:imgFor(c.id, c.image)})));

/* ================= precios ================= */
function basePrice(c){ if (!c?.cm) return null; return c.cm[CFG.precioBase] ?? c.cm.trend ?? c.cm.low ?? c.cm.avg30 ?? null; }
function priceOf(c, item){
  if (item?.precio > 0) return Math.round(item.precio * 100) / 100;
  const b = basePrice(c); if (b == null) return null;
  return Math.max(Number(CFG.precioMinimo) || 0, Math.ceil(b * (1 + Number(CFG.margen)) * 100 - 1e-6) / 100);
}
const stock = id => INV.items[id]?.q || 0;

/* ================= datos de la tienda ================= */
async function loadJSON(path, def){
  try { const r = await fetch(path + "?v=" + Date.now(), {cache:"no-store"}); if (!r.ok) throw 0; return await r.json(); }
  catch(e){ return def; }
}
async function loadShop(){
  LIVE_CFG = cleanCfg(await loadJSON("data/config.json", {}));
  LIVE_INV = cleanInv(await loadJSON("data/inventario.json", {items:{}}));
  applyDrafts();
}
function applyDrafts(){
  const dc = seller ? ls.get("cfg-draft", null) : null, di = seller ? ls.get("inv-draft", null) : null;
  CFG = dc ? cleanCfg(dc) : {...LIVE_CFG};
  INV = cleanInv(di || LIVE_INV);
  $("#brandName").textContent = CFG.nombre; document.title = CFG.nombre;
  $("#sellerBar").hidden = !seller;
  const dirty = !!(ls.get("cfg-draft", null) || ls.get("inv-draft", null));
  $("#pendingTxt").textContent = dirty ? "cambios sin publicar" : "todo publicado";
}
function saveInvDraft(){ ls.set("inv-draft", INV); applyDrafts(); }

/* ================= piezas de interfaz ================= */
function art(c, q){
  const alt = `${c.name} ${c.n || ""}`.trim();
  return c.img ? `<img src="${esc(c.img)}/${q}.webp" alt="${esc(alt)}" loading="lazy" decoding="async" data-fallback>` :
    `<div class="ph">${esc(c.name)}<small>${esc(c.n || "")}</small><small>Sin imagen todavía</small></div>`;
}
document.addEventListener("error", e => {
  const im = e.target; if (im.tagName !== "IMG" || !im.hasAttribute("data-fallback")) return;
  if (!im.dataset.tried && /\/(low|high)\.webp$/.test(im.src)) { im.dataset.tried = 1; im.src = im.src.replace(/webp$/, "png"); return; }
  const d = document.createElement("div"); d.className = "ph"; d.textContent = im.alt; im.replaceWith(d);
}, true);

function tile(c, opt = {}){
  const q = stock(c.id), item = INV.items[c.id];
  const setName = opt.setName || item?.set || "";
  let action = "";
  if (seller) action = `<div class="stock-edit"><button type="button" data-stock="${esc(c.id)}|-1" aria-label="Quitar del stock">−</button><span>${q} en stock</span><button type="button" data-stock="${esc(c.id)}|1" aria-label="Añadir al stock">+</button></div>`;
  else if (q) action = `<button class="btn sm red" type="button" data-want="${esc(c.id)}">Añadir</button>`;
  return `<article class="tile" data-card="${esc(c.id)}">
    <button class="art" type="button" data-open="${esc(c.id)}" aria-label="Ver ${esc(c.name)}">${art(c, "low")}</button>
    <div class="t-name" title="${esc(c.name)}">${esc(c.name)}</div>
    <div class="t-sub">${esc([c.n && "#" + c.n, setName].filter(Boolean).join(" · "))}</div>
    <div class="t-row"><span class="price load" data-price="${esc(c.id)}"></span>
      ${q ? `<span class="badge ok">${q} disp.</span>` : opt.showNo ? `<span class="badge no">No disponible</span>` : ""}</div>
    ${action}</article>`;
}
/* rellena precios cuando las cartas se ven en pantalla */
const priceObserver = new IntersectionObserver(entries => {
  for (const en of entries) {
    if (!en.isIntersecting) continue;
    const el = en.target; priceObserver.unobserve(el);
    const id = el.dataset.price;
    getCard(id).then(c => { fillPrice(el, c); }).catch(() => { el.className = "price na"; el.textContent = "Sin precio"; });
  }
}, {rootMargin:"300px"});
function fillPrice(el, c){
  const p = priceOf(c, INV.items[c.id]);
  if (p == null) { el.className = "price na"; el.textContent = "Sin precio"; }
  else { el.className = "price"; el.textContent = eur(p); }
  const sub = el.closest(".tile")?.querySelector(".t-sub");
  if (sub && !sub.dataset.done) { sub.dataset.done = 1; const r = rar(c.rar); sub.textContent = [c.n && "#" + c.n, c.set?.name, r].filter(Boolean).join(" · "); }
}
function watchPrices(root){ root.querySelectorAll("[data-price]").forEach(el => priceObserver.observe(el)); }

/* efecto holográfico */
document.addEventListener("pointermove", e => {
  const a = e.target.closest?.(".art"); if (!a) return;
  const r = a.getBoundingClientRect();
  a.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
  a.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
});

/* ================= vistas ================= */
const view = $("#view");
function setNav(k){ document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === k)); }
let routeToken = 0;

async function route(){
  const token = ++routeToken;
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
  const [k, ...rest] = h.split("/"); const arg = rest.join("/");
  closeModal($("#cardModal"));
  window.scrollTo(0, 0);
  if (k === "colecciones") { setNav("colecciones"); return viewCollections(token); }
  if (k === "set") { setNav("colecciones"); return viewSet(arg, token); }
  if (k === "buscar") { setNav(""); return viewSearch(arg, token); }
  if (k === "vendedor") { setNav(""); return viewSeller(); }
  if (k === "carta") { setNav("venta"); viewHome(); return openCard(arg); }
  setNav("venta"); viewHome();
}
window.addEventListener("hashchange", route);

/* ---------- inicio: cartas en venta ---------- */
function stockList(){ return Object.entries(INV.items).filter(([, v]) => v.q > 0).map(([id, v]) => ({id, name:v.name, n:v.n, img:v.img, set:v.set, setId:v.setId})); }
function viewHome(){
  const list = stockList();
  const units = list.reduce((s, c) => s + stock(c.id), 0);
  const sets = [...new Set(list.map(c => c.set).filter(Boolean))].sort();
  const featured = list.length ? list.slice(0, 3) : [];
  view.innerHTML = `
  <section class="hero"><div class="hero-in">
    <div>
      <h1>${esc(CFG.nombre)}</h1>
      <p class="lead">Cartas Pokémon de todas las colecciones. Precios de Cardmarket en directo${CFG.margen ? ` (${esc(BASE_TXT[CFG.precioBase] || CFG.precioBase)} + ${Math.round(CFG.margen * 100)} %)` : ""}. Compra o propón un intercambio.</p>
      ${CFG.aviso ? `<p class="notice">${esc(CFG.aviso)}</p>` : ""}
      <div class="kpis"><div><b>${list.length}</b><span>cartas en venta</span></div><div><b>${units}</b><span>unidades</span></div><div><b>${sets.length}</b><span>colecciones</span></div></div>
      <div class="cta"><button class="btn light" type="button" id="goList">Ver cartas en venta</button><a class="btn y" href="#/colecciones">Explorar colecciones</a></div>
    </div>
    <div class="fan" id="fan" aria-hidden="true"></div>
  </div></section>
  <section class="wrap" id="venta-lista">
    <div class="head"><div><h2>En venta</h2><p>${list.length ? "Toca una carta para ver precio, idioma y estado." : ""}</p></div></div>
    ${list.length ? `<div class="filters">
      <input id="hq" type="search" placeholder="Filtrar por nombre" aria-label="Filtrar cartas en venta">
      <select id="hs" aria-label="Colección"><option value="">Todas las colecciones</option>${sets.map(s => `<option>${esc(s)}</option>`).join("")}</select>
      <select id="ho" aria-label="Ordenar"><option value="new">Recién añadidas</option><option value="pa">Precio: menor a mayor</option><option value="pd">Precio: mayor a menor</option><option value="az">Nombre</option></select>
    </div><div class="grid" id="hgrid"></div><div class="empty" id="hempty" hidden><b>Nada coincide</b>Prueba con otro filtro.</div>`
    : `<div class="empty"><b>Todavía no hay cartas a la venta</b>${seller ? `Ve a <a href="#/colecciones">Colecciones</a> o usa el buscador y pulsa + en las cartas que tengas.` : "Vuelve pronto o explora las colecciones y propón un intercambio."}</div>`}
  </section>`;
  $("#goList").addEventListener("click", () => $("#venta-lista").scrollIntoView({behavior:"smooth"}));
  // abanico del hero
  const fanIds = featured.length ? featured.map(c => c.id) : ["base1-4", "30th-149", "swsh7-215"];
  Promise.all(fanIds.map(id => getCard(id).catch(() => null))).then(cs => {
    const fan = $("#fan"); if (!fan) return;
    if (featured.length) cs.sort((a, b) => (priceOf(b, INV.items[b?.id]) || 0) - (priceOf(a, INV.items[a?.id]) || 0));
    const order = [cs[1], cs[0], cs[2]].filter(Boolean);
    fan.innerHTML = order.map(c => `<div class="fc">${c.img ? `<img src="${esc(c.img)}/high.webp" alt="" data-fallback>` : ""}</div>`).join("");
  });
  if (!list.length) return;
  const draw = () => {
    const q = $("#hq").value.trim().toLowerCase(), s = $("#hs").value, o = $("#ho").value;
    let l = list.filter(c => (!s || c.set === s) && (!q || (c.name || "").toLowerCase().includes(q)));
    if (o === "az") l.sort((a, b) => a.name.localeCompare(b.name, "es"));
    else if (o !== "new") {
      const pr = c => CARDS[c.id] ? priceOf(CARDS[c.id], INV.items[c.id]) : null;
      l.sort((a, b) => o === "pa" ? (pr(a) ?? 1e9) - (pr(b) ?? 1e9) : (pr(b) ?? -1) - (pr(a) ?? -1));
    } else l.reverse();
    $("#hgrid").innerHTML = l.map(c => tile(c, {setName:c.set})).join("");
    $("#hempty").hidden = l.length > 0;
    watchPrices($("#hgrid"));
  };
  ["#hq", "#hs", "#ho"].forEach(s => $(s).addEventListener("input", draw));
  // precarga precios para poder ordenar
  list.forEach(c => getCard(c.id).catch(() => {}));
  draw();
}

/* ---------- colecciones ---------- */
async function viewCollections(token){
  view.innerHTML = `<section class="wrap"><div class="head"><div><h2>Todas las colecciones</h2><p>Desde Base Set hasta hoy. Entra en una para ver todas sus cartas con precio.</p></div></div>
    <div class="filters"><input id="cq" type="search" placeholder="Buscar colección (151, Evolving Skies, Base…)" aria-label="Buscar colección"></div><div id="series"><p class="loading">Cargando colecciones…</p></div></section>`;
  let series;
  try {
    const list = (await getSeries()).filter(s => s.id !== "tcgp");
    series = await Promise.all(list.map(s => getSerie(s.id).catch(() => null)));
  } catch(e) { if (token === routeToken) $("#series").innerHTML = `<div class="empty"><b>No se pudieron cargar las colecciones</b>Revisa tu conexión y recarga.</div>`; return; }
  if (token !== routeToken) return;
  series = series.filter(Boolean).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const haveBySet = {};
  for (const v of Object.values(INV.items)) if (v.q > 0 && v.setId) haveBySet[v.setId] = (haveBySet[v.setId] || 0) + 1;
  const draw = () => {
    const q = $("#cq").value.trim().toLowerCase();
    const html = series.map(s => {
      const sets = s.sets.filter(x => !q || x.name.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)).slice().reverse();
      if (!sets.length) return "";
      return `<div class="serie"><h3>${esc(s.name)} <small>${sets.length} colecciones${s.date ? " · desde " + esc(s.date.slice(0, 4)) : ""}</small></h3>
        <div class="sets">${sets.map(x => `<a class="set" href="#/set/${encodeURIComponent(x.id)}">
          <div class="logo">${x.logo ? `<img src="${esc(x.logo)}.webp" alt="" loading="lazy" data-fallback>` : `<span class="nologo">${esc(x.name)}</span>`}</div>
          <b>${esc(x.name)}</b><span>${x.total ? esc(x.total) + " cartas" : ""}${haveBySet[x.id] ? ` · <span class="have">${haveBySet[x.id]} en venta</span>` : ""}</span></a>`).join("")}</div></div>`;
    }).join("");
    $("#series").innerHTML = html || `<div class="empty"><b>No hay colecciones con ese nombre</b></div>`;
  };
  $("#cq").addEventListener("input", debounce(draw, 150));
  draw();
}

/* ---------- una colección ---------- */
async function viewSet(id, token){
  view.innerHTML = `<section class="wrap"><p class="loading">Cargando colección…</p></section>`;
  let s;
  try { s = await getSet(id); } catch(e) { if (token === routeToken) view.innerHTML = `<section class="wrap"><div class="empty"><b>No se encontró la colección</b><a href="#/colecciones">Volver a colecciones</a></div></section>`; return; }
  if (token !== routeToken) return;
  const have = s.cards.filter(c => stock(c.id) > 0).length;
  view.innerHTML = `<section class="wrap">
    <p class="crumbs"><a href="#/colecciones">Colecciones</a> › ${esc(s.serie?.name || "")}</p>
    <div class="sethead">${s.logo ? `<img src="${esc(s.logo)}.webp" alt="" data-fallback>` : ""}
      <div class="head flat"><div><h2>${esc(s.name)}</h2><p>${s.cards.length} cartas${s.date ? " · " + new Date(s.date + "T12:00").toLocaleDateString("es-ES", {year:"numeric", month:"long"}) : ""}${have ? ` · <b class="have">${have} en venta</b>` : ""}</p></div></div></div>
    <div class="filters"><input id="sq" type="search" placeholder="Filtrar por nombre o número" aria-label="Filtrar cartas">
      <label class="chk"><input type="checkbox" id="sav"${have && !seller ? " checked" : ""}> Solo en venta</label></div>
    <div class="grid" id="sgrid"></div><div class="empty" id="sempty" hidden><b>Ninguna carta coincide</b></div></section>`;
  const draw = () => {
    const q = $("#sq").value.trim().toLowerCase(), av = $("#sav").checked;
    const l = s.cards.filter(c => (!av || stock(c.id) > 0) && (!q || c.name.toLowerCase().includes(q) || c.n.toLowerCase() === q));
    $("#sgrid").innerHTML = l.map(c => tile(c, {setName:s.name, showNo:true})).join("");
    $("#sempty").hidden = l.length > 0;
    watchPrices($("#sgrid"));
  };
  $("#sq").addEventListener("input", debounce(draw, 120)); $("#sav").addEventListener("input", draw);
  draw();
}

/* ---------- búsqueda global ---------- */
async function viewSearch(q, token){
  $("#searchQ").value = q;
  view.innerHTML = `<section class="wrap"><div class="head"><div><h2>Resultados: ${esc(q)}</h2><p>En todas las colecciones. Las disponibles llevan la etiqueta verde.</p></div></div>
    <div class="grid" id="rgrid"></div><p class="loading" id="rload">Buscando…</p><div class="more"><button class="btn ghost" id="rmore" hidden type="button">Ver más</button></div></section>`;
  if (q.trim().length < 2) { $("#rload").textContent = "Escribe al menos 2 letras."; return; }
  let page = 1;
  const load = async () => {
    $("#rload").hidden = false; $("#rmore").hidden = true;
    let r;
    try { r = await search(q.trim(), page); } catch(e) { r = null; }
    if (token !== routeToken) return;
    $("#rload").hidden = true;
    if (!r) { $("#rload").hidden = false; $("#rload").textContent = "No se pudo buscar. Prueba otra vez."; return; }
    if (!r.length && page === 1) { $("#rload").hidden = false; $("#rload").textContent = "No hay cartas con ese nombre. Prueba en inglés (ej. «Charizard», «Umbreon»)."; return; }
    r.sort((a, b) => stock(b.id) - stock(a.id));
    $("#rgrid").insertAdjacentHTML("beforeend", r.map(c => tile(c, {showNo:true})).join(""));
    watchPrices($("#rgrid"));
    $("#rmore").hidden = r.length < 60;
    page++;
  };
  $("#rmore").addEventListener("click", load);
  load();
}
$("#searchForm").addEventListener("submit", e => { e.preventDefault(); const q = $("#searchQ").value.trim(); if (q) location.hash = "#/buscar/" + encodeURIComponent(q); });

/* ================= ficha de carta ================= */
let lastFocus = null;
function openModal(m){ if (!m.hidden) return; lastFocus = document.activeElement; m.hidden = false; document.body.style.overflow = "hidden"; m.querySelector(".x").focus(); }
function closeModal(m){ if (!m || m.hidden) return; m.hidden = true; if ([...document.querySelectorAll(".modal")].every(x => x.hidden)) document.body.style.overflow = ""; lastFocus?.focus?.(); }
document.addEventListener("keydown", e => { if (e.key === "Escape") document.querySelectorAll(".modal:not([hidden])").forEach(closeModal); });

async function openCard(id){
  const body = $("#cmBody");
  body.innerHTML = `<p class="loading">Cargando carta…</p>`;
  openModal($("#cardModal"));
  let c;
  try { c = await getCard(id); } catch(e) { body.innerHTML = `<p class="empty"><b>No se pudo cargar la carta</b>Inténtalo de nuevo.</p>`; return; }
  const item = INV.items[id], q = stock(id), p = priceOf(c, item), b = basePrice(c);
  const rows = [["Más barato", c.cm.low], ["Tendencia", c.cm.trend], ["Media 7 días", c.cm.avg7], ["Media 30 días", c.cm.avg30]].filter(r => r[1] != null);
  body.innerHTML = `<div class="cd">
    <div class="art">${art(c, "high")}</div>
    <div>
      <p class="crumbs">${c.set?.id ? `<a href="#/set/${encodeURIComponent(c.set.id)}">${esc(c.set.name)}</a>` : ""}</p>
      <h2 id="cmTitle">${esc(c.name)}</h2>
      <p class="meta">${esc(["#" + c.n + (c.set?.total ? "/" + c.set.total : ""), rar(c.rar), c.ill && "Ilustración de " + c.ill].filter(Boolean).join(" · "))}</p>
      <div class="pbox">
        <div class="big">${p == null ? "Sin precio" : eur(p)}${q ? `<small>${q} disponible${q > 1 ? "s" : ""}</small>` : ""}</div>
        <p>${item?.precio > 0 ? "Precio fijado por el vendedor." : b != null ? `Cardmarket (${esc(BASE_TXT[CFG.precioBase] || CFG.precioBase)}) ${eur(b)} + ${Math.round(CFG.margen * 100)} %${p > b * (1 + CFG.margen) + 0.01 ? ` · mínimo ${eur(CFG.precioMinimo)}` : ""}` : "Cardmarket aún no tiene precio para esta carta."}</p>
        ${rows.length ? `<table class="ptable"><tbody>${rows.map(r => `<tr><td>Cardmarket · ${r[0]}</td><td>${eur(r[1])}</td></tr>`).join("")}</tbody></table>` : ""}
      </div>
      ${q ? `<div class="tags">${item.lang ? `<span class="badge no">${esc(item.lang)}</span>` : ""}${item.cond ? `<span class="badge no">${esc(item.cond)}</span>` : ""}<span class="badge ok">En venta</span></div>` : `<p class="muted">Ahora mismo no la tengo a la venta.</p>`}
      <div class="acts">
        ${seller ? `<div class="stock-edit grow"><button type="button" data-stock="${esc(id)}|-1" aria-label="Quitar del stock">−</button><span>${q} en stock</span><button type="button" data-stock="${esc(id)}|1" aria-label="Añadir al stock">+</button></div>` : ""}
        ${!seller && q ? `<button class="btn red" type="button" data-want="${esc(id)}">Añadir a mi solicitud</button>` : ""}
        ${!seller ? `<button class="btn ghost" type="button" data-offer="${esc(id)}">La tengo: ofrecerla en intercambio</button>` : ""}
      </div>
      <p class="small"><a href="https://www.cardmarket.com/es/Pokemon/Products/Search?searchString=${encodeURIComponent(c.name)}" target="_blank" rel="noopener">Ver en Cardmarket ↗</a></p>
    </div></div>`;
}

/* ================= solicitud ================= */
function cleanCart(c){
  const out = {want:Object.create(null), offer:Object.create(null)};
  for (const k of ["want", "offer"]) for (const [id, x] of Object.entries(c?.[k] || {})) {
    if (!ID_RE.test(id) || !x || typeof x !== "object") continue;
    const q = Math.floor(num(x.q, 1, 999, 0)); if (!q) continue;
    out[k][id] = {q, name:str(x.name, 80), n:str(x.n, 12), img:imgFor(id, x.img), set:str(x.set, 80)};
  }
  return out;
}
let cart = cleanCart(ls.get("solicitud", {}));
const saveCart = () => { ls.set("solicitud", cart); updateCartN(); };
function updateCartN(){ $("#cartN").textContent = Object.values(cart.want).reduce((a, x) => a + x.q, 0) + Object.values(cart.offer).reduce((a, x) => a + x.q, 0); }
async function brief(id){ const c = await getCard(id); return {name:c.name, n:c.n, img:c.img, set:c.set?.name || ""}; }
async function addWant(id){
  const have = stock(id), cur = cart.want[id]?.q || 0;
  if (cur >= have) { toast("No hay más unidades"); return; }
  cart.want[id] = cart.want[id] || {...(await brief(id)), q:0}; cart.want[id].q++;
  saveCart(); toast(`${cart.want[id].name} añadida a tu solicitud`); if (!$("#cartModal").hidden) renderCart();
}
async function addOffer(id){
  cart.offer[id] = cart.offer[id] || {...(await brief(id)), q:0}; cart.offer[id].q++;
  saveCart(); toast(`${cart.offer[id].name} añadida a tu oferta`);
  if (kind() === "compra") document.querySelector("input[value=cambio]").checked = true;
  renderCart();
}
const kind = () => document.querySelector("input[name=kind]:checked").value;
const cardPriceNow = id => CARDS[id] ? priceOf(CARDS[id], INV.items[id]) : null;
function lineHTML(list, id, x){
  const p = cardPriceNow(id);
  return `<li>${x.img ? `<img src="${esc(x.img)}/low.webp" alt="" data-fallback>` : `<div class="mini"></div>`}
    <div><div class="nm">${esc(x.name)}</div><div class="sub">${esc([x.n && "#" + x.n, x.set].filter(Boolean).join(" · "))}${p != null ? " · " + eur(p) : ""}</div></div>
    <div class="qty"><button type="button" data-q="${list}|${esc(id)}|-1" aria-label="Uno menos">−</button><span>${x.q}</span>
    <button type="button" data-q="${list}|${esc(id)}|1" aria-label="Uno más"${list === "want" && x.q >= stock(id) ? " disabled" : ""}>+</button></div></li>`;
}
function total(box){ return Object.entries(box).reduce((s, [id, x]) => s + (cardPriceNow(id) || 0) * x.q, 0); }
function renderCart(){
  for (const id in cart.want) { const st = stock(id); if (!st) delete cart.want[id]; else if (cart.want[id].q > st) cart.want[id].q = st; }
  const k = kind(), w = Object.entries(cart.want), o = Object.entries(cart.offer);
  $("#wantList").innerHTML = w.length ? w.map(([id, x]) => lineHTML("want", id, x)).join("") : `<li class="none">Aún no has elegido cartas. Pulsa «Añadir» en las que estén en venta.</li>`;
  $("#wantTot").textContent = eur(total(cart.want));
  $("#offerBox").hidden = k === "compra"; $("#moneyRow").hidden = k !== "mixto";
  $("#offerList").innerHTML = o.length ? o.map(([id, x]) => lineHTML("offer", id, x)).join("") : `<li class="none">Busca abajo las cartas que ofreces, de cualquier colección.</li>`;
  $("#offerSum").hidden = !o.length; $("#offerTot").textContent = eur(total(cart.offer));
  const missing = [...w, ...o].filter(([id]) => !CARDS[id]);
  if (missing.length) Promise.all(missing.map(([id]) => getCard(id).catch(() => null))).then(() => { if (!$("#cartModal").hidden) renderCart(); });
  updateCartN(); updateSend();
}
function message(){
  const k = kind(), L = [];
  L.push(`¡Hola! Te escribo desde tu tienda "${CFG.nombre}".`, `Propuesta: ${{compra:"COMPRA", cambio:"INTERCAMBIO", mixto:"CARTAS + DINERO"}[k]}`, "", "Quiero:");
  for (const [id, x] of Object.entries(cart.want)) { const p = cardPriceNow(id); L.push(`- ${x.q}x ${x.name} #${x.n} (${x.set})${p != null ? " · " + eur(p) + " c/u" : ""}`); }
  L.push(`Total a precio de tienda: ${eur(total(cart.want))}`);
  if (k !== "compra") {
    L.push("", "Te ofrezco:");
    for (const [id, x] of Object.entries(cart.offer)) { const p = cardPriceNow(id); L.push(`- ${x.q}x ${x.name} #${x.n} (${x.set})${p != null ? " · ref. " + eur(p) : ""}`); }
    const other = $("#otherOffer").value.trim(); if (other) L.push(`- Además: ${other}`);
    const m = parseFloat($("#money").value); if (k === "mixto" && m > 0) L.push(`- Más ${eur(m)} en dinero`);
  }
  L.push("", `Nombre: ${$("#buyer").value.trim()}`, `Contacto: ${$("#contact").value.trim()}`);
  const note = $("#note").value.trim(); if (note) L.push(`Mensaje: ${note}`);
  return L.join("\n");
}
function problem(){
  if (!Object.keys(cart.want).length) return "Elige al menos una carta de las que están en venta.";
  if (kind() !== "compra" && !Object.keys(cart.offer).length && !$("#otherOffer").value.trim()) return "Indica qué ofreces a cambio.";
  if (!$("#buyer").value.trim() || !$("#contact").value.trim()) return "Escribe tu nombre y cómo contactarte.";
  return "";
}
function updateSend(){
  const p = problem(), msg = message(), wa = $("#sendWa"), ml = $("#sendMail");
  const phone = String(CFG.whatsapp || "").replace(/\D/g, "");
  wa.hidden = !phone; ml.hidden = !CFG.email;
  wa.href = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` : "#";
  ml.href = CFG.email ? `mailto:${encodeURIComponent(CFG.email).replace("%40", "@")}?subject=${encodeURIComponent("Solicitud de cartas · " + CFG.nombre)}&body=${encodeURIComponent(msg)}` : "#";
  [wa, ml].forEach(a => a.setAttribute("aria-disabled", p ? "true" : "false"));
  $("#err").hidden = !p; $("#err").textContent = p;
  $("#sendHint").textContent = !phone && !CFG.email ? "Copia el mensaje y envíaselo al vendedor por donde habléis." : CFG.email ? `Si no se abre tu correo, copia el mensaje y envíalo a ${CFG.email}.` : "";
}
$("#cartForm").addEventListener("input", e => { if (e.target.id !== "pickQ") renderCart(); });
$("#cartForm").addEventListener("submit", e => e.preventDefault());
$("#cartBtn").addEventListener("click", () => { renderCart(); openModal($("#cartModal")); });
$("#copyBtn").addEventListener("click", async () => {
  const p = problem(); if (p) { $("#err").hidden = false; $("#err").textContent = p; return; }
  try { await navigator.clipboard.writeText(message()); toast("Mensaje copiado"); } catch(e) { toast("No se pudo copiar"); }
});
$("#clearBtn").addEventListener("click", () => { cart = cleanCart({}); saveCart(); renderCart(); });
$("#pickQ").addEventListener("input", debounce(async () => {
  const q = $("#pickQ").value.trim(), g = $("#pickGrid");
  if (q.length < 3) { g.innerHTML = `<p class="muted small">Escribe al menos 3 letras.</p>`; return; }
  g.innerHTML = `<p class="muted small">Buscando…</p>`;
  try {
    const r = await search(q, 1);
    if ($("#pickQ").value.trim() !== q) return;
    g.innerHTML = r.length ? r.map(c => `<button type="button" data-offer="${esc(c.id)}"><div class="art">${art(c, "low")}</div>${esc(c.name)}<br><span class="muted">#${esc(c.n)} · ${esc(c.id.replace(/-[^-]+$/, ""))}</span></button>`).join("")
      : `<p class="muted small">Sin resultados. Prueba el nombre en inglés.</p>`;
  } catch(e) { g.innerHTML = `<p class="muted small">No se pudo buscar.</p>`; }
}, 300));

/* ================= clics globales ================= */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-open],[data-want],[data-offer],[data-close],[data-q],[data-stock]");
  if (!t) { if (e.target.classList?.contains("modal")) closeModal(e.target); return; }
  if (t.dataset.open) openCard(t.dataset.open);
  if (t.dataset.want) addWant(t.dataset.want);
  if (t.dataset.offer) addOffer(t.dataset.offer);
  if (t.dataset.close !== undefined) closeModal(t.closest(".modal"));
  if (t.dataset.q) {
    const [list, id, d] = t.dataset.q.split("|"); if (list !== "want" && list !== "offer") return;
    const x = cart[list][id]; if (!x) return;
    x.q += Number(d); if (list === "want") x.q = Math.min(x.q, stock(id));
    if (x.q <= 0) delete cart[list][id];
    saveCart(); renderCart();
  }
  if (t.dataset.stock) changeStock(...t.dataset.stock.split("|"));
});

/* ================= modo vendedor (protegido) =================
   Seguridad real: solo se puede cambiar la tienda con una clave de GitHub con permiso de escritura
   en este repositorio. Esa clave se guarda CIFRADA en el navegador (AES-GCM, clave derivada de tu
   contraseña con PBKDF2-SHA256, 600.000 iteraciones). Sin la contraseña no se puede usar. */
let TOKEN = null, REPO = "";           // solo en memoria mientras el panel está desbloqueado
const VAULT = "tienda-vault-v1", FAILS = "tienda-fails";
const IDLE_MS = 30 * 60 * 1000;
let idleTimer = null;
function touchIdle(){ if (!seller) return; clearTimeout(idleTimer); idleTimer = setTimeout(() => { lock(); toast("Panel bloqueado por inactividad"); }, IDLE_MS); }
["pointerdown", "keydown"].forEach(ev => document.addEventListener(ev, touchIdle, {passive:true}));

const enc = new TextEncoder(), dec = new TextDecoder();
const toB64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function deriveKey(pass, salt){
  const base = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2", salt, iterations:600000, hash:"SHA-256"}, base, {name:"AES-GCM", length:256}, false, ["encrypt", "decrypt"]);
}
async function sealVault(token, repo, pass){
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(pass, salt);
  const ct = await crypto.subtle.encrypt({name:"AES-GCM", iv}, key, enc.encode(JSON.stringify({token, repo})));
  ls.set(VAULT, {v:1, salt:toB64(salt), iv:toB64(iv), ct:toB64(ct)});
}
async function openVault(pass){
  const v = ls.get(VAULT, null); if (!v) throw new Error("sin acceso");
  const key = await deriveKey(pass, fromB64(v.salt));
  const pt = await crypto.subtle.decrypt({name:"AES-GCM", iv:fromB64(v.iv)}, key, fromB64(v.ct));
  return JSON.parse(dec.decode(pt));
}
function gh(path, token, opt = {}){
  return fetch("https://api.github.com" + path, {...opt, cache:"no-store", referrerPolicy:"no-referrer",
    headers:{"Authorization":"Bearer " + token, "Accept":"application/vnd.github+json", "X-GitHub-Api-Version":"2022-11-28", ...(opt.headers || {})}});
}
async function verifyToken(token, repo){
  if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(token)) throw new Error("Eso no parece una clave de GitHub (empieza por github_pat_).");
  if (!REPO_RE.test(repo)) throw new Error("Repositorio no válido.");
  const r = await gh(`/repos/${repo}`, token);
  if (r.status === 401) throw new Error("GitHub dice que la clave no es válida o ha caducado.");
  if (!r.ok) throw new Error("La clave no tiene acceso a " + repo + ".");
  const d = await r.json();
  if (!d.permissions?.push) throw new Error("La clave no tiene permiso de escritura en " + repo + ".");
}
function lock(){
  TOKEN = null; REPO = ""; seller = false; clearTimeout(idleTimer);
  applyDrafts();
  if (/^#\/?vendedor/.test(location.hash)) viewSeller(); else route();
}
$("#sellerExit").addEventListener("click", lock);

function repoGuess(){
  if (CFG.repo) return CFG.repo;
  const m = location.hostname.match(/^([^.]+)\.github\.io$/);
  const p = location.pathname.split("/").filter(Boolean)[0];
  return m && p ? `${m[1]}/${p}` : "";
}
function failWait(){ const f = ls.get(FAILS, {n:0, t:0}); const wait = f.n >= 5 ? Math.min(300, 15 * 2 ** (f.n - 5)) * 1000 : 0; return Math.max(0, f.t + wait - Date.now()); }

function viewSeller(){
  if (TOKEN) return viewPanel();
  const hasVault = !!ls.get(VAULT, null);
  view.innerHTML = `<section class="wrap narrow"><div class="panel lockbox">
    <svg class="lock-ic" viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="21" width="30" height="22" rx="5" fill="currentColor"/><path d="M15 21v-6a9 9 0 0 1 18 0v6" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="24" cy="31" r="3.4" fill="#fff"/><rect x="22.4" y="31" width="3.2" height="6.5" rx="1.6" fill="#fff"/></svg>
    ${hasVault ? `<h2>Acceso vendedor</h2><p class="muted">Introduce tu contraseña para desbloquear el panel.</p>
      <form id="unlockForm" class="lockform">
        <label class="f">Contraseña <input id="pw" type="password" autocomplete="current-password" required></label>
        <p class="err" id="lockErr" hidden></p>
        <button class="btn red" id="unlockBtn" type="submit">Entrar</button>
      </form>
      <details class="small muted"><summary>¿Olvidaste la contraseña o cambias de clave?</summary>
        <p>Borra el acceso guardado en este navegador y vuelve a configurarlo con una clave de GitHub. Conviene también revocar la clave antigua en <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener noreferrer">GitHub ↗</a>.</p>
        <button class="btn ghost sm" type="button" id="resetVault">Borrar acceso de este navegador</button></details>`
    : `<h2>Configura tu acceso</h2>
      <p class="muted">Solo tú puedes cambiar la tienda: hace falta una clave de GitHub con permiso sobre tu repositorio. Se guardará <b>cifrada</b> en este navegador y la protegerás con tu contraseña.</p>
      <ol class="steps"><li>Abre <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">crear clave en GitHub ↗</a> (Fine-grained token).</li>
        <li>Nombre «tienda», <b>Expiration</b> 90 días. En <i>Repository access</i> → <b>Only select repositories</b> → <b>${esc(repoGuess() || "tu repositorio")}</b>.</li>
        <li><i>Permissions → Repository permissions</i> → <b>Contents: Read and write</b> (nada más). <i>Generate token</i> y cópiala.</li></ol>
      <form id="setupForm" class="lockform">
        <label class="f">Clave de GitHub <input id="tk" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…" required></label>
        <label class="f">Repositorio <input id="rp" value="${esc(repoGuess())}" spellcheck="false" required></label>
        <label class="f">Crea una contraseña (mínimo 10 caracteres) <input id="pw1" type="password" autocomplete="new-password" minlength="10" required></label>
        <label class="f">Repite la contraseña <input id="pw2" type="password" autocomplete="new-password" minlength="10" required></label>
        <p class="err" id="lockErr" hidden></p>
        <button class="btn red" id="setupBtn" type="submit">Guardar y entrar</button>
      </form>`}
  </div></section>`;
  const err = t => { const e = $("#lockErr"); e.hidden = !t; e.textContent = t || ""; };
  if (hasVault) {
    $("#pw").focus();
    $("#resetVault").addEventListener("click", () => { ls.del(VAULT); ls.del(FAILS); viewSeller(); toast("Acceso borrado de este navegador"); });
    $("#unlockForm").addEventListener("submit", async e => {
      e.preventDefault();
      const w = failWait(); if (w) { err(`Demasiados intentos. Espera ${Math.ceil(w / 1000)} s.`); return; }
      const btn = $("#unlockBtn"); btn.disabled = true; btn.textContent = "Comprobando…"; err("");
      try {
        const v = await openVault($("#pw").value);
        ls.del(FAILS);
        try { await verifyToken(v.token, v.repo); }
        catch(x) { err(x.message + " Crea una clave nueva y vuelve a configurar el acceso."); btn.disabled = false; btn.textContent = "Entrar"; return; }
        TOKEN = v.token; REPO = v.repo; seller = true; applyDrafts(); touchIdle(); viewPanel(); toast("Panel desbloqueado");
      } catch(x) {
        const f = ls.get(FAILS, {n:0, t:0}); ls.set(FAILS, {n:f.n + 1, t:Date.now()});
        err("Contraseña incorrecta."); $("#pw").value = ""; $("#pw").focus();
      }
      btn.disabled = false; btn.textContent = "Entrar";
    });
  } else {
    $("#tk").focus();
    $("#setupForm").addEventListener("submit", async e => {
      e.preventDefault();
      const tk = $("#tk").value.trim(), rp = $("#rp").value.trim(), p1 = $("#pw1").value, p2 = $("#pw2").value;
      if (p1.length < 10) return err("La contraseña debe tener al menos 10 caracteres.");
      if (p1 !== p2) return err("Las contraseñas no coinciden.");
      const btn = $("#setupBtn"); btn.disabled = true; btn.textContent = "Comprobando con GitHub…"; err("");
      try {
        await verifyToken(tk, rp);
        await sealVault(tk, rp, p1);
        TOKEN = tk; REPO = rp; seller = true; applyDrafts(); touchIdle(); viewPanel(); toast("Acceso configurado");
      } catch(x) { err(x.message || "No se pudo comprobar la clave."); btn.disabled = false; btn.textContent = "Guardar y entrar"; }
    });
  }
}

async function changeStock(id, d){
  if (!seller || !TOKEN) return;
  const it = INV.items[id] || {q:0};
  if (!it.name) { try { const c = await getCard(id); Object.assign(it, {name:c.name, n:c.n, img:c.img, set:c.set?.name || "", setId:c.set?.id || ""}); } catch(e) { toast("No se pudo leer la carta"); return; } }
  it.q = Math.min(999, Math.max(0, (it.q || 0) + Number(d)));
  if (!it.lang) it.lang = "Español";
  if (!it.cond) it.cond = "Near Mint";
  if (it.q === 0 && !it.precio) delete INV.items[id]; else INV.items[id] = it;
  saveInvDraft();
  document.querySelectorAll(`[data-stock^="${CSS.escape(id)}|"]`).forEach(b => { const s = b.parentElement.querySelector("span"); if (s) s.textContent = `${it.q} en stock`; });
  const tl = document.querySelector(`.tile[data-card="${CSS.escape(id)}"] .badge`);
  if (tl) { tl.className = "badge " + (it.q ? "ok" : "no"); tl.textContent = it.q ? `${it.q} disp.` : "No disponible"; }
  toast(`${it.name}: ${it.q} en stock`);
}

function viewPanel(){
  const items = Object.entries(INV.items).sort((a, b) => (a[1].set || "").localeCompare(b[1].set || "") || (a[1].name || "").localeCompare(b[1].name || ""));
  const opt = (arr, v) => arr.map(x => `<option${x === v ? " selected" : ""}>${esc(x)}</option>`).join("");
  view.innerHTML = `<section class="wrap">
    <div class="head"><div><h2>Panel del vendedor</h2><p>Los cambios se guardan en este navegador hasta que pulses «Publicar cambios». Repositorio: <b>${esc(REPO)}</b></p></div>
      <button class="btn ghost" type="button" id="lockBtn">Bloquear panel</button></div>

    <div class="panel"><h3>1 · Añade tus cartas</h3>
      <p>Con el panel desbloqueado, cada carta de la web tiene botones <b>−</b> / <b>+</b> para tu stock. Búscala arriba o entra en <a href="#/colecciones">Colecciones</a>.</p></div>

    <div class="panel"><h3>2 · Tu stock (${items.filter(([, v]) => v.q > 0).length} cartas)</h3>
      ${items.length ? `<table class="stock-t"><thead><tr><th></th><th>Carta</th><th>Cant.</th><th>Idioma</th><th>Estado</th><th>Precio fijo €</th></tr></thead><tbody>
      ${items.map(([id, v]) => `<tr data-row="${esc(id)}"><td>${v.img ? `<img src="${esc(v.img)}/low.webp" alt="" data-fallback>` : ""}</td>
        <td><b>${esc(v.name)}</b><br><span class="muted small">#${esc(v.n)} · ${esc(v.set)}</span></td>
        <td><input class="n" type="number" min="0" max="999" step="1" value="${Number(v.q) || 0}" data-f="q" aria-label="Cantidad"></td>
        <td><select data-f="lang" aria-label="Idioma">${opt(LANGS, v.lang)}</select></td>
        <td><select data-f="cond" aria-label="Estado">${opt(CONDS, v.cond)}</select></td>
        <td><input class="pm" type="number" min="0" max="100000" step="0.01" value="${Number(v.precio) > 0 ? Number(v.precio) : ""}" placeholder="auto" data-f="precio" aria-label="Precio fijo"></td></tr>`).join("")}
      </tbody></table><p class="muted small">Deja «Precio fijo» vacío para usar Cardmarket + margen. Pon 0 en cantidad para quitarla.</p>`
      : `<p class="muted">Aún no has añadido cartas.</p>`}
    </div>

    <div class="panel"><h3>3 · Configuración</h3><div class="cfg">
      <label class="f">Nombre de la tienda <input id="c_nombre" maxlength="60" value="${esc(CFG.nombre)}"></label>
      <label class="f">WhatsApp (con prefijo, ej. 34600111222) <input id="c_whatsapp" inputmode="tel" maxlength="16" value="${esc(CFG.whatsapp)}"></label>
      <label class="f">Email (opcional) <input id="c_email" type="email" maxlength="120" value="${esc(CFG.email)}"></label>
      <label class="f">Margen sobre Cardmarket (%) <input id="c_margen" type="number" min="0" max="200" step="0.5" value="${Math.round(CFG.margen * 1000) / 10}"></label>
      <label class="f">Precio de referencia <select id="c_precioBase">${Object.entries(BASE_TXT).map(([k, t]) => `<option value="${k}"${k === CFG.precioBase ? " selected" : ""}>${esc(t[0].toUpperCase() + t.slice(1))}</option>`).join("")}</select></label>
      <label class="f">Precio mínimo por carta (€) <input id="c_precioMinimo" type="number" min="0" max="1000" step="0.05" value="${CFG.precioMinimo}"></label>
      <label class="f span">Aviso en portada (envíos, pagos…) <input id="c_aviso" maxlength="200" value="${esc(CFG.aviso)}"></label>
    </div></div>

    <div class="panel"><h3>4 · Publicar</h3>
      <div class="pub"><button class="btn red" id="pubBtn" type="button">Publicar cambios</button>
        <button class="btn ghost" id="discardBtn" type="button">Descartar cambios</button>
        <span class="status" id="pubStatus"></span></div>
      <p class="muted small">La web tarda 1–2 minutos en mostrar los cambios. El panel se bloquea solo tras 30 minutos sin usarlo.</p>
    </div></section>`;

  $("#lockBtn").addEventListener("click", lock);
  view.querySelectorAll("[data-row]").forEach(tr => tr.addEventListener("input", e => {
    const id = tr.dataset.row, f = e.target.dataset.f, it = INV.items[id]; if (!it || !f) return;
    if (f === "q") it.q = Math.min(999, Math.max(0, parseInt(e.target.value) || 0));
    else if (f === "precio") { const v = parseFloat(e.target.value); it.precio = v > 0 && v <= 100000 ? Math.round(v * 100) / 100 : null; }
    else if (f === "lang" && LANGS.includes(e.target.value)) it.lang = e.target.value;
    else if (f === "cond" && CONDS.includes(e.target.value)) it.cond = e.target.value;
    saveInvDraft();
  }));
  const cfgFields = ["nombre", "whatsapp", "email", "margen", "precioBase", "precioMinimo", "aviso"];
  cfgFields.forEach(k => $("#c_" + k).addEventListener("input", () => {
    const d = {...CFG};
    for (const f of cfgFields) { const v = $("#c_" + f).value; d[f] = f === "margen" ? (parseFloat(v) || 0) / 100 : f === "precioMinimo" ? (parseFloat(v) || 0) : v.trim(); }
    ls.set("cfg-draft", cleanCfg(d)); applyDrafts();
  }));
  $("#discardBtn").addEventListener("click", () => { ls.del("inv-draft"); ls.del("cfg-draft"); applyDrafts(); viewPanel(); toast("Cambios descartados"); });
  $("#pubBtn").addEventListener("click", publish);
}

const b64 = s => { const bytes = enc.encode(s); let bin = ""; bytes.forEach(b => bin += String.fromCharCode(b)); return btoa(bin); };
async function putFile(path, obj){
  const url = `/repos/${REPO}/contents/${path}`;
  const cur = await gh(url, TOKEN);
  if (cur.status === 401) throw new Error("La clave ha caducado o se ha revocado. Bloquea el panel y configura una clave nueva.");
  const sha = cur.ok ? (await cur.json()).sha : undefined;
  const r = await gh(url, TOKEN, {method:"PUT", body:JSON.stringify({message:"Actualizar " + path + " desde el panel", content:b64(JSON.stringify(obj, null, 1) + "\n"), sha})});
  if (!r.ok) throw new Error(r.status === 403 || r.status === 404 ? "La clave no tiene permiso de escritura en el repositorio. En GitHub edita la clave: «Only select repositories» → " + REPO.split("/")[1] + " y «Contents: Read and write». Después bloquea el panel, borra el acceso y configúralo con la clave nueva." : "GitHub respondió " + r.status);
}
async function publish(){
  if (!TOKEN) return lock();
  const st = $("#pubStatus");
  st.className = "status"; st.textContent = "Publicando…"; $("#pubBtn").disabled = true;
  try {
    const items = cleanInv({items:INV.items}).items;
    for (const id in items) if (!(items[id].q > 0 || items[id].precio)) delete items[id];
    const cfg = cleanCfg({...CFG, repo:REPO});
    await putFile("data/inventario.json", {actualizado:new Date().toISOString(), items});
    await putFile("data/config.json", cfg);
    LIVE_INV = {items}; LIVE_CFG = cfg; ls.del("inv-draft"); ls.del("cfg-draft"); applyDrafts();
    st.className = "status ok"; st.textContent = "¡Publicado! En 1–2 minutos lo verá todo el mundo.";
  } catch(e) { st.className = "status bad"; st.textContent = e.message || "No se pudo publicar."; }
  $("#pubBtn").disabled = false;
}

/* ================= arranque ================= */
if (window.top !== window.self) { try { window.top.location = window.location.href; } catch(e) { document.body.textContent = ""; } }
updateCartN();
loadShop().then(route);
}
