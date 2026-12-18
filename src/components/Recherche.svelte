<script lang="ts">
  import { route } from '../lib/route.svelte';
  import { estArabe } from '../lib/normalise.js';
  import {
    chargerCoran, chargerHadiths, chargerHamidullahIndex, chargerHoudas, chargerNomsLivres, chercherArabe, chercherFrancais,
    surlignerCoran, surlignerFrancais, type Corpus, type ModeArabe, type ModeFrancais,
  } from '../lib/recherche';
  import Hadith from './Hadith.svelte';
  import HadithHoudas from './HadithHoudas.svelte';

  type Filtre = 'tout' | 'coran' | 'hadiths';
  let saisie = $state('');
  let filtre = $state<Filtre>('tout');
  let bukhari = $state(true), muslim = $state(true);
  let modeAr = $state<ModeArabe>('exact');
  let modeFr = $state<ModeFrancais>('exact');
  let approche = $state(false);
  let occupe = $state(false);
  const PAS = 20;

  type Groupe =
    | { type: 'coran'; titre: string; ids: number[]; trouves: Set<string>; langue: 'ar' | 'fr'; vus: number; notes: string[] }
    | { type: 'hadith'; titre: string; corpus: Corpus; ids: number[]; trouves: Set<string>; vus: number; notes: string[] }
    | { type: 'houdas'; titre: string; ids: number[]; trouves: Set<string>; vus: number; notes: string[] }
    | { type: 'info'; titre: string; texte: string };
  let groupes = $state<Groupe[]>([]);
  let erreur = $state<string | null>(null);
  let requeteFaite = $state('');
  let coran = $state<Awaited<ReturnType<typeof chargerCoran>>>(null);
  let ham = $state<Awaited<ReturnType<typeof chargerHamidullahIndex>>>(null);
  let had = $state<Record<string, Awaited<ReturnType<typeof chargerHadiths>>>>({});
  let houdas = $state<Awaited<ReturnType<typeof chargerHoudas>>>(null);
  let noms = $state<Record<string, Record<string, string> | null>>({});

  async function lancer() {
    const q = saisie.trim();
    if (!q) return;
    occupe = true; erreur = null; groupes = []; requeteFaite = q;
    try {
      const ar = estArabe(q);
      const g: Groupe[] = [];
      if (filtre !== 'hadiths') {
        coran ??= await chargerCoran();
        if (!coran) g.push({ type: 'info', titre: 'Coran', texte: 'Données du Coran non disponibles (fichier absent ou altéré).' });
        else if (ar) {
          const r = await chercherArabe(q, modeAr, coran.idx);
          g.push({ type: 'coran', titre: 'Coran (texte arabe)', ids: r.ids, trouves: r.surligner, langue: 'ar', vus: PAS, notes: r.notes });
        } else {
          ham ??= await chargerHamidullahIndex();
          if (!ham) g.push({ type: 'info', titre: 'Coran', texte: 'Traduction Hamidullah non disponible : recherche en français impossible dans le Coran.' });
          else {
            const r = chercherFrancais(q, modeFr, ham.idx);
            g.push({ type: 'coran', titre: 'Coran (traduction du sens des versets : Hamidullah)', ids: r.ids, trouves: r.surligner, langue: 'fr', vus: PAS, notes: r.notes });
          }
        }
      }
      if (filtre !== 'coran') {
        if (ar) {
          for (const [c, actif, nom] of [['bukhari', bukhari, 'Sahih al-Bukhari'], ['muslim', muslim, 'Sahih Muslim']] as [Corpus, boolean, string][]) {
            if (!actif) continue;
            had[c] ??= await chargerHadiths(c);
            noms[c] ??= await chargerNomsLivres(c);
            const h = had[c];
            if (!h) { g.push({ type: 'info', titre: nom, texte: 'Données non disponibles (fichier absent ou altéré).' }); continue; }
            const r = await chercherArabe(q, modeAr, h.idx);
            g.push({ type: 'hadith', titre: `${nom} (texte arabe)`, corpus: c, ids: r.ids, trouves: r.surligner, vus: PAS, notes: r.notes });
          }
        } else {
          if (bukhari) {
            houdas ??= await chargerHoudas();
            if (!houdas) g.push({ type: 'info', titre: 'Bukhari (Houdas)', texte: 'Index du livre de Houdas non disponible (fichier absent ou altéré).' });
            else { const r = chercherFrancais(q, modeFr, houdas.idx, approche); g.push({ type: 'houdas', titre: 'Sahih al-Bukhari, traduction de Houdas (lecture automatique des pages)', ids: r.ids, trouves: r.surligner, vus: PAS, notes: r.notes }); }
          }
          if (muslim) g.push({ type: 'info', titre: 'Sahih Muslim', texte: 'Traduction française : non disponible (aucune traduction française complète et d\'origine vérifiée n\'a été trouvée). Cherche en arabe pour trouver les hadiths de Muslim.' });
        }
      }
      groupes = g;
    } catch { erreur = 'La recherche a échoué (données non disponibles).'; }
    occupe = false;
  }
  const plus = (g: Groupe) => { if (g.type !== 'info') g.vus += PAS; };
  const arabe = $derived(estArabe(saisie));
  const livreDe = (g: Extract<Groupe, { type: 'hadith' }>, i: number) => had[g.corpus]!.d.l[i];
  const numDe = (g: Extract<Groupe, { type: 'hadith' }>, i: number) => had[g.corpus]!.d.n[i];
</script>

<section>
  <h1>Recherche</h1>
  <form onsubmit={(e) => { e.preventDefault(); lancer(); }}>
    <input type="search" bind:value={saisie} placeholder="Un mot, en arabe (avec ou sans voyelles) ou en français" dir="auto" aria-label="Mot à chercher" enterkeyhint="search" />
    <button type="submit" class="actif" disabled={occupe}>{occupe ? 'Recherche…' : 'Chercher'}</button>
  </form>
  <div class="options">
    <div role="group" aria-label="Où chercher">
      <button type="button" class:actif={filtre === 'tout'} onclick={() => (filtre = 'tout')}>Tout</button>
      <button type="button" class:actif={filtre === 'coran'} onclick={() => (filtre = 'coran')}>Coran</button>
      <button type="button" class:actif={filtre === 'hadiths'} onclick={() => (filtre = 'hadiths')}>Hadiths</button>
    </div>
    {#if filtre !== 'coran'}
      <label><input type="checkbox" bind:checked={bukhari} /> Bukhari</label>
      <label><input type="checkbox" bind:checked={muslim} /> Muslim</label>
    {/if}
    {#if arabe || !saisie.trim()}
      <label>Mode
        <select bind:value={modeAr}><option value="exact">Mot exact</option><option value="contient">Contient ces lettres</option><option value="racine">Même racine</option></select>
      </label>
    {/if}
    {#if !arabe}
      <label>Mode
        <select bind:value={modeFr}><option value="exact">Mot exact</option><option value="debut">Début de mot</option></select>
      </label>
      {#if filtre !== 'coran' && bukhari}<label><input type="checkbox" bind:checked={approche} /> Tolérer les erreurs de lecture du livre (une lettre)</label>{/if}
    {/if}
  </div>
  <p class="aide"><small>En arabe : voyelles ignorées. « Même racine » utilise les racines publiées par le corpus de Leeds (formes présentes dans le Coran) ; sur les hadiths, seules les formes qui existent aussi dans le Coran sont retrouvées. Sur Bukhari en français (livre de Houdas), le texte est lu automatiquement sur les images des pages : il peut contenir des erreurs (mots douteux soulignés en orange) et des occurrences peuvent manquer ; la page d'origine est toujours consultable.</small></p>

  <p><button type="button" onclick={() => route.aller('/houdas/1/1')}>Parcourir le livre de Houdas (Bukhari en français)</button></p>

  {#if erreur}<p class="indispo">{erreur}</p>{/if}
  {#each groupes as g}
    <h2>{g.titre}{g.type !== 'info' ? ` : ${g.ids.length} ${g.type === 'houdas' ? 'hadith(s)' : 'résultat(s)'}` : ''}</h2>
    {#if g.type === 'info'}<p class="indispo">{g.texte}</p>
    {:else}
      {#each g.notes as n}<p class="indispo"><small>{n}</small></p>{/each}
      {#if g.type === 'coran'}
        {@const c = coran!}
        <ul>
          {#each g.ids.slice(0, g.vus) as i}
            <li class="carte">
              <header><strong>{c.d.c[i]}</strong> <button class="lien" onclick={() => route.aller(`/page/${c.d.p[i]}`)}>page {c.d.p[i]} du mushaf</button></header>
              {#if g.langue === 'ar'}
                <p class="arabe texte" lang="ar" dir="rtl">{#each surlignerCoran(c.d.t[i], c.d.n[i], g.trouves) as m}{#if m.ok}<mark>{m.texte}</mark>{:else}{m.texte}{/if}{/each}</p>
              {:else}
                <p>{#each surlignerFrancais(ham!.t[c.d.c[i]] ?? '', g.trouves) as m}{#if m.ok}<mark>{m.texte}</mark>{:else}{m.texte}{/if}{/each}</p>
                <small class="discret">Traduction du sens des versets (Hamidullah, révision du Complexe du Roi Fahd)</small>
              {/if}
            </li>
          {/each}
        </ul>
      {:else if g.type === 'hadith'}
        <ul>
          {#each g.ids.slice(0, g.vus) as i}
            <li><Hadith corpus={g.corpus} livre={livreDe(g, i)} numero={numDe(g, i)} nomLivre={noms[g.corpus]?.[String(livreDe(g, i))]} trouves={g.trouves} /></li>
          {/each}
        </ul>
      {:else}
        <p class="indispo"><small>Texte lu automatiquement sur les images des pages, non relu et non corrigé : les mots douteux sont soulignés en orange. Les introductions, notes de bas de page et tables ne sont pas cherchées.</small></p>
        <ul>
          {#each g.ids.slice(0, g.vus) as i}
            <li><HadithHoudas h={houdas!.h[i]} trouves={g.trouves} /></li>
          {/each}
        </ul>
      {/if}
      {#if g.ids.length > g.vus}<p><button onclick={() => plus(g)}>Afficher la suite</button></p>{/if}
    {/if}
  {/each}
  {#if requeteFaite && !occupe && !groupes.length && !erreur}<p>Aucun résultat.</p>{/if}
</section>

<style>
  section { padding: 1rem; max-width: 820px; margin: 0 auto; }
  form { display: flex; gap: .5rem; }
  input[type='search'] { flex: 1; font: inherit; min-height: 44px; padding: .4rem .6rem; border-radius: 8px; border: 1px solid var(--bord); background: var(--carte); color: var(--texte); }
  .options { display: flex; flex-wrap: wrap; gap: .6rem; align-items: center; margin: .6rem 0; }
  .options [role='group'] { display: flex; gap: .3rem; }
  .options label { display: flex; gap: .3rem; align-items: center; font-size: .9rem; }
  .aide { color: var(--discret); }
  ul { list-style: none; padding: 0; display: grid; gap: .6rem; }
  .carte { border: 1px solid var(--bord); border-radius: 10px; padding: .6rem .8rem; background: var(--carte); }
  .carte header { display: flex; gap: .6rem; align-items: center; justify-content: space-between; }
  .lien { min-height: 36px; font-size: .85rem; }
  .texte { font-size: 1.35rem; line-height: 2.1; margin: .5rem 0; }
  .discret { color: var(--discret); }
  mark { background: color-mix(in srgb, var(--accent) 30%, transparent); color: inherit; border-radius: 3px; }
  h2 { font-size: 1.05rem; margin: 1.2rem 0 .4rem; }
</style>
