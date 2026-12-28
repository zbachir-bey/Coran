<script lang="ts">
  import { chargerJson } from '../lib/donnees';
  type Source = { id: string; nom: string; usage: string; licence: string; mention: string; version?: string };
  type Absente = { id: string; nom: string; raison: string };
  let sources = $state<Source[] | null | undefined>(undefined);
  let absentes = $state<Absente[]>([]);
  $effect(() => { chargerJson<{ sources: Source[]; absentes: Absente[] }>('sources.json').then((d) => { sources = d?.sources ?? null; absentes = d?.absentes ?? []; }); });
</script>

<section>
  <h1>Sources</h1>
  <p>Aucun texte de cette application n'est écrit ou corrigé par ses auteurs : tout est importé sans modification depuis les sources ci-dessous, avec contrôle d'intégrité.</p>
  {#if sources === undefined}<p>Chargement…</p>
  {:else if sources === null}<p class="indispo">Liste des sources non disponible.</p>
  {:else}
    <ul>
      {#each sources as s}
        <li><strong>{s.nom}</strong> — {s.usage}<br /><small>Licence : {s.licence}{s.version ? ` · version ${s.version}` : ''}<br />{s.mention}</small></li>
      {/each}
    </ul>
    {#each absentes as a}<p class="indispo">{a.nom} : {a.raison}</p>{/each}
  {/if}
  <h2>Récitation au micro (essai)</h2>
  <p><strong>Tilawa</strong> — suivi de la récitation sur l'appareil (modèles et moteur copiés sur ce site).<br /><small>Licence MIT, https://github.com/yazinsai/tilawa · version 2.5.1 · modèles entraînés notamment sur tarteel-ai/tlog (CC-BY-4.0), everyayah et d'autres jeux sous licences libres ; texte de référence interne d'après Tanzil. Licence et mentions complètes : fichiers TILAWA-LICENSE et TILAWA-NOTICE.md dans le dossier recitation/v3 du site. Le texte affiché vient toujours du mushaf ci-dessus.</small></p>
  <h2>Interface</h2>
  <p><strong>Manrope</strong> — police des titres et des boutons.<br /><small>Licence SIL Open Font 1.1, https://github.com/sharanda/manrope (paquet @fontsource-variable/manrope 5.3.2). Le texte arabe et la traduction n'utilisent pas cette police.</small></p>
  <p><strong>Lucide</strong> — icônes de l'interface, dessins inchangés.<br /><small>Licence ISC, https://lucide.dev (paquet lucide-static 1.94.0).</small></p>
  <p><strong>three.js</strong> — affichage 3D de la bibliothèque (étagère, couvertures).<br /><small>Licence MIT, https://threejs.org (paquet three 0.170).</small></p>
  <p><strong>Bismillah de l'écran d'ouverture</strong> — calligraphie « Bismillah Calligraphy6 », fichier inchangé (recoloré à l'affichage).<br /><small>Auteur : Warraich Sahib, domaine public (CC0 1.0), https://commons.wikimedia.org/wiki/File:Bismillah_Calligraphy6.svg</small></p>
  <p><strong>Couvertures</strong> — illustrations d'après les livres de Patrick (Mushaf et Éditions Tawbah) ; ce ne sont pas des éditions officielles.</p>
  <p><small>Application sous licence GPL-3.0.</small></p>
</section>

<style>
  section { padding: 1rem; }
  li { margin-bottom: .8rem; }
  small { color: var(--discret); }
</style>
