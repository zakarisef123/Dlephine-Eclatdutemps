// Bons cadeaux Éclat du Temps : commande, consultation et suivi.
//
//   POST /api/vouchers {action:"request", ...}   -> 201 {code}   (cliente : commande d'un bon, statut "pending")
//   GET  /api/vouchers?code=EDT-XXXX-XXXX       -> {voucher}    (page du bon : infos publiques uniquement)
//
// Espace privé de Delphine (en-tête "x-admin-key" = variable d'environnement VOUCHER_ADMIN_KEY) :
//   GET  /api/vouchers?list=1                   -> {vouchers: [...]}   (avec coordonnées de l'acheteur)
//   POST /api/vouchers {action:"create", ...}    -> bon vendu sur place, émis immédiatement
//   POST /api/vouchers {action:"issue"|"redeem"|"cancel"|"reopen", code}
//   POST /api/vouchers {action:"email", code, pdf}   -> envoie le bon en PDF (pièce jointe) à l'acheteur
//
// Envoi des e-mails avec pièce jointe : service Resend (https://resend.com), variables d'environnement
//   RESEND_API_KEY  (obligatoire)   MAIL_FROM  (facultatif, ex. "Éclat du Temps <bons-cadeaux@eclatdutemps.com>")
// Sans RESEND_API_KEY, l'action "email" répond 503 "mail_not_configured" et l'espace privé envoie le lien du bon à la place.
//
// Les bons sont stockés dans le store Netlify Blobs "gift-vouchers" (une entrée par numéro de bon).
// Aucun paiement en ligne : le bon passe de "pending" à "issued" quand Delphine a reçu le règlement.
import { getStore } from "@netlify/blobs";
import { timingSafeEqual } from "node:crypto";

// Catalogue : doit correspondre aux tarifs du site (montants en CHF).
const CATALOG = {
  "kobido": { fr: "Soin Kobido", en: "Kobido Treatment", amount: 139 },
  "kobido-acculifting": { fr: "Kobido + Acculifting", en: "Kobido + Acculifting", amount: 150 },
  "cure-kobido": { fr: "Cure de 5 soins Kobido", en: "5-session Kobido course", amount: 669 },
  "cure-kobido-acculifting": { fr: "Cure de 5 soins Kobido + Acculifting", en: "5-session Kobido + Acculifting course", amount: 750 },
};
const VALIDITY_MONTHS = 12; // durée de validité d'un bon, à partir de sa date d'émission
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sans 0/O ni 1/I pour éviter les confusions

const SITE = "https://eclatdutemps.com/";
const PHONE = "+41 78 265 49 25";
const OWNER_EMAIL = "Eclatdutemps@hotmail.com";
const MAX_PDF_BYTES = 5 * 1024 * 1024;

const store = () => getStore({ name: "gift-vouchers", consistency: "strong" });
const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const chars = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
  return `EDT-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

const clean = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");
const cleanMessage = (v, max) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, max) : "");
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

function addMonths(iso, months) {
  const d = new Date(iso);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString();
}

function isAdmin(req) {
  const expected = process.env.VOUCHER_ADMIN_KEY || "";
  const given = req.headers.get("x-admin-key") || "";
  if (!expected || given.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

// Ce que voit le bénéficiaire sur la page du bon : ni le prix ni les coordonnées de l'acheteur.
function publicView(v) {
  const expired = v.status === "issued" && v.validUntil && new Date(v.validUntil) < new Date();
  return {
    code: v.code, service: v.service, serviceName: v.serviceName,
    beneficiary: v.beneficiary, sender: v.sender, message: v.message, lang: v.lang,
    status: expired ? "expired" : v.status, issuedAt: v.issuedAt || null, validUntil: v.validUntil || null,
  };
}

function fmtDate(iso, lang) {
  const d = new Date(iso);
  const months = lang === "en"
    ? ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
    : ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const day = d.getUTCDate();
  return `${day === 1 && lang !== "en" ? "1er" : day} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
const htmlEsc = (s) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// E-mail envoyé à l'acheteur avec le bon cadeau en PDF.
function voucherEmail(v) {
  const en = v.lang === "en";
  const link = `${SITE}bon-cadeau.html?code=${encodeURIComponent(v.code)}`;
  const lines = en ? [
    `Hello ${v.buyerName || ""},`, "",
    "Thank you, your payment has been received. Your gift voucher is attached to this email as a PDF, ready to give or to print.", "",
    `${v.serviceName}`, `For: ${v.beneficiary}`, `Voucher number: ${v.code}`, `Valid until: ${fmtDate(v.validUntil, "en")}`, "",
    `Download the voucher (PDF): ${link}&download=1`,
    `View or print it online: ${link}`, "",
    `To arrange the appointment, call Delphine on ${PHONE} (phone / WhatsApp), quoting the voucher number.`, "",
    "Kind regards,", "", "Delphine Flagner", `WhatsApp: ${PHONE}`,
  ] : [
    `Bonjour ${v.buyerName || ""},`, "",
    "Merci, votre règlement a bien été reçu. Vous trouverez votre bon cadeau en pièce jointe (PDF), prêt à offrir ou à imprimer.", "",
    `${v.serviceName}`, `Bénéficiaire : ${v.beneficiary}`, `Numéro du bon : ${v.code}`, `Valable jusqu'au : ${fmtDate(v.validUntil, "fr")}`, "",
    `Télécharger le bon (PDF) : ${link}&download=1`,
    `Voir ou imprimer le bon en ligne : ${link}`, "",
    `Pour convenir du rendez-vous, appelez Delphine au ${PHONE} (téléphone / WhatsApp) en indiquant le numéro du bon.`, "",
    "Au plaisir de vous accueillir,", "", "Delphine Flagner", `WhatsApp : ${PHONE}`,
  ];
  const html = `<div style="font-family:Georgia,serif;background:#fbf8f2;padding:32px 20px;color:#362a22;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e3d3b8;padding:36px 32px;">
    <p style="text-align:center;margin:0 0 6px;font-size:12px;letter-spacing:4px;text-transform:uppercase;color:#a58a63;font-family:Arial,sans-serif;">${en ? "Gift voucher" : "Bon cadeau"}</p>
    <p style="text-align:center;margin:0 0 24px;font-size:22px;">Éclat du Temps</p>
    ${lines.map((l) => (l ? `<p style="margin:0 0 10px;font-size:15px;line-height:1.6;font-family:Arial,sans-serif;">${htmlEsc(l)}</p>` : "")).join("")}
    <p style="text-align:center;margin:26px 0 12px;"><a href="${link}&download=1" style="display:inline-block;background:#6f4a3c;color:#ffffff;text-decoration:none;padding:14px 26px;font-family:Arial,sans-serif;font-size:15px;">${en ? "Download the gift voucher (PDF)" : "Télécharger le bon cadeau (PDF)"}</a></p>
    <p style="text-align:center;margin:0;font-size:15px;font-family:Arial,sans-serif;">${en ? "To arrange the appointment, call Delphine:" : "Pour convenir du rendez-vous, appelez Delphine :"} <a href="tel:+41782654925" style="color:#6f4a3c;font-weight:bold;">${PHONE}</a></p>
  </div></div>`;
  return {
    subject: en ? `Your Éclat du Temps gift voucher - ${v.serviceName}` : `Votre bon cadeau Éclat du Temps - ${v.serviceName}`,
    text: lines.join("\n"), html,
  };
}

async function sendVoucherEmail(v, pdfBase64) {
  const mail = voucherEmail(v);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || "Éclat du Temps <bons-cadeaux@eclatdutemps.com>",
      to: [v.buyerEmail], bcc: [OWNER_EMAIL], reply_to: OWNER_EMAIL,
      subject: mail.subject, text: mail.text, html: mail.html,
      attachments: [{ filename: `bon-cadeau-eclat-du-temps-${v.code}.pdf`, content: pdfBase64 }],
    }),
  });
  if (!res.ok) throw new Error(`resend_${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

async function readBody(req) {
  try { return await req.json(); } catch { return {}; }
}

function buildVoucher(body, { issued }) {
  const item = CATALOG[body.service];
  if (!item) return { error: "invalid_service" };
  const lang = body.lang === "en" ? "en" : "fr";
  const beneficiary = clean(body.beneficiary, 80);
  if (!beneficiary) return { error: "missing_beneficiary" };
  const now = new Date().toISOString();
  return {
    voucher: {
      service: body.service, serviceName: item[lang], amount: item.amount, currency: "CHF", lang,
      beneficiary, sender: clean(body.sender, 80), message: cleanMessage(body.message, 400),
      buyerName: clean(body.buyerName, 80), buyerEmail: clean(body.buyerEmail, 120).toLowerCase(),
      buyerPhone: clean(body.buyerPhone, 40),
      // Clic Google Ads d'origine (gclid / gbraid / wbraid) : permet d'importer la vente dans Ads.
      adClick: clean(body.adClick, 300) || null,
      status: issued ? "issued" : "pending", createdAt: now,
      issuedAt: issued ? now : null, validUntil: issued ? addMonths(now, VALIDITY_MONTHS) : null,
      redeemedAt: null, history: [{ at: now, event: issued ? "created_issued" : "requested" }],
    },
  };
}

async function saveNew(vouchers, voucher) {
  for (let i = 0; i < 5; i++) {
    const code = randomCode();
    const { modified } = await vouchers.setJSON(code, { ...voucher, code }, { onlyIfNew: true });
    if (modified) return code;
  }
  throw new Error("code_collision");
}

export default async (req) => {
  const vouchers = store();
  const url = new URL(req.url);

  if (req.method === "GET") {
    if (url.searchParams.get("list")) {
      if (!process.env.VOUCHER_ADMIN_KEY) return json({ error: "admin_not_configured" }, 503);
      if (!isAdmin(req)) return json({ error: "forbidden" }, 403);
      const { blobs } = await vouchers.list();
      const all = await Promise.all(blobs.map((b) => vouchers.get(b.key, { type: "json" })));
      const list = all.filter(Boolean).map((v) => ({ ...v, status: publicView(v).status }));
      list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      return json({ vouchers: list, validityMonths: VALIDITY_MONTHS });
    }
    const code = clean(url.searchParams.get("code"), 20).toUpperCase();
    if (!/^EDT-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) return json({ error: "invalid_code" }, 400);
    const v = await vouchers.get(code, { type: "json" });
    if (!v) return json({ error: "not_found" }, 404);
    return json({ voucher: publicView(v) });
  }

  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const body = await readBody(req);

  // ---- Commande par une cliente (sans paiement en ligne)
  if (body.action === "request") {
    if (body.website) return json({ error: "invalid" }, 400); // champ piège anti-robots
    if (!isEmail(clean(body.buyerEmail, 120))) return json({ error: "invalid_email" }, 400);
    if (!clean(body.buyerName, 80)) return json({ error: "missing_buyer" }, 400);
    const built = buildVoucher(body, { issued: false });
    if (built.error) return json({ error: built.error }, 400);
    const code = await saveNew(vouchers, built.voucher);
    return json({ code, amount: built.voucher.amount, serviceName: built.voucher.serviceName }, 201);
  }

  // ---- Actions réservées à Delphine
  if (!process.env.VOUCHER_ADMIN_KEY) return json({ error: "admin_not_configured" }, 503);
  if (!isAdmin(req)) return json({ error: "forbidden" }, 403);

  if (body.action === "create") {
    const built = buildVoucher(body, { issued: true });
    if (built.error) return json({ error: built.error }, 400);
    const code = await saveNew(vouchers, built.voucher);
    return json({ voucher: await vouchers.get(code, { type: "json" }) }, 201);
  }

  const code = clean(body.code, 20).toUpperCase();
  const v = await vouchers.get(code, { type: "json" });
  if (!v) return json({ error: "not_found" }, 404);

  if (body.action === "email") {
    if (!process.env.RESEND_API_KEY) return json({ error: "mail_not_configured" }, 503);
    if (v.status !== "issued") return json({ error: "invalid_status", status: v.status }, 409);
    if (!isEmail(v.buyerEmail || "")) return json({ error: "no_email" }, 400);
    const pdf = typeof body.pdf === "string" ? body.pdf : "";
    const bytes = Buffer.from(pdf, "base64");
    if (!bytes.length || bytes.length > MAX_PDF_BYTES || bytes.subarray(0, 4).toString() !== "%PDF") return json({ error: "invalid_pdf" }, 400);
    try {
      await sendVoucherEmail(v, pdf);
    } catch (e) {
      console.error(e);
      return json({ error: "mail_failed" }, 502);
    }
    const sentAt = new Date().toISOString();
    await vouchers.setJSON(code, { ...v, history: [...(v.history || []), { at: sentAt, event: "emailed_pdf" }] });
    return json({ sent: true, to: v.buyerEmail });
  }

  const now = new Date().toISOString();
  const transitions = {
    issue: { from: ["pending"], apply: () => ({ status: "issued", issuedAt: now, validUntil: addMonths(now, VALIDITY_MONTHS) }) },
    redeem: { from: ["issued"], apply: () => ({ status: "redeemed", redeemedAt: now }) },
    cancel: { from: ["pending", "issued"], apply: () => ({ status: "cancelled" }) },
    reopen: { from: ["redeemed", "cancelled"], apply: () => (v.issuedAt ? { status: "issued", redeemedAt: null } : { status: "pending" }) },
  };
  const t = transitions[body.action];
  if (!t) return json({ error: "invalid_action" }, 400);
  if (!t.from.includes(v.status)) return json({ error: "invalid_status", status: v.status }, 409);
  const updated = { ...v, ...t.apply(), history: [...(v.history || []), { at: now, event: body.action }] };
  await vouchers.setJSON(code, updated);
  return json({ voucher: updated });
};

export const config = { path: "/api/vouchers", method: ["GET", "POST"] };
