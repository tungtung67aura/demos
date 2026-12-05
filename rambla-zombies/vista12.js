// v12: animación del arma de fuego en primera persona (modelos de armas-v12.js).
// Todo es pose procedural por fases: retroceso propio de cada arma, corredera/cerrojo/bomba/martillos/tambor, recarga coreografiada
// por tipo (cargador, tambor, tubo, quiebre, cerrojo, garrafa, gomera) con la mano izquierda, inspección, cambio, balanceo y sprint.
// Devuelve un desplazamiento de pose y eventos de sonido (ev) para que el juego toque cada mecanismo en su momento justo.
const PI = Math.PI;
const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const fase = (p, a, b) => sm((p - a) / (b - a));
const campana = (p, a, b) => p <= a || p >= b ? 0 : Math.sin((p - a) / (b - a) * PI);
const cruza = (p0, p1, x) => p0 < x && p1 >= x;
export const RETRO = { pistola: [0.05, 0.24, 0.03], revolver: [0.06, 0.4, 0.04], bengalera: [0.06, 0.32, 0.03], metralleta: [0.024, 0.045, 0.05], fal: [0.065, 0.08, 0.04],
  escopeta: [0.11, 0.17, 0.05], recortada: [0.1, 0.34, 0.06], rifle: [0.1, 0.11, 0.03], gomera: [0.012, 0.0, 0.01], lanzagarrafas: [0.13, 0.13, 0.04] };
export const RECARGA = { pistola: 'cargador', metralleta: 'cargador', fal: 'cargador', revolver: 'tambor', escopeta: 'tubo', recortada: 'quiebre', bengalera: 'quiebre', rifle: 'cerrojo', lanzagarrafas: 'garrafa', gomera: 'gomera' };
const RP_CARG = { pistola: [-0.7, 0.25, 0.08, -0.1, 0.04, 0.3], metralleta: [-0.45, 0.12, 0.05, -0.08, 0.03, 0.18], fal: [-0.45, 0.12, 0.05, -0.08, 0.03, 0.18] };
const NOMBRES = ['corredera', 'cerrojo', 'manija', 'cargador', 'tambor', 'martillo', 'martillo2', 'bomba', 'canos', 'cartucho', 'garrafa', 'bolsa', 'gomaD', 'gomaI', 'manoIzq'];
function piezas(m) {
  const u = m.userData; if (u.P) return u.P;
  const P = {}; for (const n of NOMBRES) { const o = m.getObjectByName(n); if (o) { o.userData.p0 = o.position.clone(); o.userData.r0 = o.rotation.clone(); P[n] = o; } }
  if (P.cargador) { const r = P.cargador.rotation.x; P.cargador.userData.dir = [0, -Math.cos(r), -Math.sin(r)]; }
  return (u.P = P);
}
const pose = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, ev: [] };
// st: { t, kick, tiros, cdP, recP (-1 = no), recN, recVacio, cargados, insp (-1 = no), mov, bob, corre, cambio, disparando }
export function animar12(m, id, st) {
  const u = m.userData, P = piezas(m); pose.px = pose.py = pose.pz = pose.rx = pose.ry = pose.rz = 0; pose.ev.length = 0;
  for (const n in P) { const o = P[n]; o.position.copy(o.userData.p0); o.rotation.copy(o.userData.r0); o.visible = n !== 'cartucho'; o.scale.set(1, 1, 1); }
  // ---- retroceso (propio de cada arma) con un poco de giro aleatorio por tiro
  if (st.tiros !== u.tiros) { if (u.tiros !== undefined) { u.jit = (Math.random() - 0.5) * 2; u.tamA = (u.tamA || 0) + PI / 3; } u.tiros = st.tiros; }
  const R = RETRO[id] || [0.05, 0.1, 0.03], k = st.kick;
  pose.pz += k * R[0]; pose.rx += k * R[1]; pose.rz += k * R[2] * (u.jit || 0); pose.py += k * R[0] * 0.25;
  const cd = st.cdP, rp = st.recP, rec = rp >= 0, tipo = RECARGA[id];
  const vy = u.prevRec === undefined ? -1 : u.prevRec; u.prevRec = rp; const pr = vy;
  const pc = u.prevCd === undefined ? 1 : u.prevCd; u.prevCd = cd;
  // ---- mecanismos al tirar
  if (!rec) {
    if (P.corredera) P.corredera.position.z += st.cargados <= 0 ? 0.028 : 0.032 * campana(cd, 0, 0.32);
    if (P.cerrojo && id !== 'rifle' && id !== 'escopeta') P.cerrojo.position.z += (id === 'fal' ? 0.05 : 0.03) * campana(cd, 0, 0.6);
    if (P.manija && id === 'fal') P.manija.position.z += 0.05 * campana(cd, 0, 0.6);
    if (P.bomba) { const b = 0.09 * campana(cd, 0.28, 0.78); P.bomba.position.z += b; if (P.cerrojo) P.cerrojo.position.z += b * 0.9; if (cruza(pc, cd, 0.3)) pose.ev.push('bombaAtras'); if (cruza(pc, cd, 0.6)) pose.ev.push('bombaAdelante'); pose.pz += b * 0.15; }
    if (P.tambor) P.tambor.rotation.z += (u.tamA || 0) - (PI / 3) * (1 - fase(cd, 0, 0.25));
    if (id === 'revolver' && P.martillo) P.martillo.rotation.x += 0.55 * fase(cd, 0.5, 0.95);
    if (id === 'rifle' && P.cerrojo) { const up = fase(cd, 0.22, 0.32) * (1 - fase(cd, 0.66, 0.76)), at = fase(cd, 0.32, 0.46) * (1 - fase(cd, 0.5, 0.64)); P.cerrojo.rotation.z += 1.1 * up; P.cerrojo.position.z += 0.075 * at; pose.rz += 0.06 * up; pose.ry -= 0.03 * up;
      if (cruza(pc, cd, 0.33)) pose.ev.push('cerrojoAtras'); if (cruza(pc, cd, 0.6)) pose.ev.push('cerrojoAdelante'); }
    if (id === 'recortada') { if (P.martillo) P.martillo.rotation.x += st.cargados >= 2 ? 0.5 : 0; if (P.martillo2) P.martillo2.rotation.x += st.cargados >= 1 ? 0.5 : 0; }
    if (id === 'bengalera' && P.martillo) P.martillo.rotation.x += st.cargados >= 1 ? 0.5 : 0;
    if (P.garrafa) P.garrafa.visible = st.cargados > 0;
    if (P.bolsa) { const dz = -0.13 * (1 - fase(cd, 0.35, 0.95)); P.bolsa.position.z += dz; if (P.manoIzq) P.manoIzq.position.z += dz; for (const g of [P.gomaD, P.gomaI]) if (g) g.scale.z = Math.max(0.05, (0.136 + dz) / 0.136); if (cruza(pc, cd, 0.4)) pose.ev.push('estirar'); }
  }
  // ---- recarga por tipo
  if (rec) {
    const e = fase(rp, 0, 0.12) * (1 - fase(rp, 0.86, 1)), mi = P.manoIzq, T = u.recargaMano;
    const manoA = (f, ox = 0, oy = 0, oz = 0) => { if (mi && T) { mi.position.x += (T[0] + ox - mi.userData.p0.x) * f; mi.position.y += (T[1] + oy - mi.userData.p0.y) * f; mi.position.z += (T[2] + oz - mi.userData.p0.z) * f; } };
    if (tipo === 'cargador') {
      const RP = (typeof window !== 'undefined' && window.__rp) || RP_CARG[id] || RP_CARG.fal; pose.rz += RP[0] * e; pose.rx += RP[1] * e; pose.py += RP[2] * e; pose.px += RP[3] * e; pose.pz += RP[4] * e; pose.ry += (RP[5] || 0) * e;
      const c = P.cargador, d = c ? c.userData.dir : null;
      if (c) { let dist = 0; if (rp < 0.36) dist = 0.035 * fase(rp, 0.12, 0.2) + 0.6 * Math.pow(fase(rp, 0.2, 0.36), 2); else if (rp < 0.44) { c.visible = false; } else dist = 0.15 * (1 - fase(rp, 0.44, 0.6));
        c.position.x += d[0] * dist; c.position.y += d[1] * dist; c.position.z += d[2] * dist;
        const f = fase(rp, 0.12, 0.32) * (1 - fase(rp, 0.66, 0.84)), dn = rp > 0.36 && rp < 0.62 ? dist : 0; manoA(f, d[0] * dn, d[1] * dn, d[2] * dn); }
      if (cruza(pr, rp, 0.15)) pose.ev.push('cargadorFuera'); if (cruza(pr, rp, 0.58)) pose.ev.push('cargadorDentro'); pose.py += 0.012 * campana(rp, 0.58, 0.66);
      if (st.recVacio) { if (P.corredera) P.corredera.position.z += 0.028 * (1 - fase(rp, 0.7, 0.73)); if (cruza(pr, rp, 0.7)) pose.ev.push(P.corredera ? 'corredera' : 'manija');
        if (P.manija) { const b = 0.07 * fase(rp, 0.68, 0.76) * (1 - fase(rp, 0.78, 0.8)); P.manija.position.z += b; if (P.cerrojo) P.cerrojo.position.z += b; pose.rz -= 0.12 * campana(rp, 0.66, 0.84); } }
      else if (P.corredera && id === 'pistola') { /* no hace falta soltar la corredera */ }
    } else if (tipo === 'tambor') {
      const o = fase(rp, 0.12, 0.22) * (1 - fase(rp, 0.76, 0.84));
      pose.rz -= 0.4 * e; pose.py -= 0.02 * e; pose.rx += 0.75 * campana(rp, 0.22, 0.42) - 0.45 * campana(rp, 0.42, 0.74);
      if (P.tambor) { P.tambor.position.x += 0.034 * o; P.tambor.position.y -= 0.012 * o; P.tambor.rotation.z += (u.tamA || 0) + fase(rp, 0.78, 0.92) * PI * 2; }
      manoA(fase(rp, 0.4, 0.5) * (1 - fase(rp, 0.7, 0.8)), 0.034, -0.012, 0.0);
      if (cruza(pr, rp, 0.13)) pose.ev.push('tamborAbre'); if (cruza(pr, rp, 0.3)) pose.ev.push('expulsar'); if (cruza(pr, rp, 0.6)) pose.ev.push('balas'); if (cruza(pr, rp, 0.77)) pose.ev.push('tamborCierra');
    } else if (tipo === 'tubo') {
      pose.rz += 0.55 * e; pose.rx += 0.12 * e; pose.py += 0.02 * e; pose.px -= 0.03 * e;
      const n = Math.max(1, st.recN | 0), a0 = 0.14, a1 = st.recVacio ? 0.82 : 0.9, q = (rp - a0) / (a1 - a0) * n, i = Math.floor(q), f = q - i, ct = P.cartucho;
      if (ct && rp > a0 && rp < a1) { ct.visible = f < 0.88; const s = fase(f, 0.15, 0.55), t = fase(f, 0.55, 0.85); ct.position.x += 0.03 * (1 - s); ct.position.y += -0.08 * (1 - s) + 0.018 * t; ct.position.z += 0.02 * (1 - s) - 0.06 * t; ct.rotation.x += 0.4 * (1 - s); pose.py += 0.006 * campana(f, 0.6, 0.9);
        const fp = (pr - a0) / (a1 - a0) * n; if (pr >= 0 && Math.floor(fp) === i && fp - i < 0.6 && f >= 0.6) pose.ev.push('cartucho'); }
      if (st.recVacio && P.bomba) { const b = 0.09 * campana(rp, 0.84, 0.98); P.bomba.position.z += b; if (P.cerrojo) P.cerrojo.position.z += b * 0.9; if (cruza(pr, rp, 0.85)) pose.ev.push('bombaAtras'); if (cruza(pr, rp, 0.93)) pose.ev.push('bombaAdelante'); }
    } else if (tipo === 'quiebre') {
      const o = fase(rp, 0.1, 0.22) * (1 - fase(rp, 0.78, 0.86)), ca = P.canos;
      pose.rx -= 0.18 * o; pose.py -= 0.03 * o; pose.rz += 0.15 * e;
      if (ca) ca.rotation.x -= (id === 'recortada' ? 0.62 : 0.55) * o;
      const ct = P.cartucho; if (ct && ca) { const f = fase(rp, 0.38, 0.66); ct.visible = rp > 0.36 && rp < 0.8; const a = ca.rotation.x, yb = 0.026, zb = 0.07 + 0.006; // recámara en el marco de los caños
        ct.position.set(ca.position.x, ca.position.y + yb * Math.cos(a) - zb * Math.sin(a), ca.position.z + yb * Math.sin(a) + zb * Math.cos(a)); ct.rotation.x = a; ct.position.y += 0.08 * (1 - f); ct.position.z += 0.07 * (1 - f); }
      manoA(fase(rp, 0.3, 0.42) * (1 - fase(rp, 0.66, 0.78)));
      if (P.martillo) P.martillo.rotation.x += 0.5 * fase(rp, 0.86, 0.94); if (P.martillo2) P.martillo2.rotation.x += 0.5 * fase(rp, 0.88, 0.96);
      if (cruza(pr, rp, 0.11)) pose.ev.push('quiebre'); if (cruza(pr, rp, 0.26)) pose.ev.push('expulsar'); if (cruza(pr, rp, 0.6)) pose.ev.push('cartucho'); if (cruza(pr, rp, 0.79)) pose.ev.push('cierre'); if (cruza(pr, rp, 0.88)) pose.ev.push('martillo');
    } else if (tipo === 'cerrojo') {
      const up = fase(rp, 0.1, 0.17) * (1 - fase(rp, 0.82, 0.88)), at = fase(rp, 0.17, 0.25) * (1 - fase(rp, 0.74, 0.82)), c = P.cerrojo;
      if (c) { c.rotation.z += 1.1 * up; c.position.z += 0.075 * at; }
      pose.rz += 0.3 * e; pose.rx += 0.08 * e; pose.py -= 0.02 * e;
      const n = Math.max(1, st.recN | 0); manoA(fase(rp, 0.24, 0.32) * (1 - fase(rp, 0.68, 0.76)), 0, -0.012 * Math.abs(Math.sin((rp - 0.3) / 0.38 * n * PI)), 0);
      if (cruza(pr, rp, 0.18)) pose.ev.push('cerrojoAtras'); if (cruza(pr, rp, 0.76)) pose.ev.push('cerrojoAdelante');
      for (let j = 0; j < n; j++) if (cruza(pr, rp, 0.32 + (j + 0.5) / n * 0.36)) pose.ev.push('bala');
    } else if (tipo === 'garrafa') {
      pose.rx += 0.22 * e; pose.py -= 0.04 * e; pose.rz += 0.1 * e;
      const g = P.garrafa; if (g) { g.visible = rp > 0.38; const f = fase(rp, 0.38, 0.72); g.position.y -= 0.3 * (1 - f); g.position.z -= 0.12 * (1 - f) + 0.03 * campana(rp, 0.7, 0.8); }
      manoA(fase(rp, 0.1, 0.36) * (1 - fase(rp, 0.72, 0.86)), 0, -0.3 * (1 - fase(rp, 0.38, 0.72)), -0.12 * (1 - fase(rp, 0.38, 0.72)));
      if (cruza(pr, rp, 0.7)) pose.ev.push('garrafa');
    } else if (tipo === 'gomera') {
      if (P.bolsa) { const dz = -0.13 * (1 - fase(rp, 0.4, 0.9)); P.bolsa.position.z += dz; if (P.manoIzq) P.manoIzq.position.z += dz; for (const g of [P.gomaD, P.gomaI]) if (g) g.scale.z = Math.max(0.05, (0.136 + dz) / 0.136); }
      pose.py -= 0.04 * campana(rp, 0, 0.5); if (cruza(pr, rp, 0.5)) pose.ev.push('estirar');
    }
    if (P.garrafa && tipo !== 'garrafa') P.garrafa.visible = st.cargados > 0;
  }
  // ---- inspección: muestra un costado, da vuelta al otro, revisa el mecanismo y vuelve
  if (st.insp >= 0) {
    const p = st.insp, a = fase(p, 0, 0.18), b = fase(p, 0.38, 0.56), c = fase(p, 0.82, 1), mid = 1 - c;
    pose.ry += (0.95 * a - 1.75 * b) * mid; pose.rz += (-0.28 * a + 0.75 * b) * mid; pose.rx += (0.12 * a + 0.05 * b) * mid; pose.px -= 0.07 * a * mid; pose.py += (0.035 * a) * mid; pose.pz -= 0.04 * a * mid;
    const chk = campana(p, 0.6, 0.78);
    if (P.corredera) P.corredera.position.z += 0.014 * chk; if (P.manija) P.manija.position.z += 0.04 * chk; if (P.cerrojo && id !== 'rifle') P.cerrojo.position.z += 0.03 * chk;
    if (id === 'rifle' && P.cerrojo) { P.cerrojo.rotation.z += 1.1 * chk; } if (P.bomba) P.bomba.position.z += 0.04 * chk; if (P.tambor) P.tambor.rotation.z += fase(p, 0.6, 0.78) * PI * 2;
    if (P.canos) P.canos.rotation.x -= 0.25 * chk;
    const pi = u.prevInsp === undefined ? -1 : u.prevInsp; if (cruza(pi, p, 0.6)) pose.ev.push('inspeccion'); if (cruza(pi, p, 0.02)) pose.ev.push('tela');
  }
  u.prevInsp = st.insp;
  // ---- caminar, correr y respirar (ocho en el balanceo, el arma se cruza al correr)
  const bk = 1 - 0.85 * st.ads, cr = st.corre * (1 - st.ads);
  pose.px += Math.cos(st.bob) * 0.013 * st.mov * bk * (1 + cr * 0.8); pose.py += (-Math.abs(Math.sin(st.bob)) * 0.017 * st.mov * (1 + cr * 0.6) + Math.sin(st.t * 1.6) * 0.003) * bk;
  pose.rz += Math.cos(st.bob) * 0.025 * st.mov * bk; pose.rx += Math.sin(st.t * 1.1) * 0.004 * bk;
  pose.ry += 0.6 * cr; pose.rz += 0.32 * cr; pose.rx -= 0.2 * cr; pose.py -= 0.05 * cr; pose.px += 0.01 * cr;
  // ---- cambio de arma: sube desde abajo girando (las cortas salen de la cartuchera, las largas se cruzan)
  if (st.cambio > 0) { const q = st.cambio, s = q * q; pose.py -= 0.32 * s; pose.rx -= 0.75 * s; pose.rz += (u.adsY < 0.08 ? -0.5 : 0.45) * s; pose.ry += 0.25 * s; }
  return pose;
}
