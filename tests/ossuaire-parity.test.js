/**
 * Témoin du moteur : le simulateur (scripts/simulate-ossuaire.mjs) sur 40 graines doit produire exactement cette sortie.
 * Relevée d'abord sur le prototype TypeScript (portage identique), puis refaite au rééquilibrage de décembre 2026
 * (docs/ossuaire/BALANCE.md). Si ce test casse, une règle ou un chiffre du moteur a changé : relancer l'équilibrage,
 * puis recopier ici la nouvelle sortie.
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
Atteint le biome 2 : 52.5 %   le biome 3 : 17.5 %   le Puits : 0.0 %

Fin de run par biome :
  1. catacombes    arrivées   40   morts   19 (47.5 %)
  2. egouts        arrivées   21   morts   14 (66.7 %)
  3. clocher       arrivées    7   morts    7 (100.0 %)

Tueurs principaux : Le Roi des os 19, La Lèpre-Mère 10, Le Père des pendus 4, Le Grand Vidangeur 2, Le Bourdon 2, Sonneur sourd 1

Combats (tous, gagnés ou perdus) :
  tier  type     n      tours moy  PV perdus moy  taux de mort
  1     combat     119        2.6            3.3         0.0 %
  1     elite       12        5.5           10.4         0.0 %
  1     boss        40       13.1           73.5        47.5 %
  2     combat      66        3.5           11.8         1.5 %
  2     elite        7       10.1           62.3        42.9 %
  2     boss        17       13.1           66.1        58.8 %
  3     combat      20        5.1           22.1         5.0 %
  3     elite        3        5.0           42.7        66.7 %
  3     boss         4        8.0           57.3       100.0 %
PV moyens perdus par combat (tous) : 22.9
Plus gros coup : 42000 (graine 1011)
Actions moyennes par run : 128.5
`;

test('simulation 40 graines : sortie attendue', () => {
  const out = execFileSync(process.execPath, [SCRIPT, '40'], { encoding: 'utf8' });
  const lignes = out.replace(/\n+$/, '').split('\n');
  assert.match(lignes[0], /^OSSUAIRE — simulation de 40 runs \(graines 1000…1039\), héritage par défaut, cercle 0, \d+ ms$/);
  assert.equal(lignes.slice(1).join('\n'), ATTENDU.replace(/^\n/, '').replace(/\n$/, ''));
});
