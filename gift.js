/* Bons cadeaux Éclat du Temps : boutique, page du bon (PDF / impression) et espace privé.
   Données : fonction Netlify netlify/functions/vouchers.mjs (/api/vouchers).
   E-mails : FormSubmit, comme pour les réservations (voir script.js). */
(function(){
  var LANG = (document.documentElement.lang || 'fr').slice(0, 2) === 'en' ? 'en' : 'fr';
  var API = '/api/vouchers';
  var FORM_ENDPOINT = 'https://formsubmit.co/ajax/Eclatdutemps@hotmail.com';
  var SITE = 'https://eclatdutemps.com/';
  var PHONE = '+41 78 265 49 25';
  var WHATSAPP_LINK = 'https://wa.me/41782654925';
  var VALIDITY_MONTHS = 12; // à garder identique à VALIDITY_MONTHS dans netlify/functions/vouchers.mjs

  // Catalogue affiché : à garder identique à CATALOG dans netlify/functions/vouchers.mjs.
  var CATALOG = [
    { id: 'kobido', amount: 139, fr: 'Soin Kobido', en: 'Kobido Treatment',
      frMeta: 'Massage facial japonais, environ 1 heure', enMeta: 'Japanese facial massage, about 1 hour' },
    { id: 'kobido-acculifting', amount: 150, fr: 'Kobido + Acculifting', en: 'Kobido + Acculifting',
      frMeta: 'Kobido et acupuncture esthétique, environ 1 heure', enMeta: 'Kobido and cosmetic acupuncture, about 1 hour' },
    { id: 'cure-kobido', amount: 669, fr: 'Cure de 5 soins Kobido', en: '5-session Kobido course',
      frMeta: '5 × Soin Kobido', enMeta: '5 × Kobido Treatment' },
    { id: 'cure-kobido-acculifting', amount: 750, fr: 'Cure de 5 soins Kobido + Acculifting', en: '5-session Kobido + Acculifting course',
      frMeta: '5 × Kobido + Acculifting', enMeta: '5 × Kobido + Acculifting' }
  ];

  var T = {
    fr: {
      giftVoucher: 'Bon cadeau', offeredTo: 'Offert à', from: 'De la part de', number: 'N°', issued: 'Émis le',
      validUntil: "Valable jusqu'au", atIssue: "à l'émission", validity: VALIDITY_MONTHS + ' mois après émission',
      bookLine: 'Pour convenir du rendez-vous, appelez Delphine au ' + PHONE + ' (téléphone / WhatsApp) · Genève, Eaux-Vives',
      pending: 'En attente de validation', redeemed: 'Bon utilisé', cancelled: 'Bon annulé', expired: 'Bon expiré',
      sending: 'Envoi en cours…', send: 'Commander ce bon cadeau', chooseFirst: 'Choisissez un soin.',
      error: "Une erreur est survenue. Vous pouvez aussi commander votre bon par téléphone ou WhatsApp au " + PHONE + '.',
      notFound: "Ce bon cadeau est introuvable. Vérifiez le lien ou contactez Éclat du Temps au " + PHONE + '.',
      pdfBusy: 'Préparation du PDF…', pdf: 'Télécharger le PDF', chf: 'CHF'
    },
    en: {
      giftVoucher: 'Gift voucher', offeredTo: 'For', from: 'From', number: 'No.', issued: 'Issued on',
      validUntil: 'Valid until', atIssue: 'on issue', validity: VALIDITY_MONTHS + ' months after issue',
      bookLine: 'To arrange your appointment, call Delphine on ' + PHONE + ' (phone / WhatsApp) · Geneva, Eaux-Vives',
      pending: 'Awaiting validation', redeemed: 'Voucher used', cancelled: 'Voucher cancelled', expired: 'Voucher expired',
      sending: 'Sending…', send: 'Order this gift voucher', chooseFirst: 'Please choose a treatment.',
      error: 'Something went wrong. You can also order your voucher by phone or WhatsApp on ' + PHONE + '.',
      notFound: 'This gift voucher cannot be found. Please check the link or contact Éclat du Temps on ' + PHONE + '.',
      pdfBusy: 'Preparing PDF…', pdf: 'Download PDF', chf: 'CHF'
    }
  }[LANG];

  function byId(id){ return document.getElementById(id); }
  function item(id){ for (var i = 0; i < CATALOG.length; i++) if (CATALOG[i].id === id) return CATALOG[i]; return null; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtDate(iso, lang){
    if (!iso) return '';
    var d = new Date(iso);
    var m = (lang || LANG) === 'en'
      ? ['January','February','March','April','May','June','July','August','September','October','November','December']
      : ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
    var day = d.getDate();
    return (day === 1 && (lang || LANG) !== 'en' ? '1er' : day) + ' ' + m[d.getMonth()] + ' ' + d.getFullYear();
  }
  function voucherUrl(code){ return SITE + 'bon-cadeau.html?code=' + encodeURIComponent(code); }

  function sendMail(fields){
    var fd = new FormData();
    Object.keys(fields).forEach(function(k){ fd.append(k, fields[k]); });
    fd.append('_captcha', 'false');
    fd.append('_template', 'table');
    return fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Accept': 'application/json' }, body: fd })
      .then(function(r){ if (!r.ok) throw new Error('mail'); return r; });
  }

  /* ---------- Visuel du bon (partagé : aperçu, page du bon, espace privé) ---------- */
  function voucherHTML(v){
    var L = v.lang === 'en' ? 'en' : (v.lang === 'fr' ? 'fr' : LANG);
    var t = L === LANG ? T : (L === 'en' ? { giftVoucher: 'Gift voucher', offeredTo: 'For', from: 'From', number: 'No.', issued: 'Issued on', validUntil: 'Valid until', atIssue: 'on issue', bookLine: 'To arrange your appointment, call Delphine on ' + PHONE + ' (phone / WhatsApp) · Geneva, Eaux-Vives', chf: 'CHF' }
                                         : { giftVoucher: 'Bon cadeau', offeredTo: 'Offert à', from: 'De la part de', number: 'N°', issued: 'Émis le', validUntil: "Valable jusqu'au", atIssue: "à l'émission", bookLine: 'Pour convenir du rendez-vous, appelez Delphine au ' + PHONE + ' (téléphone / WhatsApp) · Genève, Eaux-Vives', chf: 'CHF' });
    var stamp = { pending: T.pending, redeemed: T.redeemed, cancelled: T.cancelled, expired: T.expired }[v.status];
    return '' +
      '<div class="gv-card' + (stamp ? ' has-stamp' : '') + '">' +
        '<div class="gv-inner">' +
          '<img class="gv-logo" src="images/logo-eclat-du-temps.png" alt="Éclat du Temps" crossorigin="anonymous">' +
          '<p class="gv-kicker">' + esc(t.giftVoucher) + '</p>' +
          '<p class="gv-service">' + esc(v.serviceName || '') + '</p>' +
          '<div class="gv-people">' +
            '<p><span>' + esc(t.offeredTo) + '</span> ' + esc(v.beneficiary || '…') + '</p>' +
            (v.sender ? '<p><span>' + esc(t.from) + '</span> ' + esc(v.sender) + '</p>' : '') +
          '</div>' +
          (v.message ? '<p class="gv-message">« ' + esc(v.message) + ' »</p>' : '') +
          '<div class="gv-meta">' +
            '<p><span>' + esc(t.number) + '</span>' + esc(v.code || 'EDT-····-····') + '</p>' +
            '<p><span>' + esc(t.issued) + '</span>' + (v.issuedAt ? fmtDate(v.issuedAt, L) : esc(t.atIssue)) + '</p>' +
            '<p><span>' + esc(t.validUntil) + '</span>' + (v.validUntil ? fmtDate(v.validUntil, L) : esc(t.atIssue)) + '</p>' +
          '</div>' +
          '<p class="gv-book">' + esc(t.bookLine).replace(esc(PHONE), '<strong>' + esc(PHONE) + '</strong>').replace(' · ', '<br>') + '</p>' +
        '</div>' +
        (stamp ? '<p class="gv-stamp">' + esc(stamp) + '</p>' : '') +
      '</div>';
  }

  /* ---------- 1. Boutique (bons-cadeaux.html / gift-vouchers.html) ---------- */
  (function shop(){
    var form = byId('giftForm');
    if (!form) return;
    var picker = byId('giftPicker');
    var preview = byId('giftPreview');
    var status = byId('giftStatus');
    var msg = byId('gfMessage');
    var counter = byId('gfMessageCount');
    var selected = null;

    CATALOG.forEach(function(c){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'gift-option';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', 'false');
      b.dataset.id = c.id;
      b.innerHTML = '<span class="gift-option-name">' + esc(c[LANG]) + '</span>' +
                    '<span class="gift-option-price">' + c.amount + ' CHF</span>' +
                    '<span class="gift-option-meta">' + esc(c[LANG + 'Meta']) + '</span>';
      b.addEventListener('click', function(){ select(c.id); });
      picker.appendChild(b);
    });

    function select(id){
      selected = item(id);
      Array.prototype.forEach.call(picker.children, function(b){
        var on = b.dataset.id === id;
        b.classList.toggle('selected', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      picker.classList.remove('needs-choice');
      render();
    }

    function render(){
      preview.innerHTML = voucherHTML({
        lang: LANG, serviceName: selected ? selected[LANG] : (LANG === 'en' ? 'Choose a treatment' : 'Choisissez un soin'),
        amount: selected ? selected.amount : '—',
        beneficiary: byId('gfBeneficiary').value.trim(), sender: byId('gfSender').value.trim(), message: msg.value.trim()
      });
      counter.textContent = msg.value.length + ' / 400';
    }

    ['gfBeneficiary', 'gfSender', 'gfMessage'].forEach(function(id){ byId(id).addEventListener('input', render); });
    var pre = new URLSearchParams(location.search).get('soin');
    if (pre && item(pre)) select(pre); else render();
    document.querySelectorAll('[data-gift-select]').forEach(function(el){
      el.addEventListener('click', function(e){
        e.preventDefault();
        select(el.getAttribute('data-gift-select'));
        byId('commander').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    form.addEventListener('submit', function(e){
      e.preventDefault();
      if (!selected){
        picker.classList.add('needs-choice');
        status.className = 'form-status show err';
        status.textContent = T.chooseFirst;
        picker.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (!form.reportValidity()) return;
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true; btn.textContent = T.sending;
      var data = {
        action: 'request', lang: LANG, service: selected.id,
        beneficiary: byId('gfBeneficiary').value.trim(), sender: byId('gfSender').value.trim(), message: msg.value.trim(),
        buyerName: byId('gfBuyerName').value.trim(), buyerEmail: byId('gfBuyerEmail').value.trim(),
        buyerPhone: byId('gfBuyerPhone').value.trim(), website: byId('gfWebsite').value,
        adClick: typeof window.getAdClick === 'function' ? window.getAdClick() : ''
      };
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function(r){ return r.json().then(function(j){ if (!r.ok) throw new Error(j.error || 'api'); return j; }); })
        .then(function(res){
          var name = selected[LANG] + ' (' + selected.amount + ' CHF)';
          var reply = LANG === 'en' ? [
            'Hello ' + data.buyerName + ',', '',
            'Thank you for your gift voucher order at Éclat du Temps.', '',
            'Voucher: ' + name, 'For: ' + data.beneficiary, 'Order number: ' + res.code, '',
            'Delphine will contact you shortly to arrange payment (cash or TWINT).',
            'As soon as payment is received, the gift voucher will be sent to you by email (PDF to download or print).', '',
            'Kind regards,', '', 'Delphine Flagner', '📱 WhatsApp: ' + PHONE + ' - ' + WHATSAPP_LINK
          ] : [
            'Bonjour ' + data.buyerName + ',', '',
            'Merci pour votre commande de bon cadeau chez Éclat du Temps.', '',
            'Bon cadeau : ' + name, 'Bénéficiaire : ' + data.beneficiary, 'Numéro de commande : ' + res.code, '',
            'Delphine vous contacte très prochainement pour le règlement (espèces ou TWINT).',
            'Dès réception du paiement, le bon cadeau vous est envoyé par e-mail (PDF à télécharger ou à imprimer).', '',
            'Au plaisir de vous accueillir,', '', 'Delphine Flagner', '📱 WhatsApp : ' + PHONE + ' - ' + WHATSAPP_LINK
          ];
          return sendMail({
            _subject: 'Nouvelle commande de bon cadeau - ' + name + ' - ' + res.code,
            'Numéro du bon': res.code,
            'Valider le paiement (espace bons cadeaux)': SITE + 'espace-bons-cadeaux.html?code=' + encodeURIComponent(res.code),
            'Bon cadeau': name, 'Bénéficiaire': data.beneficiary,
            'Expéditeur': data.sender || '-', 'Message': data.message || '-',
            'Acheteur': data.buyerName, email: data.buyerEmail, 'Téléphone': data.buyerPhone,
            'Clic Google Ads': data.adClick || '-',
            'Étape suivante': "Encaisser le règlement (espèces ou TWINT), puis ouvrir le lien « Valider le paiement » ci-dessus et cliquer sur « Paiement reçu : émettre et envoyer ».",
            _replyto: data.buyerEmail, _autoresponse: reply.join('\n')
          }).catch(function(){ /* le bon est enregistré même si l'e-mail échoue : Delphine le voit dans son espace */ })
            .then(function(){ return res; });
        })
        .then(function(res){
          form.hidden = true;
          byId('giftDone').hidden = false;
          byId('giftDoneCode').textContent = res.code;
          byId('giftDone').scrollIntoView({ behavior: 'smooth', block: 'center' });
          // Conversion Google Ads « Bon cadeau - Commande en ligne » (script.js) : valeur = prix du bon,
          // numéro du bon en identifiant de transaction (pas de double comptage), e-mail/téléphone
          // pour les conversions améliorées (seulement si les cookies marketing sont acceptés).
          if (typeof window.setEnhancedConversionData === 'function') window.setEnhancedConversionData(data.buyerEmail, data.buyerPhone);
          if (typeof window.trackConversion === 'function') window.trackConversion('giftVoucher', { value: selected.amount, currency: 'CHF', transaction_id: res.code });
          if (typeof window.gtag === 'function') window.gtag('event', 'gift_voucher_request', { value: selected.amount, currency: 'CHF' });
        })
        .catch(function(){
          status.className = 'form-status show err';
          status.textContent = T.error;
        })
        .finally(function(){ btn.disabled = false; btn.textContent = T.send; });
    });
  })();

  /* ---------- 2. Page du bon (bon-cadeau.html?code=...) ---------- */
  function loadScript(src){
    return new Promise(function(resolve, reject){
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  // Génère le PDF (A5 paysage) à partir du visuel du bon. Résout avec l'objet jsPDF.
  function buildPdf(node){
    var ready = window.jspdf && window.html2canvas ? Promise.resolve() : Promise.all([
      loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'),
      loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js')
    ]);
    node.classList.add('gv-export'); // fond uni : les dégradés sortent mal dans le PDF
    return ready.then(function(){
      return window.html2canvas(node, { scale: 3, backgroundColor: '#fbf8f2', useCORS: true, logging: false });
    }).then(function(canvas){
      node.classList.remove('gv-export');
      var pdf = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a5', compress: true });
      var w = 210, h = 148, ratio = canvas.width / canvas.height;
      var iw = w, ih = w / ratio;
      if (ih > h){ ih = h; iw = h * ratio; }
      pdf.setFillColor(251, 248, 242); pdf.rect(0, 0, w, h, 'F');
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', (w - iw) / 2, (h - ih) / 2, iw, ih);
      pdf.setProperties({ title: 'Bon cadeau Éclat du Temps', author: 'Éclat du Temps' });
      return pdf;
    }, function(err){ node.classList.remove('gv-export'); throw err; });
  }
  function downloadPdf(node, code, btn){
    var label = btn.textContent;
    btn.disabled = true; btn.textContent = T.pdfBusy;
    return buildPdf(node).then(function(pdf){ pdf.save('bon-cadeau-eclat-du-temps-' + code + '.pdf'); })
      .catch(function(){ window.print(); })
      .finally(function(){ btn.disabled = false; btn.textContent = label; });
  }
  // PDF d'un bon sans l'afficher à l'écran (espace privé) : rendu hors champ puis conversion.
  function pdfBase64For(v){
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-10000px;top:0;width:900px;';
    box.innerHTML = voucherHTML(v);
    document.body.appendChild(box);
    var card = box.querySelector('.gv-card');
    card.style.maxWidth = '900px';
    var img = box.querySelector('img');
    var loaded = img && !img.complete ? new Promise(function(r){ img.onload = img.onerror = r; }) : Promise.resolve();
    return loaded.then(function(){ return buildPdf(card); })
      .then(function(pdf){ box.remove(); return pdf.output('datauristring').split(',')[1]; },
            function(err){ box.remove(); throw err; });
  }

  (function voucherPage(){
    var holder = byId('voucherHolder');
    if (!holder) return;
    var code = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
    var note = byId('voucherNote');
    fetch(API + '?code=' + encodeURIComponent(code), { cache: 'no-store' })
      .then(function(r){ return r.json().then(function(j){ if (!r.ok) throw new Error(j.error); return j.voucher; }); })
      .then(function(v){
        holder.innerHTML = voucherHTML(v);
        byId('voucherActions').hidden = v.status !== 'issued';
        if (v.status === 'pending') note.textContent = LANG === 'en'
          ? 'This voucher will be valid once payment has been received by Éclat du Temps.'
          : 'Ce bon sera valable dès réception du règlement par Éclat du Temps.';
        byId('voucherPdf').addEventListener('click', function(){ downloadPdf(holder.querySelector('.gv-card'), v.code, this); });
        byId('voucherPrint').addEventListener('click', function(){ window.print(); });
        // Lien « Télécharger le bon » de l'e-mail (…&download=1) : le PDF se télécharge tout seul.
        if (v.status === 'issued' && new URLSearchParams(location.search).get('download') === '1'){
          var img = holder.querySelector('.gv-logo');
          var go = function(){ downloadPdf(holder.querySelector('.gv-card'), v.code, byId('voucherPdf')); };
          if (img && !img.complete){ img.addEventListener('load', go); img.addEventListener('error', go); } else go();
        }
      })
      .catch(function(){ holder.innerHTML = '<p class="gv-error">' + esc(T.notFound) + '</p>'; });
  })();

  /* ---------- 3. Espace privé de Delphine (espace-bons-cadeaux.html) ---------- */
  (function admin(){
    var root = byId('gvAdmin');
    if (!root) return;
    var KEY_STORE = 'edt_gv_admin';
    var key = '';
    try { key = sessionStorage.getItem(KEY_STORE) || ''; } catch(e){}
    var list = [], filter = 'all';
    // Lien reçu par e-mail (espace-bons-cadeaux.html?code=EDT-...) : ouvre l'espace directement sur ce bon.
    var focusCode = (new URLSearchParams(location.search).get('code') || '').toUpperCase();
    var focused = false;
    var LABEL = { pending: 'En attente de paiement', issued: 'Émis', redeemed: 'Utilisé', cancelled: 'Annulé', expired: 'Expiré' };

    function api(method, body, query){
      return fetch(API + (query || ''), {
        method: method, cache: 'no-store',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': key },
        body: body ? JSON.stringify(body) : undefined
      }).then(function(r){ return r.json().then(function(j){ if (!r.ok){ var e = new Error(j.error || 'api'); e.status = r.status; throw e; } return j; }); });
    }
    function say(text, ok){ var s = byId('gvStatus'); s.className = 'form-status show ' + (ok ? 'ok' : 'err'); s.textContent = text; }

    function load(){
      return api('GET', null, '?list=1').then(function(j){
        list = j.vouchers; byId('gvLogin').hidden = true; byId('gvPanel').hidden = false; draw();
        if (focusCode && !focused){
          focused = true;
          var row = root.querySelector('.gv-row[data-code="' + focusCode + '"]');
          if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          else say('Le bon ' + focusCode + " n'a pas été trouvé.", false);
        }
      }).catch(function(e){
        byId('gvLogin').hidden = false; byId('gvPanel').hidden = true;
        if (e.status === 503) say("L'espace n'est pas encore activé : ajoutez la variable VOUCHER_ADMIN_KEY dans Netlify (voir le guide).", false);
        else if (key) say('Mot de passe incorrect.', false);
      });
    }

    function draw(){
      var counts = { all: list.length, pending: 0, issued: 0, redeemed: 0, cancelled: 0, expired: 0 };
      list.forEach(function(v){ counts[v.status] = (counts[v.status] || 0) + 1; });
      byId('gvFilters').innerHTML = ['all', 'pending', 'issued', 'redeemed', 'expired', 'cancelled'].map(function(f){
        return '<button type="button" class="gv-filter' + (f === filter ? ' active' : '') + '" data-f="' + f + '">' +
               (f === 'all' ? 'Tous' : LABEL[f]) + ' <b>' + counts[f] + '</b></button>';
      }).join('');
      var rows = list.filter(function(v){ return filter === 'all' || v.status === filter; });
      byId('gvRows').innerHTML = rows.length ? rows.map(function(v){
        var actions = [];
        if (v.status === 'pending') actions.push('<button data-a="issue" data-c="' + v.code + '" class="btn btn-primary btn-sm">Paiement reçu : émettre et envoyer</button>');
        if (v.status === 'issued' || v.status === 'expired') actions.push('<button data-a="redeem" data-c="' + v.code + '" class="btn btn-ghost btn-sm">Marquer comme utilisé</button>');
        if (v.status === 'issued') actions.push('<button data-a="resend" data-c="' + v.code + '" class="btn btn-ghost btn-sm">Renvoyer l\'e-mail</button>');
        if (v.status === 'pending' || v.status === 'issued') actions.push('<button data-a="cancel" data-c="' + v.code + '" class="btn btn-ghost btn-sm">Annuler</button>');
        if (v.status === 'redeemed' || v.status === 'cancelled') actions.push('<button data-a="reopen" data-c="' + v.code + '" class="btn btn-ghost btn-sm">Rétablir</button>');
        return '<article class="gv-row' + (v.code === focusCode ? ' is-focus' : '') + '" data-code="' + esc(v.code) + '">' +
          '<div class="gv-row-head"><strong>' + esc(v.code) + '</strong><span class="gv-badge gv-' + v.status + '">' + LABEL[v.status] + '</span></div>' +
          '<p><b>' + esc(v.serviceName) + '</b> · ' + v.amount + ' CHF</p>' +
          '<p>Pour : ' + esc(v.beneficiary) + (v.sender ? ' · De : ' + esc(v.sender) : '') + '</p>' +
          (v.buyerName || v.buyerEmail ? '<p>Acheteur : ' + esc(v.buyerName) + ' · ' + esc(v.buyerEmail) + ' · ' + esc(v.buyerPhone) + '</p>' : '<p>Vendu sur place</p>') +
          '<p class="gv-dates">Commandé le ' + fmtDate(v.createdAt, 'fr') + (v.issuedAt ? ' · émis le ' + fmtDate(v.issuedAt, 'fr') + ' · valable jusqu\'au ' + fmtDate(v.validUntil, 'fr') : '') + (v.redeemedAt ? ' · utilisé le ' + fmtDate(v.redeemedAt, 'fr') : '') + '</p>' +
          '<div class="gv-row-actions">' + actions.join('') + (v.status !== 'pending' ? '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="bon-cadeau.html?code=' + encodeURIComponent(v.code) + '">Voir / imprimer le bon</a>' : '') + '</div>' +
        '</article>';
      }).join('') : '<p class="placeholder-empty">Aucun bon dans cette catégorie.</p>';
    }

    // Envoie le bon à l'acheteur : PDF en pièce jointe (Resend) si configuré, sinon e-mail avec le lien du bon.
    // Résout avec 'pdf', 'link' ou false (pas d'adresse e-mail).
    function mailVoucher(v){
      if (!v.buyerEmail) return Promise.resolve(false);
      return pdfBase64For(v).then(function(pdf){
        return api('POST', { action: 'email', code: v.code, pdf: pdf }).then(function(){ return 'pdf'; });
      }).catch(function(err){
        if (err && err.status === 503) return mailVoucherLink(v).then(function(){ return 'link'; });
        throw err;
      });
    }
    function mailVoucherLink(v){
      var en = v.lang === 'en';
      var body = en ? [
        'Hello ' + (v.buyerName || '') + ',', '', 'Thank you, your payment has been received. Here is your gift voucher:', '',
        v.serviceName, 'For: ' + v.beneficiary, 'Voucher number: ' + v.code, 'Valid until: ' + fmtDate(v.validUntil, 'en'), '',
        'Download the voucher (PDF): ' + voucherUrl(v.code) + '&download=1',
        'View or print the voucher online: ' + voucherUrl(v.code), '',
        'To arrange the appointment, call Delphine on ' + PHONE + ' (phone / WhatsApp), quoting the voucher number.', '',
        'Kind regards,', '', 'Delphine Flagner', '📱 WhatsApp: ' + PHONE + ' - ' + WHATSAPP_LINK
      ] : [
        'Bonjour ' + (v.buyerName || '') + ',', '', 'Merci, votre règlement a bien été reçu. Voici votre bon cadeau :', '',
        v.serviceName, 'Bénéficiaire : ' + v.beneficiary, 'Numéro du bon : ' + v.code, "Valable jusqu'au : " + fmtDate(v.validUntil, 'fr'), '',
        'Télécharger le bon (PDF) : ' + voucherUrl(v.code) + '&download=1',
        'Voir ou imprimer le bon en ligne : ' + voucherUrl(v.code), '',
        'Pour convenir du rendez-vous, appelez Delphine au ' + PHONE + ' (téléphone / WhatsApp) en indiquant le numéro du bon.', '',
        'Au plaisir de vous accueillir,', '', 'Delphine Flagner', '📱 WhatsApp : ' + PHONE + ' - ' + WHATSAPP_LINK
      ];
      return sendMail({
        _subject: 'Bon cadeau émis - ' + v.code + ' - ' + v.beneficiary,
        'Numéro du bon': v.code, 'Bon cadeau': v.serviceName + ' (' + v.amount + ' CHF)', 'Bénéficiaire': v.beneficiary,
        'Lien du bon': voucherUrl(v.code), email: v.buyerEmail, _autoresponse: body.join('\n')
      }).then(function(){ return true; });
    }

    function sentText(mode, email){
      return mode === 'pdf' ? 'Bon envoyé en PDF (pièce jointe) à ' + email + '.'
                            : 'Lien du bon envoyé par e-mail à ' + email + " (l'envoi du PDF en pièce jointe n'est pas encore activé).";
    }

    root.addEventListener('click', function(e){
      var f = e.target.closest('[data-f]');
      if (f){ filter = f.getAttribute('data-f'); draw(); return; }
      var b = e.target.closest('[data-a]');
      if (!b) return;
      var a = b.getAttribute('data-a'), code = b.getAttribute('data-c');
      var v = list.filter(function(x){ return x.code === code; })[0];
      if (a === 'resend'){
        b.disabled = true;
        mailVoucher(v).then(function(sent){ b.disabled = false; say(sent ? sentText(sent, v.buyerEmail) : "Pas d'adresse e-mail pour ce bon : imprimez-le depuis « Voir / imprimer ».", !!sent); })
          .catch(function(){ b.disabled = false; say("L'e-mail n'a pas pu partir. Réessayez, ou imprimez le bon depuis « Voir / imprimer ».", false); });
        return;
      }
      var confirmText = { issue: 'Confirmer la réception du paiement et émettre le bon ' + code + ' ?', redeem: 'Marquer le bon ' + code + ' comme utilisé ?', cancel: 'Annuler le bon ' + code + ' ?', reopen: 'Rétablir le bon ' + code + ' ?' }[a];
      if (!window.confirm(confirmText)) return;
      b.disabled = true;
      api('POST', { action: a, code: code }).then(function(j){
        list = list.map(function(x){ return x.code === code ? j.voucher : x; });
        draw();
        if (a === 'issue') return mailVoucher(j.voucher).then(function(sent){
          say(sent ? 'Bon émis. ' + sentText(sent, j.voucher.buyerEmail) : 'Bon émis. Aucune adresse e-mail : imprimez-le depuis « Voir / imprimer ».', true);
        }).catch(function(){ say("Bon émis, mais l'e-mail n'a pas pu partir : utilisez « Renvoyer l'e-mail ».", false); });
        say('Bon mis à jour.', true);
      }).catch(function(err){ say('Action impossible (' + err.message + ').', false); b.disabled = false; });
    });

    byId('gvLoginForm').addEventListener('submit', function(e){
      e.preventDefault();
      key = byId('gvKey').value;
      try { sessionStorage.setItem(KEY_STORE, key); } catch(err){}
      load();
    });
    byId('gvLogout').addEventListener('click', function(){
      key = ''; try { sessionStorage.removeItem(KEY_STORE); } catch(err){}
      byId('gvPanel').hidden = true; byId('gvLogin').hidden = false;
    });

    var sel = byId('gvNewService');
    CATALOG.forEach(function(c){ var o = document.createElement('option'); o.value = c.id; o.textContent = c.fr + ' - ' + c.amount + ' CHF'; sel.appendChild(o); });
    byId('gvNewForm').addEventListener('submit', function(e){
      e.preventDefault();
      api('POST', { action: 'create', lang: 'fr', service: sel.value, beneficiary: byId('gvNewBeneficiary').value, sender: byId('gvNewSender').value,
                    message: byId('gvNewMessage').value, buyerName: byId('gvNewBuyer').value, buyerEmail: byId('gvNewEmail').value })
        .then(function(j){
          list.unshift(j.voucher); draw(); e.target.reset();
          return mailVoucher(j.voucher).then(function(sent){ say('Bon ' + j.voucher.code + ' créé. ' + (sent ? sentText(sent, j.voucher.buyerEmail) : 'Imprimez-le depuis « Voir / imprimer ».'), true); });
        })
        .catch(function(err){ say('Création impossible (' + err.message + ').', false); });
    });

    if (key) load();
  })();
})();
