<script lang="ts">
  // Icône Lucide (licence ISC), toujours le même style : trait régulier, extrémités arrondies, couleur du texte.
  import { ICONES, type NomIcone } from '../lib/icones-lucide';
  let { nom, taille = 22, titre }: { nom: NomIcone; taille?: number; titre?: string } = $props();
</script>

<svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
     stroke-linecap="round" stroke-linejoin="round" role={titre ? 'img' : undefined} aria-label={titre} aria-hidden={titre ? undefined : 'true'}>
  {@html ICONES[nom]}
</svg>

<style>
  svg { display: block; flex: none; }
</style>
