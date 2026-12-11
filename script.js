var LANG = (document.documentElement.lang || 'fr').slice(0, 2) === 'en' ? 'en' : 'fr';
var I18N = {
  fr: {
    weekdays: ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'],
    months: ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Août','Sep','Oct','Nov','Déc'],
    chooseDateFirst: "Choisissez d'abord une date ci-dessus.",
    noSlotThisDay: 'Aucun créneau disponible ce jour-là.',
    bookedSuffix: ' · pris',
    chooseService: '1. Choisissez votre soin',
    chooseDate: '2. Choisissez une date',
    chooseTime: '3. Choisissez un horaire',
    packNote: 'Cure : choisissez la date de votre 1re séance. Les 4 suivantes se fixent ensuite avec Delphine.',
    recapAt: ' à ',
    recapDefault: 'Sélectionnez une date et un horaire pour réserver votre soin.',
    validationError: "Merci de choisir une date et un horaire avant d'envoyer.",
    sending: 'Envoi en cours…',
    submitDefault: 'Confirmer ma réservation',
    successMsg: "Votre rendez-vous est enregistré. Un e-mail de confirmation vient de vous être envoyé.",
    errorMsg: "Votre demande n'a pas pu être envoyée. Pour réserver ce créneau, appelez ou écrivez à Delphine :",
    takenMsg: "Désolé, ce créneau vient d'être réservé par une autre personne. Merci d'en choisir un autre.",
    thanksRecap: 'Votre rendez-vous est confirmé : '
  },
  en: {
    weekdays: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
    months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
    chooseDateFirst: 'Please choose a date above first.',
    noSlotThisDay: 'No time slots available on this day.',
    bookedSuffix: ' · booked',
    chooseService: '1. Choose your treatment',
    chooseDate: '2. Choose a date',
    chooseTime: '3. Choose a time',
    packNote: 'Course: choose the date of your 1st session. The other 4 are then scheduled with Delphine.',
    recapAt: ' at ',
    recapDefault: 'Select a date and time to book your treatment.',
    validationError: 'Please choose a date and time before sending.',
    sending: 'Sending…',
    submitDefault: 'Confirm my booking',
    successMsg: "Your appointment is booked. A confirmation email has just been sent to you.",
    errorMsg: "Your request could not be sent. To book this slot, please call or message Delphine:",
    takenMsg: 'Sorry, this time slot has just been booked by someone else. Please choose another one.',
    thanksRecap: 'Your appointment is confirmed: '
  }
}[LANG];

document.getElementById('year').textContent = new Date().getFullYear();

// Apparition douce des sections (page Kobido) : uniquement si le navigateur le permet,
// sinon tout reste visible.
(function(){
  var items = document.querySelectorAll('.kb-reveal');
  if (!items.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('js-reveal');
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach(function(el){ io.observe(el); });
})();

var toggle = document.getElementById('navToggle');
var links = document.getElementById('navLinks');
toggle.addEventListener('click', function(){
  var open = links.style.display === 'flex';
  links.style.display = open ? 'none' : 'flex';
  links.style.cssText += open ? '' : 'position:absolute;top:100%;left:0;right:0;flex-direction:column;background:#f8f4ec;padding:20px 24px;border-bottom:1px solid rgba(60,38,32,.15);gap:16px;';
});
links.querySelectorAll('a').forEach(function(a){
  a.addEventListener('click', function(){
    if (window.innerWidth <= 900) links.style.display = 'none';
  });
});

/* ---------- Suivi des conversions Google Ads (AW-18520211677) ----------
   La balise Google est chargée dans le <head> de chaque page. Les envois ci-dessous
   respectent le Consent Mode v2 : sans accord « Marketing », Google ne reçoit qu'un
   signal anonyme sans cookie. */
var ADS_ID = 'AW-18520211677';
var ADS_CONVERSIONS = {
  booking:      { label: 'R-lLCOi8k8AdEN2BkP9E', value: 139 }, // RDV - Réservation en ligne (principale)
  calendarOpen: { label: 'BZTaCOu8k8AdEN2BkP9E' },             // RDV - Ouverture du calendrier (secondaire)
  phoneClick:   { label: 'GZpmCO68k8AdEN2BkP9E', value: 139 }, // Appel - Clic sur le numéro (principale)
  emailClick:   { label: 'Xh8FCOm9k8AdEN2BkP9E' },             // Contact - Clic e-mail (secondaire)
  mapsClick:    { label: 'FcKLCOy9k8AdEN2BkP9E' },             // Itinéraire - Clic Google Maps (secondaire)
  whatsappClick:{ label: 'EfZfCMbQg8odEN2BkP9E' },             // Contact - Clic WhatsApp (site) (secondaire)
  // Bon cadeau - Commande en ligne (principale). Valeur = prix du bon, envoyée par gift.js.
  // /!\ Coller ici le libellé (label) de l'action de conversion créée dans Google Ads :
  // tant qu'il est vide, aucune commande de bon cadeau n'est comptée dans Ads.
  giftVoucher:  { label: '' }
};

function trackConversion(name, extra){
  var c = ADS_CONVERSIONS[name];
  if (!c || !c.label || typeof window.gtag !== 'function') return;
  var params = { send_to: ADS_ID + '/' + c.label };
  if (c.value){ params.value = c.value; params.currency = 'CHF'; }
  if (extra){ for (var k in extra){ if (Object.prototype.hasOwnProperty.call(extra, k)) params[k] = extra[k]; } }
  gtag('event', 'conversion', params);
}

function hasMarketingConsent(){
  try{
    var s = JSON.parse(localStorage.getItem('edt_consent_v1') || 'null');
    return !!(s && s.marketing);
  }catch(e){ return false; }
}

// Conversions améliorées : email / téléphone du formulaire, hachés par Google,
// transmis uniquement si le visiteur a accepté les cookies marketing.
function setEnhancedConversionData(email, phone){
  if (!hasMarketingConsent() || typeof window.gtag !== 'function') return;
  var data = {};
  if (email) data.email = String(email).trim().toLowerCase();
  var p = String(phone || '').replace(/[^\d+]/g, '');
  if (p.indexOf('00') === 0) p = '+' + p.slice(2);
  else if (/^0\d{9}$/.test(p)) p = '+41' + p.slice(1); // numéro suisse saisi au format national
  if (/^\+\d{8,15}$/.test(p)) data.phone_number = p;
  if (data.email || data.phone_number) gtag('set', 'user_data', data);
}

// Clic sur une annonce Google Ads : on garde gclid / gbraid / wbraid 90 jours, pour pouvoir
// rattacher une commande (bon cadeau) passée plus tard sur une autre page à ce clic.
var AD_CLICK_KEY = 'edt_ad_click';
(function(){
  var q = (window.location.search || '').slice(1).split('&').filter(function(p){ return /^(gclid|gbraid|wbraid)=/.test(p); });
  if (!q.length) return;
  try{ localStorage.setItem(AD_CLICK_KEY, JSON.stringify({ params: q.join('&'), ts: Date.now() })); }catch(e){}
})();
function getAdClick(){
  try{
    var c = JSON.parse(localStorage.getItem(AD_CLICK_KEY) || 'null');
    if (c && Date.now() - c.ts < 90 * 864e5) return c.params + '&at=' + new Date(c.ts).toISOString();
  }catch(e){}
  return '';
}

// Page Merci (merci.html / thank-you.html) : compte la réservation une seule fois.
var PENDING_BOOKING_KEY = 'edt_pending_booking';
(function(){
  var thanks = document.querySelector('[data-thanks-page]');
  if (!thanks) return;
  var pending = null;
  try{
    pending = JSON.parse(sessionStorage.getItem(PENDING_BOOKING_KEY) || 'null');
    sessionStorage.removeItem(PENDING_BOOKING_KEY); // un rafraîchissement ne recompte pas
  }catch(e){}
  if (!pending) return;
  if (pending.recap) thanks.textContent = I18N.thanksRecap + pending.recap + '.';
  setEnhancedConversionData(pending.email, pending.phone);
  var extra = { transaction_id: pending.id };
  if (pending.value) extra.value = pending.value;
  trackConversion('booking', extra);
})();

// Clics sur téléphone, e-mail, Google Maps et WhatsApp : un seul écouteur pour tous les liens du site.
document.addEventListener('click', function(e){
  var a = e.target.closest ? e.target.closest('a[href]') : null;
  if (!a) return;
  var href = a.getAttribute('href') || '';
  if (href.indexOf('tel:') === 0) trackConversion('phoneClick');
  else if (href.indexOf('mailto:') === 0 || href.indexOf('/cdn-cgi/l/email-protection') !== -1) trackConversion('emailClick');
  else if (/google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps/.test(href)) trackConversion('mapsClick');
  else if (/(^|\/\/)(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//.test(href)) trackConversion('whatsappClick');
}, true);

/* ---------- Gestion du consentement RGPD (bandeau + Google Consent Mode v2) ---------- */
(function(){
  var CONSENT_KEY = 'edt_consent_v1';
  var DEFAULTS = { necessary: true, functional: false, analytics: false, marketing: false };

  var banner = document.getElementById('consentBanner');
  var modal = document.getElementById('consentModal');
  var toggleFunctional = document.getElementById('consentFunctional');
  var toggleAnalytics = document.getElementById('consentAnalytics');
  var toggleMarketing = document.getElementById('consentMarketing');

  function loadStored(){
    try{
      var raw = localStorage.getItem(CONSENT_KEY);
      return raw ? JSON.parse(raw) : null;
    }catch(e){ return null; }
  }

  function loadGoogleFonts(){
    if (document.getElementById('gfontsStylesheet')) return;
    var pre1 = document.createElement('link');
    pre1.rel = 'preconnect'; pre1.href = 'https://fonts.googleapis.com';
    var pre2 = document.createElement('link');
    pre2.rel = 'preconnect'; pre2.href = 'https://fonts.gstatic.com'; pre2.crossOrigin = 'anonymous';
    var sheet = document.createElement('link');
    sheet.id = 'gfontsStylesheet'; sheet.rel = 'stylesheet';
    sheet.href = 'https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,400;0,500;0,600;1,400&family=Work+Sans:wght@300;400;500;600&display=swap';
    document.head.appendChild(pre1);
    document.head.appendChild(pre2);
    document.head.appendChild(sheet);
  }

  function applyConsent(state){
    if (state.functional) loadGoogleFonts();
    if (window.gtag){
      gtag('consent', 'update', {
        analytics_storage: state.analytics ? 'granted' : 'denied',
        ad_storage: state.marketing ? 'granted' : 'denied',
        ad_user_data: state.marketing ? 'granted' : 'denied',
        ad_personalization: state.marketing ? 'granted' : 'denied',
        personalization_storage: state.marketing ? 'granted' : 'denied'
      });
    }
  }

  var callFab = document.getElementById('callFab');
  function hideBanner(){ banner.hidden = true; if (callFab) callFab.style.display = 'flex'; }
  function showBanner(){ banner.hidden = false; if (callFab) callFab.style.display = 'none'; }
  function openModal(prefill){
    toggleFunctional.checked = !!prefill.functional;
    toggleAnalytics.checked = !!prefill.analytics;
    toggleMarketing.checked = !!prefill.marketing;
    modal.hidden = false;
  }
  function closeModal(){ modal.hidden = true; }

  function saveConsent(state){
    try{ localStorage.setItem(CONSENT_KEY, JSON.stringify(Object.assign({}, state, { ts: Date.now() }))); }catch(e){}
    applyConsent(state);
    hideBanner();
    closeModal();
  }

  var stored = loadStored();
  if (stored){
    applyConsent(stored);
  } else {
    showBanner();
  }

  document.getElementById('consentAccept').addEventListener('click', function(){
    saveConsent({ necessary: true, functional: true, analytics: true, marketing: true });
  });
  document.getElementById('consentRefuse').addEventListener('click', function(){
    saveConsent({ necessary: true, functional: false, analytics: false, marketing: false });
  });
  document.getElementById('consentAcceptAll').addEventListener('click', function(){
    saveConsent({ necessary: true, functional: true, analytics: true, marketing: true });
  });
  document.getElementById('consentSave').addEventListener('click', function(){
    saveConsent({
      necessary: true,
      functional: toggleFunctional.checked,
      analytics: toggleAnalytics.checked,
      marketing: toggleMarketing.checked
    });
  });

  [document.getElementById('consentCustomize'), document.getElementById('consentDetailsLink'),
   document.getElementById('footerConsentLink'), document.getElementById('bkConsentLink'), document.getElementById('gfConsentLink')].forEach(function(el){
    if (!el) return;
    el.addEventListener('click', function(e){
      e.preventDefault();
      openModal(loadStored() || DEFAULTS);
    });
  });

  modal.addEventListener('click', function(e){
    if (e.target === modal){
      closeModal();
      if (!loadStored()) showBanner();
    }
  });
})();

/* ---------- Calendrier de réservation + formulaire (pop-up, sur toutes les pages) ---------- */
(function(){
  // ---- Configuration ----------------------------------------------------
  // Adresse email de l'institut : reçoit chaque demande de rendez-vous via FormSubmit.
  // /!\ Première utilisation : FormSubmit envoie un email de confirmation à cette adresse
  // avec un lien "Activate Form" - il faut cliquer dessus une fois pour que les envois
  // suivants arrivent automatiquement (voir spam si besoin).
  var FORM_ENDPOINT = 'https://formsubmit.co/ajax/Eclatdutemps@hotmail.com';

  // Horaires d'ouverture : 0=dimanche … 6=samedi. null = fermé.
  var BUSINESS_HOURS = {
    0: [9, 18],
    1: null,
    2: null,
    3: null,
    4: null,
    5: null,
    6: [9, 18]
  };
  var DAYS_AHEAD = 21; // nombre de jours ouverts affichés dans le calendrier

  // Créneaux déjà pris en dehors du site (téléphone, en institut...).
  // À compléter à la main par Delphine après chaque confirmation reçue par email :
  // "AAAA-MM-JJ": ["HH:MM", "HH:MM"]
  var MANUAL_BOOKED = {
    // "2026-01-15": ["10:00", "14:00"]
    "2026-11-22": ["10:00"]
  };

  // Jours de fermeture exceptionnelle (absence, congés) : aucun créneau proposé.
  // À garder identique à CLOSED_DAYS dans netlify/functions/slots.mjs.
  var CLOSED_DAYS = ["2026-11-28", "2026-11-29", "2026-12-12", "2026-12-13", "2026-12-18"];

  // Ouvertures exceptionnelles en semaine : "AAAA-MM-JJ": [heure du 1er créneau, heure de fin].
  // [10, 14] = créneaux 10h, 11h, 12h, 13h. [9, 19] = créneaux de 9h à 18h (fin 19h).
  // À garder identique à EXTRA_DAYS dans netlify/functions/slots.mjs.
  var EXTRA_DAYS = {
    "2026-12-07": [10, 14], "2026-12-08": [10, 14], "2026-12-09": [10, 14],
    "2026-12-10": [10, 14], "2026-12-11": [10, 14],
    "2026-12-14": [9, 19], "2026-12-15": [9, 19], "2026-12-16": [9, 19],
    "2026-12-17": [9, 19]
  };
  function hoursFor(dateObj){
    return EXTRA_DAYS[dateKey(dateObj)] || BUSINESS_HOURS[dateObj.getDay()];
  }

  // Plages occupées de l'agenda Outlook de Delphine, copiées automatiquement toutes les
  // 30 minutes dans busy.json par .github/workflows/sync-calendar.yml.
  var BUSY_URL = 'busy.json';
  var SESSION_MINUTES = 60; // durée d'une séance : un créneau est pris s'il chevauche un rendez-vous
  var outlookBusy = {};

  // Créneaux réservés via le site par n'importe quel visiteur (fonction Netlify
  // netlify/functions/slots.mjs) : dès qu'un client envoie sa demande, l'horaire
  // disparaît du calendrier pour tout le monde.
  var SLOTS_API = '/api/slots';
  var serverBooked = {};

  // Prestations proposées à la réservation. Pour changer un prix : modifier ici
  // (et sur les pages Tarifs / Soin / Réserver). « value » = valeur de la conversion Google Ads.
  var SERVICES = [
    { id: 'kobido', value: 139,
      fr: { name: 'Soin Kobido', price: '139 CHF', meta: 'Environ 1 heure · massage facial japonais' },
      en: { name: 'Kobido Treatment', price: 'CHF 139', meta: 'About 1 hour · Japanese facial massage' } },
    { id: 'kobido-acculifting', value: 150,
      fr: { name: 'Soin Kobido + Acculifting', price: '150 CHF', meta: 'Environ 1 heure · Kobido + acupuncture esthétique' },
      en: { name: 'Kobido + Acculifting Treatment', price: 'CHF 150', meta: 'About 1 hour · Kobido + cosmetic acupuncture' } },
    { id: 'forfait-kobido', value: 669, pack: true,
      fr: { name: 'Cure de 5 soins Kobido', price: '669 CHF au lieu de 695 CHF', meta: '5 × Soin Kobido' },
      en: { name: '5-session Kobido course', price: 'CHF 669 instead of CHF 695', meta: '5 × Kobido Treatment' } },
    { id: 'forfait-kobido-acculifting', value: 750, pack: true,
      fr: { name: 'Cure de 5 soins Kobido + Acculifting', price: '750 CHF', meta: '5 × Soin Kobido + Acculifting' },
      en: { name: '5-session Kobido + Acculifting course', price: 'CHF 750', meta: '5 × Kobido + Acculifting Treatment' } }
  ];
  function serviceById(id){
    for (var i = 0; i < SERVICES.length; i++) if (SERVICES[i].id === id) return SERVICES[i];
    return null;
  }
  function serviceText(svc){ return svc[LANG]; }
  var selectedService = null;

  // Contact WhatsApp de Delphine, repris dans l'e-mail de confirmation.
  var WHATSAPP_NUMBER = '+41 78 265 49 25';
  var WHATSAPP_LINK = 'https://wa.me/41782654925';

  var STORAGE_KEY = 'edt_bookings_v1';
  var WEEKDAYS = I18N.weekdays;
  var MONTHS = I18N.months;

  var dayStrip = document.getElementById('dayStrip');
  var slotGrid = document.getElementById('slotGrid');
  var bookingModal = document.getElementById('bookingModal');
  var calendarModal = document.getElementById('calendarModal');
  var bookingForm = document.getElementById('bookingForm');
  var recap = document.getElementById('bookingRecap');
  var formStatus = document.getElementById('formStatus');

  if (!dayStrip || !slotGrid || !bookingForm) return;

  // FormSubmit n'envoie l'e-mail automatique de confirmation (_autoresponse) qu'à
  // l'adresse saisie dans un champ nommé exactement « email ».
  var emailInput = document.getElementById('bkEmail');
  if (emailInput) emailInput.name = 'email';
  var soinInput = bookingForm.querySelector('input[name="Soin"], input[name="Treatment"]');
  var subjectInput = bookingForm.querySelector('input[name="_subject"]');
  var defaultSubject = subjectInput ? subjectInput.value : '';

  // ---- Étape « Choisissez votre soin », ajoutée en tête du calendrier ----
  var calendarCard = calendarModal.querySelector('.calendar-modal-card');
  var stepTitles = calendarCard.querySelectorAll('h4');
  if (stepTitles[0]) stepTitles[0].textContent = I18N.chooseDate;
  if (stepTitles[1]) stepTitles[1].textContent = I18N.chooseTime;
  var serviceTitle = document.createElement('h4');
  serviceTitle.textContent = I18N.chooseService;
  var servicePicker = document.createElement('div');
  servicePicker.className = 'service-picker';
  servicePicker.setAttribute('role', 'radiogroup');
  servicePicker.setAttribute('aria-label', I18N.chooseService);
  var serviceHint = document.createElement('p');
  serviceHint.className = 'service-hint';
  calendarCard.insertBefore(serviceHint, stepTitles[0]);
  calendarCard.insertBefore(servicePicker, serviceHint);
  calendarCard.insertBefore(serviceTitle, servicePicker);
  if (stepTitles[0]) stepTitles[0].style.marginTop = '28px';

  function renderServices(){
    servicePicker.innerHTML = '';
    SERVICES.forEach(function(svc){
      var t = serviceText(svc);
      var btn = document.createElement('button');
      btn.type = 'button';
      var active = selectedService && selectedService.id === svc.id;
      btn.className = 'service-btn' + (active ? ' selected' : '') + (svc.pack ? ' is-pack' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
      btn.innerHTML = '<span class="service-name"></span><span class="service-price"></span><span class="service-meta"></span>';
      btn.querySelector('.service-name').textContent = t.name;
      btn.querySelector('.service-price').textContent = t.price;
      btn.querySelector('.service-meta').textContent = t.meta;
      btn.addEventListener('click', function(){ selectService(svc.id); });
      servicePicker.appendChild(btn);
    });
    serviceHint.className = 'service-hint' + (selectedService && selectedService.pack ? ' show' : '');
    serviceHint.textContent = selectedService && selectedService.pack ? I18N.packNote : '';
  }
  function selectService(id){
    var svc = serviceById(id);
    if (!svc) return;
    selectedService = svc;
    servicePicker.classList.remove('needs-choice');
    renderServices();
  }

  function openBookingModal(){ bookingModal.hidden = false; }
  function closeBookingModal(){ bookingModal.hidden = true; }
  function openCalendarModal(serviceId){
    if (serviceId) selectService(serviceId);
    calendarModal.hidden = false;
    refreshServerBooked();
  }
  function closeCalendarModal(){ calendarModal.hidden = true; }

  document.getElementById('bookingModalClose').addEventListener('click', closeBookingModal);
  bookingModal.addEventListener('click', function(e){
    if (e.target === bookingModal) closeBookingModal();
  });

  document.getElementById('calendarModalClose').addEventListener('click', closeCalendarModal);
  calendarModal.addEventListener('click', function(e){
    if (e.target === calendarModal) closeCalendarModal();
  });

  // Tout élément portant la classe js-book-btn ouvre le calendrier (header, hero,
  // sections dédiées, pied de page...) au lieu de faire défiler la page.
  document.querySelectorAll('.js-book-btn').forEach(function(el){
    el.addEventListener('click', function(e){
      e.preventDefault();
      openCalendarModal(el.getAttribute('data-service'));
      trackConversion('calendarOpen');
    });
  });

  function pad(n){ return n < 10 ? '0' + n : '' + n; }
  function dateKey(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  function loadLocalBookings(){
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch(e){ return {}; }
  }
  function saveLocalBooking(key, time){
    var all = loadLocalBookings();
    all[key] = all[key] || [];
    if (all[key].indexOf(time) === -1) all[key].push(time);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(all)); } catch(e){}
  }
  function toMinutes(hhmm){
    var p = hhmm.split(':');
    return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
  }
  function busyInOutlook(key, time){
    var start = toMinutes(time);
    var end = start + SESSION_MINUTES;
    return (outlookBusy[key] || []).some(function(r){
      return toMinutes(r[0]) < end && toMinutes(r[1]) > start;
    });
  }
  function bookedFor(key){
    var manual = MANUAL_BOOKED[key] || [];
    var local = loadLocalBookings()[key] || [];
    var server = serverBooked[key] || [];
    var outlook = slotsFor(new Date(key + 'T00:00:00')).filter(function(t){ return busyInOutlook(key, t); });
    return manual.concat(local, server, outlook);
  }

  function slotsFor(dateObj){
    var hours = hoursFor(dateObj);
    if (!hours || CLOSED_DAYS.indexOf(dateKey(dateObj)) !== -1) return [];
    var slots = [];
    var now = new Date();
    var isToday = dateKey(dateObj) === dateKey(now);
    for (var h = hours[0]; h < hours[1]; h++){
      if (isToday && h <= now.getHours()) continue; // pas de créneau déjà passé
      slots.push(pad(h) + ':00');
    }
    return slots;
  }

  function buildDays(){
    var out = [];
    var base = new Date();
    base.setHours(0,0,0,0);
    for (var i = 0; out.length < DAYS_AHEAD && i < 60; i++){
      var day = new Date(base.getTime());
      day.setDate(day.getDate() + i);
      if (hoursFor(day)) out.push(day);
    }
    return out;
  }

  var days = buildDays();
  var selectedDay = null;
  var selectedTime = null;

  function renderDays(){
    dayStrip.innerHTML = '';
    days.forEach(function(day){
      var key = dateKey(day);
      var available = slotsFor(day).filter(function(t){ return bookedFor(key).indexOf(t) === -1; });
      var isActive = selectedDay && dateKey(selectedDay) === key;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day-btn' + (isActive ? ' active' : '');
      btn.disabled = available.length === 0;
      btn.innerHTML = '<span class="wd">' + WEEKDAYS[day.getDay()] + '</span>' +
                       '<span class="dd">' + day.getDate() + '</span>' +
                       '<span class="wd">' + MONTHS[day.getMonth()] + '</span>';
      btn.addEventListener('click', function(){
        selectedDay = day;
        selectedTime = null;
        renderDays();
        renderSlots();
      });
      dayStrip.appendChild(btn);
    });
  }

  function renderSlots(){
    slotGrid.innerHTML = '';
    if (!selectedDay){
      slotGrid.innerHTML = '<p class="placeholder-empty">' + I18N.chooseDateFirst + '</p>';
      return;
    }
    var key = dateKey(selectedDay);
    var booked = bookedFor(key);
    var slots = slotsFor(selectedDay);
    if (slots.length === 0){
      slotGrid.innerHTML = '<p class="placeholder-empty">' + I18N.noSlotThisDay + '</p>';
      return;
    }
    slots.forEach(function(time){
      var isBooked = booked.indexOf(time) !== -1;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'slot-btn' + (selectedTime === time && !isBooked ? ' selected' : '');
      btn.disabled = isBooked;
      btn.textContent = isBooked ? time + I18N.bookedSuffix : time;
      btn.addEventListener('click', function(){
        if (!selectedService){
          // Le soin doit être choisi avant de passer au formulaire.
          servicePicker.classList.add('needs-choice');
          servicePicker.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        selectedTime = time;
        renderSlots();
        showForm();
      });
      slotGrid.appendChild(btn);
    });
  }

  function showForm(){
    if (!selectedDay || !selectedTime) return;
    var label = WEEKDAYS[selectedDay.getDay()] + ' ' + selectedDay.getDate() + ' ' +
                MONTHS[selectedDay.getMonth()] + ' ' + selectedDay.getFullYear();
    var t = serviceText(selectedService);
    recap.textContent = t.name + ' - ' + label + I18N.recapAt + selectedTime;
    if (soinInput) soinInput.value = t.name + ' (' + t.price + ')';
    document.getElementById('fieldDate').value = label;
    document.getElementById('fieldTime').value = selectedTime;
    formStatus.className = 'form-status';
    formStatus.textContent = '';
    closeCalendarModal();
    openBookingModal();
  }

  renderServices();
  renderDays();
  renderSlots();

  // Date longue pour l'e-mail : « samedi 5 décembre 2026 ».
  var LONG_DAYS = { fr: ['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],
                    en: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'] }[LANG];
  var LONG_MONTHS = { fr: ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],
                      en: ['January','February','March','April','May','June','July','August','September','October','November','December'] }[LANG];
  function longDate(d){
    return LONG_DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + LONG_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }

  // Texte de l'e-mail de confirmation envoyé automatiquement à la cliente (FormSubmit _autoresponse).
  function confirmationEmail(name, svc, day, time){
    var t = serviceText(svc);
    var whatsapp = WHATSAPP_NUMBER + ' - ' + WHATSAPP_LINK;
    if (LANG === 'en'){
      return [
        'Hello ' + name + ',',
        '',
        'Thank you for your booking at Éclat du Temps. Your appointment is confirmed:',
        '',
        'Treatment: ' + t.name + ' (' + t.price + ')',
        'Date: ' + longDate(day),
        'Time: ' + time,
        svc.pack ? 'This date is your 1st session; we will schedule the other 4 together.' : '',
        '',
        'Payment: cash or TWINT only.',
        'Please arrive 5 minutes before your appointment time.',
        '',
        'If you need to reschedule, please let me know as soon as possible on WhatsApp.',
        '',
        'Looking forward to welcoming you,',
        '',
        'Delphine Flagner',
        '📱 WhatsApp: ' + whatsapp
      ].join('\n');
    }
    return [
      'Bonjour ' + name + ',',
      '',
      'Merci pour votre réservation chez Éclat du Temps. Votre rendez-vous est confirmé :',
      '',
      'Soin : ' + t.name + ' (' + t.price + ')',
      'Date : ' + longDate(day),
      'Heure : ' + time,
      svc.pack ? 'Cette date correspond à votre 1re séance ; nous fixerons ensemble les 4 suivantes.' : '',
      '',
      'Paiement : uniquement en espèces (cash) ou par TWINT.',
      "Merci d'arriver 5 minutes avant l'heure de votre rendez-vous.",
      '',
      "En cas d'empêchement, merci de me prévenir au plus vite sur WhatsApp.",
      '',
      'Au plaisir de vous accueillir,',
      '',
      'Delphine Flagner',
      '📱 WhatsApp : ' + whatsapp
    ].join('\n');
  }

  fetch(BUSY_URL + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function(res){ return res.ok ? res.json() : {}; })
    .then(function(data){
      outlookBusy = (data && data.busy) || {};
      renderDays();
      renderSlots();
    })
    .catch(function(){});

  function markServerBooked(key, time){
    serverBooked[key] = serverBooked[key] || [];
    if (serverBooked[key].indexOf(time) === -1) serverBooked[key].push(time);
  }

  function refreshServerBooked(){
    return fetch(SLOTS_API + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function(res){ return res.ok ? res.json() : null; })
      .then(function(data){
        if (!data || !data.booked) return;
        serverBooked = data.booked;
        // Le serveur fait foi : un créneau libéré (annulation) se débloque aussi sur l'appareil
        // de la personne qui l'avait réservé.
        try { localStorage.removeItem(STORAGE_KEY); } catch(e){}
        if (selectedDay && selectedTime && bookedFor(dateKey(selectedDay)).indexOf(selectedTime) !== -1){
          selectedTime = null;
        }
        renderDays();
        renderSlots();
      })
      .catch(function(){});
  }
  refreshServerBooked();

  // Bloque le créneau côté serveur avant d'envoyer l'email.
  // Résout avec { token } si le créneau est obtenu, { taken: true } s'il vient d'être
  // pris par quelqu'un d'autre, ou {} si le service est injoignable (on envoie quand même).
  function reserveSlot(key, time){
    return fetch(SLOTS_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: key, time: time })
    }).then(function(res){
      if (res.status === 409) return { taken: true };
      if (!res.ok) return {};
      return res.json().catch(function(){ return {}; });
    }).catch(function(){ return {}; });
  }

  function releaseSlot(key, time, token){
    if (!token) return;
    fetch(SLOTS_API, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date: key, time: time, token: token })
    }).catch(function(){});
  }

  // Demande l'envoi de l'e-mail de confirmation (Resend). Ne bloque jamais la réservation :
  // la demande est déjà partie chez Delphine, un échec ici est simplement ignoré.
  function sendConfirmation(key, time, token, name, email, serviceId){
    return fetch(SLOTS_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'confirm', date: key, time: time, token: token,
                             name: name, email: email, service: serviceId, lang: LANG })
    }).catch(function(){});
  }

  // Message d'erreur avec le téléphone et WhatsApp cliquables, pour ne perdre aucune demande.
  function showErrorWithContact(){
    var tel = WHATSAPP_NUMBER.replace(/\s/g, '');
    formStatus.textContent = '';
    formStatus.appendChild(document.createTextNode(I18N.errorMsg + ' '));
    var call = document.createElement('a');
    call.href = 'tel:' + tel;
    call.textContent = WHATSAPP_NUMBER;
    var wa = document.createElement('a');
    wa.href = WHATSAPP_LINK;
    wa.target = '_blank';
    wa.rel = 'noopener';
    wa.textContent = 'WhatsApp';
    formStatus.appendChild(call);
    formStatus.appendChild(document.createTextNode(' · '));
    formStatus.appendChild(wa);
  }

  bookingForm.addEventListener('submit', function(e){
    e.preventDefault();
    if (!selectedDay || !selectedTime || !selectedService){
      formStatus.className = 'form-status show err';
      formStatus.textContent = I18N.validationError;
      return;
    }

    document.getElementById('fieldReplyTo').value = document.getElementById('bkEmail').value;

    var submitBtn = bookingForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = I18N.sending;

    var bookedService = selectedService;
    var svcText = serviceText(bookedService);
    if (subjectInput){
      subjectInput.value = (LANG === 'en' ? 'New appointment' : 'Nouveau rendez-vous') + ' - ' +
        svcText.name + ' - ' + document.getElementById('fieldDate').value + ' ' + selectedTime;
    }
    var payload = new FormData(bookingForm);
    if (subjectInput) subjectInput.value = defaultSubject;
    var bookedDay = selectedDay;
    var bookedTime = selectedTime;
    var clientEmail = document.getElementById('bkEmail').value.trim();
    var clientFirstName = document.getElementById('bkName').value.trim();
    var bookedKey = dateKey(bookedDay);
    var reservation = {};

    // Lien à cliquer dans l'email reçu : ouvre le rendez-vous pré-rempli dans Outlook,
    // il ne reste qu'à l'enregistrer pour que le créneau se bloque sur le site.
    var start = new Date(bookedDay.getTime());
    start.setHours(parseInt(bookedTime, 10), 0, 0, 0);
    var end = new Date(start.getTime() + SESSION_MINUTES * 60000);
    var clientName = document.getElementById('bkName').value;
    var outlookLink = 'https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent' +
      '&subject=' + encodeURIComponent('RDV ' + clientName + ' - ' + svcText.name) +
      '&startdt=' + encodeURIComponent(start.toISOString()) +
      '&enddt=' + encodeURIComponent(end.toISOString()) +
      '&body=' + encodeURIComponent('Tél : ' + document.getElementById('bkPhone').value +
                                    ' - Email : ' + document.getElementById('bkEmail').value);
    payload.append('Ajouter à mon agenda Outlook', outlookLink);
    payload.append('Version', '2');

    reserveSlot(bookedKey, bookedTime).then(function(r){
      reservation = r;
      if (r.taken){
        var err = new Error('taken');
        err.taken = true;
        throw err;
      }
      // E-mail de confirmation à la cliente : envoyé par notre fonction (Resend) quand elle est
      // configurée ; sinon (ou service injoignable), réponse automatique de FormSubmit en secours.
      if (!r.token || !r.mail){
        payload.append('_autoresponse', confirmationEmail(clientFirstName, bookedService, bookedDay, bookedTime));
      }
      return fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: payload
      });
    }).then(function(res){
      if (!res.ok) throw new Error('network');
      // FormSubmit peut répondre 200 avec {"success":"false"} (adresse non activée, anti-spam…) :
      // dans ce cas l'email n'est PAS parti, on le traite comme une erreur.
      return res.json().catch(function(){ return {}; });
    }).then(function(data){
      if (!data || String(data.success) !== 'true') throw new Error('formsubmit');
      if (reservation.token && reservation.mail){
        return sendConfirmation(bookedKey, bookedTime, reservation.token, clientFirstName, clientEmail, bookedService.id);
      }
    }).then(function(){
      // Conversion Google Ads « RDV - Réservation en ligne » : comptée sur la page Merci,
      // uniquement quand on y arrive juste après un envoi réussi (pas en visite directe).
      var thanksUrl = LANG === 'en' ? 'thank-you.html' : 'merci.html';
      // Garde gclid / gbraid / wbraid dans l'adresse : sans cookies (consentement refusé),
      // c'est ce qui permet à Google de rattacher la réservation au clic sur l'annonce.
      var adParams = (window.location.search || '').slice(1).split('&').filter(function(p){
        return /^(gclid|gbraid|wbraid|gad_source|gad_campaignid)=/.test(p);
      });
      if (adParams.length) thanksUrl += '?' + adParams.join('&');
      var pending = {
        id: 'rdv-' + bookedKey + '-' + bookedTime,
        recap: svcText.name + ', ' + longDate(bookedDay) + I18N.recapAt + bookedTime,
        value: bookedService.value,
        email: document.getElementById('bkEmail').value,
        phone: document.getElementById('bkPhone').value
      };
      var redirectToThanks = true;
      try{ sessionStorage.setItem(PENDING_BOOKING_KEY, JSON.stringify(pending)); }
      catch(e){
        // Stockage indisponible (navigation privée stricte) : on compte la conversion ici.
        redirectToThanks = false;
        setEnhancedConversionData(pending.email, pending.phone);
        trackConversion('booking', { transaction_id: pending.id, value: pending.value });
      }
      saveLocalBooking(bookedKey, bookedTime);
      markServerBooked(bookedKey, bookedTime);
      formStatus.className = 'form-status show ok';
      formStatus.textContent = I18N.successMsg;
      bookingForm.reset();
      selectedDay = null;
      selectedTime = null;
      renderDays();
      renderSlots();
      setTimeout(function(){
        if (redirectToThanks){ window.location.href = thanksUrl; return; }
        closeBookingModal();
        recap.textContent = I18N.recapDefault;
      }, 1200);
    }).catch(function(err){
      formStatus.className = 'form-status show err';
      if (err && err.taken){
        // Quelqu'un vient de prendre ce créneau : on le retire et on rouvre le calendrier.
        formStatus.textContent = I18N.takenMsg;
        markServerBooked(bookedKey, bookedTime);
        selectedTime = null;
        renderDays();
        renderSlots();
        setTimeout(function(){
          closeBookingModal();
          openCalendarModal();
        }, 3000);
        return;
      }
      // L'email n'est pas parti : on libère le créneau pour que le client puisse réessayer.
      releaseSlot(bookedKey, bookedTime, reservation.token);
      showErrorWithContact();
    }).finally(function(){
      submitBtn.disabled = false;
      submitBtn.textContent = I18N.submitDefault;
    });
  });
})();
