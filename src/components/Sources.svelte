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
  <p><small>Application sous licence GPL-3.0.</small></p>
</section>

<style>
  section { padding: 1rem; }
  li { margin-bottom: .8rem; }
  small { color: var(--discret); }
</style>
