<script lang="ts">
  import Icone from './Icone.svelte';
</script>

<section>
  <h1>Apprendre</h1>
  <ul>
    <li>
      <a href="#/mots">
        <Icone nom="liste" />
        <span><strong>Mots appris</strong><small>Liste, révisions espacées et quiz</small></span>
        <Icone nom="suivant" taille={18} />
      </a>
    </li>
    <li>
      <a href="#/regles">
        <Icone nom="lire" />
        <span><strong>Règles du tajwid</strong><small>Les règles, avec exemples</small></span>
        <Icone nom="suivant" taille={18} />
      </a>
    </li>
  </ul>
</section>

<style>
  section { padding: 1rem; }
  h1 { margin-top: 0; }
  ul { list-style: none; padding: 0; margin: 0; display: grid; gap: .6rem; }
  a { display: flex; align-items: center; gap: .8rem; min-height: 56px; padding: .6rem .9rem; border: 1px solid var(--bord);
      border-radius: var(--r-moyen); background: var(--carte); color: var(--texte); text-decoration: none; }
  a span { flex: 1; display: grid; }
  a small { color: var(--discret); }
</style>
