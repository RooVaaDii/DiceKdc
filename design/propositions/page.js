import { die, illum, DEFS, ILLUM, DICE, FIGURES } from './art.js';

document.body.insertAdjacentHTML('afterbegin', DEFS);

const KINDS = ['noir', 'marbre', 'blanc', 'violet', 'jaune', 'verre'];

/** Lettrine enluminée : lettre sur fond (selon le thème). */
function lettrine(th, letter = 'D') {
  if (th === 'a')
    return `<svg class="lettrine" viewBox="0 0 100 100"><rect x="3" y="3" width="94" height="94" fill="url(#gold-tex)" stroke="#14100c" stroke-width="3"/>
      <rect x="10" y="10" width="80" height="80" fill="#2b4f8c" stroke="#14100c" stroke-width="1.5"/><rect x="10" y="10" width="80" height="80" fill="url(#filigree)" opacity="0.6"/>
      <text x="50" y="78" text-anchor="middle" font-family="Grenze Gotisch" font-size="78" fill="url(#gold-tex)" stroke="#14100c" stroke-width="1.6">${letter}</text></svg>`;
  if (th === 'b')
    return `<svg class="lettrine" viewBox="0 0 100 100"><rect x="2" y="2" width="96" height="96" fill="url(#gold-tex)" stroke="#14100c" stroke-width="2.4"/>
      <rect x="8" y="8" width="84" height="84" fill="#a9341f"/><path d="M8,8 L92,8 L92,50 L8,50Z" fill="#2b4f8c"/><rect x="8" y="8" width="84" height="84" fill="url(#filigree)"/>
      <path d="M14,86 C24,70 30,80 36,70 M86,14 C76,30 70,20 64,30" stroke="#f3e6c6" stroke-width="1.6" fill="none"/>
      <text x="50" y="80" text-anchor="middle" font-family="UnifrakturMaguntia" font-size="80" fill="#f4ead3" stroke="#14100c" stroke-width="1.4">${letter}</text></svg>`;
  return `<svg class="lettrine" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="#14100c"/><circle cx="50" cy="50" r="42" fill="url(#oxblood)" stroke="url(#gold-tex)" stroke-width="3"/>
    <text x="50" y="71" text-anchor="middle" font-family="Pirata One" font-size="62" fill="url(#gold-tex)" stroke="#14100c" stroke-width="1.2">${letter}</text></svg>`;
}

/** Bandeau de rinceaux (proposition B). */
const rinceaux = `<svg class="rinceaux" viewBox="0 0 300 26" preserveAspectRatio="none">
  <path d="M0,13 C20,0 30,26 50,13 C70,0 80,26 100,13 C120,0 130,26 150,13 C170,0 180,26 200,13 C220,0 230,26 250,13 C270,0 280,26 300,13" fill="none" stroke="#2b4f8c" stroke-width="3"/>
  <path d="M0,13 C20,0 30,26 50,13 C70,0 80,26 100,13 C120,0 130,26 150,13 C170,0 180,26 200,13 C220,0 230,26 250,13 C270,0 280,26 300,13" fill="none" stroke="#dfeaff" stroke-width="0.8" opacity="0.8"/>
  ${Array.from({ length: 6 }, (_, k) => `<circle cx="${25 + k * 50}" cy="${k % 2 ? 20 : 6}" r="4" fill="url(#gold-tex)" stroke="#14100c" stroke-width="0.8"/>
    <path d="M${25 + k * 50},${k % 2 ? 20 : 6} q8,${k % 2 ? -10 : 10} 16,${k % 2 ? -4 : 4}" stroke="#3d7058" stroke-width="2" fill="none"/>
    <circle cx="${50 + k * 50}" cy="13" r="2.2" fill="#a9341f"/>`).join('')}
</svg>`;

const candle = (cls) => `<svg class="candle ${cls}" viewBox="0 0 40 120"><ellipse cx="20" cy="22" rx="16" ry="20" fill="url(#halo)"/>
  <path d="M20,6 C26,16 26,24 20,30 C14,24 14,16 20,6Z" fill="#ffcf6a"/><path d="M20,14 C23,20 23,24 20,28 C17,24 17,20 20,14Z" fill="#fff6c8"/>
  <rect x="12" y="32" width="16" height="70" rx="3" fill="#efe2c2"/><path d="M12,40 q4,8 0,18" stroke="#d8c39a" stroke-width="3" fill="none"/>
  <rect x="5" y="100" width="30" height="8" rx="2" fill="url(#gold-tex)" stroke="#14100c"/></svg>`;

function homeMock(th) {
  const crown = (on) => `<span class="m-crown ${on ? 'on' : ''}">${illum('couronne', ILLUM[th], 'mini')}</span>`;
  return `<div class="phone th-${th}"><div class="screen">
    <div class="m-status"><span>21:07</span><span>●●● ▮</span></div>
    <header class="m-hero">
      ${th === 'c' ? candle('l') : ''}
      <div class="m-title">${lettrine(th)}<div><h1>és de Taverne</h1><p class="m-sub">le compte des points du tavernier</p></div></div>
      ${th === 'c' ? candle('r') : ''}
    </header>
    <section class="m-card">
      ${th === 'b' ? rinceaux : ''}
      <h2>Les joueurs</h2>
      <p class="m-hint">touchez la couronne : ce joueur commence.</p>
      <div class="m-row">${crown(false)}<span class="m-field">Romain</span></div>
      <div class="m-row">${crown(true)}<span class="m-field">Sylvain</span></div>
      <div class="m-add">+ Ajouter un joueur</div>
    </section>
    <section class="m-card">
      <h2>Le jeu</h2>
      <div class="m-seg"><span class="on">Classique</span><span>Pouvoirs</span></div>
      <h3>Les dés</h3>
      <div class="m-seg"><span>Mes vrais dés</span><span class="on">Dans l'app</span></div>
      <h3>Objectif</h3>
      <div class="m-seg three"><span>2 000</span><span class="on">4 000</span><span>10 000</span></div>
      <div class="m-btn gold">À vos dés !</div>
    </section>
  </div></div>`;
}

function gameMock(th) {
  return `<div class="phone th-${th}"><div class="screen game">
    <div class="m-status"><span>21:12</span><span>●●● ▮</span></div>
    <header class="m-top">
      <span class="m-round">${illum('tour', ILLUM[th], 'mini')}</span>
      <p><b>Manche 3</b><small>Objectif 4 000</small></p>
      <span class="m-round">${illum('heaume', ILLUM[th], 'mini')}</span>
    </header>
    <section class="m-card m-board">
      <div class="m-pl cur"><span>Romain</span><b>1 850</b><i style="--w:46%"></i></div>
      <div class="m-pl"><span>Sylvain</span><b>2 400</b><i style="--w:60%"></i></div>
    </section>
    <div class="m-turn"><div><small>Au tour de</small><h2>Romain</h2></div><div class="m-tp"><small>Ce tour</small><b>350</b></div></div>
    <div class="m-tray">
      <div class="m-aside">${die(1, 'noir', 'sm')}${die(5, 'violet', 'sm')}<b>+150</b></div>
      <div class="m-dice">
        <span class="pick">${die(5, 'marbre')}</span>
        <span>${die(3, 'blanc')}</span>
        <span>${die(2, 'jaune')}</span>
        <span class="pick">${die(1, 'verre')}</span>
      </div>
      <p class="m-sel">+150 <small>Un 1 · Un 5</small></p>
    </div>
    <div class="m-actions">
      <span class="m-btn ink">↶</span>
      <span class="m-btn red">Rien ne<br>marque</span>
      <span class="m-btn green">Relancer<small>2 dés</small></span>
      <span class="m-btn gold">Encaisser<small>+500</small></span>
    </div>
  </div></div>`;
}

const THEMES = [
  {
    th: 'a',
    name: 'I. La Chapelle',
    tag: 'Voûte peinte d’azur étoilé d’or, écaillée sur la pierre blonde.',
    text: `Le mur d’une chapelle gothique : pierre calcaire en grand appareil, couverte d’un bleu lapis semé d’étoiles d’or,
      dont la peinture s’écaille et laisse voir la pierre. Les panneaux sont des feuillets de vélin à double filet vermillon.
      Les enluminures sont peintes en bleu sur fond d’or bruni, l’or usé laisse voir l’assiette rouge dessous.
      Lumineux, noble, le plus « vitrail ».`,
    palette: [['#28467a', 'lapis'], ['#d9a63c', 'or'], ['#b8331f', 'vermillon'], ['#c7b18a', 'pierre blonde'], ['#f1e5c8', 'vélin']],
    fonts: [['Grenze Gotisch', 'Titres — gothique de chancellerie'], ['Alegreya', 'Texte — humaniste, très lisible']],
  },
  {
    th: 'b',
    name: 'II. Le Livre d’heures',
    tag: 'Pierre grise et tenture vermillon à losanges, pages de manuscrit.',
    text: `Inspiré des manuscrits (Codex Manesse, livres d’heures) : la pierre grise porte une peinture vermillon à losanges,
      fleurettes et pastilles d’or, écaillée. Chaque panneau est une page de vélin réglée, avec bandeau de rinceaux bleus et or
      et lettrine historiée. Les enluminures sont en or sur fonds écartelés azur et gueules semés de filigranes blancs.
      Le plus « manuscrit », très coloré.`,
    palette: [['#9a3420', 'vermillon'], ['#2b4f8c', 'azur'], ['#c9a24a', 'or'], ['#9a978f', 'pierre grise'], ['#f4ead3', 'vélin']],
    fonts: [['UnifrakturMaguntia', 'Titres — fraktur'], ['EB Garamond', 'Texte — Garamond, élégant']],
  },
  {
    th: 'c',
    name: 'III. La Taverne',
    tag: 'Moellons sombres, peinture vert sapin à fleurs de lys, lueur des chandelles.',
    text: `La salle de la taverne à la nuit tombée : moellons de pierre brune, vieux badigeon vert sapin semé de lys d’or
      qui s’en va par plaques, éclairé par les chandelles. Les panneaux sont des parchemins teintés de thé, les boutons
      en cuir sang-de-bœuf cerclé de laiton. Les enluminures sont des médaillons d’or sur fond sang-de-bœuf perlé.
      Le plus chaleureux et le plus contrasté.`,
    palette: [['#22402f', 'vert sapin'], ['#c99a3a', 'or terni'], ['#6b1d18', 'sang-de-bœuf'], ['#6a6258', 'moellon'], ['#dcc79c', 'parchemin']],
    fonts: [['Pirata One', 'Titres — gothique de taverne'], ['IM Fell English', 'Texte — caractère d’imprimerie ancien']],
  },
];

const root = document.getElementById('props');
root.innerHTML = THEMES.map(
  (t) => `
  <section class="prop th-${t.th}" id="p-${t.th}">
    <header class="prop-head">
      <h2>${t.name}</h2>
      <p class="tag">${t.tag}</p>
    </header>
    <div class="prop-body">
      <div class="phones">${homeMock(t.th)}${gameMock(t.th)}</div>
      <div class="planche">
        <p class="desc">${t.text}</p>
        <h3>Les six dés de la table</h3>
        <div class="dice-row">${KINDS.map((k, i) => `<figure>${die([6, 5, 4, 3, 2, 1][i], k)}<figcaption>${DICE[k].label}</figcaption></figure>`).join('')}</div>
        <h3>Enluminures</h3>
        <div class="illum-row">${Object.keys(FIGURES).map((n) => `<figure>${illum(n, ILLUM[t.th])}<figcaption>${FIGURES[n].label}</figcaption></figure>`).join('')}</div>
        <h3>Boutons</h3>
        <div class="btn-row"><span class="m-btn gold">Encaisser<small>+500</small></span><span class="m-btn green">Relancer<small>3 dés</small></span><span class="m-btn red">Rien ne marque</span></div>
        <div class="swatches">${t.palette.map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</div>
        <div class="fonts">${t.fonts.map(([f, n], k) => `<p style="font-family:'${f}'" class="${k ? 'f-body' : 'f-title'}">${k ? 'Au tour de Romain : trois 1 font mille points.' : 'Dés de Taverne'}<small>${f} · ${n.split(' — ')[1]}</small></p>`).join('')}</div>
      </div>
    </div>
  </section>`
).join('');
