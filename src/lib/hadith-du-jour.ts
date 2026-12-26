import { chargerJson } from './donnees';

export type HadithJour = { id: string; titre: string; francais: string; arabe: string; reference: string; degre: string };
export type HadithsJour = { jour0: string; hadiths: HadithJour[] };
export const chargerHadithsDuJour = () => chargerJson<HadithsJour>('hadeethenc/hadiths.json');

const JOUR_MS = 86_400_000;
/** Date du jour à Paris (AAAA-MM-JJ) : tout le monde reçoit le même hadith le même jour, où qu'il soit. */
export function dateParis(d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
/** Rang du hadith d'une date : nombre de jours depuis `jour0`, modulo le nombre de hadiths (la suite recommence après le dernier). */
export function rangDuJour(jour0: string, date: string, total: number): number {
  const n = Math.round((Date.parse(date + 'T00:00:00Z') - Date.parse(jour0 + 'T00:00:00Z')) / JOUR_MS);
  return ((n % total) + total) % total;
}
export function ajouterJours(date: string, n: number): string {
  return new Date(Date.parse(date + 'T00:00:00Z') + n * JOUR_MS).toISOString().slice(0, 10);
}
