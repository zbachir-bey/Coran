<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { toutExporter, toutImporter } from '../lib/db';

  let message = $state('');
  async function exporter() {
    const blob = new Blob([await toutExporter()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `coran-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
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
  <h2>Mes données</h2>
  <p>Tout reste sur cet appareil. Exporte un fichier pour sauvegarder ou changer d'appareil.</p>
  <div class="ligne">
    <button onclick={exporter}>Exporter</button>
    <label class="bouton">Importer<input type="file" accept="application/json" onchange={importer} hidden /></label>
  </div>
  {#if message}<p role="status">{message}</p>{/if}
</section>

<style>
  section { padding: 1rem; }
  .ligne { display: flex; gap: .5rem; flex-wrap: wrap; }
  .bouton { border: 1px solid var(--bord); border-radius: 8px; padding: .5rem .8rem; min-height: 44px;
            display: inline-flex; align-items: center; background: var(--carte); cursor: pointer; }
</style>
