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
let seller = !!ls.get("vendedor", false);

/* ================= API con caché y límite de peticiones ================= */
const mem = new Map();
let active = 0; const queue = [];
function limited(fn){ return new Promise((res, rej) => { const run = () => { active++; fn().then(res, rej).finally(() => { active--; if (queue.length) queue.shift()(); }); }; active < 6 ? run() : queue.push(run); }); }
function api(path, slim){
  if (mem.has(path)) return mem.get(path);
  const key = "tcg1:" + path;
  try { const s = sessionStorage.getItem(key); if (s) { const v = Promise.resolve(JSON.parse(s)); mem.set(path, v); return v; } } catch(e) {}
  const p = limited(() => fetch(API + path).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }))
    .then(v => { v = slim ? slim(v) : v; try { sessionStorage.setItem(key, JSON.stringify(v)); } catch(e) {} return v; });
  mem.set(path, p); p.catch(() => mem.delete(path));
  return p;
}
const pos = v => typeof v === "number" && v > 0 ? v : null;
function slimCard(d){
  const cm = d.pricing?.cardmarket || {};
  return {id:d.id, name:d.name, n:d.localId, img:d.image || "", rar:d.rarity || "", ill:d.illustrator || "",
    set:{id:d.set?.id, name:d.set?.name, total:d.set?.cardCount?.official}, cmId:cm.idProduct || null,
    cm:{low:pos(cm.low) ?? pos(cm["low-holo"]), trend:pos(cm.trend) ?? pos(cm["trend-holo"]), avg30:pos(cm.avg30) ?? pos(cm["avg30-holo"]), avg7:pos(cm.avg7) ?? pos(cm["avg7-holo"])},
    upd:cm.updated || ""};
}
const CARDS = {};
const getCard = id => api("/cards/" + encodeURIComponent(id), slimCard).then(c => (CARDS[id] = c, c));
const getSet = id => api("/sets/" + encodeURIComponent(id), d => ({id:d.id, name:d.name, logo:d.logo || "", date:d.releaseDate || "", serie:d.serie,
  count:d.cardCount, cards:(d.cards || []).map(c => ({id:c.id, name:c.name, n:c.localId, img:c.image || ""}))}));
const getSeries = () => api("/series", d => d);
const getSerie = id => api("/series/" + encodeURIComponent(id), d => ({id:d.id, name:d.name, date:d.releaseDate || "",
  sets:(d.sets || []).map(s => ({id:s.id, name:s.name, logo:s.logo || "", total:s.cardCount?.total, official:s.cardCount?.official}))}));
const search = (q, page) => api(`/cards?name=like:${encodeURIComponent(q)}&pagination:page=${page}&pagination:itemsPerPage=60`, d =>
  d.map(c => ({id:c.id, name:c.name, n:c.localId, img:c.image || ""})));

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
  LIVE_CFG = {...DEF_CFG, ...(await loadJSON("data/config.json", {}))};
  LIVE_INV = await loadJSON("data/inventario.json", {items:{}});
  LIVE_INV.items ||= {};
  applyDrafts();
}
function applyDrafts(){
  const dc = seller && ls.get("cfg-draft", null), di = seller && ls.get("inv-draft", null);
  CFG = {...LIVE_CFG, ...(dc || {})};
  INV = di ? {items:{...di.items}} : {items:{...LIVE_INV.items}};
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
      <div class="head" style="margin:0"><div><h2>${esc(s.name)}</h2><p>${s.cards.length} cartas${s.date ? " · " + new Date(s.date + "T12:00").toLocaleDateString("es-ES", {year:"numeric", month:"long"}) : ""}${have ? ` · <b class="have">${have} en venta</b>` : ""}</p></div></div></div>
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
        ${seller ? `<div class="stock-edit" style="flex:1 1 220px"><button type="button" data-stock="${esc(id)}|-1" aria-label="Quitar del stock">−</button><span>${q} en stock</span><button type="button" data-stock="${esc(id)}|1" aria-label="Añadir al stock">+</button></div>` : ""}
        ${!seller && q ? `<button class="btn red" type="button" data-want="${esc(id)}">Añadir a mi solicitud</button>` : ""}
        ${!seller ? `<button class="btn ghost" type="button" data-offer="${esc(id)}">La tengo: ofrecerla en intercambio</button>` : ""}
      </div>
      <p class="small"><a href="https://www.cardmarket.com/es/Pokemon/Products/Search?searchString=${encodeURIComponent(c.name)}" target="_blank" rel="noopener">Ver en Cardmarket ↗</a></p>
    </div></div>`;
}

/* ================= solicitud ================= */
let cart = ls.get("solicitud", {want:{}, offer:{}});
cart.want ||= {}; cart.offer ||= {};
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
$("#clearBtn").addEventListener("click", () => { cart = {want:{}, offer:{}}; saveCart(); renderCart(); });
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
    const [list, id, d] = t.dataset.q.split("|"), x = cart[list][id]; if (!x) return;
    x.q += Number(d); if (list === "want") x.q = Math.min(x.q, stock(id));
    if (x.q <= 0) delete cart[list][id];
    saveCart(); renderCart();
  }
  if (t.dataset.stock) changeStock(...t.dataset.stock.split("|"));
});

/* ================= modo vendedor ================= */
async function changeStock(id, d){
  const it = INV.items[id] || {q:0};
  if (!it.name) { try { const c = await getCard(id); Object.assign(it, {name:c.name, n:c.n, img:c.img, set:c.set?.name || "", setId:c.set?.id || ""}); } catch(e) { toast("No se pudo leer la carta"); return; } }
  it.q = Math.max(0, (it.q || 0) + Number(d));
  if (!it.lang) it.lang = "Español";
  if (!it.cond) it.cond = "Near Mint";
  if (it.q === 0 && !it.precio) delete INV.items[id]; else INV.items[id] = it;
  saveInvDraft();
  document.querySelectorAll(`[data-stock^="${CSS.escape(id)}|"]`).forEach(b => { const s = b.parentElement.querySelector("span"); if (s) s.textContent = `${it.q} en stock`; });
  const tl = document.querySelector(`.tile[data-card="${CSS.escape(id)}"] .badge`);
  if (tl) { tl.className = "badge " + (it.q ? "ok" : "no"); tl.textContent = it.q ? `${it.q} disp.` : "No disponible"; }
  toast(`${it.name}: ${it.q} en stock`);
}
$("#sellerExit").addEventListener("click", () => { seller = false; ls.set("vendedor", false); applyDrafts(); route(); });

function repoGuess(){
  if (CFG.repo) return CFG.repo;
  const m = location.hostname.match(/^([^.]+)\.github\.io$/);
  const p = location.pathname.split("/").filter(Boolean)[0];
  return m && p ? `${m[1]}/${p}` : "";
}
function viewSeller(){
  seller = true; ls.set("vendedor", true); applyDrafts();
  const token = ls.get("gh-token", "");
  const items = Object.entries(INV.items).sort((a, b) => (a[1].set || "").localeCompare(b[1].set || "") || (a[1].name || "").localeCompare(b[1].name || ""));
  const opt = (arr, v) => arr.map(x => `<option${x === v ? " selected" : ""}>${esc(x)}</option>`).join("");
  view.innerHTML = `<section class="wrap">
    <div class="head"><div><h2>Panel del vendedor</h2><p>Gestiona tu stock y la configuración. Los cambios se guardan en este navegador hasta que pulses «Publicar».</p></div></div>

    <div class="panel"><h3>1 · Añade tus cartas</h3>
      <p>Mientras estés en modo vendedor, cada carta de la web tiene botones <b>−</b> / <b>+</b> para tu stock. Búscala arriba o entra en <a href="#/colecciones">Colecciones</a>.</p></div>

    <div class="panel"><h3>2 · Tu stock (${items.filter(([, v]) => v.q > 0).length} cartas)</h3>
      ${items.length ? `<table class="stock-t"><thead><tr><th></th><th>Carta</th><th>Cant.</th><th>Idioma</th><th>Estado</th><th>Precio fijo €</th></tr></thead><tbody>
      ${items.map(([id, v]) => `<tr data-row="${esc(id)}"><td>${v.img ? `<img src="${esc(v.img)}/low.webp" alt="" data-fallback>` : ""}</td>
        <td><b>${esc(v.name)}</b><br><span class="muted small">#${esc(v.n)} · ${esc(v.set)}</span></td>
        <td><input class="n" type="number" min="0" step="1" value="${Number(v.q) || 0}" data-f="q" aria-label="Cantidad"></td>
        <td><select data-f="lang" aria-label="Idioma">${opt(LANGS, v.lang)}</select></td>
        <td><select data-f="cond" aria-label="Estado">${opt(CONDS, v.cond)}</select></td>
        <td><input class="pm" type="number" min="0" step="0.01" value="${v.precio || ""}" placeholder="auto" data-f="precio" aria-label="Precio fijo"></td></tr>`).join("")}
      </tbody></table><p class="muted small">Deja «Precio fijo» vacío para usar Cardmarket + margen. Pon 0 en cantidad para quitarla.</p>`
      : `<p class="muted">Aún no has añadido cartas.</p>`}
    </div>

    <div class="panel"><h3>3 · Configuración</h3><div class="cfg">
      <label class="f">Nombre de la tienda <input id="c_nombre" value="${esc(CFG.nombre)}"></label>
      <label class="f">WhatsApp (con prefijo, ej. 34600111222) <input id="c_whatsapp" inputmode="tel" value="${esc(CFG.whatsapp)}"></label>
      <label class="f">Email (opcional) <input id="c_email" type="email" value="${esc(CFG.email)}"></label>
      <label class="f">Margen sobre Cardmarket (%) <input id="c_margen" type="number" min="0" step="0.5" value="${Math.round(CFG.margen * 1000) / 10}"></label>
      <label class="f">Precio de referencia <select id="c_precioBase">${Object.entries(BASE_TXT).map(([k, t]) => `<option value="${k}"${k === CFG.precioBase ? " selected" : ""}>${esc(t[0].toUpperCase() + t.slice(1))}</option>`).join("")}</select></label>
      <label class="f">Precio mínimo por carta (€) <input id="c_precioMinimo" type="number" min="0" step="0.05" value="${CFG.precioMinimo}"></label>
      <label class="f" style="grid-column:1/-1">Aviso en portada (envíos, pagos…) <input id="c_aviso" value="${esc(CFG.aviso)}"></label>
    </div></div>

    <div class="panel"><h3>4 · Publicar</h3>
      <p>Para guardar los cambios en la web necesitas una clave de GitHub (solo la primera vez en este navegador):</p>
      <ol class="steps"><li>Abre <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">crear token en GitHub ↗</a>.</li>
        <li>Nombre: «tienda». En <i>Repository access</i> elige <b>Only select repositories</b> → <b>${esc(repoGuess() || "tu repositorio")}</b>.</li>
        <li>En <i>Permissions → Repository permissions</i> pon <b>Contents: Read and write</b>. Pulsa <i>Generate token</i>, cópialo y pégalo aquí.</li></ol>
      <div class="cfg" style="margin-top:8px">
        <label class="f">Clave (token) de GitHub <input id="ghToken" type="password" autocomplete="off" value="${esc(token)}" placeholder="github_pat_…"></label>
        <label class="f">Repositorio <input id="ghRepo" value="${esc(repoGuess())}" placeholder="usuario/repositorio"></label>
      </div>
      <div class="pub"><button class="btn red" id="pubBtn" type="button">Publicar cambios</button>
        <button class="btn ghost" id="discardBtn" type="button">Descartar cambios</button>
        <span class="status" id="pubStatus"></span></div>
      <p class="muted small">La web tarda 1–2 minutos en mostrar los cambios tras publicar. La clave se guarda solo en este navegador.</p>
    </div></section>`;

  view.querySelectorAll("[data-row]").forEach(tr => tr.addEventListener("input", e => {
    const id = tr.dataset.row, f = e.target.dataset.f, it = INV.items[id]; if (!it || !f) return;
    it[f] = f === "q" ? Math.max(0, parseInt(e.target.value) || 0) : f === "precio" ? (parseFloat(e.target.value) > 0 ? parseFloat(e.target.value) : null) : e.target.value;
    saveInvDraft();
  }));
  const cfgFields = ["nombre", "whatsapp", "email", "margen", "precioBase", "precioMinimo", "aviso"];
  cfgFields.forEach(k => $("#c_" + k).addEventListener("input", () => {
    const d = {...CFG};
    for (const f of cfgFields) { const v = $("#c_" + f).value; d[f] = f === "margen" ? (parseFloat(v) || 0) / 100 : f === "precioMinimo" ? (parseFloat(v) || 0) : v.trim(); }
    ls.set("cfg-draft", d); applyDrafts();
  }));
  $("#ghToken").addEventListener("input", e => ls.set("gh-token", e.target.value.trim()));
  $("#discardBtn").addEventListener("click", () => { ls.del("inv-draft"); ls.del("cfg-draft"); applyDrafts(); viewSeller(); toast("Cambios descartados"); });
  $("#pubBtn").addEventListener("click", publish);
}

const b64 = s => { const bytes = new TextEncoder().encode(s); let bin = ""; bytes.forEach(b => bin += String.fromCharCode(b)); return btoa(bin); };
async function putFile(repo, token, path, obj){
  const url = `https://api.github.com/repos/${repo}/contents/${path}`;
  const h = {"Authorization":"Bearer " + token, "Accept":"application/vnd.github+json"};
  const cur = await fetch(url + "?t=" + Date.now(), {headers:h});
  if (cur.status === 401 || cur.status === 403) throw new Error("La clave no es válida o no tiene permiso de escritura.");
  const sha = cur.ok ? (await cur.json()).sha : undefined;
  const r = await fetch(url, {method:"PUT", headers:h, body:JSON.stringify({message:"Actualizar " + path + " desde el panel", content:b64(JSON.stringify(obj, null, 1) + "\n"), sha})});
  if (!r.ok) throw new Error(r.status === 404 ? "No encuentro el repositorio. Revisa el nombre y que la clave tenga acceso a él." : "GitHub respondió " + r.status);
}
async function publish(){
  const st = $("#pubStatus"), token = $("#ghToken").value.trim(), repo = $("#ghRepo").value.trim();
  if (!token || !/^[\w.-]+\/[\w.-]+$/.test(repo)) { st.className = "status bad"; st.textContent = "Falta la clave o el repositorio."; return; }
  st.className = "status"; st.textContent = "Publicando…"; $("#pubBtn").disabled = true;
  try {
    const items = {}; for (const [id, v] of Object.entries(INV.items)) if (v.q > 0 || v.precio) items[id] = v;
    const cfg = {...CFG, repo};
    await putFile(repo, token, "data/inventario.json", {actualizado:new Date().toISOString(), items});
    await putFile(repo, token, "data/config.json", cfg);
    LIVE_INV = {items}; LIVE_CFG = cfg; ls.del("inv-draft"); ls.del("cfg-draft"); applyDrafts();
    st.className = "status ok"; st.textContent = "¡Publicado! En 1–2 minutos lo verá todo el mundo.";
  } catch(e) { st.className = "status bad"; st.textContent = e.message || "No se pudo publicar."; }
  $("#pubBtn").disabled = false;
}

/* ================= arranque ================= */
updateCartN();
loadShop().then(route);
}
