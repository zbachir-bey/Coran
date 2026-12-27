<script lang="ts">
  import { etat } from './lib/etat.svelte';
  import { route } from './lib/route.svelte';
  import Lecture from './components/Lecture.svelte';
  import Marques from './components/Marques.svelte';
  import Reglages from './components/Reglages.svelte';
  import Sources from './components/Sources.svelte';
  import Regles from './components/Regles.svelte';
  import Signes from './components/Signes.svelte';
  import Surlignes from './components/Surlignes.svelte';
  import Mots from './components/Mots.svelte';
  import Recherche from './components/Recherche.svelte';
  import Accueil from './components/Accueil.svelte';
  import HadithDuJour from './components/HadithDuJour.svelte';
  import Apprendre from './components/Apprendre.svelte';
  import Bibliotheque from './components/Bibliotheque.svelte';
  import Icone from './components/Icone.svelte';
  import Houdas from './components/Houdas.svelte';
  import Recitation from './components/Recitation.svelte';
  import Ecoute from './components/Ecoute.svelte';
  import MiniLecteur from './components/MiniLecteur.svelte';
  import { ecoute } from './lib/ecoute.svelte';
  import { appliquerPalette } from './lib/palette';
  import { barres } from './lib/barres.svelte';
  import { annot } from './lib/annotations.svelte';
  import Compte from './components/Compte.svelte';
  import Bienvenue from './components/Bienvenue.svelte';
  import Tutoriel from './components/Tutoriel.svelte';
  import InvitationNotif from './components/InvitationNotif.svelte';
  import { tuto } from './lib/tuto.svelte';
  import { compte, demarrerSynchro } from './lib/compte.svelte';

  $effect(() => { appliquerPalette(etat.palette); });
  etat.charger().then(demarrerSynchro);

  // Première ouverture : après l'écran de bienvenue (connexion ou « Continuer sans compte »), arrivée sur l'accueil et tutoriel.
  let tutoLance = false;
  $effect(() => {
    if (etat.pret && !compte.bienvenue && !tuto.vu && !tutoLance) { tutoLance = true; route.aller('/accueil'); tuto.demarrer(); }
  });

  let microOuvert = $state(false);
  const pageCourante = $derived(route.page ?? etat.reprise?.page ?? 1);
  // Onglet de la barre du bas pour chaque écran : les écrans existants sont rangés sous les 5 onglets, aucun n'est retiré.
  type Onglet = 'accueil' | 'lire' | 'rechercher' | 'apprendre' | 'reglages';
  const ONGLET_DE: Record<string, Onglet> = {
    '/accueil': 'accueil', '/marques': 'accueil', '/hadith-du-jour': 'accueil', '/bibliotheque': 'lire',
    '/recherche': 'rechercher',
    '/apprendre': 'apprendre', '/mots': 'apprendre', '/quiz': 'apprendre', '/regles': 'apprendre', '/signes': 'apprendre', '/surlignes': 'apprendre',
    '/reglages': 'reglages', '/sources': 'reglages', '/compte': 'reglages', '/recitation-test': 'reglages',
  };
  const ongletActif = $derived<Onglet>(route.houdas ? 'rechercher' : ONGLET_DE[route.chemin] ?? 'lire');
  // Dans le lecteur, un toucher dans le vide masque aussi la barre des onglets (et les boutons ronds).
  $effect(() => { barres.feuille = microOuvert || ecoute.panneauOuvert; });
  // Les boutons ronds Écouter et Micro n'existent que dans le lecteur (Coran ouvert, quel que soit l'affichage).
  const enLecteur = $derived(ongletActif === 'lire' && route.chemin !== '/bibliotheque');
  // Dans le lecteur (quelle que soit l'adresse : page, sourate, reprise), la bande des pages occupe le bas de l'écran : les boutons ronds montent au-dessus d'elle.
  const bandeVisible = $derived(enLecteur && barres.visibles && !barres.feuille);
  const barresMasquees = $derived(ongletActif === 'lire' && !barres.visibles);
  const ONGLETS: { id: Onglet; href: string; nom: string }[] = [
    { id: 'accueil', href: '#/accueil', nom: 'Accueil' },
    { id: 'lire', href: '#/bibliotheque', nom: 'Lire' },
    { id: 'rechercher', href: '#/recherche', nom: 'Rechercher' },
    { id: 'apprendre', href: '#/apprendre', nom: 'Apprendre' },
    { id: 'reglages', href: '#/reglages', nom: 'Réglages' },
  ];
</script>

{#if etat.pret}
  {#if compte.bienvenue}<Bienvenue />{/if}
  {#if tuto.actif && !compte.bienvenue}<Tutoriel />{/if}
  {#if !tuto.actif && !compte.bienvenue && tuto.vu}<InvitationNotif />{/if}
  <div class="coque" class:plein={barresMasquees} style:--decalage={ecoute.etat !== 'arret' ? '5.5rem' : '0rem'} style:--reserve={ecoute.etat !== 'arret' ? '5.8rem' : '0rem'}
       style:--bande-h={bandeVisible ? '4.7rem' : '0rem'}>
    <main>
      {#if route.chemin === '/accueil'}<Accueil />
      {:else if route.chemin === '/hadith-du-jour'}<HadithDuJour />
      {:else if route.chemin === '/bibliotheque'}<Bibliotheque />
      {:else if route.chemin === '/apprendre'}<Apprendre />
      {:else if route.chemin === '/marques'}<Marques />
      {:else if route.chemin === '/reglages'}<Reglages />
      {:else if route.chemin === '/sources'}<Sources />
      {:else if route.chemin === '/compte'}<Compte />
      {:else if route.chemin === '/regles'}<Regles />
      {:else if route.chemin === '/signes'}<Signes />
      {:else if route.chemin === '/surlignes'}<Surlignes />
      {:else if route.chemin === '/mots'}<Mots />
      {:else if route.chemin === '/quiz'}<Mots onglet="reviser" />
      {:else if route.chemin === '/recherche'}<Recherche />
      {:else if route.chemin === '/recitation-test'}<Recitation />
      {:else if route.houdas}<Houdas tome={route.houdas.tome} page={route.houdas.page} />
      {:else}<Lecture page={pageCourante} />{/if}
    </main>
    {#if microOuvert}
      <Recitation panneau fermer={() => (microOuvert = false)} />
    {:else if ecoute.panneauOuvert}
      <Ecoute fermer={() => (ecoute.panneauOuvert = false)} />
    {:else if enLecteur && !annot.actif}
      <button class="micro ecouter" class:masquee={barresMasquees} onclick={() => ecoute.ouvrirPanneau()} aria-label="Écouter le Coran"><Icone nom="ecouter" taille={26} /></button>
      <button class="micro" class:masquee={barresMasquees} onclick={() => { ecoute.panneauOuvert = false; microOuvert = true; }} aria-label="Récitation au micro"><Icone nom="micro" taille={26} /></button>
    {/if}
    <MiniLecteur />
    <nav class="verre" class:masquee={barresMasquees} aria-label="Navigation principale">
      {#each ONGLETS as o}
        <a href={o.href} class:actif={ongletActif === o.id} aria-current={ongletActif === o.id ? 'page' : undefined}>
          <Icone nom={o.id} taille={22} />
          <span>{o.nom}</span>
        </a>
      {/each}
    </nav>
  </div>
{/if}

<style>
  /* --reserve : place gardée au bas de l'écran pour la barre d'écoute (qui est fixe) quand elle est affichée. */
  .coque { display: flex; flex-direction: column; height: 100dvh; padding-bottom: calc(var(--barre-h) + var(--reserve, 0rem)); }
  .coque.plein { padding-bottom: calc(var(--reserve, 0rem) + env(safe-area-inset-bottom)); }
  main { flex: 1; overflow-y: auto; }
  /* Boutons ronds « Écouter » et « Micro » : verre flou teinté de l'accent, avec un halo de la même couleur (aucun reflet blanc :
     sur un thème bleu il s'ajoutait au halo). Le flou floute le texte qui passe derrière le bouton. */
  .micro { position: fixed; right: 1rem; bottom: calc(var(--barre-h) + .6rem + var(--decalage, 0rem) + var(--bande-h, 0rem)); width: 56px; height: 56px; border-radius: 50%;
           padding: 0; display: flex; align-items: center; justify-content: center; z-index: 5; color: #fff; isolation: isolate;
           background: color-mix(in srgb, var(--accent) 92%, transparent); border: 1px solid color-mix(in srgb, var(--accent) 70%, transparent);
           box-shadow: 0 6px 20px rgba(0, 0, 0, .3), 0 0 24px color-mix(in srgb, var(--accent) 60%, transparent); }
  @supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
    .micro { background: color-mix(in srgb, var(--accent) 50%, transparent); -webkit-backdrop-filter: blur(16px) saturate(1.8); backdrop-filter: blur(16px) saturate(1.8); }
  }
  .micro.ecouter { bottom: calc(var(--barre-h) + .6rem + 64px + var(--decalage, 0rem) + var(--bande-h, 0rem)); }
  /* Barre flottante : pilule en verre dépoli, au-dessus du bas de l'écran (marge de sécurité de l'iPhone comprise). */
  nav { position: fixed; left: 50%; transform: translateX(-50%); z-index: 10;
        bottom: calc(.6rem + env(safe-area-inset-bottom)); width: min(calc(100% - 1.2rem), 460px);
        display: flex; gap: var(--e1); padding: .3rem; border-radius: var(--r-pilule); }
  .micro { transition: opacity var(--duree), visibility 0s; }
  .micro.masquee { opacity: 0; visibility: hidden; transition: opacity var(--duree), visibility 0s var(--duree); }
  nav { transition: transform var(--duree) var(--courbe), opacity var(--duree), visibility 0s; }
  nav.masquee { transform: translate(-50%, 200%); opacity: 0; visibility: hidden; transition: transform var(--duree) var(--courbe), opacity var(--duree), visibility 0s var(--duree); }
  nav a { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-height: 52px; min-width: 44px;
          border-radius: var(--r-pilule); color: var(--discret); text-decoration: none; font-size: .68rem; font-weight: 500;
          transition: background var(--duree-courte), color var(--duree-courte); }
  nav a.actif { color: var(--accent); font-weight: 700; background: color-mix(in srgb, var(--accent) 16%, transparent); }
</style>
