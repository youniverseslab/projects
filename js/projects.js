// PROjects · la app (lista, ficha, guardado en GitHub). Cómo está hecha: README.md
(() => {
"use strict";
const REPO = "youniverseslab/projects-datos", BRANCH = "main", FILE = "proyectos.json";
const API = "https://api.github.com/repos/" + REPO + "/contents/", SKEY = "yv-projects-token";
const ESTADOS = [["idea", "Idea"], ["desarrollo", "En desarrollo"], ["pulir", "Pulir"], ["estable", "Estable"], ["pausado", "En pausa"], ["archivado", "Archivado"]];
// orden de los botones del lateral
const ORDEN_FILTRO = ["estable", "pulir", "desarrollo", "idea", "pausado", "archivado"];
const PRIORIDADES = [["alta", "Alta"], ["media", "Media"], ["baja", "Baja"]];
// Ramas por defecto (se guardan en la lista y se pueden renombrar, añadir y quitar)
const RAMAS_BASE = [["lab", "YOUNIVERSES Lab"], ["diosdepiloto", "diosdepiloto Dev"], ["yiouyi", "yiouyi"], ["otros", "Otros"]];
const RAMAS = () => (data && data.ramas && data.ramas.length ? data.ramas.map((r) => [r.id, r.nombre]) : RAMAS_BASE);
const ramaDe = (gid) => ((data.grupos.find((g) => g.id === gid) || {}).rama) || "lab";
const nombreDe = (lista, v) => (lista.find((x) => x[0] === v) || [v, v])[1];
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const hoy = () => new Date().toISOString().slice(0, 10);
let token = null, sha = null, data = null, guardado = "", editando = null;
const filtros = { identidad: "", estado: "", prioridad: "", curso: "" };
let vista = { q: "", agrupar: "grupo", modo: "tarjetas" };
// Dónde vive la lista: «github» (repo privado, con clave; uso del Lab) o «local» (solo en este navegador, sin cuenta).
// En los dos casos queda una copia en el dispositivo (yv-projects-copia) para abrirla sin conexión y no perder cambios.
const COPIA = "yv-projects-copia", FUENTE = "yv-projects-fuente";
let fuente = "github";
try { fuente = localStorage.getItem(FUENTE) === "local" ? "local" : "github"; } catch {}
const leerCopia = () => { try { const c = JSON.parse(localStorage.getItem(COPIA) || "null"); return c && c.data && c.fuente === fuente ? c : null; } catch { return null; } };
const guardarCopia = () => { if (!data) return; try { localStorage.setItem(COPIA, JSON.stringify({ fuente, sha, base: guardado, data, fecha: new Date().toISOString() })); } catch {} };
const borrarCopia = () => { try { localStorage.removeItem(COPIA); } catch {} };
const PLANTILLA = () => ({ version: 1, actualizado: hoy(), ramas: [{ id: "personal", nombre: "Personal" }, { id: "trabajo", nombre: "Trabajo" }, { id: "otros", nombre: "Otros" }], grupos: [{ id: "general", nombre: "General", rama: "personal" }, { id: "ideas", nombre: "Ideas", rama: "otros" }], proyectos: [] });
const normalizar = (x) => { x.grupos = x.grupos || []; x.proyectos = x.proyectos || []; return x; };
try { token = localStorage.getItem(SKEY); vista.agrupar = localStorage.getItem("yv-projects-agrupar") || "grupo"; vista.modo = localStorage.getItem("yv-projects-modo") === "lista" ? "lista" : "tarjetas"; } catch {}

const gh = (method, path, body) => fetch(API + path, { method, cache: "no-store",
  headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
  body: body ? JSON.stringify(body) : undefined }).then(async (r) => {
  if (r.status === 401) { salir("La clave no es válida o ha caducado." + (data ? " Tus cambios siguen guardados en este dispositivo: pon una clave nueva para subirlos." : "")); throw new Error("Clave no válida"); }
  const j = await r.json().catch(() => null); if (!r.ok) { const e = new Error((j && j.message) || "Error " + r.status); e.status = r.status; throw e; } return j; });
const b64 = (s) => btoa(unescape(encodeURIComponent(s)));
const unb64 = (b) => decodeURIComponent(escape(atob(String(b).replace(/\s/g, ""))));

// Salir: quita la clave. La copia local solo se borra si se pide (botón «Salir»); si la clave falla, se conserva.
function salir(msg, borrar) { try { localStorage.removeItem(SKEY); if (borrar) { localStorage.removeItem(FUENTE); borrarCopia(); } } catch {} if (borrar) fuente = "github"; token = null; $("#v-app").hidden = $("#v-bar").hidden = true; $("#v-login").hidden = false; $("#msg-login").textContent = msg || ""; }
function estado(t) { $("#estado").textContent = t; }
function cambiado() {
  if (!data) return;
  if (fuente === "local") { guardado = JSON.stringify(data); guardarCopia(); $("#b-guardar").hidden = true; estado("Guardado en este navegador"); return; }
  $("#b-guardar").hidden = false;
  const sucio = JSON.stringify(data) !== guardado; $("#b-guardar").disabled = !sucio;
  estado(sucio ? (navigator.onLine ? "Cambios sin guardar" : "Sin conexión: los cambios se quedan en este dispositivo hasta que vuelva internet") : "Todo guardado");
  guardarCopia();
}

function selector(id, clave, lista, todos) {
  const el = $(id);
  el.innerHTML = `<option value="">${todos}</option>` + lista.map(([v, l]) => `<option value="${v}"${filtros[clave] === v ? " selected" : ""}>${l}</option>`).join("");
  el.value = filtros[clave]; el.classList.toggle("activo", !!filtros[clave]);
}
const ICONOS = {
  instagram: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor"/><path d="M10 9.2v5.6l4.8-2.8z" fill="var(--panel,#fff)"/></svg>',
};
function tarjeta(p) {
  const i = data.proyectos.indexOf(p);
  const url = /^https?:\/\//.test(p.url || "") ? p.url : "";
  const ok = (u) => /^https?:\/\//.test(u || "");
  const redes = Object.entries(p.redes || {}).filter(([k, u]) => ICONOS[k] && ok(u))
    .map(([k, u]) => `<a class="red" href="${esc(u)}" target="_blank" rel="noopener" title="${k === "instagram" ? "Instagram" : "YouTube"}" aria-label="${k === "instagram" ? "Instagram" : "YouTube"}">${ICONOS[k]}</a>`).join("");
  return `<div class="tj${p.en_curso ? " encurso" : ""}" role="button" tabindex="0" data-i="${i}">
    <span class="fila"><span class="pri pri-${esc(p.prioridad)}" title="Prioridad ${esc(nombreDe(PRIORIDADES, p.prioridad))}"></span><b>${esc(p.nombre)}</b>${notaTotal(p) ? `<span class="nota" title="Valoración">${notaTotal(p)}/20</span>` : ""}<span class="est est-${esc(p.estado)}">${esc(nombreDe(ESTADOS, p.estado))}</span></span>
    ${p.en_curso ? `<span class="curso" title="${esc(textoCurso(p))}">${esc(textoCurso(p))}</span>` : ""}
    ${p.siguiente && p.siguiente !== "—" ? `<span class="sig">${esc(p.siguiente)}</span>` : ""}
    <span class="fila"><span class="ide">${esc(p.identidad === "lab" && nombreDe(RAMAS(), "lab") === "YOUNIVERSES Lab" ? "Lab" : nombreDe(RAMAS(), p.identidad))}</span><span class="donde">${esc(p.donde)}</span>${(p.tareas || []).length ? `<span class="prog" title="Tareas hechas">${p.tareas.filter((t) => t.hecha).length}/${p.tareas.length} tareas</span>` : ""}${redes}${url ? `<a class="ir" href="${esc(url)}" target="_blank" rel="noopener" title="Abrir ${esc(url)}">Abrir ↗</a>` : ""}</span>
  </div>`;
}
function fila(p) {
  const i = data.proyectos.indexOf(p), url = /^https?:\/\//.test(p.url || "") ? p.url : "", nt = notaTotal(p), ts = p.tareas || [];
  return `<div class="fl${p.en_curso ? " encurso" : ""}" role="button" tabindex="0" data-i="${i}">
    <span class="pri pri-${esc(p.prioridad)}" title="Prioridad ${esc(nombreDe(PRIORIDADES, p.prioridad))}"></span>
    <span class="fl-n"><b>${esc(p.nombre)}</b>${p.en_curso ? `<span class="curso" title="${esc(textoCurso(p))}">En curso</span>` : ""}</span>
    <span class="fl-s">${p.siguiente && p.siguiente !== "—" ? esc(p.siguiente) : ""}</span>
    <span class="fl-m">${ts.length ? `<span class="prog" title="Tareas hechas">${ts.filter((t) => t.hecha).length}/${ts.length}</span>` : ""}${nt ? `<span class="nota" title="Valoración">${nt}/20</span>` : ""}</span>
    <span class="est est-${esc(p.estado)}">${esc(nombreDe(ESTADOS, p.estado))}</span>
    <span class="fl-a">${url ? `<a class="ir" href="${esc(url)}" target="_blank" rel="noopener" title="Abrir ${esc(url)}">Abrir ↗</a>` : ""}</span>
  </div>`;
}
const textoCurso = (p) => { const c = p.en_curso || {}; return "En curso" + (c.quien ? " · " + c.quien : "") + (c.desde ? " · desde el " + fechaBonita(c.desde) : ""); };
function pintar() {
  document.querySelectorAll("[data-modo]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.modo === vista.modo));
  selector("#f-identidad", "identidad", RAMAS(), "Rama");
  selector("#f-prioridad", "prioridad", PRIORIDADES, "Prioridad");
  $("#agrupar").value = vista.agrupar;
  const ps = data.proyectos;
  const base = filtros.identidad ? ps.filter((p) => p.identidad === filtros.identidad) : ps;
  const vivos = base.filter((p) => p.estado !== "archivado");
  const cuenta = (k, v) => base.filter((p) => p[k] === v).length;
  const bt = (clave, v, n, l) => `<button type="button" class="${filtros[clave] === v ? "on" : ""}" data-f="${clave}" data-v="${v}" aria-pressed="${filtros[clave] === v}"><b>${n}</b>${l}</button>`;
  const bt2 = (clave, v, n, l) => `<button type="button" class="${filtros[clave] === v ? "on" : ""}" data-f="${clave}" data-v="${v}" aria-pressed="${filtros[clave] === v}"><span>${l}</span><b>${n}</b></button>`;
  $("#resumen").innerHTML = bt2("prioridad", "alta", vivos.filter((p) => p.prioridad === "alta").length, "Prioridad alta") + bt2("curso", "1", vivos.filter((p) => p.en_curso).length, "En curso") + '<span class="sep"></span>'
    + bt2("estado", "", vivos.length, "Todos") + ORDEN_FILTRO.map((v) => bt2("estado", v, cuenta("estado", v), nombreDe(ESTADOS, v))).join("");
  const q = vista.q.toLowerCase();
  const vis = ps.filter((p) => Object.entries(filtros).every(([k, v]) => !v || (k === "curso" ? !!p.en_curso : p[k] === v)) &&
    (filtros.estado === "archivado" || p.estado !== "archivado") &&
    (!q || [p.nombre, p.siguiente, p.notas, p.donde, ...Object.values(p.idea || {}), ...(p.tareas || []).map((t) => t.texto), ...(p.diario || []).map((d) => d.texto), ...(p.docs || []).map((d) => d.nombre + " " + d.enlace)].join(" ").toLowerCase().includes(q)));
  const seccion = (n, xs) => `<section class="grupo"><h2>${esc(n)} <small>${xs.length}</small></h2>${vista.modo === "lista" ? `<div class="filas">${xs.map(fila).join("")}</div>` : `<div class="tarjetas">${xs.map(tarjeta).join("")}</div>`}</section>`;
  let html = "";
  if (vista.agrupar === "grupo") {
    for (const [r, rn] of RAMAS()) {
      const deRama = vis.filter((p) => ramaDe(p.grupo) === r || (!data.grupos.some((g) => g.id === p.grupo) && (p.identidad || "lab") === r));
      if (!deRama.length) continue;
      const subs = data.grupos.filter((g) => (g.rama || "lab") === r).map((g) => [g.nombre, deRama.filter((p) => p.grupo === g.id)]);
      const sueltos = deRama.filter((p) => !data.grupos.some((g) => g.id === p.grupo));
      if (sueltos.length) subs.push(["Sin grupo", sueltos]);
      html += `<section class="rama"><h2>${esc(rn)} <small>${deRama.length}</small></h2>${subs.filter(([, xs]) => xs.length).map(([n, xs]) => seccion(n, xs)).join("")}</section>`;
    }
  } else {
    if (vista.agrupar === "valoracion") {
      const tramo = (p) => { const n = notaTotal(p); return n >= 16 ? "a" : n >= 11 ? "b" : n ? "c" : "d"; };
      const orden = (xs) => xs.slice().sort((x, y) => notaTotal(y) - notaTotal(x));
      html = [["a", "16 a 20 · las más fuertes"], ["b", "11 a 15"], ["c", "10 o menos"], ["d", "Sin valorar"]].map(([v, l]) => [l, orden(vis.filter((p) => tramo(p) === v))]).filter(([, xs]) => xs.length).map(([n, xs]) => seccion(n, xs)).join("");
    } else {
    const lista = { estado: ESTADOS, prioridad: PRIORIDADES, identidad: RAMAS() }[vista.agrupar];
    html = lista.map(([v, l]) => [l, vis.filter((p) => p[vista.agrupar] === v)]).filter(([, xs]) => xs.length).map(([n, xs]) => seccion(n, xs)).join("");
    }
  }
  $("#lista").innerHTML = html || '<p class="vacio">No hay proyectos con estos filtros.</p>';
}

/* --- ficha de un proyecto: pestañas Resumen, Idea, Tareas, Diario y Docs --- */
const fp = $("#f-proy"), dlg = $("#d-proy"), fi = dlg.querySelector(".fi");
const opciones = (lista, v) => lista.map(([k, l]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(l)}</option>`).join("");
const PESTANAS = [["resumen", "Resumen"], ["idea", "Idea"], ["tareas", "Tareas"], ["diario", "Diario"], ["docs", "Docs"]];
const IDEA = [["que", "Qué es"], ["problema", "Qué problema resuelve"], ["publico", "Para quién"], ["diferencia", "Qué la diferencia"], ["competencia", "Competencia"]];
const VALOR = [["necesidad", "Necesidad real"], ["hueco", "Hueco (poco cubierto)"], ["encaje", "Encaje con los valores"], ["viable", "Viable en el Lab"]];
const NOTAS_LEGADO = "notas"; // el campo antiguo se conserva y se ve al principio del diario
let b = null, pestana = "resumen", modo = "leer", antesEditar = null;
const copia = (o) => JSON.parse(JSON.stringify(o));
const pendientes = (p) => (p.tareas || []).filter((t) => !t.hecha && t.texto);
const notaTotal = (p) => { const v = p.valoracion || {}; const ns = VALOR.map(([k]) => +v[k] || 0); return ns.some(Boolean) ? ns.reduce((a, x) => a + x, 0) : 0; };
const enlaceDoc = (e) => /^https?:\/\//.test(e || "") ? e : (e ? "https://github.com/" + REPO + "/blob/" + BRANCH + "/" + String(e).replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/") : "");
const fechaBonita = (f) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(f || ""); return m ? `${+m[3]}/${+m[2]}/${m[1]}` : (f || ""); };
const vacia = (k, p) => ({ resumen: false,
  idea: !IDEA.some(([c]) => (p.idea || {})[c]) && !notaTotal(p),
  tareas: !(p.tareas || []).length, diario: !(p.diario || []).length && !p[NOTAS_LEGADO], docs: !(p.docs || []).length })[k];
const cuentaPestana = (k, p) => k === "tareas" && (p.tareas || []).length ? `${(p.tareas || []).filter((t) => t.hecha).length}/${p.tareas.length}`
  : k === "diario" && (p.diario || []).length ? String(p.diario.length) : k === "docs" && (p.docs || []).length ? String(p.docs.length) : k === "idea" && notaTotal(p) ? notaTotal(p) + "/20" : "";

function abrir(i, enEdicion) {
  editando = i; b = copia(data.proyectos[i]); pestana = "resumen";
  ponerModo(enEdicion ? "editar" : "leer");
  if (!dlg.open) dlg.showModal();
}
function ponerModo(m) {
  modo = m; fi.classList.toggle("leer", m === "leer"); fi.classList.toggle("editar", m === "editar");
  if (m === "editar") { antesEditar = copia(b); rellenarForm(); }
  pintarFicha();
}
function pintarFicha() {
  $("#d-titulo").textContent = b.nombre || "Proyecto nuevo";
  const nt = notaTotal(b);
  $("#fi-chips").innerHTML = `<span class="pri pri-${esc(b.prioridad)}" title="Prioridad ${esc(nombreDe(PRIORIDADES, b.prioridad))}"></span><span class="est est-${esc(b.estado)}">${esc(nombreDe(ESTADOS, b.estado))}</span>${nt ? `<span class="nota" title="Valoración">${nt}/20</span>` : ""}`;
  $("#fi-tabs").innerHTML = PESTANAS.map(([k, l]) => { const c = cuentaPestana(k, b);
    return `<button type="button" role="tab" id="tab-${k}" aria-controls="pan-${k}" aria-selected="${k === pestana}" tabindex="${k === pestana ? 0 : -1}" data-tab="${k}" class="${modo === "leer" && vacia(k, b) ? "vacia" : ""}">${l}${c ? ` <small>${esc(c)}</small>` : ""}</button>`; }).join("");
  fp.querySelectorAll(".fi-pan").forEach((s) => { s.id = "pan-" + s.dataset.pan; s.setAttribute("aria-labelledby", "tab-" + s.dataset.pan); s.hidden = s.dataset.pan !== pestana; });
  $("#fi-fecha").textContent = b.actualizado ? "Actualizado el " + fechaBonita(b.actualizado) : "";
  $("#sig-aviso").hidden = !pendientes(b).length; fp.siguiente.disabled = !!pendientes(b).length;
  if (pendientes(b).length) fp.siguiente.value = pendientes(b)[0].texto;
  verResumen(); verIdea(); verTareas(); verDiario(); verDocs();
}
function verResumen() {
  const p = b, ok = (u) => /^https?:\/\//.test(u || "");
  const redes = Object.entries(p.redes || {}).filter(([k, u]) => ICONOS[k] && ok(u)).map(([k, u]) => `<a class="red" href="${esc(u)}" target="_blank" rel="noopener" aria-label="${k === "instagram" ? "Instagram" : "YouTube"}">${ICONOS[k]}</a>`).join("");
  const todas = pendientes(p), sig = todas.length ? todas[0].texto : p.siguiente, pend = todas.slice(1, 4), ult = (p.diario || [])[0];
  const grupo = (data.grupos.find((g) => g.id === p.grupo) || {}).nombre || "Sin grupo";
  $("#ver-resumen").innerHTML =
    (p.en_curso ? `<div class="fi-curso"><span>${esc(textoCurso(p))}</span><button class="btn" type="button" data-curso="quitar">Ya no está en curso</button></div>` : "")
    + (sig && sig !== "—" ? `<div class="fi-dato"><span>Siguiente paso</span><p class="fi-sig">${esc(sig)}</p></div>` : "")
    + `<div class="fi-dato"><span>Rama y grupo</span><p>${esc(nombreDe(RAMAS(), ramaDe(p.grupo)))} · ${esc(grupo)}</p></div>`
    + (p.donde ? `<div class="fi-dato"><span>Dónde está</span><p>${esc(p.donde)}</p></div>` : "")
    + (ok(p.url) || redes ? `<div class="fi-dato"><span>Enlaces</span><div class="fi-links">${ok(p.url) ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">Abrir ↗</a>` : ""}${redes}</div></div>` : "")
    + (pend.length ? `<div class="fi-dato"><span>Después</span><ul class="fi-mini">${pend.map((t) => `<li>${esc(t.texto)}</li>`).join("")}</ul></div>` : "")
    + (ult ? `<div class="fi-dato"><span>Último en el diario · ${esc(fechaBonita(ult.fecha))}</span><p>${esc(ult.texto)}</p></div>` : "")
    + (p.en_curso ? "" : `<button class="btn fi-poner" type="button" data-curso="poner" title="Avisa de que se está trabajando en este proyecto (desde este ${esc(dispositivo())})">Marcar «en curso»</button>`);
}
function barras(v) { return VALOR.map(([k, l]) => { const n = +(v || {})[k] || 0; return `<div><span>${l}</span><i aria-hidden="true">${[1, 2, 3, 4, 5].map((x) => `<b class="${x <= n ? "on" : ""}"></b>`).join("")}</i><em>${n || "–"}</em></div>`; }).join(""); }
function verIdea() {
  const i = b.idea || {}, nt = notaTotal(b);
  const txt = IDEA.filter(([k]) => i[k]).map(([k, l]) => `<div class="fi-dato"><span>${l}</span><p>${esc(i[k])}</p></div>`).join("");
  $("#ver-idea").innerHTML = (txt || '<p class="fi-vacio">Aún no hay nada de la idea. Pulsa «Editar» para describirla.</p>')
    + (nt ? `<p class="fi-sub">Valoración</p><div class="val">${barras(b.valoracion)}<div class="tot"><span>Total</span><i></i><em>${nt}/20</em></div></div>` : "");
}
function verTareas() {
  const ts = b.tareas || [], hechas = ts.filter((t) => t.hecha).length;
  $("#lst-tareas").innerHTML = (ts.length ? `<p class="fi-prog">${hechas} de ${ts.length} hechas · la primera pendiente es el siguiente paso</p>` : '<p class="fi-vacio">Sin tareas. La primera que quede pendiente pasará a ser el «siguiente paso».</p>')
    + ts.map((t, k) => modo === "editar"
      ? `<div class="ta${t.hecha ? " hecha" : ""}"><input type="checkbox" data-th="${k}" ${t.hecha ? "checked" : ""} aria-label="Hecha"><input class="t-txt" data-tt="${k}" value="${esc(t.texto)}" aria-label="Tarea"><button class="btn" type="button" data-tm="-1" data-k="${k}" aria-label="Subir">↑</button><button class="btn" type="button" data-tm="1" data-k="${k}" aria-label="Bajar">↓</button><button class="btn del" type="button" data-tb="${k}" aria-label="Quitar">✕</button></div>`
      : `<div class="ta${t.hecha ? " hecha" : ""}"><input type="checkbox" id="ta-${k}" data-th="${k}" ${t.hecha ? "checked" : ""}><label for="ta-${k}">${esc(t.texto)}</label></div>`).join("");
}
function verDiario() {
  const ds = b.diario || [], n = b[NOTAS_LEGADO];
  $("#lst-diario").innerHTML = modo === "editar"
    ? `<label>Notas<textarea data-notas>${esc(n || "")}</textarea></label>` + ds.map((d, k) => `<div class="en-edi"><input type="date" data-df="${k}" value="${esc(d.fecha)}" aria-label="Fecha"><button class="btn del" type="button" data-db="${k}" aria-label="Quitar">✕</button><textarea data-dt="${k}" aria-label="Texto">${esc(d.texto)}</textarea></div>`).join("")
    : (n ? `<div class="ent notas"><time>Notas</time><p>${esc(n)}</p></div>` : "") + ds.map((d) => `<div class="ent"><time datetime="${esc(d.fecha)}">${esc(fechaBonita(d.fecha))}</time><p>${esc(d.texto)}</p></div>`).join("")
      + (!n && !ds.length ? '<p class="fi-vacio">El diario está vacío.</p>' : "");
}
function verDocs() {
  const ds = b.docs || [];
  $("#lst-docs").innerHTML = ds.length ? ds.map((d, k) => modo === "editar"
    ? `<div class="dc"><input data-dn="${k}" value="${esc(d.nombre)}" aria-label="Nombre"><input data-de="${k}" value="${esc(d.enlace)}" aria-label="Enlace o ruta"><button class="btn del" type="button" data-dcb="${k}" aria-label="Quitar">✕</button></div>`
    : `<div class="dc"><div><a href="${esc(enlaceDoc(d.enlace))}" target="_blank" rel="noopener">${esc(d.nombre || d.enlace)} ↗</a><br><small>${esc(d.enlace)}</small></div></div>`).join("")
    : '<p class="fi-vacio">Sin documentos. Añade conversaciones de ideas/ o historial/, repos o enlaces.</p>';
}
function rellenarForm() {
  const p = b;
  fp.nombre.value = p.nombre || ""; fp.siguiente.value = p.siguiente || ""; fp.donde.value = p.donde || ""; fp.url.value = p.url || ""; fp.instagram.value = (p.redes || {}).instagram || ""; fp.youtube.value = (p.redes || {}).youtube || "";
  fp.grupo.innerHTML = RAMAS().map(([r, rn]) => { const gs = data.grupos.filter((g) => (g.rama || "lab") === r); return gs.length ? `<optgroup label="${esc(rn)}">${opciones(gs.map((g) => [g.id, g.nombre]), p.grupo)}</optgroup>` : ""; }).join("");
  fp.estado.innerHTML = opciones(ESTADOS, p.estado); fp.prioridad.innerHTML = opciones(PRIORIDADES, p.prioridad);
  for (const [k] of IDEA) fp["i-" + k].value = (p.idea || {})[k] || "";
  $("#edi-val").innerHTML = VALOR.map(([k, l]) => `<label>${l}<select data-val="${k}">${opciones([["", "—"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]], String((p.valoracion || {})[k] || ""))}</select></label>`).join("");
}
function leerForm() { // del formulario al borrador
  const p = b;
  for (const k of ["nombre", "grupo", "estado", "prioridad", "siguiente", "donde", "url"]) p[k] = fp[k].value.trim();
  const redes = {}; for (const k of ["instagram", "youtube"]) if (fp[k].value.trim()) redes[k] = fp[k].value.trim();
  if (Object.keys(redes).length) p.redes = redes; else delete p.redes;
  const idea = {}; for (const [k] of IDEA) { const v = fp["i-" + k].value.trim(); if (v) idea[k] = v; }
  p.idea = idea;
  const val = {}; $("#edi-val").querySelectorAll("[data-val]").forEach((s) => { if (s.value) val[s.dataset.val] = +s.value; });
  p.valoracion = val;
}
function limpiar(p) { // fuera lo vacío, para que la lista no se llene de campos sin nada
  if (p.tareas) p.tareas = p.tareas.map((t) => ({ texto: String(t.texto || "").trim(), hecha: !!t.hecha })).filter((t) => t.texto);
  if (p.diario) p.diario = p.diario.map((d) => ({ fecha: d.fecha || hoy(), texto: String(d.texto || "").trim() })).filter((d) => d.texto).sort((x, y) => (y.fecha || "").localeCompare(x.fecha || ""));
  if (p.docs) p.docs = p.docs.map((d) => ({ nombre: String(d.nombre || "").trim(), enlace: String(d.enlace || "").trim() })).filter((d) => d.nombre || d.enlace);
  for (const k of ["idea", "valoracion", "redes"]) if (p[k] && !Object.keys(p[k]).length) delete p[k];
  for (const k of ["tareas", "diario", "docs"]) if (p[k] && !p[k].length) delete p[k];
  const pend = pendientes(p); if (pend.length) p.siguiente = pend[0].texto;
  p.identidad = ramaDe(p.grupo);
  return p;
}
function guardarFicha() { // del borrador a la lista
  if (editando == null || !data.proyectos[editando]) return;
  const orig = data.proyectos[editando], nuevo = limpiar(b), eraNuevo = !!orig._nuevo;
  delete nuevo._nuevo;
  const { actualizado: _a, ...x } = orig, { actualizado: _b, ...y } = nuevo;
  if (JSON.stringify(x) !== JSON.stringify(y) || eraNuevo) nuevo.actualizado = hoy();
  data.proyectos[editando] = nuevo; b = copia(nuevo);
  pintar(); cambiado();
}
// pestañas (también con flechas del teclado)
$("#fi-tabs").addEventListener("click", (e) => { const t = e.target.closest("[data-tab]"); if (!t) return; if (modo === "editar") leerForm(); pestana = t.dataset.tab; pintarFicha(); $("#tab-" + pestana).focus(); });
$("#fi-tabs").addEventListener("keydown", (e) => { if (!/^Arrow(Left|Right)$|^Home$|^End$/.test(e.key)) return; e.preventDefault();
  const ks = PESTANAS.map(([k]) => k), i = ks.indexOf(pestana), n = e.key === "Home" ? 0 : e.key === "End" ? ks.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + ks.length) % ks.length;
  if (modo === "editar") leerForm(); pestana = ks[n]; pintarFicha(); $("#tab-" + pestana).focus(); });
// añadir en el momento (también en modo lectura)
const anadir = (lista, obj) => { if (modo === "editar") leerForm(); (b[lista] = b[lista] || []).push(obj); if (modo === "leer") guardarFicha(); pintarFicha(); };
$("#b-add-tarea").addEventListener("click", () => { const v = $("#add-tarea").value.trim(); if (!v) return; $("#add-tarea").value = ""; anadir("tareas", { texto: v, hecha: false }); $("#add-tarea").focus(); });
$("#add-tarea").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("#b-add-tarea").click(); } });
$("#b-add-diario").addEventListener("click", () => { const v = $("#add-diario").value.trim(); if (!v) return; $("#add-diario").value = ""; if (modo === "editar") leerForm(); (b.diario = b.diario || []).unshift({ fecha: hoy(), texto: v }); if (modo === "leer") guardarFicha(); pintarFicha(); });
$("#b-add-doc").addEventListener("click", () => { const n = $("#add-doc-n").value.trim(), e = $("#add-doc-e").value.trim(); if (!n && !e) return; $("#add-doc-n").value = $("#add-doc-e").value = ""; anadir("docs", { nombre: n, enlace: e }); });
// cambios dentro de las listas
fp.addEventListener("change", (e) => { const t = e.target;
  if (t.dataset.th != null) { b.tareas[+t.dataset.th].hecha = t.checked; if (modo === "leer") guardarFicha(); else leerForm(); pintarFicha(); }
  if (t.dataset.df != null) b.diario[+t.dataset.df].fecha = t.value;
});
fp.addEventListener("input", (e) => { const t = e.target, d = t.dataset;
  if (d.tt != null) b.tareas[+d.tt].texto = t.value;
  if (d.dt != null) b.diario[+d.dt].texto = t.value;
  if (d.notas != null) { if (t.value.trim()) b[NOTAS_LEGADO] = t.value; else delete b[NOTAS_LEGADO]; }
  if (d.dn != null) b.docs[+d.dn].nombre = t.value;
  if (d.de != null) b.docs[+d.de].enlace = t.value;
});
const dispositivo = () => (matchMedia("(pointer: coarse)").matches ? "móvil" : "PC");
fp.addEventListener("click", (e) => { const t = e.target.closest("button"); if (!t) return; const d = t.dataset; let hizo = true;
  if (d.curso) { if (d.curso === "poner") b.en_curso = { quien: dispositivo(), desde: hoy() }; else delete b.en_curso; if (modo === "leer") guardarFicha(); pintarFicha(); return; }
  if (d.tm) { const ts = b.tareas, k = +d.k, j = k + +d.tm; if (j >= 0 && j < ts.length) [ts[k], ts[j]] = [ts[j], ts[k]]; }
  else if (d.tb) b.tareas.splice(+d.tb, 1);
  else if (d.db) b.diario.splice(+d.db, 1);
  else if (d.dcb) b.docs.splice(+d.dcb, 1);
  else hizo = false;
  if (hizo) { leerForm(); pintarFicha(); } });
fp.addEventListener("submit", (e) => e.preventDefault());
// botones del pie
$("#b-editar").addEventListener("click", () => ponerModo("editar"));
$("#b-hecho").addEventListener("click", () => { leerForm(); if (!b.nombre) { pestana = "resumen"; pintarFicha(); fp.nombre.focus(); fp.nombre.reportValidity(); return; } guardarFicha(); ponerModo("leer"); });
$("#b-cancelar").addEventListener("click", () => { if (data.proyectos[editando] && data.proyectos[editando]._nuevo) { dlg.close(); return; } b = antesEditar; ponerModo("leer"); });
$("#b-cerrar").addEventListener("click", () => dlg.close());
dlg.addEventListener("cancel", (e) => { if (modo === "editar") { e.preventDefault(); $("#b-cancelar").click(); } }); // Esc en edición = Cancelar
dlg.addEventListener("close", () => {
  const p = data.proyectos[editando];
  if (p && p._nuevo) data.proyectos.splice(editando, 1); // nuevo sin confirmar: se descarta
  editando = null; b = null; pintar(); cambiado();
});
$("#b-borrar").addEventListener("click", () => {
  const p = data.proyectos[editando]; if (!confirm("¿Borrar «" + (p.nombre || "este proyecto") + "»?")) return;
  data.proyectos.splice(editando, 1); editando = null; dlg.close();
});
document.querySelectorAll("[data-mov]").forEach((bt) => bt.addEventListener("click", () => {
  // mueve dentro de su mismo grupo
  const ps = data.proyectos, p = ps[editando], d = +bt.dataset.mov;
  let j = editando + d; while (j >= 0 && j < ps.length && ps[j].grupo !== p.grupo) j += d;
  if (j < 0 || j >= ps.length) return;
  ps.splice(editando, 1); ps.splice(j, 0, p); editando = j; pintar(); cambiado();
}));
$("#b-nuevo").addEventListener("click", () => {
  const g = ((filtros.identidad && data.grupos.find((x) => (x.rama || "lab") === filtros.identidad)) || data.grupos[0] || {}).id || "";
  data.proyectos.unshift({ id: "p-" + Date.now().toString(36), nombre: "", grupo: g, identidad: ramaDe(g), estado: "idea", prioridad: "media", donde: "", url: "", siguiente: "", notas: "", actualizado: hoy(), _nuevo: true });
  abrir(0, true); fp.nombre.focus();
});

/* --- grupos --- */
function pintarGrupos() {
  $("#gr-lista").innerHTML = RAMAS().map(([r, rn], ri) => {
    const filas = data.grupos.map((g, i) => [g, i]).filter(([g]) => (g.rama || "lab") === r).map(([g, i]) => {
      const n = data.proyectos.filter((p) => p.grupo === g.id).length;
      return `<div class="gr-fila"><input value="${esc(g.nombre)}" data-g="${i}" aria-label="Nombre del grupo"><select data-gr="${i}" aria-label="Rama">${opciones(RAMAS(), g.rama || "lab")}</select><button class="btn" type="button" data-gm="-1" data-g="${i}" aria-label="Subir">↑</button><button class="btn" type="button" data-gm="1" data-g="${i}" aria-label="Bajar">↓</button><button class="btn del" type="button" data-gb="${i}" ${n ? `disabled title="Tiene ${n} proyectos"` : ""}>Borrar</button></div>`;
    }).join("");
    const vacia = !data.grupos.some((g) => (g.rama || "lab") === r) && !data.proyectos.some((p) => p.identidad === r);
    return `<div class="gr-cab"><input value="${esc(rn)}" data-rn="${ri}" aria-label="Nombre de la rama"><button class="btn" type="button" data-rm="-1" data-r="${ri}" aria-label="Subir rama">↑</button><button class="btn" type="button" data-rm="1" data-r="${ri}" aria-label="Bajar rama">↓</button><button class="btn del" type="button" data-rb="${ri}" ${vacia ? "" : 'disabled title="Tiene grupos o proyectos"'}>Borrar</button></div>${filas || '<p class="vacio" style="padding:.2rem 0 .6rem">Sin grupos</p>'}`;
  }).join("");
}
const asegurarRamas = () => { if (!data.ramas || !data.ramas.length) data.ramas = RAMAS_BASE.map(([id, nombre]) => ({ id, nombre })); };
$("#b-grupos").addEventListener("click", () => { pintarGrupos(); $("#d-grupos").showModal(); });
$("#gr-hecho").addEventListener("click", () => { $("#d-grupos").close(); pintar(); cambiado(); });
$("#gr-nuevo").addEventListener("click", () => { data.grupos.push({ id: "g-" + Date.now().toString(36), nombre: "Grupo nuevo", rama: filtros.identidad || "lab" }); pintarGrupos(); cambiado(); });
$("#gr-lista").addEventListener("change", (e) => { const i = e.target.dataset.gr; if (i == null) return; const g = data.grupos[+i]; g.rama = e.target.value; data.proyectos.forEach((p) => { if (p.grupo === g.id) p.identidad = g.rama; }); pintarGrupos(); cambiado(); });
$("#gr-lista").addEventListener("input", (e) => {
  const i = e.target.dataset.g; if (i != null) { data.grupos[+i].nombre = e.target.value; cambiado(); }
  const r = e.target.dataset.rn; if (r != null) { asegurarRamas(); data.ramas[+r].nombre = e.target.value; cambiado(); }
});
$("#rama-nueva").addEventListener("click", () => { asegurarRamas(); data.ramas.push({ id: "r-" + Date.now().toString(36), nombre: "Rama nueva" }); pintarGrupos(); cambiado(); });
$("#gr-lista").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return; const gs = data.grupos;
  if (b.dataset.gm) { const i = +b.dataset.g, d = +b.dataset.gm, r = gs[i].rama || "lab"; let j = i + d; while (j >= 0 && j < gs.length && (gs[j].rama || "lab") !== r) j += d; if (j >= 0 && j < gs.length) [gs[i], gs[j]] = [gs[j], gs[i]]; }
  if (b.dataset.gb) gs.splice(+b.dataset.gb, 1);
  if (b.dataset.rm) { asegurarRamas(); const rs = data.ramas, i = +b.dataset.r, j = i + +b.dataset.rm; if (j >= 0 && j < rs.length) [rs[i], rs[j]] = [rs[j], rs[i]]; }
  if (b.dataset.rb) { asegurarRamas(); data.ramas.splice(+b.dataset.rb, 1); }
  pintarGrupos(); cambiado();
});

/* --- datos: exportar, importar y dónde se guarda la lista --- */
function pintarDatos() {
  $("#dt-donde").innerHTML = fuente === "local"
    ? "Tu lista se guarda <b>solo en este navegador</b>, sin cuenta. Exporta una copia de vez en cuando: si borras los datos del navegador, se pierde."
    : "Tu lista se guarda en el repositorio privado <b>" + esc(REPO) + "</b> de GitHub, con una copia en este dispositivo para abrirla sin conexión.";
  $("#dt-borrar").hidden = fuente !== "local";
}
$("#b-datos").addEventListener("click", () => { pintarDatos(); $("#d-datos").showModal(); });
$("#dt-hecho").addEventListener("click", () => $("#d-datos").close());
$("#dt-exportar").addEventListener("click", () => {
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" }));
  a.href = url; a.download = "proyectos-" + hoy() + ".json"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("#dt-importar").addEventListener("click", () => $("#dt-archivo").click());
$("#dt-archivo").addEventListener("change", async (e) => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try {
    const x = JSON.parse(await f.text());
    if (!x || !Array.isArray(x.proyectos) || !Array.isArray(x.grupos || [])) throw new Error("no parece una lista de PROjects");
    if (!confirm("¿Sustituir la lista actual (" + data.proyectos.length + " proyectos) por la del archivo (" + x.proyectos.length + ")?" + (fuente === "github" ? " Se subirá a GitHub al pulsar «Guardar cambios»." : ""))) return;
    data = normalizar(x); pintar(); cambiado(); $("#d-datos").close();
  } catch (err) { alert("No se pudo importar: " + err.message); }
});
$("#dt-borrar").addEventListener("click", () => {
  if (!confirm("¿Borrar la lista de este navegador? No se puede deshacer: exporta antes una copia si la quieres.")) return;
  $("#d-datos").close(); data = null; salir("", true);
});

/* --- inicio: al recargar y al pulsar el logo, la lista vuelve arriba, sin búsqueda ni filtros
   (la vista Tarjetas/Lista y la forma de agrupar se mantienen: son preferencias). --- */
function irAlInicio(suave) {
  Object.keys(filtros).forEach((k) => (filtros[k] = "")); vista.q = ""; $("#q").value = "";
  if (data) pintar();
  scrollTo({ top: 0, behavior: suave ? "smooth" : "auto" });
}
if ("scrollRestoration" in history) history.scrollRestoration = "manual"; // el navegador no devuelve a donde estabas
$("#b-inicio").addEventListener("click", (e) => { e.preventDefault(); irAlInicio(true); });

/* --- filtros y búsqueda --- */
document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-f]");
  if (c) { const k = c.dataset.f, v = c.dataset.v; filtros[k] = (k === "prioridad" || k === "curso") && filtros[k] === v ? "" : v; pintar(); return; }
  const m = e.target.closest("[data-modo]");
  if (m) { vista.modo = m.dataset.modo; try { localStorage.setItem("yv-projects-modo", vista.modo); } catch {} pintar(); return; }
  if (e.target.closest("a")) return;
  const t = e.target.closest(".tj, .fl"); if (t) abrir(+t.dataset.i);
});
$("#f-identidad").addEventListener("change", (e) => { filtros.identidad = e.target.value; pintar(); });
$("#f-prioridad").addEventListener("change", (e) => { filtros.prioridad = e.target.value; pintar(); });
document.addEventListener("keydown", (e) => { const t = e.target.closest && e.target.closest(".tj, .fl"); if (t && e.target === t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrir(+t.dataset.i); } });
$("#q").addEventListener("input", (e) => { vista.q = e.target.value; pintar(); });
$("#agrupar").addEventListener("change", (e) => { vista.agrupar = e.target.value; try { localStorage.setItem("yv-projects-agrupar", vista.agrupar); } catch {} pintar(); });

/* --- guardar y cargar --- */
/* Unir cambios: si la lista cambió en GitHub desde que se cargó (otro dispositivo o un chat), se trae la
   versión nueva y se vuelven a aplicar solo los cambios hechos aquí, ficha a ficha. Solo se pregunta cuando
   la misma ficha (o los grupos) cambió en los dos sitios. «base» es la última versión de GitHub que vio esta página. */
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function unir(base, mio, remoto) {
  const porId = (xs) => new Map((xs || []).map((p) => [p.id, p]));
  const B = porId(base.proyectos), M = porId(mio.proyectos), Rm = porId(remoto.proyectos);
  const res = new Map(Rm), dudas = [];
  for (const [id, m] of M) {
    const b = B.get(id), r = Rm.get(id);
    if (!b) { if (r && !igual(m, r)) dudas.push({ id, nombre: m.nombre, mio: m, suyo: r }); else res.set(id, m); continue; } // nueva aquí
    if (igual(m, b)) continue;                                   // aquí no se tocó: vale la de GitHub
    if (!r) { dudas.push({ id, nombre: m.nombre, mio: m, suyo: null }); continue; }   // tocada aquí y borrada allí
    if (igual(r, b) || igual(r, m)) res.set(id, m); else dudas.push({ id, nombre: m.nombre, mio: m, suyo: r });
  }
  for (const [id, b] of B) if (!M.has(id) && Rm.has(id)) {    // borrada aquí
    if (igual(Rm.get(id), b)) res.delete(id); else dudas.push({ id, nombre: b.nombre, mio: null, suyo: Rm.get(id) });
  }
  // el resto de la lista (grupos, ramas…): igual, campo a campo
  const otros = {};
  for (const k of new Set([...Object.keys(remoto), ...Object.keys(mio)])) {
    if (k === "proyectos" || k === "actualizado") continue;
    if (igual(mio[k], base[k]) || igual(mio[k], remoto[k])) otros[k] = remoto[k];
    else if (igual(remoto[k], base[k])) otros[k] = mio[k];
    else { otros[k] = remoto[k]; dudas.push({ campo: k, nombre: k === "grupos" ? "Ramas y grupos (grupos)" : k === "ramas" ? "Ramas y grupos (ramas)" : k, mio: mio[k], suyo: remoto[k] }); }
  }
  return { res, otros, dudas };
}
function ordenar(base, mio, remoto, res) {
  const ids = (x) => (x.proyectos || []).map((p) => p.id), bo = ids(base), mo = ids(mio), ro = ids(remoto);
  const solo = (a, set) => a.filter((id) => set.has(id));
  const movidoAqui = !igual(solo(mo, new Set(bo)), solo(bo, new Set(mo)));
  const out = solo(movidoAqui ? mo : ro, res);
  for (const lista of movidoAqui ? [ro, mo] : [mo, ro]) lista.forEach((id, k) => {
    if (!res.has(id) || out.includes(id)) return;
    const prev = lista.slice(0, k).reverse().find((x) => out.includes(x));
    out.splice(prev ? out.indexOf(prev) + 1 : 0, 0, id);
  });
  return out.map((id) => res.get(id));
}
async function traerRemoto() { const j = await gh("GET", FILE + "?ref=" + BRANCH); return { sha: j.sha, datos: JSON.parse(unb64(j.content)) }; }
$("#b-guardar").addEventListener("click", async () => {
  const bt = $("#b-guardar"); bt.disabled = true; estado("Guardando…");
  let unido = false;
  try {
    for (let intento = 0; intento < 3; intento++) {
      data.actualizado = hoy();
      try {
        const j = await gh("PUT", FILE, { message: "PROjects: actualiza los proyectos", content: b64(JSON.stringify(data, null, 2) + "\n"), sha: sha || undefined, branch: BRANCH });
        sha = j.content.sha; guardado = JSON.stringify(data); cambiado(); estado(unido ? "Guardado. Tus cambios se han unido con los que había en GitHub." : "Guardado."); return;
      } catch (err) {
        if (!(err.status === 409 || err.status === 422 || /sha|match/i.test(err.message))) throw err;
        estado("La lista cambió en otro sitio: uniendo los cambios…");
        const r = await traerRemoto(), base = JSON.parse(guardado), { res, otros, dudas } = unir(base, data, r.datos);
        if (dudas.length) {
          const mio = confirm("Estas fichas las has cambiado aquí y también en otro sitio (quizá un chat):\n\n• " + dudas.map((d) => d.nombre || "(sin nombre)").join("\n• ")
            + "\n\nAceptar: guardar tu versión de estas fichas.\nCancelar: quedarte con la versión de GitHub (tus cambios en ellas se pierden). El resto de tus cambios se guarda igual.");
          for (const d of dudas) { const v = mio ? d.mio : d.suyo; if (d.campo) otros[d.campo] = v; else if (v) res.set(d.id, v); else res.delete(d.id); }
        }
        const nuevo = { ...otros, proyectos: ordenar(base, data, r.datos, res) };
        data = nuevo; guardado = JSON.stringify(r.datos); sha = r.sha; unido = true; pintar();
      }
    }
    throw new Error("la lista sigue cambiando en otro sitio; prueba otra vez en un momento");
  } catch (err) { bt.disabled = false; cambiado(); estado(err instanceof TypeError || !navigator.onLine ? "Sin conexión: tus cambios están guardados en este dispositivo. Pulsa «Guardar cambios» cuando vuelva internet." : "No se pudo guardar: " + err.message); }
});
/* Al volver a la pestaña: si en GitHub hay una versión nueva y aquí no hay nada sin guardar, se trae sola. */
document.addEventListener("visibilitychange", async () => {
  if (document.hidden || !data || !token || fuente !== "github" || $("#d-proy").open || $("#d-grupos").open) return;
  try {
    const r = await traerRemoto(); if (r.sha === sha) return;
    if (JSON.stringify(data) === guardado) { data = r.datos; data.grupos = data.grupos || []; data.proyectos = data.proyectos || []; sha = r.sha; guardado = JSON.stringify(data); pintar(); cambiado(); estado("Actualizado con los últimos cambios de GitHub."); }
    else estado("Hay cambios nuevos en GitHub: se unirán con los tuyos al guardar.");
  } catch {}
});
$("#b-salir").addEventListener("click", () => { if (data && JSON.stringify(data) !== guardado && !confirm("Hay cambios sin guardar. Si sales, se borran de este dispositivo. ¿Salir igualmente?")) return; data = null; salir("", true); });
addEventListener("online", () => { if (data && fuente === "github" && JSON.stringify(data) !== guardado) estado("Vuelve a haber conexión: pulsa «Guardar cambios» para subir tus cambios."); });
addEventListener("offline", () => cambiado());
addEventListener("beforeunload", (e) => { if (data && fuente === "github" && JSON.stringify(data) !== guardado && !navigator.onLine) e.preventDefault(); }); // con copia local ya no se pierde nada al cerrar; solo avisa si no hay internet

async function empezar() {
  $("#v-login").hidden = true; $("#v-app").hidden = $("#v-bar").hidden = false;
  $("#b-salir").hidden = fuente === "local";
  const c = leerCopia();
  if (fuente === "local") { data = normalizar(c ? c.data : PLANTILLA()); sha = null; guardado = JSON.stringify(data); pintar(); cambiado(); return; }
  // Primero lo que hay en el dispositivo (abre al momento y sin conexión); después, lo último de GitHub.
  if (c) { data = normalizar(c.data); guardado = c.base; sha = c.sha; pintar(); cambiado(); estado("Trayendo lo último de GitHub…"); }
  else $("#lista").innerHTML = '<p class="vacio">Cargando…</p>';
  try {
    const r = await traerRemoto(); if (!token) return;
    if (!c || JSON.stringify(data) === guardado) { data = normalizar(r.datos); sha = r.sha; guardado = JSON.stringify(data); pintar(); cambiado(); }
    else { cambiado(); if (r.sha !== sha) estado("Tienes cambios sin guardar de antes y hay novedades en GitHub: se unirán al guardar."); }
  } catch (err) {
    if (!token) return;
    if (err.status === 404) {
      // o el archivo aún no existe, o la clave no ve el repositorio
      const r = await fetch("https://api.github.com/repos/" + REPO, { headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" } }).catch(() => null);
      if (!r || !r.ok) { salir("Esa clave no tiene acceso al repositorio projects-datos."); return; }
      sha = null; data = { version: 1, actualizado: hoy(), grupos: [{ id: "general", nombre: "General", rama: "lab" }], proyectos: [] }; guardado = ""; pintar(); cambiado(); return;
    }
    if (data) estado("Sin conexión con GitHub: estás usando la copia de este dispositivo. Lo que cambies se subirá al guardar.");
    else $("#lista").innerHTML = '<p class="vacio">No se pudo cargar: ' + esc(err.message) + "</p>";
  }
}
$("#f-login").addEventListener("submit", async (e) => {
  e.preventDefault(); const b = $("#b-entrar"); b.disabled = true; token = $("#clave").value.trim();
  try {
    const r = await fetch("https://api.github.com/repos/" + REPO, { headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" } });
    const j = await r.json();
    if (!r.ok) throw new Error(r.status === 401 ? "Clave no válida." : "Esa clave no tiene acceso al repositorio projects-datos.");
    if (!(j.permissions && j.permissions.push)) throw new Error("La clave solo puede leer: dale permiso de escritura en «Contents».");
    fuente = "github"; try { localStorage.setItem(SKEY, token); localStorage.removeItem(FUENTE); } catch {} $("#clave").value = ""; empezar();
  } catch (err) { token = null; $("#msg-login").textContent = err.message; } finally { b.disabled = false; }
});
$("#b-local").addEventListener("click", () => { fuente = "local"; try { localStorage.setItem(FUENTE, "local"); } catch {} empezar(); });
if (fuente === "local" || token) empezar(); else salir();
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
