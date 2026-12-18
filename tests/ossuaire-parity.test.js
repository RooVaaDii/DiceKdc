/**
 * Parité moteur : le simulateur (scripts/simulate-ossuaire.mjs) sur 40 graines doit produire
 * exactement la sortie du prototype d'origine (`npx vite-node scripts/simulate.ts 40`).
 * Les chiffres attendus ont été relevés sur le prototype TypeScript ; seule la durée varie.
 * Si ce test casse, une règle ou un chiffre du moteur a changé : relancer l'équilibrage.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../scripts/simulate-ossuaire.mjs', import.meta.url));

const ATTENDU = `

Crashs    : 0
Blocages  : 0

Victoires : 0 / 40 (0.0 %)
Atteint le biome 2 : 40.0 %   le biome 3 : 2.5 %   le Puits : 0.0 %

Fin de run par biome :
  1. catacombes    arrivées   40   morts   24 (60.0 %)
  2. egouts        arrivées   16   morts   15 (93.8 %)
  3. clocher       arrivées    1   morts    1 (100.0 %)

Tueurs principaux : Le Roi des os 24, La Lèpre-Mère 13, La Mère des boues 2, Le Bourdon 1

Combats (tous, gagnés ou perdus) :
  tier  type     n      tours moy  PV perdus moy  taux de mort
  1     combat     119        2.6            3.3         0.0 %
  1     elite       12        5.5           10.4         0.0 %
  1     boss        40       13.3           77.9        60.0 %
  2     combat      49        4.1           15.8         0.0 %
  2     elite        4       10.5           77.0        50.0 %
  2     boss        14       12.9           57.4        92.9 %
  3     combat       3        6.3           17.0         0.0 %
  3     elite        1       10.0           87.0       100.0 %
PV moyens perdus par combat (tous) : 23.4
Plus gros coup : 36720 (graine 1000)
Actions moyennes par run : 110.7
`;

test('simulation 40 graines : identique au prototype', () => {
  const out = execFileSync(process.execPath, [SCRIPT, '40'], { encoding: 'utf8' });
  const lignes = out.replace(/\n+$/, '').split('\n');
  assert.match(lignes[0], /^OSSUAIRE — simulation de 40 runs \(graines 1000…1039\), héritage par défaut, cercle 0, \d+ ms$/);
  assert.equal(lignes.slice(1).join('\n'), ATTENDU.replace(/^\n/, '').replace(/\n$/, ''));
});
