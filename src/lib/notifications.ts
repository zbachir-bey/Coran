import { chargerHadithsDuJour, dateParis, rangDuJour } from './hadith-du-jour';
import { SUPABASE_URL } from './supabase-config';

// Notification « Hadith du jour » : autorisation du téléphone, abonnement push (adresse de notification + 2 clés, envoyées à la fonction
// « abonner » du projet de comptes, sans nom ni e-mail) et essai. L'envoi quotidien à 14 h (Paris) est fait par la fonction « hadith-du-jour ».
const FONCTIONS = `${SUPABASE_URL}/functions/v1`;
const CLE = 'coran-hadith-notif';
export const CLE_INVITATION = 'coran-notif-invitation-vue';

export type EtatNotif = { possible: boolean; raison?: string; permission: NotificationPermission | 'indisponible'; active: boolean };

const estIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const installee = () => matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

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
  try { await abonner(); } catch (e) { console.error('abonnement', e); return false; }
  localStorage.setItem(CLE, '1');
  return true;
}

const versBuffer = (b64: string) => { const t = atob(b64.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(b64.length / 4) * 4, '=')); return Uint8Array.from(t, (c) => c.charCodeAt(0)); };

/** Crée (ou renouvelle) l'abonnement de cet appareil et l'enregistre côté serveur. */
async function abonner(): Promise<void> {
  const reg = await navigator.serviceWorker.ready;
  const { cle } = await (await fetch(`${FONCTIONS}/abonner`)).json();
  if (!cle) throw new Error('clé publique absente');
  const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: versBuffer(cle) });
  const r = await fetch(`${FONCTIONS}/abonner`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'abonner', subscription: sub.toJSON() }) });
  if (!r.ok) throw new Error(`abonnement refusé (${r.status})`);
}

/** À chaque ouverture : si les notifications sont actives, on réenregistre l'abonnement (il peut avoir changé ou été supprimé côté serveur). */
export async function rafraichirAbonnement(): Promise<void> {
  if (etatNotif().active) await abonner().catch(() => {});
}

export async function desactiverNotif(): Promise<void> {
  localStorage.removeItem(CLE);
  try {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (sub) {
      await fetch(`${FONCTIONS}/abonner`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'desabonner', endpoint: sub.endpoint }) }).catch(() => {});
      await sub.unsubscribe();
    }
  } catch { /* rien à supprimer */ }
}

/** Essai complet : le serveur envoie à cet appareil la notification du jour (même chemin que l'envoi de 14 h). */
export async function essaiServeur(): Promise<boolean> {
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (!sub) return false;
  const r = await fetch(`${FONCTIONS}/hadith-du-jour`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ essai: sub.endpoint }) });
  const d = await r.json().catch(() => ({}));
  return r.ok && d.envoyes === 1;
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
