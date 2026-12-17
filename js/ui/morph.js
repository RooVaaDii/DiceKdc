// Mise à jour sur place du DOM : le HTML frais d'une vue sert de modèle, l'arbre affiché est patché.
//
//   morphHtml(el, html)  remplace le contenu de `el` par `html` en gardant les nœuds inchangés ;
//   morph(a, b)          met le nœud vivant `a` à l'image de `b` (même balise ; `b` est consommé).
//
// Appariement des enfants par position ET par clé : balise + id + data-key. Donner un data-key stable
// aux éléments d'une liste qui peut changer d'ordre ou de longueur (dés : data-key="d3", joueurs :
// data-key="p1"…) : un nœud qui garde sa clé est conservé (pas de clignement, transitions CSS
// possibles, focus gardé), seuls ses attributs et son texte changent.
// app.js (setApp) l'utilise pour tous les écrans : sélectionner un dé ne recrée pas le reste.

const keyOf = (n) => (n.nodeType === 1 ? `${n.tagName}#${n.id}|${n.dataset?.key ?? ''}` : n.nodeType);

function syncAttrs(a, b) {
  for (const at of [...a.attributes]) if (!b.hasAttributeNS(at.namespaceURI, at.localName)) a.removeAttributeNS(at.namespaceURI, at.localName);
  for (const at of b.attributes) {
    if (a.getAttributeNS(at.namespaceURI, at.localName) === at.value) continue;
    if (at.namespaceURI) a.setAttributeNS(at.namespaceURI, at.name, at.value);
    else a.setAttribute(at.name, at.value);
  }
  // propriétés que l'attribut ne suit plus une fois touchées
  if (a.tagName === 'INPUT') {
    if (a.value !== b.value) a.value = b.value;
    if (a.checked !== b.checked) a.checked = b.checked;
  }
}

/** Met le nœud vivant `a` à l'image de `b` (même balise) : attributs, texte, enfants. */
export function morph(a, b) {
  syncAttrs(a, b);
  if (a.nodeType === 1 && a.hasAttribute('data-morph-keep')) return; // contenu dessiné après coup (cadres)
  morphChildren(a, b);
}

function morphChildren(a, b) {
  const ac = [...a.childNodes];
  const bc = [...b.childNodes];
  // nœuds vivants à clé explicite : retrouvés même s'ils ont changé de place
  const keyed = new Map();
  for (const n of ac) if (n.nodeType === 1 && n.dataset.key) keyed.set(keyOf(n), n);
  let i = 0;
  for (; i < bc.length; i++) {
    const bn = bc[i];
    let an = a.childNodes[i];
    const k = keyOf(bn);
    if (an && keyOf(an) !== k && keyed.has(k)) {
      const found = keyed.get(k);
      if (found.parentNode === a) {
        a.insertBefore(found, an);
        an = found;
      }
    }
    if (an && keyOf(an) === k) {
      keyed.delete(k);
      if (an.nodeType === 1) morph(an, bn);
      else if (an.nodeValue !== bn.nodeValue) an.nodeValue = bn.nodeValue;
    } else if (an) a.insertBefore(bn, an);
    else a.appendChild(bn);
  }
  while (a.childNodes.length > bc.length) a.lastChild.remove();
}

/** Remplace le contenu d'un conteneur par du HTML, en gardant les nœuds inchangés. */
export function morphHtml(el, html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  const ghost = document.createElement(el.tagName);
  ghost.append(t.content);
  morphChildren(el, ghost);
}
