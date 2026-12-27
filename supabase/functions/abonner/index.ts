// Abonnement aux notifications du hadith du jour.
//   GET  : renvoie la clé publique VAPID (créée au premier appel ; la clé privée reste dans la base, jamais renvoyée).
//   POST { action: 'abonner', subscription } : enregistre l'adresse de notification du téléphone.
//   POST { action: 'desabonner', endpoint }  : la supprime.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const ORIGINES = ["https://zbachir-bey.github.io", "http://localhost:4173", "http://localhost:5173"];
// Seuls les services de notification des navigateurs sont acceptés (évite qu'on fasse appeler une adresse quelconque).
// Chrome/Android : fcm.googleapis.com ou un sous-domaine de google.com (chemin /fcm/send/…, relevé sur Chromium le 27/12/2026).
const SERVICES = [/^fcm\.googleapis\.com$/, /^([a-z0-9-]+\.)?google\.com$/, /^web\.push\.apple\.com$/, /\.push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const entetes = (req: Request) => {
  const o = req.headers.get("origin") ?? "";
  return { "Access-Control-Allow-Origin": ORIGINES.includes(o) ? o : ORIGINES[0], "Access-Control-Allow-Headers": "content-type, authorization, apikey", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Vary": "Origin" };
};
const json = (req: Request, v: unknown, status = 200) => new Response(JSON.stringify(v), { status, headers: { ...entetes(req), "Content-Type": "application/json" } });

async function cles() {
  const lu = await db.from("push_config").select("cle_publique").eq("id", 1).maybeSingle();
  if (lu.data) return lu.data.cle_publique as string;
  const k = webpush.generateVAPIDKeys();
  await db.from("push_config").upsert({ id: 1, cle_publique: k.publicKey, cle_privee: k.privateKey }, { onConflict: "id", ignoreDuplicates: true });
  return (await db.from("push_config").select("cle_publique").eq("id", 1).single()).data!.cle_publique as string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: entetes(req) });
  try {
    if (req.method === "GET") return json(req, { cle: await cles() });
    if (req.method !== "POST") return json(req, { erreur: "méthode" }, 405);
    const corps = await req.json();
    if (corps.action === "desabonner") {
      if (typeof corps.endpoint !== "string") return json(req, { erreur: "endpoint" }, 400);
      await db.from("push_abonnements").delete().eq("endpoint", corps.endpoint);
      return json(req, { ok: true });
    }
    if (corps.action === "abonner") {
      const s = corps.subscription;
      const ep = s?.endpoint, p = s?.keys?.p256dh, a = s?.keys?.auth;
      if (typeof ep !== "string" || typeof p !== "string" || typeof a !== "string" || ep.length > 1000 || p.length > 200 || a.length > 100) return json(req, { erreur: "abonnement invalide" }, 400);
      let hote = "";
      try { const u = new URL(ep); if (u.protocol !== "https:") throw 0; hote = u.hostname; } catch { return json(req, { erreur: "adresse invalide" }, 400); }
      if (/google\.com$/.test(hote) && !new URL(ep).pathname.startsWith("/fcm/")) return json(req, { erreur: "service de notification non accepté" }, 400);
      if (!SERVICES.some((r) => r.test(hote))) return json(req, { erreur: "service de notification non accepté" }, 400);
      await cles();
      const r = await db.from("push_abonnements").upsert({ endpoint: ep, p256dh: p, auth: a }, { onConflict: "endpoint" });
      if (r.error) throw r.error;
      return json(req, { ok: true });
    }
    return json(req, { erreur: "action" }, 400);
  } catch (e) {
    console.error(e);
    return json(req, { erreur: "erreur serveur" }, 500);
  }
});
