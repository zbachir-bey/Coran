<script lang="ts">
  import { compte } from '../lib/compte.svelte';
  import Icone from './Icone.svelte';

  let adresse = $state(compte.adresse);
  let code = $state('');
  // Les actions qui remplacent des données demandent une seconde touche (« Confirmer »).
  let aConfirmer = $state<'recuperer' | 'envoyer' | 'supprimer' | null>(null);
  const confirmer = async (quoi: NonNullable<typeof aConfirmer>) => {
    if (aConfirmer !== quoi) { aConfirmer = quoi; return; }
    aConfirmer = null;
    if (quoi === 'recuperer') await compte.recuperer(); else if (quoi === 'envoyer') await compte.envoyer(); else await compte.supprimer();
  };
  const dateFr = (t: number) => new Date(t).toLocaleString('fr-FR');
</script>

<section>
  <h1>Compte</h1>

  {#if !compte.configure}
    <p class="indispo">Les comptes ne sont pas encore activés dans cette version.</p>
  {:else if compte.connecte}
    <p class="etat"><Icone nom="valide" taille={20} /> Connecté : <strong>{compte.session?.email}</strong></p>
    <p class="discret">{compte.derniere ? `Dernière synchronisation : ${dateFr(compte.derniere)}.` : 'Pas encore synchronisé.'} La synchronisation se fait aussi toute seule à l'ouverture et quand tu quittes l'application.</p>
    <div class="ligne"><button class="actif" onclick={() => compte.synchroniser()} disabled={compte.occupe}><Icone nom="actualiser" taille={18} /> Synchroniser maintenant</button></div>
    <p class="discret">« Synchroniser » fusionne l'appareil et le compte sans rien supprimer : si le même mot est appris des deux côtés, le plus avancé est gardé.</p>

    <h2>Remplacer d'un côté</h2>
    <div class="ligne">
      <button onclick={() => confirmer('recuperer')} disabled={compte.occupe}>{aConfirmer === 'recuperer' ? 'Confirmer : écraser cet appareil' : 'Récupérer depuis le compte'}</button>
      <button onclick={() => confirmer('envoyer')} disabled={compte.occupe}>{aConfirmer === 'envoyer' ? 'Confirmer : écraser le compte' : 'Envoyer depuis cet appareil'}</button>
    </div>
    <p class="discret">Seulement si tu veux qu'un côté devienne exactement l'autre (par exemple pour retirer un mot sur tous les appareils). Exporte d'abord tes données dans Réglages si tu hésites.</p>

    <h2>Fin de session</h2>
    <div class="ligne">
      <button onclick={() => compte.deconnecter()}>Se déconnecter</button>
      <button class="danger" onclick={() => confirmer('supprimer')} disabled={compte.occupe}>{aConfirmer === 'supprimer' ? 'Confirmer : supprimer le compte' : 'Supprimer mon compte'}</button>
    </div>
    <p class="discret">Se déconnecter garde ta progression sur l'appareil. Supprimer le compte efface l'adresse e-mail et la progression stockées sur le serveur, pas celles de l'appareil.</p>
  {:else}
    <p>Connecte-toi pour retrouver ta progression sur tous tes appareils. Pas de mot de passe : tu reçois un code à 6 chiffres par e-mail.</p>
    {#if compte.etape === 'adresse'}
      <form onsubmit={(e) => { e.preventDefault(); void compte.demanderCode(adresse); }}>
        <label>Adresse e-mail <input type="email" autocomplete="email" inputmode="email" bind:value={adresse} required placeholder="toi@exemple.fr" /></label>
        <div class="ligne"><button class="actif" type="submit" disabled={compte.occupe || !adresse}>Recevoir un code</button></div>
      </form>
    {:else}
      <form onsubmit={(e) => { e.preventDefault(); void compte.verifierCode(code); }}>
        <label>Code à 6 chiffres reçu à {compte.adresse}
          <input class="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" bind:value={code} required placeholder="123456" />
        </label>
        <div class="ligne">
          <button class="actif" type="submit" disabled={compte.occupe || code.replace(/\D/g, '').length !== 6}>Valider</button>
          <button type="button" onclick={() => { code = ''; compte.retour(); }}>Changer d'adresse</button>
        </div>
      </form>
    {/if}
  {/if}

  {#if compte.message}<p role="status" class="message">{compte.message}</p>{/if}
  {#if compte.erreur}<p role="alert" class="indispo">{compte.erreur}</p>{/if}

  <h2>Ce qui est envoyé</h2>
  <p class="discret">Seulement ta progression : mots appris (avec leurs dates de révision), versets connus, marque-pages, page de reprise et traductions personnelles. Jamais le texte du Coran, jamais un enregistrement de ta voix. Ton adresse e-mail sert uniquement à te connecter.</p>
  <p class="discret"><a href="#/reglages">Retour aux réglages</a></p>
</section>

<style>
  section { padding: 1rem 1rem 6rem; max-width: 40rem; margin: 0 auto; }
  h1 { margin-top: 0; }
  .ligne { display: flex; gap: .6rem; flex-wrap: wrap; margin: .6rem 0; }
  .etat { display: flex; align-items: center; gap: .4rem; }
  label { display: flex; flex-direction: column; gap: .3rem; color: var(--discret); font-size: .9rem; }
  input { font: inherit; min-height: 44px; padding: .4rem .6rem; border: 1px solid var(--bord); border-radius: 8px; background: var(--fond); color: var(--texte); }
  input.code { font-size: 1.6rem; letter-spacing: .4rem; text-align: center; }
  button { display: inline-flex; align-items: center; gap: .4rem; }
  .discret { color: var(--discret); font-size: .9rem; }
  .message { border-left: 4px solid var(--accent); padding-left: .6rem; }
  .danger { color: var(--alerte); border-color: var(--alerte); }
</style>
