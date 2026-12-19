<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { chargerPageV4, policePageV4, type Mot } from '../lib/donnees';
  import { basculerVerset } from '../lib/audio';

  let { cle, page, onvoir }: { cle: string; page: number; onvoir: (cle: string, page: number) => void } = $props();
  let mot = $state<Mot | null | undefined>(undefined);
  let police = $state(false);
  let joue = $state(false);
  let echec = $state(false);
  // Le mot de l'exemple est dessiné avec la police de sa page (couleurs de tajwid comprises).
  $effect(() => {
    const c = cle, p = page;
    mot = undefined; police = false; joue = false; echec = false;
    chargerPageV4(p).then(async (d) => {
      const m = d?.lignes.flatMap((l) => l.mots).find((x) => `${x.v}:${x.i}` === c) ?? null;
      if (c !== cle) return;
      mot = m;
      if (m) police = await policePageV4(m.f);
    });
  });
  const versetCle = $derived(cle.split(':').slice(0, 2).join(':'));
  async function ecouter() {
    echec = false;
    joue = true;
    const ok = await basculerVerset(versetCle, () => (joue = false));
    if (!ok) echec = true;
  }
</script>

<div class="exemple">
  <button class="son" onclick={ecouter} aria-label={joue ? 'Arrêter' : `Écouter le verset ${versetCle}`}>{joue ? '■' : '▶'}</button>
  {#if mot === undefined}<span class="mot-ex">…</span>
  {:else if mot && police}
    <span class="mot-ex" dir="rtl" style:font-family={`t${mot.f}`} style:font-palette={`--t${mot.f}-${etat.themeEffectif}`}>{mot.c}</span>
  {:else}<span class="indispo">exemple : non disponible</span>{/if}
  <button class="ref" onclick={() => onvoir(cle, page)}>{cle}</button>
</div>
{#if echec}<p class="indispo"><small>Écoute impossible (hors connexion ?).</small></p>{/if}

<style>
  .exemple { display: flex; align-items: center; gap: .6rem; margin: .4rem 0; }
  .son { flex: none; width: 44px; height: 44px; border-radius: 50%; padding: 0; }
  .mot-ex { display: inline-block; font-size: 2.1rem; line-height: 1; padding: .45em .15em; }
  .ref { min-height: 36px; padding: .1rem .5rem; color: var(--accent); text-decoration: underline; background: none; border: 0; font: inherit; }
</style>
