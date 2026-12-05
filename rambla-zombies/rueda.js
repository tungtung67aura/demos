// v12: rueda de armas estilo GTA. Conectada al inventario real (el juego le pasa items() en cada apertura).
// PC: mantener TAB abre (el juego va en cámara lenta), el mouse elige, soltar equipa, Esc cancela, la ruedita cambia dentro de la categoría.
// Táctil: mantener el botón de arma abre, deslizar el dedo elige (desde donde apoyaste), soltar equipa; quedarse quieto sobre un sector pasa a la siguiente arma de esa categoría.
// Mando: mantener Y abre, stick derecho elige, LB/RB cambian dentro de la categoría, soltar equipa, B cancela.
export const CATS = [
  { id: 'cuerpo', nombre: 'Cuerpo a cuerpo', corto: 'MANO' },
  { id: 'pistolas', nombre: 'Pistolas', corto: 'PISTOLAS', ids: ['pistola', 'revolver'] },
  { id: 'subfusiles', nombre: 'Subfusiles', corto: 'SUBFUSILES', ids: ['metralleta'] },
  { id: 'asalto', nombre: 'Fusiles de asalto', corto: 'FUSILES', ids: ['fal'] },
  { id: 'escopetas', nombre: 'Escopetas', corto: 'ESCOPETAS', ids: ['escopeta', 'recortada'] },
  { id: 'precision', nombre: 'Rifles de precisión', corto: 'PRECISIÓN', ids: ['rifle'] },
  { id: 'especiales', nombre: 'Especiales', corto: 'ESPECIALES', ids: ['bengalera', 'lanzagarrafas', 'gomera'] },
  { id: 'lanzables', nombre: 'Lanzables', corto: 'LANZABLES' },
];
export function categoriaDe(a) {
  if (a.lanzable) return 'lanzables';
  if (a.tipo === 'cuerpo') return 'cuerpo';
  for (const c of CATS) if (c.ids && c.ids.includes(a.id)) return c.id;
  return 'especiales';
}
const NS = 'http://www.w3.org/2000/svg';
const R1 = 112, R2 = 270, RI = 196; // anillo y radio de los íconos
function arco(r1, r2, a0, a1) { // sector de anillo (radianes, 0 = derecha, sentido horario en pantalla)
  const p = (r, a) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`, g = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r2, a0)}A${r2} ${r2} 0 ${g} 1 ${p(r2, a1)}L${p(r1, a1)}A${r1} ${r1} 0 ${g} 0 ${p(r1, a0)}Z`;
}
export function crearRueda(G) {
  const raiz = document.createElement('div'); raiz.id = 'rueda'; raiz.className = 'oculto';
  raiz.innerHTML = `<div class="rd-fondo"></div><div class="rd-caja"><svg viewBox="-300 -300 600 600"><defs>
    <radialGradient id="rdG" r="0.5"><stop offset="0.38" stop-color="#0b0d14" stop-opacity="0.92"/><stop offset="1" stop-color="#1a1d28" stop-opacity="0.86"/></radialGradient>
    <radialGradient id="rdS" r="0.5"><stop offset="0.38" stop-color="#ffb43c" stop-opacity="0.55"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0.85"/></radialGradient></defs>
    <circle r="${R2 + 8}" class="rd-borde"/><g class="rd-secs"></g><path class="rd-ind"/><circle r="${R1 - 6}" class="rd-centro-c"/></svg>
    <div class="rd-centro"><small class="rd-cat"></small><b class="rd-nom"></b><span class="rd-mun"></span><div class="rd-stats"></div><div class="rd-pag"></div></div></div>
    <div class="rd-ayuda"></div>`;
  document.body.appendChild(raiz);
  const $q = s => raiz.querySelector(s), gSecs = $q('.rd-secs'), ind = $q('.rd-ind');
  let abierta = false, modo = 'pc', secs = [], hover = -1, vx = 0, vy = 0, t0x = 0, t0y = 0, quieto = 0, angInd = -90, elegidoEn = {}, tAbrio = 0;
  function construir() {
    const items = G.items(), por = {};
    for (const it of items) (por[it.cat] = por[it.cat] || []).push(it);
    secs = CATS.filter(c => por[c.id] && por[c.id].length).map(c => ({ cat: c, items: por[c.id], i: 0 }));
    for (const s of secs) { // qué arma de la categoría se muestra: la equipada, la última elegida o la primera
      const eq = s.items.findIndex(it => it.actual), ult = s.items.findIndex(it => it.id === elegidoEn[s.cat.id]);
      s.i = eq >= 0 ? eq : ult >= 0 ? ult : 0;
    }
    const N = Math.max(secs.length, 2), paso = Math.PI * 2 / N, hueco = N > 2 ? 0.022 : 0.03;
    gSecs.innerHTML = '';
    secs.forEach((s, k) => {
      const a = -Math.PI / 2 + k * paso; s.a = a; s.paso = paso;
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'rd-sec');
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', arco(R1, R2, a - paso / 2 + hueco, a + paso / 2 - hueco)); p.setAttribute('class', 'rd-sp'); g.appendChild(p);
      const cx = Math.cos(a) * RI, cy = Math.sin(a) * RI, w = Math.min(128, paso * RI * 0.78), h = w * 0.5;
      const im = document.createElementNS(NS, 'image'); im.setAttribute('x', cx - w / 2); im.setAttribute('y', cy - h / 2 - 6); im.setAttribute('width', w); im.setAttribute('height', h); im.setAttribute('class', 'rd-ic'); g.appendChild(im);
      const tc = document.createElementNS(NS, 'text'); tc.setAttribute('x', cx); tc.setAttribute('y', cy - h / 2 - 14); tc.setAttribute('class', 'rd-tc'); tc.textContent = s.cat.corto; g.appendChild(tc);
      const tm = document.createElementNS(NS, 'text'); tm.setAttribute('x', cx); tm.setAttribute('y', cy + h / 2 + 12); tm.setAttribute('class', 'rd-tm'); g.appendChild(tm);
      const pts = document.createElementNS(NS, 'g'); pts.setAttribute('class', 'rd-pts'); g.appendChild(pts);
      s.el = { g, p, im, tm, pts, cx, cy, h };
      gSecs.appendChild(g); pintarSec(s);
    });
    ind.setAttribute('d', arco(R2 + 3, R2 + 14, -paso / 2 + hueco, paso / 2 - hueco));
  }
  function pintarSec(s) {
    const it = s.items[s.i];
    if (it.icono) s.el.im.setAttribute('href', it.icono);
    s.el.tm.textContent = it.mun || '';
    s.el.g.classList.toggle('vacia', !!it.vacia); s.el.g.classList.toggle('eq', s.items.some(x => x.actual));
    s.el.pts.innerHTML = '';
    if (s.items.length > 1) s.items.forEach((x, j) => { // puntitos: cuántas armas hay en la categoría
      const c = document.createElementNS(NS, 'circle'), off = (j - (s.items.length - 1) / 2) * 11, a = s.a;
      c.setAttribute('cx', Math.cos(a) * (R2 - 14) - Math.sin(a) * off); c.setAttribute('cy', Math.sin(a) * (R2 - 14) + Math.cos(a) * off); c.setAttribute('r', j === s.i ? 3.6 : 2.4);
      c.setAttribute('class', j === s.i ? 'on' : ''); s.el.pts.appendChild(c);
    });
  }
  function pintarCentro() {
    const s = secs[hover], it = s ? s.items[s.i] : null;
    $q('.rd-cat').textContent = s ? s.cat.nombre : 'Elegí un arma';
    $q('.rd-nom').textContent = it ? it.nombre : '';
    $q('.rd-mun').textContent = it ? (it.munLarga || it.mun || '') : '';
    $q('.rd-pag').textContent = s && s.items.length > 1 ? `◂ ${s.i + 1} / ${s.items.length} ▸` : '';
    $q('.rd-stats').innerHTML = it && it.stats ? it.stats.map(([n, v]) => `<i><em>${n}</em><span><u style="width:${Math.round(Math.max(0.04, Math.min(1, v)) * 100)}%"></u></span></i>`).join('') : '';
    secs.forEach((x, k) => x.el.g.classList.toggle('sel', k === hover));
    ind.style.opacity = s ? 1 : 0;
    if (s) { // el indicador gira por el camino corto
      let d = s.a * 180 / Math.PI - angInd; d = ((d % 360) + 540) % 360 - 180; angInd += d;
      ind.style.transform = `rotate(${angInd}deg)`;
    }
  }
  function ponerHover(k, sonar = true) {
    if (k === hover) return; hover = k; quieto = 0; pintarCentro();
    if (sonar && k >= 0) G.sonido && G.sonido('nav');
  }
  function porAngulo(dx, dy, umbral) {
    const L = Math.hypot(dx, dy); if (L < umbral || !secs.length) return;
    const N = Math.max(secs.length, 2); let a = Math.atan2(dy, dx) + Math.PI / 2; a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const k = Math.round(a / (Math.PI * 2 / N)) % N; if (k < secs.length) ponerHover(k);
  }
  function ciclar(dir) {
    const s = secs[hover]; if (!s) { if (secs.length) ponerHover(((hover < 0 ? (dir > 0 ? -1 : 0) : hover) + dir + secs.length) % secs.length); return; }
    if (s.items.length < 2) { ponerHover((hover + dir + secs.length) % secs.length); return; }
    s.i = (s.i + dir + s.items.length) % s.items.length; pintarSec(s); pintarCentro(); G.sonido && G.sonido('nav');
  }
  function abrir(m = 'pc', x = 0, y = 0) {
    if (abierta || !G.puede()) return false;
    construir(); if (!secs.length) return false;
    abierta = true; modo = m; vx = vy = 0; t0x = x; t0y = y; quieto = 0; tAbrio = performance.now();
    hover = -1; const eq = secs.findIndex(s => s.items.some(it => it.actual)); ponerHover(eq, false);
    $q('.rd-ayuda').innerHTML = m === 'tactil' ? 'Deslizá el dedo · soltá para equipar · quedate quieto para ver la otra arma' : m === 'mando' ? 'Stick derecho elige · LB/RB cambian · soltá Y para equipar · B cancela' : 'Mové el mouse · ruedita cambia dentro de la categoría · soltá TAB para equipar · Esc cancela · I arsenal';
    raiz.classList.remove('oculto'); void raiz.offsetWidth; raiz.classList.add('on');
    G.pausa(true); G.sonido && G.sonido('abrir');
    return true;
  }
  function cerrar(equipar = true) {
    if (!abierta) return; abierta = false;
    raiz.classList.remove('on'); setTimeout(() => { if (!abierta) raiz.classList.add('oculto'); }, 160);
    G.pausa(false);
    const s = secs[hover], it = s && s.items[s.i];
    if (equipar && it && !it.vacia) { elegidoEn[s.cat.id] = it.id; if (!it.actual) { G.equipar(it); G.sonido && G.sonido('ok'); } else G.sonido && G.sonido('cerrar'); }
    else G.sonido && G.sonido('cerrar');
  }
  function mouse(dx, dy) { if (!abierta) return; vx += dx; vy += dy; const L = Math.hypot(vx, vy); if (L > 110) { vx *= 110 / L; vy *= 110 / L; } porAngulo(vx, vy, 26); }
  function puntero(x, y) { if (!abierta) return; const r = raiz.querySelector('svg').getBoundingClientRect(); porAngulo(x - (r.left + r.width / 2), y - (r.top + r.height / 2), r.width * 0.12); }
  function toque(x, y) { if (!abierta) return; porAngulo(x - t0x, y - t0y, 22); }
  function stick(x, y) { if (!abierta) return; porAngulo(x, y, 0.5); }
  function cuadro(dt) { // táctil y mando: quedarse quieto sobre un sector muestra la siguiente arma de esa categoría
    if (!abierta || modo !== 'tactil') return; const s = secs[hover]; if (!s || s.items.length < 2) return;
    if ((quieto += dt) > 0.75) { quieto = 0; ciclar(1); }
  }
  return { abrir, cerrar, mouse, puntero, toque, stick, ciclar, cuadro, abierta: () => abierta, modo: () => modo, hover: () => { const s = secs[hover]; return s ? { cat: s.cat.id, id: s.items[s.i].id } : null; }, secs: () => secs.map(s => ({ cat: s.cat.id, ids: s.items.map(i => i.id) })), elegir: k => ponerHover(k), recienAbierta: () => performance.now() - tAbrio < 200 };
}
