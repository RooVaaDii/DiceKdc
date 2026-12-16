// Icônes des pouvoirs : silhouettes pleines façon gravure (grille 32, couleur du texte), une par pouvoir.
//
//   powerIcon(id, cls = '')        -> '<svg class="icon pw-ico …">…</svg>' (aria-hidden)
//   powerBadge(id, c, size, cls)   -> pastille carrée façon dé, teintée de la couleur du dé (c, COLOR_NAMES),
//                                      ivoire si c est absent ; l'icône prend la couleur des points du dé
//   POWER_ICONS                     ids dessinés
//
// Chaque icône est une liste de tracés ; dans un tracé, la règle evenodd creuse les jours (fenêtres,
// fentes, trous). Les parties pleines qui se chevauchent sont dans des tracés séparés.

const f = (n) => Math.round(n * 100) / 100;
const circ = (cx, cy, r) => `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
const ell = (cx, cy, rx, ry) => `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0Z`;
const rect = (x, y, w, h) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
const poly = (pts) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
const lozenge = (cx, cy, rx, ry) => poly([[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]]);
const turn = (cx, cy, a) => {
  const t = (a * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return ([x, y]) => [cx + x * c - y * s, cy + x * s + y * c];
};
/** Rectangle w × h centré en (cx, cy), tourné de a degrés. */
const rrect = (cx, cy, w, h, a) => poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(turn(cx, cy, a)));
/** Lame à deux pointes (longueur l, largeur w), tournée de a degrés. */
const blade = (cx, cy, l, w, a) => poly([[-l / 2, 0], [-l / 2 + w, -w / 2], [l / 2 - w, -w / 2], [l / 2, 0], [l / 2 - w, w / 2], [-l / 2 + w, w / 2]].map(turn(cx, cy, a)));
/** Étoile à n branches (rayons r1 / r2). */
function star(cx, cy, r1, r2, n = 4, rot = -90) {
  const pts = [];
  for (let k = 0; k < n * 2; k++) {
    const a = ((rot + (k * 180) / n) * Math.PI) / 180;
    const r = k % 2 ? r2 : r1;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return poly(pts);
}

const P = {
  // Le Forgeron : marteau au-dessus d'une enclume
  forgeron: [
    ['M3 17h19.5c2.6 0 4.8-1 6.5-2.6v4.1c-1.6 1.3-3.5 2-5.6 2.2-1.6.2-2.9 1.3-2.9 2.9v1.4h2.5v2.5H8v-2.5h2.5v-1.6c0-1.6-1.2-2.8-2.8-3-2.6-.3-4.7-1.7-4.7-3.4z'],
    [rrect(14.6, 6.4, 11.5, 4.6, -28)],
    [rrect(17.6, 12.2, 2.4, 9, -28)],
  ],
  // Le Percepteur : bourse nouée, une pièce en creux
  percepteur: [
    ['M11.4 10.5C8.2 13.6 5.5 17.6 5.5 21.6c0 4.6 4.2 7.4 10.5 7.4s10.5-2.8 10.5-7.4c0-4-2.7-8-5.9-11.1z' + circ(16, 20.5, 3.6) + circ(16, 20.5, 1.8)],
    [rect(11, 7.6, 10, 2.4)],
    ['M11.6 7.1 9.4 2.6l3.6 1.9L16 1.6l3 2.9 3.6-1.9-2.2 4.5z'],
  ],
  // Le Mendiant : écuelle, une piécette qui tombe
  mendiant: [
    ['M3.5 15.5h25c-.3 6.3-5.6 10.5-12.5 10.5S3.8 21.8 3.5 15.5z' + rect(7, 18, 18, 1.2)],
    [rect(11.5, 26.6, 9, 2.4)],
    [circ(16, 8, 4) + circ(16, 8, 2.2)],
  ],
  // Le Prieur : chapelle à porte en ogive et croix
  prieur: [
    ['M6 29V15.5L16 7.5l10 8V29z' + 'M12.6 29v-5.4c0-2.4 1.5-4.4 3.4-5.6 1.9 1.2 3.4 3.2 3.4 5.6V29z' + lozenge(16, 13.2, 1.3, 2)],
    [rect(15, 0.8, 2, 7.2), rect(12.8, 2.6, 6.4, 1.9)],
  ],
  // Le Ménestrel : luth et sa rosace
  menestrel: [
    ['M9 22.5c-3.6-3.6-3.3-9 .6-12.2 3-2.4 7.2-2.4 9.6.3l.5.5c2.7 2.4 2.7 6.6.3 9.6-3.2 3.9-8.6 4.2-12.2.6z' + circ(13.8, 18.2, 2.2) + rrect(11.3, 21.2, 4.6, 1.1, 45)],
    [rrect(21.5, 9.5, 2.3, 13, 45)],
    [rrect(26.2, 4.8, 3.2, 5.4, 45)],
  ],
  // Dame Fortune : roue à rayons
  fortune: [
    [circ(16, 16, 13) + circ(16, 16, 10.6)],
    [circ(16, 16, 3.2) + circ(16, 16, 1.4)],
    Array.from({ length: 8 }, (_, k) => rrect(16 + 7.1 * Math.cos((k * Math.PI) / 4), 16 + 7.1 * Math.sin((k * Math.PI) / 4), 7.6, 1.8, k * 45)),
    Array.from({ length: 8 }, (_, k) => lozenge(16 + 14.6 * Math.cos((k * Math.PI) / 4 + Math.PI / 8), 16 + 14.6 * Math.sin((k * Math.PI) / 4 + Math.PI / 8), 1.2, 1.2)),
  ],
  // L'Ange gardien : ailes déployées et auréole
  ange: [
    ['M15 13C11.6 9.2 6.8 7.7 1.5 9.2c1.8.8 3 1.8 3.6 3-2 .2-3.4 1-4.2 2.6 2.5-.1 4.4.4 5.6 1.4-1.8.7-2.8 1.9-3.1 3.6 2.4-.8 4.6-.8 6.4 0-1 .9-1.4 2.1-1.3 3.5 3.5-2 6.5-4.6 8.5-8z'],
    ['M17 13c3.4-3.8 8.2-5.3 13.5-3.8-1.8.8-3 1.8-3.6 3 2 .2 3.4 1 4.2 2.6-2.5-.1-4.4.4-5.6 1.4 1.8.7 2.8 1.9 3.1 3.6-2.4-.8-4.6-.8-6.4 0 1 .9 1.4 2.1 1.3 3.5-3.5-2-6.5-4.6-8.5-8z'],
    [ell(16, 4.2, 5, 2) + ell(16, 4.2, 3.4, 0.9)],
    [lozenge(16, 18, 1.6, 6)],
  ],
  // L'Alchimiste : fiole à col et bulles
  alchimiste: [
    ['M13 3.5h6v7.8c4.4 1.4 7.5 5.4 7.5 10.2 0 5.9-4.7 8.5-10.5 8.5S5.5 27.4 5.5 21.5c0-4.8 3.1-8.8 7.5-10.2z' + 'M8.6 20.4c-.1.4-.1.7-.1 1.1 0 3.9 3.3 5.6 7.5 5.6s7.5-1.7 7.5-5.6c0-.4 0-.7-.1-1.1z'],
    [rect(11.6, 1.6, 8.8, 2.4)],
    [circ(13.6, 23.4, 1.2), circ(18.4, 22.6, 0.9), circ(16.4, 25, 0.7)],
  ],
  // Le Trèfle : feuille à trois lobes et sa tige
  porte: [
    [circ(16, 9, 5.4), circ(9.6, 16.4, 5.4), circ(22.4, 16.4, 5.4), circ(16, 15, 3.4)],
    ['M15.2 17.5c.9 4.2.2 8-2.6 11.5h2.6c2.3-3.6 2.9-7.6 2-11.5z'],
  ],
  // Le Tricheur : deux cartes en éventail, un carreau en creux
  tricheur: [
    [rrect(11.4, 15.6, 11, 16, -16)],
    [rrect(19.2, 16.2, 11, 16, 12) + lozenge(19.2, 16.2, 2.6, 4) + rrect(19.2, 16.2, 9, 14, 12)],
  ],
  // L'Usurier : piles de pièces
  usurier: [
    [rect(4, 24.6, 14, 3.4), rect(4.6, 20.6, 13, 3.2), rect(5.4, 16.6, 12, 3.2)],
    [rect(15.6, 24.6, 12.4, 3.4), rect(16.4, 20.6, 11.4, 3.2)],
    [circ(22.4, 11.2, 5.4) + circ(22.4, 11.2, 3.2) + rect(21.6, 9.2, 1.6, 4)],
  ],
  // Le Chevalier : heaume à fentes
  chevalier: [
    ['M7.5 7.2C10 4.4 13 3 16 3s6 1.4 8.5 4.2V22c0 3.3-3.4 6.1-8.5 7.5-5.1-1.4-8.5-4.2-8.5-7.5z' + rect(9.6, 12.4, 5.4, 1.8) + rect(17, 12.4, 5.4, 1.8) + rect(15.1, 15.2, 1.8, 8.2) + circ(11.6, 19.4, 0.8) + circ(11.6, 22.4, 0.8) + circ(20.4, 19.4, 0.8) + circ(20.4, 22.4, 0.8)],
  ],
  // Le Voleur : dague
  voleur: [
    [blade(19.6, 11.4, 19.5, 4.6, -45)],
    [rrect(11.4, 19.6, 2.8, 11, 45)],
    [rrect(8.2, 22.8, 2.6, 5.4, -45)],
    [circ(5.6, 25.4, 2.4)],
  ],
  // Le Héraut : trompette et sa bannière
  heraut: [
    [rect(3.6, 9, 16, 2.6), rect(1.8, 8.2, 2.4, 4.2)],
    ['M19 9.4 29.5 3.5v15.4L19 12.8z'],
    ['M7.6 12.4h10v10.8l-2.5-2.2-2.5 2.2-2.5-2.2-2.5 2.2z' + lozenge(12.6, 16.4, 1.6, 2.2)],
  ],
  // Le Plombé : poids de plomb à anneau
  plombe: [
    ['M8.6 13h14.8l3.6 15H5z' + lozenge(16, 21, 3, 3.6)],
    [circ(16, 7.6, 5) + circ(16, 7.6, 3)],
  ],
  // Le Fou : bonnet à trois pointes et grelots
  fou: [
    ['M5.8 23.5c.6-6.5-.6-12.2-3.2-16.5 4.6 1.6 8 5.3 9.6 11 .5-6 1.8-10.7 3.8-14.4 2 3.7 3.3 8.4 3.8 14.4 1.6-5.7 5-9.4 9.6-11-2.6 4.3-3.8 10-3.2 16.5z'],
    [rect(5, 23.5, 22, 4.2) + lozenge(10, 25.6, 1.4, 1.4) + lozenge(16, 25.6, 1.4, 1.4) + lozenge(22, 25.6, 1.4, 1.4)],
    [circ(2.8, 6, 2), circ(16, 2.8, 2), circ(29.2, 6, 2)],
  ],
  // La Sorcière : chaudron qui bouillonne
  sorciere: [
    ['M5.4 15h21.2c.2 1 .4 2 .4 3 0 5.6-4.4 9.4-11 9.4S5 23.6 5 18c0-1 .2-2 .4-3z'],
    [rect(3.6, 12.4, 24.8, 3), rect(8, 26.2, 2.4, 3.6), rect(21.6, 26.2, 2.4, 3.6)],
    [circ(12, 8.4, 2.2) + circ(12, 8.4, 1), circ(18, 5.6, 1.7), circ(21.6, 9.4, 1.2)],
  ],
  // Le Jumeau : les deux piliers des Gémeaux
  jumeau: [
    ['M5 4.5c3.6 1.6 7.3 2.4 11 2.4s7.4-.8 11-2.4v3.6c-3.6 1.6-7.3 2.4-11 2.4S8.6 9.7 5 8.1z'],
    ['M5 27.5c3.6-1.6 7.3-2.4 11-2.4s7.4.8 11 2.4v-3.6c-3.6-1.6-7.3-2.4-11-2.4s-7.4.8-11 2.4z'],
    [rect(9.6, 9, 3.4, 14), rect(19, 9, 3.4, 14)],
  ],
  // Le Seigneur : donjon crénelé
  seigneur: [
    ['M8 29V13.2H5.6V4.5h3.6v3.2h2.6V4.5h3.2v3.2h2v-3.2h3.2v3.2h2.6V4.5h3.6v8.7H24V29z' + 'M13 29v-5c0-1.8 1.3-3.4 3-4.2 1.7.8 3 2.4 3 4.2v5z' + rect(15, 12.2, 2, 4.6)],
  ],
  // Le Mage : boule de cristal sur son pied, étoile en creux
  mage: [
    [circ(16, 13, 9.4) + star(13.4, 10.4, 3.6, 1, 4) + star(19, 16.2, 1.8, 0.5, 4)],
    ['M9.6 22.6h12.8l2.4 6H7.2z'],
  ],
  // Le Dragon : tête cornue de profil, gueule ouverte, crête sur la nuque
  dragon: [
    ['M5 30 5.6 24 2 22.6 6 21.2 6.4 17.4 2.6 15.4 7.4 14.6 9 11 3.4 3.4 12 8.6 11.6 2.4 15.6 8 20.4 9 28.6 12.4 30 15 22 16.4 17.6 17.4 27 19.6 25.6 21.2 18.4 22.6 14.6 23.6 13.6 30z' + lozenge(17.6, 11.8, 1.7, 1) + poly([[22.6, 16.3], [23.6, 18.2], [24.4, 16.1]])],
  ],
};

export const POWER_ICONS = Object.keys(P);

export function powerIcon(id, cls = '') {
  const parts = P[id];
  if (!parts) return '';
  const paths = parts.map((p) => `<path d="${p.join('')}"/>`).join('');
  return `<svg class="icon pw-ico${cls ? ` ${cls}` : ''}" viewBox="0 0 32 32" fill="currentColor" fill-rule="evenodd" aria-hidden="true" focusable="false">${paths}</svg>`;
}

/** Pastille façon dé : teinte du dé (c), icône du pouvoir couleur des points. */
export function powerBadge(id, c = null, size = null, cls = '') {
  const tint = Number.isInteger(c) && c >= 0 && c <= 5 ? ` c-${c}` : '';
  const style = size ? ` style="--die:${size}"` : '';
  return `<span class="pw-badge${tint}${cls ? ` ${cls}` : ''}"${style}>${powerIcon(id)}</span>`;
}
