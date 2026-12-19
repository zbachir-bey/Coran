<script lang="ts">
  // Interrupteur à glisser (comme sur iPhone). Le texte est lu par les lecteurs d'écran avec l'état « activé ».
  let { actif, onchange, libelle, detail }: { actif: boolean; onchange: (v: boolean) => void; libelle: string; detail?: string } = $props();
</script>

<button type="button" class="ligne" role="switch" aria-checked={actif} onclick={() => onchange(!actif)}>
  <span class="texte"><strong>{libelle}</strong>{#if detail}<small>{detail}</small>{/if}</span>
  <span class="piste" class:on={actif}><span class="bouton-rond"></span></span>
</button>

<style>
  .ligne { display: flex; align-items: center; justify-content: space-between; gap: .8rem; width: 100%; text-align: left;
           background: transparent; border: 0; padding: .4rem .2rem; min-height: 48px; }
  .texte { display: grid; }
  small { color: var(--discret); font-weight: 400; }
  .piste { flex: none; width: 51px; height: 31px; border-radius: 999px; background: color-mix(in srgb, var(--discret) 45%, transparent);
           position: relative; transition: background var(--duree-courte); }
  .piste.on { background: var(--accent); }
  .bouton-rond { position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff;
                 box-shadow: 0 1px 3px #0005; transition: transform var(--duree-courte) var(--courbe); }
  .piste.on .bouton-rond { transform: translateX(20px); }
</style>
