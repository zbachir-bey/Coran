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
  /** Panneau de la barre du lecteur à ouvrir pour cette étape (il se referme à l'étape suivante qui n'en demande pas). */
  panneau?: 'reglages';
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
  { titre: 'Le bouton Réglages de lecture', chemin: '/page/1', cible: 'button[aria-label="Réglages de lecture"]',
    texte: 'En haut à droite de la page, ce bouton (la roue) ouvre les réglages de lecture. C\'est là que tu choisis le mode Tajwid ou Vocabulaire.' },
  { titre: 'Le bouton Tajwid', chemin: '/page/1', panneau: 'reglages', cible: '.panneau button[role="switch"]:nth-of-type(1)',
    texte: 'Active Tajwid : le texte se colore selon les règles de récitation. Touche ensuite une partie colorée pour voir le nom de la règle, son explication et sa prononciation.' },
  { titre: 'Le bouton Vocabulaire', chemin: '/page/1', panneau: 'reglages', cible: '.panneau button[role="switch"]:nth-of-type(2)',
    texte: 'Active Vocabulaire : les mots que tu as marqués « Je connais ce mot » prennent ta couleur partout où ils apparaissent. Le Coran se remplit de couleurs au fil de ton apprentissage.' },
  { titre: 'Pas les deux à la fois', chemin: '/page/1', panneau: 'reglages', cible: '.panneau .note',
    texte: 'On ne peut pas activer Tajwid et Vocabulaire en même temps : leurs couleurs se mélangeraient. Activer l\'un désactive l\'autre. Désactivés tous les deux, le texte reste simple (mode Lecture).' },
  { titre: 'Le bouton Annotation', chemin: '/page/1', panneau: 'reglages', cible: '.panneau button[role="switch"]:nth-of-type(3)',
    texte: 'Active Annotation pour dessiner sur la page. Contrairement à Tajwid et Vocabulaire, il se combine avec l\'un ou l\'autre. Il n\'existe que dans le Mushaf.' },
  { titre: 'Annoter la page', chemin: '/page/1', cible: 'button[aria-label^="Annotation"]',
    texte: 'On peut annoter uniquement dans le Mushaf (les pages en arabe), qui est aussi le plus confortable pour ça : le crayon n\'apparaît pas dans les autres affichages. Il ouvre la barre d\'outils : stylo, feutre, surligneur (trait droit) et gomme, en 6 couleurs. Écris dans les marges ou entoure ce que tu veux : le texte du Coran n\'est jamais touché et la gomme n\'efface que tes traits. Un doigt dessine, deux doigts zooment, la petite main fait défiler sans dessiner. Si la barre cache du texte, tire sur la poignée (le petit trait en haut) pour la déplacer, ou touche le bouton « − » pour la réduire en bulle ; touche la bulle pour la rouvrir. Désactivé, le mode cache tes traits ; activé, il les montre et tu peux les modifier. Ils suivent ton compte sur tous tes appareils.' },
  { titre: 'Des formes parfaites', chemin: '/page/1',
    texte: 'Pour entourer proprement : fais ton tracé, puis garde le doigt posé une seconde environ avant de le lever. Une boucle devient un cercle ou un ovale parfait, un trait devient une droite parfaite (tu peux encore la déplacer avant de lever le doigt). Le surligneur, lui, trace déjà toujours droit.' },
  { titre: 'Annuler un trait', chemin: '/page/1',
    texte: 'Un trait fait sans le vouloir, ou un effacement par erreur : touche brièvement l\'écran avec deux doigts en même temps (tablette), ou utilise les boutons Annuler et Rétablir en bas de la barre d\'outils.' },
  { titre: 'Écouter et réciter', chemin: '/page/1', cible: 'button[aria-label="Écouter le Coran"]',
    texte: 'Ce bouton lance l\'écoute (répétition d\'un verset possible). Juste en dessous, le bouton micro sert à réciter : l\'essai peut se tromper et ne remplace pas un enseignant.' },
  { titre: 'Rechercher', chemin: '/recherche', cible: 'nav a[href="#/recherche"]',
    texte: 'Cherche un mot en arabe ou en français dans le Coran et dans les hadiths. Tu peux filtrer (Tout, Coran, Hadiths) et chercher le mot exact ou le début du mot.' },
  { titre: 'Apprendre', chemin: '/apprendre', cible: 'nav a[href="#/apprendre"]',
    texte: 'L\'onglet Apprendre rassemble tout ce qui sert à progresser : quiz, mots appris, règles du tajwid et signes du mushaf.' },
  { titre: 'Mots appris et quiz', chemin: '/apprendre', cible: 'a[href="#/mots"]',
    texte: 'Ici tu retrouves la liste des mots que tu as appris, où tu peux aussi ajouter ta propre traduction d\'un mot. Juste au-dessus, « Quiz et révisions » te fait réviser les mots au bon moment.' },
  { titre: 'Règles du tajwid', chemin: '/apprendre', cible: 'a[href="#/regles"]',
    texte: 'Toutes les règles du tajwid sont ici, chacune avec une explication et un exemple que tu peux ouvrir dans le mushaf. Pas besoin d\'entrer maintenant : tu y reviendras quand tu voudras.' },
  { titre: 'Passages surlignés', chemin: '/apprendre', cible: 'a[href="#/surlignes"]',
    texte: 'Les passages que tu surlignes avec le mode Annotation sont listés ici, page par page, pour les réviser : touche une ligne pour rouvrir la page.' },
  { titre: 'Les signes d\'arrêt', chemin: '/regles', cible: '[role="tab"]:nth-of-type(4)',
    texte: 'Dans les règles du tajwid, l\'onglet « Signes d\'arrêt » montre les petits signes du mushaf qui indiquent s\'il faut s\'arrêter ou continuer. Touche un signe pour voir un exemple dans le texte.' },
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
