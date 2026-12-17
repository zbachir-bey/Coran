// Écoute d'un verset en streaming depuis Quran Foundation (rien n'est copié dans l'application ni dans le dépôt).
// Récitant : Mishari Alafasy, enregistrement publié par Quran Foundation.
export const RECITANT = 'Mishari Alafasy';
let lecteur: HTMLAudioElement | null = null;
let enCours: string | null = null;

export const urlVerset = (cle: string) => {
  const [s, a] = cle.split(':').map(Number);
  return `https://verses.quran.foundation/Alafasy/mp3/${String(s).padStart(3, '0')}${String(a).padStart(3, '0')}.mp3`;
};

/** Joue le verset « sourate:verset » ; un second appel avec le même verset l'arrête. Renvoie false si la lecture échoue (hors connexion). */
export async function basculerVerset(cle: string, fin: () => void): Promise<boolean> {
  lecteur?.pause();
  if (enCours === cle) { enCours = null; lecteur = null; fin(); return true; }
  enCours = cle;
  lecteur = new Audio(urlVerset(cle));
  lecteur.onended = () => { enCours = null; fin(); };
  try { await lecteur.play(); return true; } catch { enCours = null; fin(); return false; }
}
