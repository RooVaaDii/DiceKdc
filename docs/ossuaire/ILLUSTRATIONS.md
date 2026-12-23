# L’Ossuaire : illustrations à fournir

Cette liste est générée depuis le contenu réel du mode (`js/ossuaire/content`). Le **nom de fichier** est l’id, à garder tel quel : c’est lui qui branche l’image.

## Format commun
- **Fichier** : PNG ou WebP, **fond transparent** (sauf pour les décors). Je produis moi-même les tailles finales en WebP, comme pour `img/camp/` et `img/heads/`.
- **Style** : celui des illustrations déjà présentes dans DiceKdc (`img/camp/*.webp`, `img/heads/`, `img/bank/`). Encre brune cernée, papier crème, rouille et or, lumière chaude. Pas de texte dans l’image.
- **Ce qui reste en dessin vectoriel** (je m’en charge, aucune image à fournir) : les dés (leurs faces comptent), les marques de trait, les icônes de salle sur la carte et l’interface.

| Famille | Nombre | Taille à fournir | Cadrage | Priorité |
|---|---|---|---|---|
| Monstres | 65 | 1024×1024 | portrait buste ou en pied, centré, marge de 8 % | 1 (boss et élites d’abord) |
| Biomes : décor | 9 | 1600×900 | paysage, sans personnage, centre calme (le texte et les dés se posent dessus) | 1 |
| Reliques | 45 | 512×512 | l’objet seul, de trois quarts, centré | 2 |
| Runes | 12 | 512×512 | pierre levée ou galet gravé, centré | 3 |
| Héritages | 6 | 768×768 | portrait buste du personnage de départ | 2 |
| Évènements (autel) | 12 | 1200×800 | vignette de scène, sans personnage principal au centre | 3 |
| Personnages et lieux | 7 | 768×768 ou 1200×800 | voir la liste | 2 |
| Bannière du mode | 1 | 1024×1024 | emblème, fond transparent, lisible à 96 px | 1 |

Total : 157 illustrations. Si c’est trop : les 9 boss, les élites, les 9 décors de biome et la bannière suffisent à changer l’allure du mode (37 images).

## 1. Monstres, par biome

### Catacombes (palier 1, teinte #6b6252)
> Des galeries d’ossements empilés avec soin. Quelqu’un tient à l’ordre, ici.

| Fichier | Nom | Rang | Pour l’illustrateur |
|---|---|---|---|
| `roi_os` | Le Roi des os | boss | Assis sur un trône de crânes, il en réclame un de plus. |
| `gardien_ossuaire` | Gardien de l’ossuaire | élite | Une armure pleine de tibias. Il compte les vôtres. |
| `pretre_cendre` | Prêtre des cendres | élite | Récite la messe des morts en boucle. Les morts ont fini par partir. |
| `rat_charnier` | Rat des charniers | normal | Gros comme un chat, et moins aimable. |
| `squelette` | Squelette de garde | normal | Monte la garde depuis trois siècles. Personne n’est venu le relever. |
| `goule` | Goule affamée | normal | Se recoud avec ce qu’elle trouve. Elle trouve beaucoup. |
| `fossoyeur` | Fossoyeur égaré | normal | Creuse encore. Il a oublié pour qui. |
| `feu_follet` | Feu follet | normal | Une flamme bleue qui ricane. Ne la suivez pas. |

### Carrières de craie (palier 1, teinte #737a7a)
> Des galeries blanches taillées à la main. La poussière étouffe tout, même les petits chiffres.

| Fichier | Nom | Rang | Pour l’illustrateur |
|---|---|---|---|
| `dame_craie` | La Dame de craie | boss | Une statue sans visage au bout de la dernière galerie. Elle a sculpté les autres. |
| `contremaitre` | Le Contremaître | élite | Il tient le registre des journées. La vôtre ne sera pas payée. |
| `colosse_craie` | Colosse de craie | élite | Taillé dans un seul bloc pour garder la galerie. Il s’effrite, lentement. |
| `tailleur_craie` | Tailleur de craie | normal | Il taille des marches vers le bas. Il n’est jamais remonté. |
| `mineur_aveugle` | Mineur aveugle | normal | La poussière lui a pris les yeux. Il a gardé l’oreille, et la pioche. |
| `fossile` | Fossile remuant | normal | Une bête d’avant les hommes, prise dans la roche. La roche a lâché. |
| `pipistrelles` | Nuée de pipistrelles | normal | Mille ailes dans le noir. Une seule morsure, mille fois. |
| `rat_charnier` | Rat des charniers | normal | déjà listé (Catacombes) : même image |

### Égouts de la Lèpre (palier 2, teinte #4f5a40)
> L’eau monte aux chevilles et ne sent rien de bon. Chaque faux pas coûte cher.

| Fichier | Nom | Rang | Pour l’illustrateur |
|---|---|---|---|
| `lepre_mere` | La Lèpre-Mère | boss | La maladie a fini par se donner un corps. Il n’est pas beau. |
| `mere_boues` | La Mère des boues | élite | Tout ce qui tombe dans les égouts finit par lui appartenir. |
| `grand_vidangeur` | Le Grand Vidangeur | élite | Il cure les égouts depuis toujours. Sa cotte est hérissée de dents de rats. |
| `roi_rats` | Roi-de-rats | normal | Douze rats noués par la queue. Ils ne sont pas d’accord sur la direction. |
| `lepreux` | Lépreux à la crécelle | normal | La crécelle prévient de son approche. Trop tard, en général. |
| `sangsue` | Sangsue des cuves | normal | Longue comme un bras. Elle aime les bras. |
| `chien_noir` | Chien noir | normal | Il suit les cortèges funèbres. Aujourd’hui, c’est le vôtre. |
| `pleureuse` | Pleureuse | normal | Payée pour pleurer aux enterrements. Elle fait des heures sup. |

### Scriptorium noyé (palier 2, teinte #3f4f5a)
> Des pupitres sous un pied d’eau, des livres qui flottent. L’ordre des choses y est sacré.

| Fichier | Nom | Rang | Pour l’illustrateur |
|---|---|---|---|
| `abbe_eaux` | L’Abbé des eaux | boss | Il a béni la crue. La crue ne l’a pas remercié. |
| `archiviste` | Archiviste sans yeux | élite | Connaît chaque registre par cœur. Le vôtre est presque fini. |
| `censeur` | Le Censeur | élite | Il raye ce qui dépasse. Dans vos comptes, il trouve toujours quelque chose. |
| `copiste_noye` | Copiste noyé | normal | Recopie sa dernière page depuis l’inondation. L’encre coule. |
| `enlumineur` | Enlumineur fou | normal | Il peint à la feuille d’or. La feuille, c’est la vôtre. |
| `reliure` | Reliure vivante | normal | Un in-folio relié en peau. La peau n’était pas d’accord. |
| `chien_noir` | Chien noir | normal | déjà listé (Égouts de la Lèpre) : même image |
| `pleureuse` | Pleureuse | normal | déjà listé (Égouts de la Lèpre) : même image |

### Jardin des gisants (palier 2, teinte #6e5c5a)
> Des tombes couchées deux par deux sous les rosiers. Ici, rien ne repose seul.

| Fichier | Nom | Rang | Pour l’illustrateur |
|---|---|---|---|
| `gisante_roses` | La Gisante aux roses | boss | On l’a couchée sous un lit de roses. Les racines ont fini par la relever. |
| `veuve_lierre` | La Veuve au lierre | élite | Le lierre la tient debout. Coupez-le, il repousse pendant la nuit. |
| `ange_tombes` | L’Ange des tombes | élite | Il pleurait de pierre sur un caveau. Il a fini ses larmes. |
| `gisant` | Gisant éveillé | normal | Couché sur sa tombe depuis deux cents ans. Il s’est assis. |
| `ronces` | Ronces funéraires | normal | Elles poussent sur les tombes oubliées. Elles n’aiment pas qu’on s’en souvienne. |
| `jardinier` | Jardinier des morts | normal | Il taille les rosiers à la cisaille. Il ne fait pas la différence avec vous. |
| `jumeaux` | Jumeaux de pierre | normal | Deux frères sculptés sur le même socle. Ils frappent toujours ensemble. |
| `pleureuse` | Pleureuse | normal | déjà listé (Égouts de la Lèpre) : même image |

### Clocher des Pendus (palier 3, teinte #584a5c)
> Des cordes partout, et pas toutes pour les cloches. Le bourdon couvre les petites voix.

| Fichier | Nom | Rang | Pour l’illustrateur |
|---|---|---|---|
| `pere_pendus` | Le Père des pendus | boss | Il a noué chaque corde du clocher. Il en a gardé une pour vous. |
| `bourdon` | Le Bourdon | élite | La grande cloche s’est décrochée. Elle roule vers vous. |
| `carillonneur` | Le Carillonneur | élite | Douze cloches, douze cordes, deux mains. Il s’est fait pousser le reste. |
| `pendu` | Pendu qui grince | normal | La corde a cédé. Lui, non. |
| `sonneur` | Sonneur sourd | normal | Il sonne l’heure toutes les heures. Et entre les heures. |
| `corbeaux` | Nuée de corbeaux | normal | Ils ont fini les pendus. Ils cherchent la suite. |
| `gargouille` | Gargouille | normal | Crache la pluie depuis des siècles. Elle a décidé de descendre. |
| `heretique` | Hérétique mal brûlé | normal | Le bûcher a manqué de bois. Il est resté fâché. |

### Forteresse de Sel (palier 3, teinte #857f72)
> Des remparts blancs qui brûlent les yeux. Rien n’y pousse, rien n’y suit son cours.

| Fichier | Nom | Rang | Pour l’illustrateur |
|---|---|---|---|
| `reine_sel` | La Reine de sel | boss | Sa couronne pèse un quintal de sel. Elle ne la pose jamais. |
| `connetable` | Connétable de sel | élite | Commande une garnison morte depuis cent ans. Elle obéit toujours. |
| `saunier` | Le Maître saunier | élite | Il récolte le sel des larmes. Il a besoin des vôtres. |
| `statue_sel` | Statue de sel | normal | Elle s’est retournée pour regarder. Elle regarde encore. |
| `arbaletrier` | Arbalétrier momifié | normal | Le sel l’a gardé intact. L’arbalète aussi. |
| `garde_saumure` | Garde de saumure | normal | Conservé dans le sel, comme un hareng. Il en a l’odeur et l’humeur. |
| `gargouille` | Gargouille | normal | déjà listé (Clocher des Pendus) : même image |
| `heretique` | Hérétique mal brûlé | normal | déjà listé (Clocher des Pendus) : même image |

### Cathédrale engloutie (palier 3, teinte #2f5250)
> La nef est sous l’eau jusqu’aux vitraux. Les fidèles sont restés à leur place.

| Fichier | Nom | Rang | Pour l’illustrateur |
|---|---|---|---|
| `organiste` | L’Organiste des profondeurs | boss | Il joue sur un orgue rempli d’eau. Chaque note fait trembler la voûte. |
| `eveque_noye` | L’Évêque noyé | élite | Sa crosse est un harpon. Ses bénédictions, des avertissements. |
| `chose_benitier` | La Chose du bénitier | élite | Le bénitier était profond. Bien plus profond que la cathédrale. |
| `choriste_noye` | Choriste noyé | normal | Il chante encore sous l’eau. Ce sont des bulles qui sortent, et pas des notes. |
| `brochet_nef` | Brochet de la nef | normal | Il chasse entre les bancs. On ne le voit qu’au moment où il mord. |
| `vitrail_vivant` | Vitrail vivant | normal | Un saint de verre descendu de sa fenêtre. Chaque éclat est une lame. |
| `diacre_algues` | Diacre aux algues | normal | Il sert encore la messe. L’autel est couvert de moules. |
| `heretique` | Hérétique mal brûlé | normal | déjà listé (Clocher des Pendus) : même image |

### Le Puits (palier 4, teinte #3b3633)
> Tout ce qui est tombé finit ici. Il n’y a plus de mur, seulement du fond.

| Fichier | Nom | Rang | Pour l’illustrateur |
|---|---|---|---|
| `celui_den_bas` | Celui-d’en-bas | boss | Il était là avant le puits. On a creusé le puits pour l’enfermer. |
| `sentinelle_fond` | La Sentinelle du fond | élite | Elle garde la dernière marche. Personne ne l’a jamais descendue dans l’autre sens. |
| `mere_eaux_mortes` | La Mère des eaux mortes | élite | Toute l’eau du puits a coulé dans ses veines. Elle en reprend un peu chaque jour. |
| `ombre_fond` | Ombre du fond | normal | La forme de quelqu’un qui est tombé avant vous. Elle a gardé votre taille. |
| `echo_puits` | L’Écho | normal | Il répète vos derniers mots. Puis vos derniers cris. |
| `mains_den_bas` | Les Mains d’en bas | normal | Des centaines de mains sortent de la vase. Elles veulent seulement remonter. |
| `remonteur` | Le Remonteur | normal | Il tourne le treuil du puits depuis le fond. La chaîne ne remonte jamais rien. |

### Hors biome (tripot, rencontres spéciales)

| Fichier | Nom | Rang | Pour l’illustrateur |
|---|---|---|---|
| `tenancier` | Le Tenancier | normal | Il tient la table et la caisse. Il ne perd jamais longtemps. |

## 2. Biomes : décor

Le décor sert à la fois de fond pour l’en-tête de la carte, le Passeur et la fin de descente.

| Fichier | Biome | Palier | Ambiance |
|---|---|---|---|
| `biome-catacombes` | Catacombes | 1 | Des galeries d’ossements empilés avec soin. Quelqu’un tient à l’ordre, ici. |
| `biome-carrieres` | Carrières de craie | 1 | Des galeries blanches taillées à la main. La poussière étouffe tout, même les petits chiffres. |
| `biome-egouts` | Égouts de la Lèpre | 2 | L’eau monte aux chevilles et ne sent rien de bon. Chaque faux pas coûte cher. |
| `biome-scriptorium` | Scriptorium noyé | 2 | Des pupitres sous un pied d’eau, des livres qui flottent. L’ordre des choses y est sacré. |
| `biome-jardins` | Jardin des gisants | 2 | Des tombes couchées deux par deux sous les rosiers. Ici, rien ne repose seul. |
| `biome-clocher` | Clocher des Pendus | 3 | Des cordes partout, et pas toutes pour les cloches. Le bourdon couvre les petites voix. |
| `biome-forteresse` | Forteresse de Sel | 3 | Des remparts blancs qui brûlent les yeux. Rien n’y pousse, rien n’y suit son cours. |
| `biome-cathedrale` | Cathédrale engloutie | 3 | La nef est sous l’eau jusqu’aux vitraux. Les fidèles sont restés à leur place. |
| `biome-puits` | Le Puits | 4 | Tout ce qui est tombé finit ici. Il n’y a plus de mur, seulement du fond. |

## 3. Reliques

| Fichier | Nom | Rareté | Effet (pour inspirer l’objet) |
|---|---|---|---|
| `crane_fele` | Crâne fêlé | commune | +2 mult si la combinaison est un brelan. |
| `chope` | Chope ébréchée | commune | +100 points par as isolé. |
| `main_cinq` | Main à cinq doigts | commune | +50 points et +1 mult par 5 isolé. |
| `lanterne` | Lanterne sourde | commune | +6 mult si la combinaison est une suite. |
| `dent_rat` | Dent de rat | commune | +200 points pour un brelan de 2 ou de 3. |
| `sablier` | Sablier de cave | commune | +2 mult si vous encaissez dès le premier lancer du tour. |
| `corde` | Corde de puits | commune | +1 mult par relance effectuée ce tour. |
| `osselets` | Sac d’osselets | commune | +40 points par combinaison mise de côté ce tour. |
| `ecu` | Écu cabossé | commune | +3 Garde au début de chaque tour. |
| `bourse` | Bourse percée | commune | +6 or à chaque combat gagné. |
| `linceul` | Linceul propre | commune | Soigne 4 PV à chaque combat gagné. |
| `gants` | Gants dépareillés | commune | +4 mult pour trois paires. |
| `compas` | Compas de maçon | commune | +500 points si la combinaison est une suite. |
| `clou` | Clou de cercueil | commune | +2 mult pour un brelan, un carré, cinq identiques ou six identiques, de 5 ou de 6. |
| `escarcelle` | Escarcelle | commune | +2 or par as isolé. |
| `herbier` | Herbier noir | commune | +2 poison sur l’ennemi au début de chaque combat. |
| `fiole_venin` | Fiole de venin | commune | +1 poison sur l’ennemi au premier encaissement, puis tous les quatre encaissements. Encaissements : {counter}. |
| `meche` | Mèche courte | commune | +150 points à chaque dés brûlants. |
| `pain_noir` | Pain noir | commune | Soigne 3 PV si vous encaissez 1000 points ou plus. |
| `rondache` | Rondache de chêne | commune | +1 Garde par dé de la combinaison mise de côté. |
| `chapelet` | Chapelet de phalanges | peu commune | +1 mult par tranche de huit Farkles subis pendant la descente. Farkles comptés : {counter}. |
| `braise_atre` | Braise de l’âtre | peu commune | +4 mult par dés brûlants obtenus ce tour. |
| `clochette` | Clochette de lépreux | peu commune | +5 mult pour un carré, cinq identiques ou six identiques. |
| `registre` | Registre des morts | peu commune | Gagne +10 points à chaque combat gagné. Actuellement : +{counter} points à chaque encaissement. |
| `cotte` | Cotte trouée | peu commune | Un Farkle vous donne 10 Garde. |
| `tambour` | Tambour de peau | peu commune | +0,5 mult par encaissement déjà fait dans ce combat (max +1). Encaissements : {counter}. |
| `balance` | Balance du changeur | peu commune | +0,5 mult par tranche de 40 or détenus (max +1). |
| `grimoire_ronge` | Grimoire rongé | peu commune | +0,5 mult par niveau de la combinaison au-delà du premier. |
| `tison` | Tison éternel | peu commune | Gagne +0,5 mult pour la descente à chaque dés brûlants (max +1). Dés brûlants comptés : {counter}. |
| `saignee` | Lancette de saignée | peu commune | +1 mult par tranche de 35 PV manquants. |
| `soufflet` | Soufflet de forge | peu commune | +0,5 mult par dé à trait parmi vos dés (max +1). |
| `mortier` | Mortier d’apothicaire | peu commune | +2 poison sur l’ennemi au début de chaque combat par dé venin parmi vos dés. |
| `chandelier` | Chandelier à deux branches | peu commune | +800 points et +8 mult pour deux brelans. |
| `stigmate` | Stigmate | peu commune | +5 mult par malédiction de descente active. |
| `sceau_marchand` | Sceau du marchand | peu commune | +3 or de plus pour chaque dé doré de la combinaison. |
| `suaire` | Suaire du saint | rare | ×2 mult pour chaque suite mise de côté. |
| `oeil_borgne` | Œil du borgne | rare | ×2 mult si aucun as ni 5 isolé n’a été mis de côté ce tour. |
| `couronne_pendu` | Couronne du pendu | rare | ×2 mult si vous encaissez au 4e lancer du tour ou plus tard. |
| `masque_bouffon` | Masque de bouffon | rare | ×1,75 mult si un Joker (★) fait partie de la combinaison. |
| `glas` | Glas | rare | ×1,5 mult à l’encaissement si vos PV sont à la moitié ou moins. |
| `calice_noir` | Calice noir | rare | ×1,3 mult si l’ennemi est empoisonné, ×1,6 s’il a 8 poison ou plus. |
| `crane_jumeau` | Crâne bicéphale | rare | ×1,5 mult pour trois paires, ×2 mult pour deux brelans. |
| `fournaise` | Cœur de fournaise | rare | ×1,5 mult à chaque dés brûlants (cumulatif dans le tour). |
| `ostensoir` | Ostensoir | rare | ×1,05 mult par trait différent parmi vos dés (cumulatif : ×1,1 avec deux, ×1,16 avec trois…). |
| `couronne_or` | Couronne d’or fondu | rare | ×1,15 mult à l’encaissement si vous détenez 50 or ou plus. |

## 4. Runes

| Fichier | Nom | Effet |
|---|---|---|
| `rune_fer` | Rune de fer | Vous gagnez 12 Garde. |
| `rune_sel` | Rune de sel | Détruit tout le bouclier de l’ennemi. |
| `rune_taille` | Rune du tailleur | Le dé le moins utile de la table devient un 1. |
| `rune_cuivre` | Rune de cuivre | Ajoute 1d6 × 50 points au tour. |
| `rune_verre` | Rune de verre | ×1,5 mult pour ce tour. |
| `rune_revenant` | Rune du revenant | Après un Farkle : un dé de la table devient un 1 et le tour continue. |
| `rune_braise` | Rune de braise | +3 mult pour ce tour. |
| `rune_cigue` | Rune de ciguë | +4 poison sur l’ennemi. |
| `rune_sang` | Rune de sang | Soigne 15 PV. |
| `rune_givre` | Rune de givre | L’ennemi perd toute sa force. S’il n’en avait pas, vous gagnez 8 Garde. |
| `rune_cendre` | Rune de cendre | Après un Farkle : vous gagnez 15 Garde et l’ennemi reçoit 3 poison. Le tour reste perdu. |
| `rune_echo` | Rune d’écho | Double les points déjà accumulés ce tour. |

## 5. Héritages (personnages de départ)

| Fichier | Nom | Pour l’illustrateur |
|---|---|---|
| `fossoyeur` | Le Fossoyeur | Il a enterré plus de joueurs qu’il n’en a vu gagner. |
| `apothicaire` | L’Apothicaire | Elle ne frappe pas fort, elle frappe longtemps. |
| `parieur` | Le Parieur | Il a misé sa chemise, puis sa peau, et il rejoue. |
| `usurier` | L’Usurier | Chaque pièce prêtée aux morts lui revient avec les intérêts. |
| `forgeron` | Le Forgeron | Il ne joue pas les dés qu’on lui donne, il les refait. |
| `flagellant` | Le Flagellant | Sa douleur lui sert de prière, et ses prières frappent. |

## 6. Évènements (salles d’autel)

| Fichier | Titre | Scène |
|---|---|---|
| `event-autel_sang` | Autel de sang | Une pierre plate, tachée de brun. Une coupe vide attend qu’on la remplisse. Quelque chose brille derrière. |
| `event-copiste` | Le copiste aveugle | Un vieil homme écrit dans le noir. Contre quelques pièces, il ajoute une ligne à votre grimoire. Il ne demande pas laquelle. |
| `event-forgeron_ivre` | Le forgeron ivre | Il tient à peine debout, mais son marteau tape juste. En principe. |
| `event-tripot` | La partie sur le cercueil | Trois squelettes jouent aux dés sur un cercueil. Il reste une place. Ils trichent, évidemment. |
| `event-barque` | La barque vide | Une barque glisse seule sur l’eau noire. Sur le banc, une boîte à offrandes. Le Passeur n’est pas loin. |
| `event-mendiant` | Le mendiant d’os | Un homme adossé au mur tend une sébile pleine de pièces. Il a l’air de dormir. Il a l’air. |
| `event-pacte_ombre` | Le pacte de l’homme gris | Un homme gris attend sous une voûte, un parchemin déroulé sur les genoux. Il a déjà écrit votre nom. Il ne manque que la signature. |
| `event-graveur` | Le graveur de dés | Un vieil homme grave des signes sur des dés avec la pointe d’un clou. Il vous tend la main, paume ouverte. |
| `event-chantre` | Le chantre des suites | Une voix monte d’une chapelle inondée. Le chantre compte ses notes sur ses doigts : un, deux, trois, quatre, cinq. |
| `event-fontaine_tiede` | La fontaine tiède | Une fontaine coule dans la roche. L’eau est tiède, presque comme du sang. Elle n’en a pas le goût. |
| `event-colporteur` | Le colporteur sans ombre | Un homme ouvre une malle pleine de reliques. La lanterne l’éclaire de face, et pourtant aucune ombre ne tombe derrière lui. |
| `event-cloche_engloutie` | La cloche engloutie | Une cloche de bronze repose au fond d’un bassin noir. Quelque chose brille sous sa robe. Le battant bouge encore. |

## 7. Personnages et lieux

| Fichier | Sujet | Taille |
|---|---|---|
| `passeur` | Le Passeur, qui fait traverser d’un biome à l’autre contre les cendres | 768×768 |
| `marchand` | Le marchand des profondeurs (salle marchand) | 768×768 |
| `forgeron` | La forge où l’on regrave les faces et incruste les traits | 768×768 |
| `chapelle` | La chapelle, hors descente, où l’on dépense les cendres | 1200×800 |
| `sanctuaire` | Le sanctuaire où l’on prie pour être lavé d’une malédiction | 1200×800 |
| `coffre-maudit` | Le coffre maudit : une relique contre une malédiction | 768×768 |
| `fin-victoire` / `fin-defaite` | Fin de descente : remontée au jour / ossements | 1200×800 chacun (compte pour 1 ligne) |

## 8. Bannière du mode

`ossuaire-banniere` : l’emblème de l’écran Jouer, à côté des bannières Classique, Pouvoirs et Campagne. Crâne, ossements, dé d’os, sur fond transparent. Lisible à 96 px.

## Livraison
Dépose les fichiers dans un dossier, par exemple `~/Documents/Perso/Dev/DiceKdc-ossuaire/art-source/ossuaire/`, avec les noms ci-dessus. Je fais les recadrages, les tailles WebP, le précache et le branchement. Une famille incomplète marche aussi : le dessin vectoriel actuel reste en repli pour chaque id sans image.
