// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
import { DICE } from './dice.js';
import { HERITAGES } from './heritages.js';
import { RELICS } from './relics.js';
import { RUNES } from './runes.js';
import { TRAITS } from './traits.js';
/**
 * Registre des déblocages (Chapelle). Clé = id.
 * Chaque relique / dé / rune / héritage verrouillé est accordé ici, ainsi que les Carrières de craie.
 * Coûts en cendres déposées chez le Passeur, de 15 à 180, prérequis en arbres courts (profondeur ≤ 3).
 *
 * Échelonnement : total ≈ 2 650 cendres. Au cercle 0, une run du bot malin dépose ~14 cendres
 * (mort au biome 2), ~50 (mort au Puits) à ~85 (victoire), davantage aux cercles élevés (×1,15 par cercle) ; mesuré par
 * `npm run balance` : ~25–30 runs du bot malin pour tout débloquer (docs/BALANCE.md).
 */
/** Ce que fait l'objet accordé, avec son propre texte : trait du dé d'abord, sans la phrase du compteur d'une relique. */
const effect = (def) => `${def.trait ? `${TRAITS[def.trait].name}. ` : ''}${def.desc.replace(/ [^.]*\{counter\}\.$/u, '')}`;
export const UNLOCKS = {
    // ───────────── Bonus de départ ─────────────
    bourse_depart: {
        id: 'bourse_depart',
        name: 'Bourse de départ',
        desc: '+15 or au départ de chaque descente.',
        cost: 20,
        grants: { kind: 'startBonus', bonus: 'gold', amount: 15 },
    },
    vigueur: {
        id: 'vigueur',
        name: 'Vigueur',
        desc: '+10 PV max au départ de chaque descente.',
        cost: 40,
        grants: { kind: 'startBonus', bonus: 'hp', amount: 10 },
    },
    fiole_sup: {
        id: 'fiole_sup',
        name: 'Troisième fiole',
        desc: 'Une fiole de plus au départ.',
        cost: 80,
        requires: ['vigueur'],
        grants: { kind: 'startBonus', bonus: 'fiole', amount: 1 },
    },
    de_braise_depart: {
        id: 'de_braise_depart',
        name: 'Braise au creux de la main',
        desc: 'Un de vos Dés d’os devient un Dé de braise : +50 points quand il marque.',
        cost: 50,
        grants: { kind: 'startBonus', bonus: 'startDie', amount: 1, dieId: 'braise' },
    },
    poche_runes: {
        id: 'poche_runes',
        name: 'Poche à runes',
        desc: 'Un emplacement de rune de plus.',
        cost: 90,
        requires: ['rune_revenant'],
        grants: { kind: 'startBonus', bonus: 'runeSlot', amount: 1 },
    },
    ceinture: {
        id: 'ceinture',
        name: 'Ceinture de reliques',
        desc: 'Un emplacement de relique de plus.',
        cost: 160,
        requires: ['fiole_sup'],
        grants: { kind: 'startBonus', bonus: 'relicSlot', amount: 1 },
    },
    // ───────────── Héritages ─────────────
    her_parieur: {
        id: 'her_parieur',
        name: 'Héritage : le Parieur',
        desc: effect(HERITAGES.parieur),
        cost: 60,
        requires: ['de_parieur'],
        grants: { kind: 'heritage', id: 'parieur' },
    },
    her_usurier: {
        id: 'her_usurier',
        name: 'Héritage : l’Usurier',
        desc: effect(HERITAGES.usurier),
        cost: 70,
        requires: ['bourse_depart'],
        grants: { kind: 'heritage', id: 'usurier' },
    },
    her_forgeron: {
        id: 'her_forgeron',
        name: 'Héritage : le Forgeron',
        desc: effect(HERITAGES.forgeron),
        cost: 100,
        requires: ['de_bouffon'],
        grants: { kind: 'heritage', id: 'forgeron' },
    },
    her_flagellant: {
        id: 'her_flagellant',
        name: 'Héritage : le Flagellant',
        desc: effect(HERITAGES.flagellant),
        cost: 110,
        requires: ['vigueur'],
        grants: { kind: 'heritage', id: 'flagellant' },
    },
    // ───────────── Biome ─────────────
    carrieres: {
        id: 'carrieres',
        name: 'Les Carrières de craie',
        desc: 'Un second biome d’entrée, à choisir avant de descendre.',
        cost: 75,
        grants: { kind: 'biome', id: 'carrieres' },
    },
    // ───────────── Dés ─────────────
    de_parieur: {
        id: 'de_parieur',
        name: 'Dé du parieur',
        desc: effect(DICE.parieur),
        cost: 15,
        grants: { kind: 'die', id: 'parieur' },
    },
    de_pierre: {
        id: 'de_pierre',
        name: 'Dé de pierre tombale',
        desc: effect(DICE.pierre),
        cost: 25,
        grants: { kind: 'die', id: 'pierre' },
    },
    de_vipere: {
        id: 'de_vipere',
        name: 'Dé de vipère',
        desc: effect(DICE.vipere),
        cost: 30,
        grants: { kind: 'die', id: 'vipere' },
    },
    de_reliquaire: {
        id: 'de_reliquaire',
        name: 'Dé de reliquaire',
        desc: effect(DICE.reliquaire),
        cost: 35,
        grants: { kind: 'die', id: 'reliquaire' },
    },
    de_deux_tours: {
        id: 'de_deux_tours',
        name: 'Dé des deux tours',
        desc: effect(DICE.deux_tours),
        cost: 40,
        grants: { kind: 'die', id: 'deux_tours' },
    },
    de_chanoine: {
        id: 'de_chanoine',
        name: 'Dé du chanoine',
        desc: effect(DICE.chanoine),
        cost: 45,
        requires: ['de_pierre'],
        grants: { kind: 'die', id: 'chanoine' },
    },
    de_supplicie: {
        id: 'de_supplicie',
        name: 'Dé du supplicié',
        desc: effect(DICE.supplicie),
        cost: 65,
        requires: ['her_flagellant'],
        grants: { kind: 'die', id: 'supplicie' },
    },
    de_bouffon: {
        id: 'de_bouffon',
        name: 'Dé du bouffon',
        desc: effect(DICE.bouffon),
        cost: 70,
        requires: ['de_parieur'],
        grants: { kind: 'die', id: 'bouffon' },
    },
    de_rosace: {
        id: 'de_rosace',
        name: 'Dé de rosace',
        desc: effect(DICE.rosace),
        cost: 75,
        requires: ['de_reliquaire'],
        grants: { kind: 'die', id: 'rosace' },
    },
    de_devin: {
        id: 'de_devin',
        name: 'Dé du devin',
        desc: effect(DICE.devin),
        cost: 90,
        requires: ['de_bouffon'],
        grants: { kind: 'die', id: 'devin' },
    },
    de_fou: {
        id: 'de_fou',
        name: 'Dé du fou',
        desc: effect(DICE.fou),
        cost: 120,
        requires: ['de_bouffon'],
        grants: { kind: 'die', id: 'fou' },
    },
    // ───────────── Runes ─────────────
    rune_revenant: {
        id: 'rune_revenant',
        name: 'Rune du revenant',
        desc: effect(RUNES.rune_revenant),
        cost: 40,
        grants: { kind: 'rune', id: 'rune_revenant' },
    },
    rune_echo: {
        id: 'rune_echo',
        name: 'Rune d’écho',
        desc: effect(RUNES.rune_echo),
        cost: 60,
        requires: ['rune_revenant'],
        grants: { kind: 'rune', id: 'rune_echo' },
    },
    // ───────────── Reliques ─────────────
    rel_mortier: {
        id: 'rel_mortier',
        name: 'Mortier d’apothicaire',
        desc: effect(RELICS.mortier),
        cost: 35,
        grants: { kind: 'relic', id: 'mortier' },
    },
    rel_tambour: {
        id: 'rel_tambour',
        name: 'Tambour de peau',
        desc: effect(RELICS.tambour),
        cost: 35,
        grants: { kind: 'relic', id: 'tambour' },
    },
    rel_soufflet: {
        id: 'rel_soufflet',
        name: 'Soufflet de forge',
        desc: effect(RELICS.soufflet),
        cost: 40,
        grants: { kind: 'relic', id: 'soufflet' },
    },
    rel_sceau: {
        id: 'rel_sceau',
        name: 'Sceau du marchand',
        desc: effect(RELICS.sceau_marchand),
        cost: 40,
        grants: { kind: 'relic', id: 'sceau_marchand' },
    },
    rel_balance: {
        id: 'rel_balance',
        name: 'Balance du changeur',
        desc: effect(RELICS.balance),
        cost: 45,
        grants: { kind: 'relic', id: 'balance' },
    },
    rel_stigmate: {
        id: 'rel_stigmate',
        name: 'Stigmate',
        desc: effect(RELICS.stigmate),
        cost: 45,
        grants: { kind: 'relic', id: 'stigmate' },
    },
    rel_chandelier: {
        id: 'rel_chandelier',
        name: 'Chandelier à deux branches',
        desc: effect(RELICS.chandelier),
        cost: 50,
        requires: ['de_deux_tours'],
        grants: { kind: 'relic', id: 'chandelier' },
    },
    rel_grimoire: {
        id: 'rel_grimoire',
        name: 'Grimoire rongé',
        desc: effect(RELICS.grimoire_ronge),
        cost: 55,
        grants: { kind: 'relic', id: 'grimoire_ronge' },
    },
    rel_glas: {
        id: 'rel_glas',
        name: 'Glas',
        desc: effect(RELICS.glas),
        cost: 80,
        requires: ['vigueur'],
        grants: { kind: 'relic', id: 'glas' },
    },
    rel_masque: {
        id: 'rel_masque',
        name: 'Masque de bouffon',
        desc: effect(RELICS.masque_bouffon),
        cost: 90,
        requires: ['de_bouffon'],
        grants: { kind: 'relic', id: 'masque_bouffon' },
    },
    rel_couronne: {
        id: 'rel_couronne',
        name: 'Couronne du pendu',
        desc: effect(RELICS.couronne_pendu),
        cost: 100,
        requires: ['rel_tambour'],
        grants: { kind: 'relic', id: 'couronne_pendu' },
    },
    rel_couronne_or: {
        id: 'rel_couronne_or',
        name: 'Couronne d’or fondu',
        desc: effect(RELICS.couronne_or),
        cost: 110,
        requires: ['rel_balance'],
        grants: { kind: 'relic', id: 'couronne_or' },
    },
    rel_crane_jumeau: {
        id: 'rel_crane_jumeau',
        name: 'Crâne bicéphale',
        desc: effect(RELICS.crane_jumeau),
        cost: 110,
        requires: ['rel_chandelier'],
        grants: { kind: 'relic', id: 'crane_jumeau' },
    },
    rel_fournaise: {
        id: 'rel_fournaise',
        name: 'Cœur de fournaise',
        desc: effect(RELICS.fournaise),
        cost: 120,
        requires: ['rel_tambour'],
        grants: { kind: 'relic', id: 'fournaise' },
    },
    rel_ostensoir: {
        id: 'rel_ostensoir',
        name: 'Ostensoir',
        desc: effect(RELICS.ostensoir),
        cost: 130,
        requires: ['rel_soufflet'],
        grants: { kind: 'relic', id: 'ostensoir' },
    },
};
