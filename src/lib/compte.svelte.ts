// Compte (phase 9) : connexion par code à 6 chiffres reçu par e-mail, puis synchronisation de la progression.
// Parle directement à l'API publique de Supabase (aucune bibliothèque ajoutée). La session reste dans le localStorage de cet appareil
// et n'est jamais mise dans le fichier d'export. Sans réseau ou sans compte, l'application marche exactement comme avant.
import { SUPABASE_URL, SUPABASE_CLE_PUBLIQUE } from './supabase-config';
import { etat } from './etat.svelte';
import { annot } from './annotations.svelte';
import { assainir, fusionner, resume, vide, type Progression } from './synchro';

type Session = { access_token: string; refresh_token: string; expires_at: number; user_id: string; email: string };
const CLE_SESSION = 'coran-compte-session';
const CLE_DERNIERE = 'coran-compte-derniere-synchro';
const CLE_BIENVENUE = 'coran-bienvenue-vue';

async function appel(chemin: string, init: RequestInit & { jeton?: string } = {}): Promise<unknown> {
  const { jeton, ...reste } = init;
  const r = await fetch(`${SUPABASE_URL}${chemin}`, {
    ...reste,
    headers: { apikey: SUPABASE_CLE_PUBLIQUE, 'Content-Type': 'application/json', ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}), ...(reste.headers ?? {}) },
  });
  const texte = await r.text();
  let corps: unknown = null;
  try { corps = texte ? JSON.parse(texte) : null; } catch { /* réponse vide ou non JSON */ }
  if (!r.ok) {
    const c = corps as { msg?: string; message?: string; error_code?: string; code?: string | number } | null;
    const e = new Error(c?.msg ?? c?.message ?? `Erreur ${r.status}`) as Error & { statut: number; code?: string };
    e.statut = r.status; e.code = c?.error_code ?? (c?.code !== undefined ? String(c.code) : undefined);
    throw e;
  }
  return corps;
}

const lireSession = (): Session | null => { try { return JSON.parse(localStorage.getItem(CLE_SESSION) ?? 'null'); } catch { return null; } };
const aSession = (s: unknown): s is Session => !!s && typeof (s as Session).access_token === 'string' && typeof (s as Session).refresh_token === 'string' && typeof (s as Session).user_id === 'string';

function depuisReponse(c: unknown): Session {
  const o = c as { access_token?: string; refresh_token?: string; expires_at?: number; expires_in?: number; user?: { id?: string; email?: string } };
  if (!o?.access_token || !o.refresh_token || !o.user?.id) throw new Error('Réponse du serveur inattendue.');
  return { access_token: o.access_token, refresh_token: o.refresh_token, expires_at: o.expires_at ?? Math.floor(Date.now() / 1000) + (o.expires_in ?? 3600), user_id: o.user.id, email: o.user.email ?? '' };
}

class Compte {
  /** Les comptes ne sont proposés que si l'adresse et la clé du projet sont renseignées. */
  readonly configure = !!SUPABASE_URL && !!SUPABASE_CLE_PUBLIQUE;
  session = $state<Session | null>(lireSession());
  /** « code » : le code vient d'être demandé pour cette adresse. */
  etape = $state<'adresse' | 'code'>('adresse');
  adresse = $state('');
  occupe = $state(false);
  message = $state('');
  erreur = $state('');
  /** L'écran de bienvenue (créer un compte ou se connecter) n'est montré qu'une fois par appareil. */
  bienvenueVue = $state(localStorage.getItem(CLE_BIENVENUE) === '1');
  get bienvenue() { return this.configure && !this.session && !this.bienvenueVue; }
  passerBienvenue() { this.bienvenueVue = true; localStorage.setItem(CLE_BIENVENUE, '1'); }
  derniere = $state<number | null>(Number(localStorage.getItem(CLE_DERNIERE)) || null);
  private enCours: Promise<void> | null = null;

  get connecte() { return !!this.session; }

  private garder(s: Session | null) {
    this.session = s;
    if (s) { localStorage.setItem(CLE_SESSION, JSON.stringify(s)); this.passerBienvenue(); } else { localStorage.removeItem(CLE_SESSION); localStorage.removeItem(CLE_DERNIERE); this.derniere = null; }
  }
  private traduire(e: unknown): string {
    const x = e as Error & { statut?: number; code?: string };
    if (x instanceof TypeError) return 'Pas de réseau : réessaie quand tu es en ligne.';
    if (x.code === 'over_email_send_rate_limit' || x.statut === 429) return 'Trop de demandes : attends une minute avant de redemander un code.';
    if (x.code === 'otp_expired') return 'Code incorrect ou expiré. Redemande un code.';
    if (x.code === 'email_address_invalid' || x.code === 'validate_failed') return 'Adresse e-mail non valide.';
    if (x.code === 'unexpected_failure' || x.statut === 500) return 'Le serveur n\'a pas pu envoyer l\'e-mail (envoi non configuré ?). Dis-le à la personne qui gère l\'application.';
    return x.message || 'Erreur inconnue.';
  }
  private async action<T>(f: () => Promise<T>): Promise<T | undefined> {
    this.occupe = true; this.erreur = ''; this.message = '';
    try { return await f(); } catch (e) { this.erreur = this.traduire(e); return undefined; } finally { this.occupe = false; }
  }

  /** Étape 1 : envoie un code (6 à 8 chiffres selon le réglage du projet) à l'adresse (crée le compte si besoin). */
  demanderCode(adresse: string) {
    return this.action(async () => {
      const a = adresse.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a)) throw Object.assign(new Error('Adresse e-mail non valide.'), { code: 'email_address_invalid' });
      await appel('/auth/v1/otp', { method: 'POST', body: JSON.stringify({ email: a, create_user: true }) });
      this.adresse = a; this.etape = 'code';
      this.message = `Un code vient d'être envoyé à ${a}. Regarde aussi dans les courriers indésirables.`;
    });
  }
  /** Étape 2 : vérifie le code, ouvre la session, puis fusionne la progression. */
  verifierCode(code: string) {
    return this.action(async () => {
      const c = code.replace(/\D/g, '');
      if (c.length < 6 || c.length > 10) throw new Error('Recopie le code reçu par e-mail (uniquement des chiffres).');
      const s = depuisReponse(await appel('/auth/v1/verify', { method: 'POST', body: JSON.stringify({ type: 'email', email: this.adresse, token: c }) }));
      this.garder(s); this.etape = 'adresse';
    }).then(() => { if (this.connecte) return this.synchroniser(); });
  }
  retour() { this.etape = 'adresse'; this.erreur = ''; this.message = ''; }

  /** Renouvelle le jeton s'il expire dans moins d'une minute. */
  private async jeton(): Promise<string> {
    let s = this.session;
    if (!s) throw new Error('Pas connecté.');
    if (s.expires_at - 60 < Math.floor(Date.now() / 1000)) {
      try { s = depuisReponse(await appel('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }) })); }
      catch (e) {
        if ((e as { statut?: number }).statut === 400 || (e as { statut?: number }).statut === 401) { this.garder(null); throw new Error('Session expirée : reconnecte-toi.'); }
        throw e;
      }
      this.garder(s);
    }
    return s.access_token;
  }
  private async lireDistant(): Promise<Progression | null> {
    const lignes = await appel('/rest/v1/progression?select=donnees', { jeton: await this.jeton() }) as { donnees: unknown }[];
    return lignes.length ? assainir(lignes[0].donnees) : null;
  }
  private async ecrireDistant(p: Progression) {
    // Le serveur limite la progression à 2 Mo : si les annotations la feraient dépasser, elles restent sur l'appareil (le reste est envoyé normalement).
    if (JSON.stringify(p).length > 1_800_000) { p = { ...p, annotations: undefined }; annot.tropGros = true; } else annot.tropGros = false;
    await appel('/rest/v1/progression?on_conflict=user_id', {
      method: 'POST', jeton: await this.jeton(), headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ user_id: this.session!.user_id, donnees: p, mis_a_jour: new Date().toISOString() }),
    });
  }
  private fini() { this.derniere = Date.now(); localStorage.setItem(CLE_DERNIERE, String(this.derniere)); }

  /** Fusion dans les deux sens, sans rien supprimer. Appelée à la connexion, à l'ouverture, en quittant l'application, et par le bouton. */
  synchroniser(silencieux = false): Promise<void> {
    if (!this.session) return Promise.resolve();
    if (this.enCours) return this.enCours;
    this.enCours = (async () => {
      if (!silencieux) { this.occupe = true; this.erreur = ''; this.message = ''; }
      try {
        const distant = (await this.lireDistant()) ?? vide();
        const fusion = fusionner(etat.progression(), distant); // relu après l'attente réseau : rien de récent n'est perdu
        etat.appliquerProgression(fusion);
        await this.ecrireDistant(fusion);
        this.fini();
        const n = resume(fusion);
        if (!silencieux) this.message = `Synchronisé : ${n.mots} mot(s) appris, ${n.versets} verset(s) connu(s), ${n.marques} marque-page(s), ${n.traits} trait(s) d'annotation.`;
      } catch (e) { if (!silencieux) this.erreur = this.traduire(e); }
      finally { if (!silencieux) this.occupe = false; this.enCours = null; }
    })();
    return this.enCours;
  }
  /** Remplace la progression de l'appareil par celle du compte (efface ce qui n'est que sur l'appareil). */
  recuperer() {
    return this.action(async () => {
      const d = await this.lireDistant();
      if (!d) throw new Error('Le compte ne contient encore aucune progression.');
      etat.appliquerProgression(d); this.fini();
      this.message = 'La progression de l\'appareil a été remplacée par celle du compte.';
    });
  }
  /** Remplace la progression du compte par celle de l'appareil (efface ce qui n'est que sur le compte). */
  envoyer() {
    return this.action(async () => { await this.ecrireDistant(etat.progression()); this.fini(); this.message = 'La progression du compte a été remplacée par celle de cet appareil.'; });
  }
  async deconnecter() {
    const s = this.session;
    this.garder(null); this.message = 'Déconnecté. Ta progression reste sur cet appareil.'; this.erreur = '';
    if (s) { try { await appel('/auth/v1/logout', { method: 'POST', jeton: s.access_token }); } catch { /* déjà expiré ou hors ligne : la session locale est effacée */ } }
  }
  /** Efface le compte et sa progression sur le serveur. La progression de l'appareil reste. */
  supprimer() {
    return this.action(async () => {
      await appel('/rest/v1/rpc/supprimer_mon_compte', { method: 'POST', jeton: await this.jeton(), body: '{}' });
      this.garder(null);
      this.message = 'Compte supprimé du serveur. Ta progression reste sur cet appareil.';
    });
  }
}
export const compte = new Compte();

/** À appeler une fois au démarrage : synchronise à l'ouverture, puis en quittant l'application (au plus une fois toutes les 30 s). */
let demarre = false;
export function demarrerSynchro() {
  if (demarre || !compte.configure) return;
  demarre = true;
  let dernier = 0;
  const essayer = () => { if (compte.connecte && Date.now() - dernier > 30000) { dernier = Date.now(); void compte.synchroniser(true); } };
  essayer();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') essayer(); });
  addEventListener('online', essayer);
}
