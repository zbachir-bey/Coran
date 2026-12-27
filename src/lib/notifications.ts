import { chargerHadithsDuJour, dateParis, rangDuJour } from './hadith-du-jour';

// Notification « Hadith du jour ». Cette étape : autorisation, bouton d'activation et notification de test locale.
// L'envoi quotidien par le serveur (abonnement push) viendra ensuite : tant que VAPID_PUBLIQUE est vide, aucun abonnement n'est créé.
export const VAPID_PUBLIQUE = '';
const CLE = 'coran-hadith-notif';

export type EtatNotif = { possible: boolean; raison?: string; permission: NotificationPermission | 'indisponible'; active: boolean };

const estIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installee = () => matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

export function etatNotif(): EtatNotif {
  const api = 'serviceWorker' in navigator && 'Notification' in window && 'PushManager' in window;
  const permission = 'Notification' in window ? Notification.permission : 'indisponible';
  const active = localStorage.getItem(CLE) === '1' && permission === 'granted';
  if (!api) {
    return { possible: false, permission, active: false, raison: estIOS() && !installee()
      ? 'Sur iPhone, les notifications ne marchent que pour l\'application installée : ouvre le site dans Safari, touche Partager puis « Sur l\'écran d\'accueil », et rouvre l\'application depuis son icône (iOS 16.4 ou plus).'
      : 'Ce navigateur ne permet pas les notifications.' };
  }
  if (permission === 'denied') return { possible: false, permission, active: false, raison: 'Les notifications sont refusées pour cette application. Autorise-les dans les réglages du téléphone (Réglages → Notifications → Coran), puis reviens ici.' };
  return { possible: true, permission, active };
}

/** Demande l'autorisation habituelle du téléphone ; à appeler depuis un appui sur un bouton (obligatoire sur iPhone). */
export async function activerNotif(): Promise<boolean> {
  if (!etatNotif().possible) return false;
  const p = await Notification.requestPermission();
  if (p !== 'granted') return false;
  localStorage.setItem(CLE, '1');
  return true;
}

export async function desactiverNotif(): Promise<void> {
  localStorage.removeItem(CLE);
  try { await (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe(); } catch { /* rien à supprimer */ }
}

/** Affiche tout de suite la notification du jour (texte français de HadeethEnc, sans modification), sans passer par le serveur. */
export async function notificationDeTest(): Promise<boolean> {
  const d = await chargerHadithsDuJour();
  if (!d) return false;
  const h = d.hadiths[rangDuJour(d.jour0, dateParis(), d.hadiths.length)];
  const reg = await navigator.serviceWorker.ready;
  await reg.showNotification('Hadith du jour', { body: h.francais, icon: './icone-192.png', badge: './icone-192.png', lang: 'fr', tag: 'hadith-du-jour', data: { url: '#/hadith-du-jour' } });
  return true;
}
