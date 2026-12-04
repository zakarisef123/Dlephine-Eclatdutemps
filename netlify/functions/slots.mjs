// Créneaux réservés depuis le site, partagés entre tous les visiteurs.
//
//   GET    /api/slots                       -> {"booked": {"AAAA-MM-JJ": ["HH:MM", ...]}}
//   POST   /api/slots  {date, time}         -> 201 {"token": "..."}  |  409 si déjà pris
//   DELETE /api/slots  {date, time, token}  -> libère le créneau si l'envoi de l'email a échoué
//   POST   /api/slots  {action:"confirm", date, time, token, name, email, service, lang}
//          -> envoie à la cliente l'e-mail de confirmation du rendez-vous (une seule fois par créneau)
//
// E-mail de confirmation : service Resend, variable d'environnement RESEND_API_KEY (la même que pour
// les bons cadeaux) et BOOKING_MAIL_FROM facultative (défaut : "Éclat du Temps <rendez-vous@eclatdutemps.com>").
// Le POST de réservation répond {token, mail: true|false} : sans RESEND_API_KEY (mail: false), le site
// demande à FormSubmit d'envoyer sa réponse automatique à la place.
//
// Chaque créneau est une entrée distincte du store Netlify Blobs "booked-slots"
// (clé "AAAA-MM-JJ/HH-MM"), écrite avec onlyIfNew : si deux clients valident le même
// horaire en même temps, un seul obtient le créneau.
// Aucune donnée personnelle n'est stockée ici : nom, email et téléphone partent
// uniquement dans l'email envoyé à l'institut.
//
// Pour libérer un créneau (annulation) : Netlify > Data & Storage > Blobs >
// booked-slots, supprimer la clé correspondante.
import { getStore } from "@netlify/blobs";

const TZ = "Europe/Zurich";
// Doit correspondre à BUSINESS_HOURS dans script.js (0 = dimanche, 6 = samedi).
const BUSINESS_HOURS = { 0: [9, 18], 6: [9, 18] };
// Jours de fermeture exceptionnelle : à garder identique à CLOSED_DAYS dans script.js.
const CLOSED_DAYS = ["2026-11-28", "2026-11-29", "2026-12-12", "2026-12-13"];
// Ouvertures exceptionnelles en semaine : à garder identique à EXTRA_DAYS dans script.js.
const EXTRA_DAYS = {
  "2026-12-07": [10, 14], "2026-12-08": [10, 14], "2026-12-09": [10, 14],
  "2026-12-10": [10, 14], "2026-12-11": [10, 14],
  "2026-12-14": [9, 19], "2026-12-15": [9, 19], "2026-12-16": [9, 19],
  "2026-12-17": [9, 19], "2026-12-18": [9, 19],
};
const MAX_DAYS_AHEAD = 70;
const CONFIRM_WINDOW_MS = 30 * 60 * 1000;
const SESSION_MINUTES = 60;
const OWNER_EMAIL = "Eclatdutemps@hotmail.com";
const PHONE = "+41 78 265 49 25";
const WHATSAPP_LINK = "https://wa.me/41782654925";
const SITE = "https://eclatdutemps.com/";
// Doit correspondre à SERVICES dans script.js.
const SERVICES = {
  "kobido": { pack: false,
    fr: { name: "Soin Kobido", price: "139 CHF" }, en: { name: "Kobido Treatment", price: "CHF 139" } },
  "kobido-acculifting": { pack: false,
    fr: { name: "Soin Kobido + Acculifting", price: "150 CHF" }, en: { name: "Kobido + Acculifting Treatment", price: "CHF 150" } },
  "forfait-kobido": { pack: true,
    fr: { name: "Cure de 5 soins Kobido", price: "669 CHF au lieu de 695 CHF" }, en: { name: "5-session Kobido course", price: "CHF 669 instead of CHF 695" } },
  "forfait-kobido-acculifting": { pack: true,
    fr: { name: "Cure de 5 soins Kobido + Acculifting", price: "750 CHF" }, en: { name: "5-session Kobido + Acculifting course", price: "CHF 750" } },
};
const RELEASE_WINDOW_MS = 15 * 60 * 1000;

const store = () => getStore({ name: "booked-slots", consistency: "strong" });

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

// Date du jour et heure courante à Genève.
function nowInGeneva() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date()).map((p) => [p.type, p.value])
  );
  return { today: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

function validSlot(date, time) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  if (typeof time !== "string" || !/^\d{2}:00$/.test(time)) return false;
  const day = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) return false;
  const hours = EXTRA_DAYS[date] || BUSINESS_HOURS[day.getUTCDay()];
  const h = Number(time.slice(0, 2));
  if (!hours || h < hours[0] || h >= hours[1]) return false;
  if (CLOSED_DAYS.includes(date)) return false;
  const { today, hour } = nowInGeneva();
  if (date < today || (date === today && h <= hour)) return false;
  const daysAhead = (day - new Date(`${today}T00:00:00Z`)) / 86400000;
  return daysAhead <= MAX_DAYS_AHEAD;
}

const keyFor = (date, time) => `${date}/${time.replace(":", "-")}`;

const clean = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254;
const htmlEsc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function longDate(date, lang) {
  const d = new Date(`${date}T12:00:00Z`);
  const days = lang === "en"
    ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    : ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const months = lang === "en"
    ? ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
    : ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const n = d.getUTCDate();
  return `${days[d.getUTCDay()]} ${n === 1 && lang !== "en" ? "1er" : n} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

// Heure de Genève -> instant UTC (gère l'heure d'été).
function genevaToUtc(date, time) {
  const guess = new Date(`${date}T${time}:00Z`);
  const off = new Intl.DateTimeFormat("en-US", { timeZone: TZ, timeZoneName: "longOffset" })
    .formatToParts(guess).find((p) => p.type === "timeZoneName").value; // "GMT+01:00"
  const m = off.match(/GMT([+-])(\d{2}):(\d{2})/);
  const minutes = m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
  return new Date(guess.getTime() - minutes * 60000);
}

const icsStamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s) => String(s).replace(/[\\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");

function bookingIcs({ date, time, name, svc, lang, token }) {
  const start = genevaToUtc(date, time);
  const end = new Date(start.getTime() + SESSION_MINUTES * 60000);
  const t = svc[lang];
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Eclat du Temps//Rendez-vous//FR", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${token}@eclatdutemps.com`,
    `DTSTAMP:${icsStamp(new Date())}`,
    `DTSTART:${icsStamp(start)}`,
    `DTEND:${icsStamp(end)}`,
    `SUMMARY:${icsText(`${t.name} - Éclat du Temps`)}`,
    `DESCRIPTION:${icsText(`${lang === "en" ? "Appointment with Delphine Flagner" : "Rendez-vous avec Delphine Flagner"} (${name}). WhatsApp : ${PHONE}`)}`,
    "BEGIN:VALARM", "TRIGGER:-PT24H", "ACTION:DISPLAY", `DESCRIPTION:${icsText(t.name)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}

function bookingEmail({ date, time, name, svc, lang }) {
  const en = lang === "en";
  const t = svc[lang];
  const rows = en
    ? [["Treatment", `${t.name} (${t.price})`], ["Date", longDate(date, lang)], ["Time", time]]
    : [["Soin", `${t.name} (${t.price})`], ["Date", longDate(date, lang)], ["Heure", time]];
  const intro = en
    ? [`Hello ${name},`, "Thank you for your booking at Éclat du Temps. Your appointment is confirmed:"]
    : [`Bonjour ${name},`, "Merci pour votre réservation chez Éclat du Temps. Votre rendez-vous est confirmé :"];
  const notes = [
    svc.pack ? (en ? "This date is your 1st session; we will schedule the other 4 together."
                   : "Cette date correspond à votre 1re séance ; nous fixerons ensemble les 4 suivantes.") : "",
    en ? "Payment: cash or TWINT only." : "Paiement : uniquement en espèces (cash) ou par TWINT.",
    en ? "Please arrive 5 minutes before your appointment time." : "Merci d'arriver 5 minutes avant l'heure de votre rendez-vous.",
    en ? "If you need to reschedule, please let me know as soon as possible on WhatsApp."
       : "En cas d'empêchement, merci de me prévenir au plus vite sur WhatsApp.",
    en ? "The appointment is attached to this e-mail: open it to add it to your calendar."
       : "Le rendez-vous est joint à cet e-mail : ouvrez-le pour l'ajouter à votre agenda.",
  ].filter(Boolean);
  const sign = [en ? "Looking forward to welcoming you," : "Au plaisir de vous accueillir,", "Delphine Flagner"];

  const text = [
    ...intro.flatMap((l) => [l, ""]),
    ...rows.map(([k, v]) => `${k}${en ? ":" : " :"} ${v}`), "",
    ...notes.flatMap((l) => [l, ""]),
    ...sign, `WhatsApp${en ? ":" : " :"} ${PHONE} - ${WHATSAPP_LINK}`, SITE,
  ].join("\n");

  const p = (l, extra = "") => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;font-family:Arial,sans-serif;${extra}">${l}</p>`;
  const html = `<div style="font-family:Georgia,serif;background:#fbf8f2;padding:32px 20px;color:#362a22;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e3d3b8;padding:36px 32px;">
    <p style="text-align:center;margin:0 0 6px;font-size:12px;letter-spacing:4px;text-transform:uppercase;color:#a58a63;font-family:Arial,sans-serif;">${en ? "Appointment confirmed" : "Rendez-vous confirmé"}</p>
    <p style="text-align:center;margin:0 0 28px;font-size:22px;">Éclat du Temps</p>
    ${intro.map((l) => p(htmlEsc(l))).join("")}
    <table role="presentation" style="width:100%;border-collapse:collapse;margin:8px 0 22px;background:#fbf8f2;border:1px solid #e3d3b8;">
      ${rows.map(([k, v]) => `<tr><td style="padding:10px 14px;font-family:Arial,sans-serif;font-size:13px;color:#a58a63;text-transform:uppercase;letter-spacing:1px;width:90px;">${htmlEsc(k)}</td><td style="padding:10px 14px;font-family:Arial,sans-serif;font-size:15px;">${htmlEsc(v)}</td></tr>`).join("")}
    </table>
    ${notes.map((l) => p(htmlEsc(l))).join("")}
    ${p(htmlEsc(sign[0]), "margin-top:22px;")}
    ${p(`<strong>${htmlEsc(sign[1])}</strong><br>WhatsApp : <a href="${WHATSAPP_LINK}" style="color:#a58a63;">${PHONE}</a><br><a href="${SITE}" style="color:#a58a63;">eclatdutemps.com</a>`)}
  </div></div>`;

  return {
    subject: en ? `Your appointment is confirmed - ${longDate(date, lang)} at ${time}`
                : `Votre rendez-vous est confirmé - ${longDate(date, lang)} à ${time}`,
    text, html,
  };
}

async function sendBookingEmail(b) {
  const mail = bookingEmail(b);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.BOOKING_MAIL_FROM || "Éclat du Temps <rendez-vous@eclatdutemps.com>",
      to: [b.email], reply_to: OWNER_EMAIL,
      subject: mail.subject, text: mail.text, html: mail.html,
      attachments: [{
        filename: "rendez-vous-eclat-du-temps.ics",
        content: Buffer.from(bookingIcs(b)).toString("base64"),
        content_type: "text/calendar; charset=utf-8",
      }],
    }),
  });
  if (!res.ok) throw new Error(`resend_${res.status}: ${(await res.text()).slice(0, 200)}`);
}

async function readBody(req) {
  try { return await req.json(); } catch { return {}; }
}

export default async (req) => {
  const slots = store();

  if (req.method === "GET") {
    const { today } = nowInGeneva();
    const { blobs } = await slots.list();
    const booked = {};
    for (const { key } of blobs) {
      const [date, hhmm] = key.split("/");
      if (!hhmm || date < today) continue;
      (booked[date] ||= []).push(hhmm.replace("-", ":"));
    }
    for (const d in booked) booked[d].sort();
    return json({ booked });
  }

  const body = await readBody(req);
  const { date, time, token } = body;
  if (!validSlot(date, time)) return json({ error: "invalid_slot" }, 400);
  const key = keyFor(date, time);

  if (req.method === "POST" && body.action === "confirm") {
    if (!process.env.RESEND_API_KEY) return json({ error: "mail_not_configured" }, 503);
    const entry = await slots.get(key, { type: "json" });
    // Seul le client qui vient de réserver ce créneau (jeton) peut déclencher l'envoi, une seule fois.
    if (!entry || typeof token !== "string" || entry.token !== token ||
        Date.now() - entry.at > CONFIRM_WINDOW_MS) return json({ error: "forbidden" }, 403);
    if (entry.confirmedAt) return json({ sent: true, already: true });
    const svc = SERVICES[body.service];
    const email = clean(body.email, 254);
    const name = clean(body.name, 80);
    if (!svc || !isEmail(email) || !name) return json({ error: "invalid_request" }, 400);
    const lang = body.lang === "en" ? "en" : "fr";
    await slots.setJSON(key, { ...entry, confirmedAt: Date.now() });
    try {
      await sendBookingEmail({ date, time, name, email, svc, lang, token });
    } catch (err) {
      console.error("booking confirmation e-mail failed", err);
      await slots.setJSON(key, entry);
      return json({ error: "mail_failed" }, 502);
    }
    return json({ sent: true });
  }

  if (req.method === "POST") {
    const newToken = crypto.randomUUID();
    const { modified } = await slots.setJSON(
      key, { token: newToken, at: Date.now() }, { onlyIfNew: true }
    );
    if (!modified) return json({ error: "already_booked" }, 409);
    return json({ token: newToken, mail: Boolean(process.env.RESEND_API_KEY) }, 201);
  }

  if (req.method === "DELETE") {
    const entry = await slots.get(key, { type: "json" });
    if (entry && typeof token === "string" && entry.token === token &&
        Date.now() - entry.at < RELEASE_WINDOW_MS) {
      await slots.delete(key);
      return json({ released: true });
    }
    return json({ error: "forbidden" }, 403);
  }

  return json({ error: "method_not_allowed" }, 405);
};

export const config = { path: "/api/slots", method: ["GET", "POST", "DELETE"] };
