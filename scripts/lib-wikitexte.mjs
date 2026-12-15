// Réduit le texte source (wikitexte) d'un article de Wikipédia à du texte brut, sans rien réécrire :
// on enlève seulement les balises (modèles, liens, italiques, références). Utilisé pour extraire des phrases entières.
export function texteBrut(wiki) {
  let t = wiki.replace(/<ref[^>]*\/>/g, '').replace(/<ref[^>]*>.*?<\/ref>/gs, '');
  t = t.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1'); // [[cible|texte]] → texte (avant les modèles : les liens contiennent des « | »)
  // modèles {{nom|a|b}} : on garde le dernier paramètre ; du plus profond au plus externe
  for (let i = 0; i < 10; i++) t = t.replace(/\{\{([^{}]*)\}\}/g, (_, c) => c.split('|').pop());
  t = t.replace(/'{2,}/g, '').replace(/&nbsp;/g, ' ');
  return t.replace(/\s+/g, ' ').trim();
}
