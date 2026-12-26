<script lang="ts">
  import { chargerHadithsDuJour, dateParis, rangDuJour, ajouterJours, type HadithsJour } from '../lib/hadith-du-jour';
  import Icone from './Icone.svelte';

  // Hadith du jour : un hadith de HadeethEnc.com (référencé Al-Bukhârî et/ou Muslim), le même pour tout le monde chaque jour.
  // Rien n'est écrit ici : texte français, texte arabe, référence et degré sont ceux de la source, sans modification.
  let donnees = $state<HadithsJour | null | undefined>(undefined);
  $effect(() => { chargerHadithsDuJour().then((d) => (donnees = d)); });
  const aujourdhui = dateParis();
  let date = $state(aujourdhui);
  const hadith = $derived(donnees ? donnees.hadiths[rangDuJour(donnees.jour0, date, donnees.hadiths.length)] : null);
  const libelle = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
</script>

<section class="page">
  <h1>Hadith du jour</h1>
  {#if donnees === undefined}<p>Chargement…</p>
  {:else if !donnees || !hadith}<p class="indispo">Hadith du jour : non disponible (fichier absent ou altéré).</p>
  {:else}
    <nav class="jours" aria-label="Changer de jour">
      <button onclick={() => (date = ajouterJours(date, -1))} aria-label="Jour précédent"><Icone nom="precedent" taille={18} /></button>
      <span>{date === aujourdhui ? 'Aujourd\'hui · ' : ''}{libelle(date)}</span>
      <button onclick={() => (date = ajouterJours(date, 1))} aria-label="Jour suivant" disabled={date >= aujourdhui}><Icone nom="suivant" taille={18} /></button>
    </nav>
    <article>
      <p class="arabe texte" lang="ar" dir="rtl">{hadith.arabe}</p>
      <p class="fr">{hadith.francais}</p>
      <p class="meta"><strong>{hadith.reference}</strong> · <span>Degré : {hadith.degre}</span></p>
    </article>
    <p class="source"><small>Hadith : rédaction de <a href="https://hadeethenc.com/fr/home" target="_blank" rel="noopener">HadeethEnc.com</a>, d'après Al-Bukhârî et Muslim (pas le texte intégral du recueil ; numéro de hadith non disponible). Texte non modifié. <a href="#/sources">Sources</a></small></p>
  {/if}
</section>

<style>
  .page { padding: .6rem 1rem 8rem; max-width: 40rem; margin: 0 auto; }
  .jours { display: flex; align-items: center; justify-content: space-between; gap: .5rem; margin: .5rem 0; }
  .jours span { text-align: center; font-size: .9rem; }
  .jours span::first-letter { text-transform: uppercase; }
  .jours button { width: 44px; height: 44px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; }
  .jours button:disabled { opacity: .35; }
  article { border: 1px solid var(--bord); border-radius: var(--r-moyen); padding: .8rem 1rem; background: var(--carte); }
  .texte { font-size: 1.45rem; line-height: 2.2; margin: .3rem 0 .8rem; }
  .fr { line-height: 1.6; margin: 0 0 .8rem; }
  .meta { margin: 0; color: var(--discret); font-size: .9rem; }
  .source { margin-top: .8rem; color: var(--discret); }
</style>
