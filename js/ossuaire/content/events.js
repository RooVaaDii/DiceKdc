// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
import { newUid } from '../core/rng.js';
import { COMBO_KINDS, DIE_TRAITS } from '../core/types.js';
import { COMBOS } from './combos.js';
import { DICE } from './dice.js';
import { RELICS } from './relics.js';
import { RUN_CURSES } from './runcurses.js';
import { TRAITS } from './traits.js';
/**
 * Registre des évènements (Autels). Clé = id.
 * Chaque évènement propose 2–3 choix, dont toujours « Passer son chemin ».
 * apply() mute la run et retourne le texte de résultat ; available() masque les choix impossibles.
 * Le dernier choix (« Passer son chemin ») n'a jamais de condition : il reste toujours disponible.
 */
// ───────────── Outils ─────────────
/** Reliques tirables (pool de la run) que le joueur ne possède pas encore, filtrées par rareté. */
function relicCandidates(run, rarities) {
    const owned = new Set(run.relics.map((r) => r.defId));
    return run.pool.relics
        .filter((id) => !owned.has(id))
        .map((id) => RELICS[id])
        .filter((def) => !!def && (!rarities || rarities.includes(def.rarity)));
}
function canReceiveRelic(run, rarities) {
    return run.relics.length < run.relicSlots && relicCandidates(run, rarities).length > 0;
}
/** Donne une relique au hasard. Retourne sa déf, ou null si impossible. */
function grantRandomRelic(run, rng, rarities) {
    if (run.relics.length >= run.relicSlots)
        return null;
    const candidates = relicCandidates(run, rarities);
    if (candidates.length === 0)
        return null;
    const def = rng.pick(candidates);
    run.relics.push({ uid: newUid(run, 'r'), defId: def.id, counter: 0 });
    markSeen(run, 'relics', def.id);
    return def;
}
/** Codex : note une déf rencontrée pendant la run (tolère une run sans `seen`). */
function markSeen(run, what, id) {
    const list = run.seen?.[what];
    if (list && !list.includes(id))
        list.push(id);
}
/** Retire une relique au hasard. Retourne sa déf (ou null si inconnue). */
function loseRandomRelic(run, rng) {
    const index = rng.int(0, run.relics.length - 1);
    const [lost] = run.relics.splice(index, 1);
    return { id: lost.defId, def: RELICS[lost.defId] ?? null };
}
/** Dés sans trait (indices dans run.dice). */
function traitlessSlots(run) {
    return run.dice.map((d, i) => (d.trait ? -1 : i)).filter((i) => i >= 0);
}
function dieName(die) {
    return DICE[die.defId]?.name ?? 'Un dé';
}
function traitName(trait) {
    return TRAITS[trait]?.name ?? trait;
}
/** Incruste un trait sur un dé sans trait tiré au hasard. Retourne le texte, ou null si aucun dé libre. */
function inlayTrait(run, rng, trait) {
    const slots = traitlessSlots(run);
    if (slots.length === 0)
        return null;
    const die = run.dice[rng.pick(slots)];
    die.trait = trait;
    return `${dieName(die)} porte désormais le trait ${traitName(trait)}.`;
}
/** Malédictions de run tirables (registre lu à l'appel), en évitant celles déjà actives. */
function runCurseCandidates(run) {
    const all = Object.values(RUN_CURSES);
    const active = new Set((run.runCurses ?? []).map((c) => c.defId));
    const fresh = all.filter((d) => !active.has(d.id));
    return fresh.length > 0 ? fresh : all;
}
/** Pose une malédiction de run au hasard. Retourne le texte, ou null si le registre est vide. */
function inflictRunCurse(run, rng) {
    const candidates = runCurseCandidates(run);
    if (candidates.length === 0)
        return null;
    const def = rng.pick(candidates);
    if (!run.runCurses)
        run.runCurses = [];
    run.runCurses.push({ defId: def.id, combatsLeft: def.combats });
    return `Malédiction : ${def.name}. ${def.desc}`;
}
const NEXT_RARITY = { common: 'uncommon', uncommon: 'rare', rare: 'rare' };
function hurt(run, amount) {
    run.hp = Math.max(1, run.hp - amount);
}
function heal(run, amount) {
    run.hp = Math.min(run.maxHp, run.hp + amount);
}
function levelUp(run, kind) {
    run.comboLevels[kind] = (run.comboLevels[kind] ?? 1) + 1;
    return `${COMBOS[kind].name} passe au niveau ${run.comboLevels[kind]}.`;
}
/** Dés spéciaux tirables (hors Dé d'os). */
function specialDice(run) {
    return run.pool.dice.filter((id) => id !== 'os' && !!DICE[id]);
}
const PASS = {
    label: 'Passer son chemin',
    hint: 'Rien ne se passe.',
    apply: () => 'Vous reprenez la route sans vous retourner.',
};
// ───────────── Évènements ─────────────
export const EVENTS = {
    autel_sang: {
        id: 'autel_sang',
        title: 'Autel de sang',
        text: 'Une pierre plate, tachée de brun. Une coupe vide attend qu’on la remplisse. Quelque chose brille derrière.',
        choices: [
            {
                label: 'Verser un peu de sang',
                hint: 'Perdez 12 PV. Gagnez une relique au hasard.',
                available: (run) => run.hp > 12 && canReceiveRelic(run),
                apply: (run, rng) => {
                    hurt(run, 12);
                    const def = grantRandomRelic(run, rng);
                    return def ? `La coupe se remplit. Vous obtenez : ${def.name}.` : 'La coupe se remplit. Rien ne vient.';
                },
            },
            {
                label: 'Verser beaucoup de sang',
                hint: 'Perdez 25 PV. Gagnez une relique peu commune ou rare.',
                available: (run) => run.hp > 25 && canReceiveRelic(run, ['uncommon', 'rare']),
                apply: (run, rng) => {
                    hurt(run, 25);
                    const def = grantRandomRelic(run, rng, ['uncommon', 'rare']);
                    return def ? `La coupe déborde. Vous obtenez : ${def.name}.` : 'La coupe déborde. Rien ne vient.';
                },
            },
            PASS,
        ],
    },
    copiste: {
        id: 'copiste',
        title: 'Le copiste aveugle',
        text: 'Un vieil homme écrit dans le noir. Contre quelques pièces, il ajoute une ligne à votre grimoire. Il ne demande pas laquelle.',
        choices: [
            {
                label: 'Payer 20 or',
                hint: 'Le Brelan gagne un niveau.',
                available: (run) => run.gold >= 20,
                apply: (run) => {
                    run.gold -= 20;
                    return `La plume gratte. ${levelUp(run, 'triple')}`;
                },
            },
            {
                label: 'Payer 12 or',
                hint: 'Une combinaison au hasard gagne un niveau.',
                available: (run) => run.gold >= 12,
                apply: (run, rng) => {
                    run.gold -= 12;
                    return `Il écrit sans regarder. ${levelUp(run, rng.pick(COMBO_KINDS))}`;
                },
            },
            PASS,
        ],
    },
    forgeron_ivre: {
        id: 'forgeron_ivre',
        title: 'Le forgeron ivre',
        text: 'Il tient à peine debout, mais son marteau tape juste. En principe.',
        choices: [
            {
                label: 'Lui confier un dé',
                hint: 'Un Dé d’os (à défaut, un dé au hasard) devient un dé spécial au hasard.',
                available: (run) => run.dice.length > 0 && specialDice(run).length > 0,
                apply: (run, rng) => {
                    const osSlots = run.dice.map((d, i) => (d.defId === 'os' ? i : -1)).filter((i) => i >= 0);
                    const slot = osSlots.length > 0 ? rng.pick(osSlots) : rng.int(0, run.dice.length - 1);
                    const before = DICE[run.dice[slot].defId]?.name ?? 'un dé';
                    const def = DICE[rng.pick(specialDice(run))];
                    const inst = { uid: newUid(run, 'd'), defId: def.id, faces: [...def.faces] };
                    if (def.trait)
                        inst.trait = def.trait;
                    run.dice[slot] = inst;
                    markSeen(run, 'dice', def.id);
                    return `Trois coups de marteau, un hoquet. ${before} devient ${def.name}.`;
                },
            },
            {
                label: 'Lui payer à boire',
                hint: 'Perdez 5 or. Soigne 10 PV.',
                available: (run) => run.gold >= 5,
                apply: (run) => {
                    run.gold -= 5;
                    heal(run, 10);
                    return 'Il trinque à votre santé. Elle s’en porte mieux : +10 PV.';
                },
            },
            PASS,
        ],
    },
    tripot: {
        id: 'tripot',
        title: 'La partie sur le cercueil',
        text: 'Trois squelettes jouent aux dés sur un cercueil. Il reste une place. Ils trichent, évidemment.',
        choices: [
            {
                label: 'Miser 10 or',
                hint: 'Une chance sur deux de remporter 25 or. Sinon, la mise est perdue.',
                available: (run) => run.gold >= 10,
                apply: (run, rng) => {
                    run.gold -= 10;
                    if (rng.chance(0.5)) {
                        run.gold += 25;
                        return 'Brelan d’as. Les squelettes claquent des dents : +25 or.';
                    }
                    return 'Ils raflent la mise sans un mot : −10 or.';
                },
            },
            {
                label: 'Miser votre sang',
                hint: 'Perdez 8 PV. Une chance sur deux de gagner une relique.',
                available: (run) => run.hp > 8 && canReceiveRelic(run),
                apply: (run, rng) => {
                    hurt(run, 8);
                    if (rng.chance(0.5)) {
                        const def = grantRandomRelic(run, rng);
                        if (def)
                            return `Vous gagnez. Ils vous paient avec ce qu’ils ont : ${def.name}.`;
                    }
                    return 'Farkle. Ils gardent le sang : −8 PV.';
                },
            },
            PASS,
        ],
    },
    barque: {
        id: 'barque',
        title: 'La barque vide',
        text: 'Une barque glisse seule sur l’eau noire. Sur le banc, une boîte à offrandes. Le Passeur n’est pas loin.',
        choices: [
            {
                label: 'Offrir une relique',
                hint: 'Perdez une relique au hasard. Gagnez 15 cendres.',
                available: (run) => run.relics.length > 0,
                apply: (run, rng) => {
                    const { def } = loseRandomRelic(run, rng);
                    run.cendres += 15;
                    return `${def?.name ?? 'Une relique'} coule sans un bruit. +15 cendres.`;
                },
            },
            {
                label: 'Offrir 10 or',
                hint: 'Gagnez 4 cendres.',
                available: (run) => run.gold >= 10,
                apply: (run) => {
                    run.gold -= 10;
                    run.cendres += 4;
                    return 'Les pièces tintent au fond de la boîte. +4 cendres.';
                },
            },
            PASS,
        ],
    },
    mendiant: {
        id: 'mendiant',
        title: 'Le mendiant d’os',
        text: 'Un homme adossé au mur tend une sébile pleine de pièces. Il a l’air de dormir. Il a l’air.',
        choices: [
            {
                label: 'Lui donner 8 or',
                hint: '+5 PV max et soigne 5 PV.',
                available: (run) => run.gold >= 8,
                apply: (run) => {
                    run.gold -= 8;
                    run.maxHp += 5;
                    heal(run, 5);
                    return 'Il vous bénit d’une main sale. Ça compte quand même : +5 PV max.';
                },
            },
            {
                label: 'Voler sa sébile',
                hint: 'Gagnez 15 or. Perdez 6 PV max.',
                available: (run) => run.maxHp > 12,
                apply: (run) => {
                    run.gold += 15;
                    run.maxHp -= 6;
                    run.hp = Math.min(run.hp, run.maxHp);
                    return 'Il ne dormait pas. Sa malédiction vous suit : +15 or, −6 PV max.';
                },
            },
            PASS,
        ],
    },
    // ───────────── v2 ─────────────
    pacte_ombre: {
        id: 'pacte_ombre',
        title: 'Le pacte de l’homme gris',
        text: 'Un homme gris attend sous une voûte, un parchemin déroulé sur les genoux. Il a déjà écrit votre nom. Il ne manque que la signature.',
        choices: [
            {
                label: 'Signer de votre sang',
                hint: 'Gagnez une relique rare. Subissez une malédiction de descente au hasard.',
                available: (run) => canReceiveRelic(run, ['rare']) && runCurseCandidates(run).length > 0,
                apply: (run, rng) => {
                    const def = grantRandomRelic(run, rng, ['rare']);
                    const curse = inflictRunCurse(run, rng);
                    const gain = def ? `Vous obtenez : ${def.name}.` : 'Le parchemin brûle. Rien ne vient.';
                    return curse ? `${gain} ${curse}` : gain;
                },
            },
            {
                label: 'Signer à l’encre',
                hint: 'Gagnez 30 or. Subissez une malédiction de descente au hasard.',
                available: (run) => runCurseCandidates(run).length > 0,
                apply: (run, rng) => {
                    run.gold += 30;
                    const curse = inflictRunCurse(run, rng);
                    return curse ? `Il compte trente pièces dans votre main. ${curse}` : 'Il compte trente pièces dans votre main.';
                },
            },
            PASS,
        ],
    },
    graveur: {
        id: 'graveur',
        title: 'Le graveur de dés',
        text: 'Un vieil homme grave des signes sur des dés avec la pointe d’un clou. Il vous tend la main, paume ouverte.',
        choices: [
            {
                label: 'Payer 15 or',
                hint: 'Un de vos dés sans trait reçoit un trait au hasard.',
                available: (run) => run.gold >= 15 && traitlessSlots(run).length > 0,
                apply: (run, rng) => {
                    run.gold -= 15;
                    const text = inlayTrait(run, rng, rng.pick(DIE_TRAITS));
                    return text ? `Le clou crisse longtemps. ${text}` : 'Il ne trouve aucune face libre et garde l’or.';
                },
            },
            {
                label: 'Lui offrir 8 PV',
                hint: 'Un de vos dés sans trait devient sanglant : il soigne 2 PV quand il marque.',
                available: (run) => run.hp > 8 && traitlessSlots(run).length > 0,
                apply: (run, rng) => {
                    hurt(run, 8);
                    const text = inlayTrait(run, rng, 'sanglant');
                    return text ? `Il trempe le clou dans la plaie. ${text}` : 'Il trempe le clou, puis hausse les épaules.';
                },
            },
            PASS,
        ],
    },
    chantre: {
        id: 'chantre',
        title: 'Le chantre des suites',
        text: 'Une voix monte d’une chapelle inondée. Le chantre compte ses notes sur ses doigts : un, deux, trois, quatre, cinq.',
        choices: [
            {
                label: 'Chanter la gamme (12 or)',
                hint: 'La Petite suite et la Grande suite gagnent un niveau.',
                available: (run) => run.gold >= 12,
                apply: (run) => {
                    run.gold -= 12;
                    return `Vous tenez la dernière note. ${levelUp(run, 'lowStraight')} ${levelUp(run, 'highStraight')}`;
                },
            },
            {
                label: 'Chanter à deux voix',
                hint: 'Perdez 6 PV. Les Trois paires gagnent un niveau.',
                available: (run) => run.hp > 6,
                apply: (run) => {
                    hurt(run, 6);
                    return `Votre voix se brise sur l’accord. ${levelUp(run, 'threePairs')}`;
                },
            },
            PASS,
        ],
    },
    fontaine_tiede: {
        id: 'fontaine_tiede',
        title: 'La fontaine tiède',
        text: 'Une fontaine coule dans la roche. L’eau est tiède, presque comme du sang. Elle n’en a pas le goût.',
        choices: [
            {
                label: 'Boire à longs traits',
                hint: 'Perdez 3 PV max. Soigne 25 PV.',
                available: (run) => run.maxHp > 13,
                apply: (run) => {
                    run.maxHp -= 3;
                    run.hp = Math.min(run.hp, run.maxHp);
                    heal(run, 25);
                    return 'L’eau descend lourdement. −3 PV max, +25 PV.';
                },
            },
            {
                label: 'Remplir une fiole',
                hint: 'Récupérez une charge de fiole.',
                available: (run) => run.fioles.charges < run.fioles.max,
                apply: (run) => {
                    run.fioles.charges = Math.min(run.fioles.max, run.fioles.charges + 1);
                    return `La fiole se remplit jusqu’au col. Fioles : ${run.fioles.charges}/${run.fioles.max}.`;
                },
            },
            PASS,
        ],
    },
    colporteur: {
        id: 'colporteur',
        title: 'Le colporteur sans ombre',
        text: 'Un homme ouvre une malle pleine de reliques. La lanterne l’éclaire de face, et pourtant aucune ombre ne tombe derrière lui.',
        choices: [
            {
                label: 'Échanger une relique',
                hint: 'Perdez une relique au hasard. Gagnez une relique de la rareté au-dessus (rare reste rare).',
                available: (run) => run.relics.length > 0 && relicCandidates(run).length > 0,
                apply: (run, rng) => {
                    const lost = loseRandomRelic(run, rng);
                    const target = NEXT_RARITY[lost.def?.rarity ?? 'common'];
                    const pool = relicCandidates(run, [target]).filter((d) => d.id !== lost.id);
                    const fallback = relicCandidates(run).filter((d) => d.id !== lost.id);
                    const choice = pool.length > 0 ? pool : fallback;
                    const lostName = lost.def?.name ?? 'Votre relique';
                    if (choice.length === 0)
                        return `${lostName} disparaît dans la malle. Il n’a rien à vous rendre.`;
                    const def = rng.pick(choice);
                    run.relics.push({ uid: newUid(run, 'r'), defId: def.id, counter: 0 });
                    markSeen(run, 'relics', def.id);
                    return `${lostName} disparaît dans la malle. Il vous tend : ${def.name}.`;
                },
            },
            {
                label: 'Vendre une relique',
                hint: 'Perdez une relique au hasard. Gagnez 25 or.',
                available: (run) => run.relics.length > 0,
                apply: (run, rng) => {
                    const { def } = loseRandomRelic(run, rng);
                    run.gold += 25;
                    return `${def?.name ?? 'Une relique'} change de mains. +25 or.`;
                },
            },
            PASS,
        ],
    },
    cloche_engloutie: {
        id: 'cloche_engloutie',
        title: 'La cloche engloutie',
        text: 'Une cloche de bronze repose au fond d’un bassin noir. Quelque chose brille sous sa robe. Le battant bouge encore.',
        choices: [
            {
                label: 'Plonger',
                hint: 'Une chance sur deux de gagner 35 or. Sinon, perdez 10 PV.',
                available: (run) => run.hp > 10,
                apply: (run, rng) => {
                    if (rng.chance(0.5)) {
                        run.gold += 35;
                        return 'Une bourse pourrie, encore pleine. +35 or.';
                    }
                    hurt(run, 10);
                    return 'La cloche bascule sur votre bras. −10 PV.';
                },
            },
            {
                label: 'Faire sonner la cloche',
                hint: 'Perdez 8 PV max. Gagnez un parchemin de Brutalité (+1 mult de départ à chaque tour).',
                available: (run) => run.maxHp > 18,
                apply: (run) => {
                    run.maxHp -= 8;
                    run.hp = Math.min(run.hp, run.maxHp);
                    run.scrolls.brutalite += 1;
                    return `Le son vous traverse les os. −8 PV max, Brutalité ${run.scrolls.brutalite}.`;
                },
            },
            PASS,
        ],
    },
};
