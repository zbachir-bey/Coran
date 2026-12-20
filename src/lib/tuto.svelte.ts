// Tutoriel de première ouverture : visite guidée de l'application, passable à tout moment et rejouable depuis les réglages.
// « Déjà vu » est mémorisé sur l'appareil (comme l'écran de bienvenue).
import { route } from './route.svelte';

const CLE_TUTO = 'coran-tuto-vu';

export type EtapeTuto = {
  titre: string;
  texte: string;
  /** Écran à ouvrir pour cette étape (adresse après #). */
  chemin?: string;
  /** Élément à entourer (sélecteur CSS). Absent ou introuvable : carte au centre, sans repère. */
  cible?: string;
};

export const ETAPES: EtapeTuto[] = [
  { titre: 'Bienvenue', chemin: '/accueil',
    texte: 'Petit tour de l\'application en quelques étapes. Tu peux le passer à tout moment, et le revoir plus tard dans Réglages.' },
  { titre: 'Accueil', chemin: '/accueil',
    texte: 'Ici tu reprends ta lecture là où tu t\'es arrêté et tu suis ta progression : versets connus et mots appris.' },
  { titre: 'Lire', chemin: '/bibliotheque', cible: 'nav a[href="#/bibliotheque"]',
    texte: 'L\'onglet Lire montre les livres sur l\'étagère (Tawbah et Mushaf) : touche un livre, puis « Ouvrir ». En dessous, tu peux aussi choisir une sourate dans la liste.' },
  { titre: 'Se déplacer dans le livre', chemin: '/page/1', cible: 'button[aria-label="Aller à une sourate, un juz ou une page"]',
    texte: 'Ce bouton ouvre le sommaire : sourate, juz ou numéro de page. Pour tourner les pages, balaie l\'écran ou touche la bande de pages en bas. L\'étoile ajoute un marque-page.' },
  { titre: 'Réglages de lecture', chemin: '/page/1', cible: 'button[aria-label="Réglages de lecture"]',
    texte: 'Ici tu choisis le mode : Tajwid (couleurs des règles) ou Vocabulaire (tes mots appris en couleur). Un seul à la fois, pour que les couleurs ne se mélangent pas.' },
  { titre: 'Toucher un mot', chemin: '/page/1',
    texte: 'Touche un mot du texte : une fenêtre s\'ouvre avec son sens, sa racine et, en mode Tajwid, la règle de chaque couleur. La case « Je connais ce mot » le retient.' },
  { titre: 'Écouter et réciter', chemin: '/page/1', cible: 'button[aria-label="Écouter le Coran"]',
    texte: 'Ce bouton lance l\'écoute (répétition d\'un verset possible). Juste en dessous, le bouton micro sert à réciter : l\'essai peut se tromper et ne remplace pas un enseignant.' },
  { titre: 'Rechercher', chemin: '/recherche', cible: 'nav a[href="#/recherche"]',
    texte: 'Cherche un mot en arabe ou en français dans le Coran et dans les hadiths. Tu peux filtrer (Tout, Coran, Hadiths) et chercher le mot exact ou le début du mot.' },
  { titre: 'Apprendre', chemin: '/apprendre', cible: 'nav a[href="#/apprendre"]',
    texte: 'Tes mots appris (où tu peux aussi ajouter ta propre traduction d\'un mot), les quiz et révisions, les règles du tajwid et les signes du mushaf.' },
  { titre: 'Réglages', chemin: '/reglages', cible: 'nav a[href="#/reglages"]',
    texte: 'Thèmes clairs et sombres, couleur de tes mots appris, sauvegarde et import de ta progression, compte facultatif, et téléchargement hors connexion. Tu peux revoir ce tutoriel depuis cette page.' },
];

class Tuto {
  actif = $state(false);
  etape = $state(0);
  vu = $state(localStorage.getItem(CLE_TUTO) === '1');

  get courante() { return ETAPES[this.etape]; }
  get derniere() { return this.etape === ETAPES.length - 1; }

  demarrer() { this.etape = 0; this.actif = true; this.#ouvrir(); }
  suivant() { if (this.derniere) this.fermer(); else { this.etape++; this.#ouvrir(); } }
  precedent() { if (this.etape > 0) { this.etape--; this.#ouvrir(); } }
  /** « Passer » et « Terminer » : le tutoriel ne se relance plus tout seul. */
  fermer() {
    this.actif = false; this.vu = true; localStorage.setItem(CLE_TUTO, '1');
    route.aller('/accueil');
  }
  #ouvrir() { const c = this.courante.chemin; if (c && route.chemin !== c) route.aller(c); }
}

export const tuto = new Tuto();
