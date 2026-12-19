<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { toutExporter, toutImporter } from '../lib/db';
  import { compte } from '../lib/compte.svelte';
  import { chargerVerifie, listerFichiers } from '../lib/donnees';
  import { PALETTES } from '../lib/palette';

  let message = $state('');
  let livre = $state('');
  let mushaf = $state('');
  // Garde le mushaf sur l'appareil : pages, polices et données du mode choisi. Chaque fichier est contrôlé (empreinte SHA-256)
  // puis conservé par le service worker ; les polices viennent du site lui-même, pas de Quran Foundation.
  async function telechargerMushaf(mode: 'lecture' | 'tajwid') {
    const prefixes = mode === 'lecture' ? ['polices/', 'pages/'] : ['polices-v4/', 'pages-v4/', 'polices/sura_names'];
    const file = await listerFichiers(prefixes);
    const total = file.length;
    if (!total) { mushaf = 'Liste des fichiers indisponible (réseau ?). Réessaie.'; return; }
    let fait = 0, echecs = 0;
    mushaf = `Téléchargement : 0 / ${total}`;
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let c; (c = file.shift());) { if (!(await chargerVerifie(c))) echecs++; fait++; if (fait % 20 === 0 || fait === total) mushaf = `Téléchargement : ${fait} / ${total}`; }
    }));
    mushaf = echecs ? `Terminé, mais ${echecs} fichier(s) n'ont pas pu être vérifiés ou téléchargés. Réessaie.` : `Le mode ${mode === 'lecture' ? 'Lecture' : 'Tajwid'} est disponible hors connexion.`;
  }
  // Garde toutes les pages du livre sur l'appareil (le service worker conserve chaque image après son contrôle d'empreinte).
  async function telechargerLivre() {
    let fait = 0, echecs = 0;
    const file = Array.from({ length: 604 }, (_, i) => i + 1);
    livre = 'Téléchargement : 0 / 604';
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let n; (n = file.shift());) { if (!(await chargerVerifie(`tawbah/p${n}.webp`))) echecs++; fait++; if (fait % 10 === 0 || fait === 604) livre = `Téléchargement : ${fait} / 604`; }
    }));
    livre = echecs ? `Terminé, mais ${echecs} page(s) n'ont pas pu être vérifiées ou téléchargées. Réessaie.` : 'Les 604 pages du livre sont disponibles hors connexion.';
  }
  async function exporter() {
    const blob = new Blob([await toutExporter()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `coran-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  // Dépannage : efface les copies gardées par l'appareil (fichiers de l'application et des données) puis recharge.
  // Les mots appris, marque-pages et réglages sont ailleurs (IndexedDB) : ils ne sont pas touchés.
  async function viderCache() {
    try {
      for (const r of await navigator.serviceWorker?.getRegistrations?.() ?? []) await r.unregister();
      for (const k of await caches.keys()) await caches.delete(k);
    } catch { /* rien à effacer */ }
    location.reload();
  }
  async function importer(e: Event) {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!f) return;
    try { await toutImporter(await f.text()); message = 'Sauvegarde importée. Recharge la page.'; }
    catch { message = 'Fichier non reconnu.'; }
  }
</script>

<section>
  <h1>Réglages</h1>
  <h2>Thème</h2>
  <div class="ligne">
    <button class:actif={etat.theme === 'clair'} onclick={() => etat.changerTheme('clair')}>Clair</button>
    <button class:actif={etat.theme === 'sombre'} onclick={() => etat.changerTheme('sombre')}>Sombre</button>
  </div>
  <h2>Couleurs de l'application</h2>
  <p>Seuls le fond, les cartes et l'accent changent. Le texte arabe, les couleurs du tajwid et tous les textes restent exactement les mêmes. « Classique » garde le thème Clair ou Sombre ci-dessus ; les autres palettes le remplacent (Nuit est sombre).</p>
  <div class="ligne" role="group" aria-label="Palette de couleurs">
    {#each PALETTES as p}
      <button class="palette" class:actif={etat.palette === p.id} aria-pressed={etat.palette === p.id} onclick={() => etat.changerPalette(p.id)}>
        <span class="pastille" style:background={p.pastille}></span>{p.nom}
      </button>
    {/each}
  </div>
  <h2>Couleur des mots appris</h2>
  <p>Pendant la lecture (modes Lecture et Vocabulaire), les mots normaux restent noirs : seuls les mots que tu connais prennent cette couleur. En mode Tajwid, la couleur du tajwid garde toujours la priorité.</p>
  <div class="ligne">
    {#each ['#1b7f3b', '#2f6fb0', '#b5541c', '#8a3fa0', '#c0392b'] as c}
      <button class:actif={etat.couleurAppris === c} style:border-color={c} style:color={c} onclick={() => etat.changerCouleurAppris(c)} aria-label={`Couleur ${c}`}>●</button>
    {/each}
    <label class="bouton">Autre<input type="color" value={etat.couleurAppris} onchange={(e) => etat.changerCouleurAppris(e.currentTarget.value)} /></label>
  </div>
  <h2>Mushaf hors connexion</h2>
  <p>Garde les pages et les polices du mushaf sur l'appareil pour lire sans réseau : mode Lecture (environ 100 Mo) et mode Tajwid (environ 60 Mo). Les pages déjà ouvertes sont gardées automatiquement. Sur iPhone, installe d'abord l'application sur l'écran d'accueil.</p>
  <div class="ligne">
    <button onclick={() => telechargerMushaf('lecture')}>Télécharger le mode Lecture</button>
    <button onclick={() => telechargerMushaf('tajwid')}>Télécharger le mode Tajwid</button>
  </div>
  {#if mushaf}<p role="status">{mushaf}</p>{/if}
  <h2>Livre Tawbah hors connexion</h2>
  <p>Télécharge toutes les pages du livre (environ 57 Mo) pour les lire sans réseau. Sur iPhone, installe d'abord l'application sur l'écran d'accueil.</p>
  <div class="ligne"><button onclick={telechargerLivre}>Télécharger le livre</button></div>
  {#if livre}<p role="status">{livre}</p>{/if}
  <h2>Récitation au micro (essai)</h2>
  <p>Version d'essai : récite au micro et vois où tu en es et si un mot est faux ou oublié. Elle peut se tromper et ne remplace pas un enseignant.</p>
  <div class="ligne"><a class="bouton" href="#/recitation-test">Ouvrir l'essai de la récitation</a></div>
  <h2>Compte et synchronisation</h2>
  <p>Retrouve ta progression (mots appris, versets connus, marque-pages, reprise) sur tes autres appareils. Facultatif : sans compte, tout reste sur cet appareil.</p>
  <div class="ligne"><a class="bouton" href="#/compte">{compte.connecte ? `Connecté : ${compte.session?.email}` : 'Se connecter'}</a></div>
  <h2>Mes données</h2>
  <p>Tout reste sur cet appareil. Exporte un fichier pour sauvegarder ou changer d'appareil.</p>
  <div class="ligne">
    <button onclick={exporter}>Exporter</button>
    <label class="bouton">Importer<input type="file" accept="application/json" onchange={importer} hidden /></label>
  </div>
  {#if message}<p role="status">{message}</p>{/if}
  <h2>Dépannage</h2>
  <p>Si une page indique « fichier absent ou altéré » alors que tu es en ligne : efface les copies gardées par l'appareil. Tes mots appris, marque-pages et réglages ne sont pas effacés ; le mushaf hors connexion devra être retéléchargé.</p>
  <div class="ligne"><button onclick={viderCache}>Vider le cache et recharger</button></div>
  <h2>Sources et crédits</h2>
  <p>D'où viennent le texte, la traduction, le tajwid, les polices et les icônes.</p>
  <div class="ligne"><a class="bouton" href="#/sources">Voir les sources</a></div>
</section>

<style>
  section { padding: 1rem; }
  .ligne { display: flex; gap: .5rem; flex-wrap: wrap; }
  .palette { display: inline-flex; align-items: center; gap: .5rem; }
  .pastille { width: 1.1rem; height: 1.1rem; border-radius: 50%; border: 1.5px solid var(--bord); flex: none; }
  .palette.actif .pastille { border-color: var(--fond); }
  .bouton { border: 1px solid var(--bord); border-radius: 8px; padding: .5rem .8rem; min-height: 44px;
            display: inline-flex; align-items: center; background: var(--carte); cursor: pointer; }
</style>
