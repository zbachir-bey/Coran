// Envoi du hadith du jour. Appelée par pg_cron à 12 h et 13 h (UTC) : l'envoi n'a lieu que s'il est 14 h à Paris et pas encore fait aujourd'hui
// (journal push_envois, une ligne par jour). POST { essai: <endpoint> } : envoie le hadith du jour à ce seul abonnement (test).
// Les hadiths viennent du site publié (data/hadeethenc/hadiths.json), après contrôle de l'empreinte SHA-256 de data/integrite.json.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const SITE = "https://zbachir-bey.github.io/Coran/";
const SUJET = SITE;
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const JOUR_MS = 86_400_000;

const parisDate = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const parisHeure = (d = new Date()) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(d));
const rang = (jour0: string, date: string, n: number) => { const j = Math.round((Date.parse(date + "T00:00:00Z") - Date.parse(jour0 + "T00:00:00Z")) / JOUR_MS); return ((j % n) + n) % n; };
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

async function hadithDuJour() {
  const tex = await (await fetch(SITE + "data/hadeethenc/hadiths.json")).arrayBuffer();
  const integrite = await (await fetch(SITE + "data/integrite.json")).json();
  if (hex(await crypto.subtle.digest("SHA-256", tex)) !== integrite["hadeethenc/hadiths.json"]) throw new Error("hadiths.json : empreinte différente de integrite.json");
  const d = JSON.parse(new TextDecoder().decode(tex));
  const h = d.hadiths[rang(d.jour0, parisDate(), d.hadiths.length)];
  // Une notification ne peut pas dépasser ~4 Ko : texte coupé à un mot entier avec « … » seulement s'il est très long ; le texte complet est dans l'appli.
  let corps: string = h.francais;
  if (corps.length > 600) corps = corps.slice(0, corps.lastIndexOf(" ", 600)) + " …";
  return JSON.stringify({ titre: "Hadith du jour", corps, url: "#/hadith-du-jour" });
}

const ORIGINES = ["https://zbachir-bey.github.io", "http://localhost:4173", "http://localhost:5173"];
// L'appli appelle cette fonction pour l'essai (depuis son origine) : réponses avec les en-têtes d'accès croisé.
Deno.serve(async (req) => {
  const o = req.headers.get("origin") ?? "";
  const cors = { "Access-Control-Allow-Origin": ORIGINES.includes(o) ? o : ORIGINES[0], "Access-Control-Allow-Headers": "content-type, authorization, apikey", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const r = await traiter(req);
  const h = new Headers(r.headers); for (const [k, v] of Object.entries(cors)) h.set(k, v); h.set("Content-Type", "application/json");
  return new Response(r.body, { status: r.status, headers: h });
});

async function traiter(req: Request): Promise<Response> {
  try {
    const entree = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const essai: string | undefined = typeof entree.essai === "string" ? entree.essai : undefined;
    const cfg = (await db.from("push_config").select("cle_publique,cle_privee").eq("id", 1).maybeSingle()).data;
    if (!cfg) return new Response(JSON.stringify({ ok: false, raison: "clés absentes (aucun abonnement encore)" }), { status: 200 });
    webpush.setVapidDetails(SUJET, cfg.cle_publique, cfg.cle_privee);
    const jour = parisDate();
    if (!essai) {
      if (parisHeure() !== 14) return new Response(JSON.stringify({ ok: true, saute: "pas 14 h à Paris" }), { status: 200 });
      const ins = await db.from("push_envois").insert({ jour });
      if (ins.error) return new Response(JSON.stringify({ ok: true, saute: "déjà envoyé aujourd'hui" }), { status: 200 });
    }
    const charge = await hadithDuJour();
    const q = db.from("push_abonnements").select("id,endpoint,p256dh,auth");
    const abonnes = (essai ? await q.eq("endpoint", essai) : await q).data ?? [];
    let envoyes = 0, supprimes = 0, echecs = 0;
    await Promise.all(abonnes.map(async (a) => {
      try {
        await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, charge, { TTL: 6 * 3600, urgency: "normal" });
        envoyes++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) { supprimes++; await db.from("push_abonnements").delete().eq("id", a.id); }
        else { echecs++; console.error("envoi", code, (e as Error).message); }
      }
    }));
    if (!essai) await db.from("push_envois").update({ envoyes, supprimes, echecs }).eq("jour", jour);
    return new Response(JSON.stringify({ ok: true, envoyes, supprimes, echecs }), { status: 200 });
  } catch (e) {
    console.error(e);
    // Échec avant tout envoi : on retire la ligne du jour pour que le passage de 13 h (UTC) puisse réessayer.
    await db.from("push_envois").delete().eq("jour", parisDate()).eq("envoyes", 0).eq("echecs", 0);
    return new Response(JSON.stringify({ ok: false, erreur: (e as Error).message }), { status: 500 });
  }
}
