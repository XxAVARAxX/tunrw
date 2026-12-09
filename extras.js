/* TunRW extras: markdown, German (DE), sponsor contact, team forms. Loaded before app.js. */
(function () {
  "use strict";
  var LANG = "en";
  try { LANG = localStorage.getItem("tunrw-lang") === "de" ? "de" : "en"; } catch (e) { LANG = "en"; }
  window.TUNRW_LANG = LANG;
  if (LANG === "de") document.documentElement.lang = "de";

  /* ---------- tiny DOM helper ---------- */
  function el(tag, attrs) {
    var e = document.createElement(tag), a = attrs || {};
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k.indexOf("on") === 0) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; e.append(c); }
    return e;
  }

  /* ---------- markdown (safe: DOM nodes only, https links only) ---------- */
  var INL = /(\x60[^\x60\n]+\x60)|(\*\*[^*\n]+?\*\*)|(__[^_\n]+?__)|(~~[^~\n]+?~~)|(\[[^\]\n]+\]\(https:\/\/[^\s)]+\))|(https:\/\/[^\s<>"']+)|(\*[^*\n]+?\*)|((?:^|[\s(])_[^_\n]+?_(?=$|[\s).,;:!?]))/g;
  function linkEl(url, label) {
    return el("a", { href: url, target: "_blank", rel: "noopener noreferrer", style: "font-weight:700;text-decoration:underline;color:var(--red);overflow-wrap:anywhere", text: label });
  }
  function inline(text, parent) {
    var last = 0, m;
    INL.lastIndex = 0;
    while ((m = INL.exec(text))) {
      var s = m[0], end = INL.lastIndex;
      if (m.index > last) parent.append(text.slice(last, m.index));
      if (m[1]) parent.append(el("code", { class: "md-code", text: s.slice(1, -1) }));
      else if (m[2] || m[3]) { var b = el("strong"); inline(s.slice(2, -2), b); parent.append(b); }
      else if (m[4]) { var d = el("del"); inline(s.slice(2, -2), d); parent.append(d); }
      else if (m[5]) { var mm = s.match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/); parent.append(linkEl(mm[2], mm[1])); }
      else if (m[6]) {
        var url = s.replace(/[.,;:!?)]+$/, "");
        parent.append(linkEl(url, url));
        end = m.index + url.length;
      }
      else if (m[7]) { var i = el("em"); inline(s.slice(1, -1), i); parent.append(i); }
      else if (m[8]) {
        var lead = s.charAt(0) === "_" ? "" : s.charAt(0);
        var core = s.slice(lead.length);
        if (lead) parent.append(lead);
        var i2 = el("em"); inline(core.slice(1, -1), i2); parent.append(i2);
      }
      INL.lastIndex = end; last = end;
    }
    if (last < text.length) parent.append(text.slice(last));
  }
  function lineInline(lines, parent) {
    lines.forEach(function (ln, idx) { if (idx) parent.append(el("br")); inline(ln, parent); });
  }
  var RE_UL = /^\s*[-*+]\s+/, RE_OL = /^\s*\d+[.)]\s+/, RE_HR = /^\s*([-*_])(\s*\1){2,}\s*$/, RE_H = /^(#{1,6})\s+(.*)$/, RE_Q = /^\s*>\s?/;
  function isBlock(l) { return /^\x60\x60\x60/.test(l) || RE_H.test(l) || RE_UL.test(l) || RE_OL.test(l) || RE_Q.test(l) || RE_HR.test(l); }
  function md(src) {
    var frag = document.createDocumentFragment();
    var lines = String(src == null ? "" : src).replace(/\r\n?/g, "\n").split("\n"), i = 0;
    while (i < lines.length) {
      var l = lines[i];
      if (/^\s*$/.test(l)) { i++; continue; }
      if (/^\x60\x60\x60/.test(l)) {
        var buf = []; i++;
        while (i < lines.length && !/^\x60\x60\x60/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++;
        frag.append(el("pre", { class: "md-pre" }, el("code", { text: buf.join("\n") })));
        continue;
      }
      var hm = l.match(RE_H);
      if (hm) {
        var tag = hm[1].length === 1 ? "h3" : (hm[1].length === 2 ? "h4" : "h5");
        var he = el(tag, { class: "md-h" }); inline(hm[2], he); frag.append(he); i++; continue;
      }
      if (RE_HR.test(l)) { frag.append(el("hr", { class: "md-hr" })); i++; continue; }
      if (RE_Q.test(l)) {
        var q = [];
        while (i < lines.length && RE_Q.test(lines[i])) { q.push(lines[i].replace(RE_Q, "")); i++; }
        var bq = el("blockquote", { class: "md-q" }); lineInline(q, bq); frag.append(bq); continue;
      }
      if (RE_UL.test(l) || RE_OL.test(l)) {
        var ord = RE_OL.test(l), re = ord ? RE_OL : RE_UL, list = el(ord ? "ol" : "ul", { class: "md-l" });
        while (i < lines.length && re.test(lines[i])) {
          var li = el("li"); inline(lines[i].replace(re, ""), li); list.append(li); i++;
        }
        frag.append(list); continue;
      }
      var para = [];
      while (i < lines.length && !/^\s*$/.test(lines[i]) && (para.length === 0 || !isBlock(lines[i]))) { para.push(lines[i]); i++; }
      var p = el("p", { class: "md-p" }); lineInline(para, p); frag.append(p);
    }
    return frag;
  }
  function mdText(src) {
    return String(src == null ? "" : src)
      .replace(/\r\n?/g, "\n")
      .replace(/\x60\x60\x60[^\n]*\n?/g, "")
      .replace(/^\s*#{1,6}\s+/gm, "")
      .replace(/^\s*>\s?/gm, "")
      .replace(/^\s*[-*+]\s+/gm, "• ")
      .replace(/\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/g, "$1")
      .replace(/\*\*([^*\n]+?)\*\*/g, "$1")
      .replace(/__([^_\n]+?)__/g, "$1")
      .replace(/~~([^~\n]+?)~~/g, "$1")
      .replace(/\*([^*\n]+?)\*/g, "$1")
      .replace(/\x60([^\x60\n]+)\x60/g, "$1")
      .replace(/\n{2,}/g, "\n");
  }
  window.TUNRW_MD = md;
  window.TUNRW_MDTEXT = mdText;

  /* ---------- German ---------- */
  var DE = {
    "Home": "Start", "Nawarni": "Nawarni", "Merch": "Merch", "Sponsors": "Sponsoren", "Team": "Team", "Members": "Mitglieder",
    "Login": "Anmelden", "Create account": "Konto erstellen", "Log out": "Abmelden",
    "Aachen, Germany": "Aachen, Deutschland", "Aachen": "Aachen",
    "Events, news and community for students in Aachen.": "Events, Neuigkeiten und Community für Studierende in Aachen.",
    "Join TunRW": "TunRW beitreten", "See what's new": "Das ist neu", "Coming soon": "Bald verfügbar",
    "New events and photos are posted here.": "Neue Events und Fotos erscheinen hier.",
    "What's new": "Das ist neu", "Post an update (only you see this)": "Neuigkeit posten (nur für dich sichtbar)",
    "Type": "Typ", "Event": "Event", "Information": "Information", "Photo": "Foto", "Date (for events)": "Datum (für Events)",
    "Title": "Titel", "Place": "Ort", "Text": "Text", "Video (MP4, up to 50 MB)": "Video (MP4, bis 50 MB)",
    "Instagram link (https, optional)": "Instagram-Link (https, optional)", "Post": "Posten",
    "Photos": "Fotos", "Add photos (only you see this)": "Fotos hinzufügen (nur für dich sichtbar)",
    "Photos (you can pick several)": "Fotos (mehrere möglich)", "Caption (optional)": "Beschriftung (optional)", "Add photos": "Fotos hinzufügen",
    "Who we are": "Wer wir sind",
    "TunRW is a student community in Aachen. We bring people together, share useful information for life and study in Germany, and make the Nawarni podcast.": "TunRW ist eine Studierenden-Community in Aachen. Wir bringen Menschen zusammen, teilen nützliche Infos für Leben und Studium in Deutschland und machen den Nawarni-Podcast.",
    "Events": "Events", "Meetups and gatherings in Aachen, posted on this page.": "Treffen und Veranstaltungen in Aachen, hier gepostet.",
    "News and tips for current and new students.": "Neuigkeiten und Tipps für aktuelle und neue Studierende.",
    "Our podcast for students in Aachen and students coming to Germany.": "Unser Podcast für Studierende in Aachen und für Studierende, die nach Deutschland kommen.",
    "Contact and location": "Kontakt und Standort", "Phone and WhatsApp": "Telefon und WhatsApp", "Copy": "Kopieren", "WhatsApp": "WhatsApp",
    "Email": "E-Mail", "Instagram": "Instagram", "YouTube": "YouTube", "TunRW on YouTube": "TunRW auf YouTube",
    "Event places are shown on each event card above.": "Die Orte stehen auf den Event-Karten oben.", "Open in Maps": "In Karten öffnen",
    "A TunRW podcast": "Ein TunRW-Podcast", "The podcast for students in Aachen and students on their way to Germany.": "Der Podcast für Studierende in Aachen und für Studierende auf dem Weg nach Deutschland.",
    "Watch on YouTube": "Auf YouTube ansehen", "Made for": "Gemacht für", "Students in Aachen": "Studierende in Aachen",
    "Stories and answers from people who study and live here.": "Geschichten und Antworten von Menschen, die hier studieren und leben.",
    "Students coming to Germany": "Studierende auf dem Weg nach Deutschland", "Know what to expect before you arrive.": "Wisse vor der Ankunft, was dich erwartet.",
    "Episodes": "Folgen", "Add an episode (only you see this)": "Folge hinzufügen (nur für dich sichtbar)", "Date": "Datum",
    "Link (https)": "Link (https)", "Description": "Beschreibung", "Preview picture": "Vorschaubild", "Add episode": "Folge hinzufügen",
    "Hats, T-shirts and hoodies with the TunRW logo. Message us to ask about sizes and prices.": "Mützen, T-Shirts und Hoodies mit dem TunRW-Logo. Schreib uns für Größen und Preise.",
    "Add merch (only you see this)": "Merch hinzufügen (nur für dich sichtbar)", "Name": "Name", "Description (optional)": "Beschreibung (optional)",
    "Price (optional, for example 25 EUR)": "Preis (optional, z. B. 25 EUR)", "Add merch": "Merch hinzufügen", "Orders:": "Bestellungen:", "or Instagram": "oder Instagram",
    "Thank you to everyone who supports TunRW.": "Danke an alle, die TunRW unterstützen.", "Add a sponsor (only you see this)": "Sponsor hinzufügen (nur für dich sichtbar)",
    "Sponsor name": "Name des Sponsors", "About the sponsor": "Über den Sponsor", "Website (https, optional)": "Webseite (https, optional)", "Logo": "Logo", "Add sponsor": "Sponsor hinzufügen",
    "Your logo here": "Dein Logo hier", "Want to support TunRW? Get in touch and we will add you to this page.": "Du möchtest TunRW unterstützen? Melde dich bei uns und wir nehmen dich auf diese Seite auf.",
    "Become a sponsor": "Sponsor werden", "Contact": "Kontakt", "Phone": "Telefon", "Call": "Anrufen",
    "Team members only": "Nur für Teammitglieder", "Add a meeting or team info (only you see this)": "Meeting oder Team-Info hinzufügen (nur für dich sichtbar)",
    "Meeting (schedule)": "Meeting (Termin)", "Team info": "Team-Info", "Date (for meetings)": "Datum (für Meetings)", "Time": "Uhrzeit",
    "Place or link": "Ort oder Link", "Details": "Details", "Meeting schedule": "Terminplan",
    "New accounts wait here. Approve each one as Team or Visitor, or reject it.": "Neue Konten warten hier. Genehmige jedes als Team oder Besucher oder lehne es ab.",
    "Close": "Schließen", "Password": "Passwort", "Full name": "Vollständiger Name", "Phone number": "Telefonnummer",
    "Password (8 characters or more)": "Passwort (mindestens 8 Zeichen)", "New accounts start as Visitor. The TunRW admin can upgrade you to Team.": "Neue Konten starten als Besucher. Der TunRW-Admin kann dich zum Team hochstufen.",
    "Supported by": "Unterstützt von", "TunRW Aachen": "TunRW Aachen", "TunRW Aachen home": "TunRW Aachen Startseite", "Pages": "Seiten", "Dark mode": "Dunkelmodus",
    "Previous photos": "Vorherige Fotos", "Next photos": "Nächste Fotos", "Photo gallery": "Fotogalerie", "General assembly": "Mitgliederversammlung",
    "Search by name, email or phone": "Suche nach Name, E-Mail oder Telefon", "Search members": "Mitglieder suchen", "Login or create account": "Anmelden oder Konto erstellen",
    "AOK, our sponsor": "AOK, unser Sponsor", "Footer": "Fußzeile",
    "Vice President": "Vizepräsident", "Home posts and photos": "Start: Beiträge und Fotos", "Nawarni episodes": "Nawarni-Folgen", "Team page": "Team-Seite",
    "Sponsors page": "Sponsoren-Seite", "Merch page": "Merch-Seite", "Manage members": "Mitglieder verwalten",
    "Something went wrong. Try again.": "Etwas ist schiefgelaufen. Versuche es erneut.", "Delete": "Löschen", "Tap again to delete": "Nochmal tippen zum Löschen",
    "Could not delete": "Konnte nicht gelöscht werden", "Instagram link (https)": "Instagram-Link (https)", "Website (https)": "Webseite (https)",
    "Price (optional)": "Preis (optional)", "Edit": "Bearbeiten", "Wide 16:9": "Breit 16:9", "Portrait 4:5": "Hochformat 4:5",
    "Replace photo (optional)": "Foto ersetzen (optional)", "Move photo left / right": "Foto nach links / rechts verschieben", "Move photo up / down": "Foto nach oben / unten verschieben",
    "Save changes": "Änderungen speichern", "Cancel": "Abbrechen", "The link must start with https://": "Der Link muss mit https:// beginnen.",
    "Title is required.": "Titel ist erforderlich.", "Number selected. Copy it.": "Nummer markiert. Bitte kopieren.", "Next event": "Nächstes Event", "Latest event": "Letztes Event",
    "Latest news": "Neueste Nachricht", "View on Instagram": "Auf Instagram ansehen",
    "The site is not connected to Supabase yet. See README.md.": "Die Seite ist noch nicht mit Supabase verbunden. Siehe README.md.",
    "Could not load updates. Try again later.": "Neuigkeiten konnten nicht geladen werden. Versuche es später erneut.", "Loading updates…": "Neuigkeiten werden geladen…",
    "No updates yet. New events and information will appear here.": "Noch keine Neuigkeiten. Neue Events und Infos erscheinen hier.",
    "TunRW photo": "TunRW-Foto", "Sponsor logo": "Sponsor-Logo", "Order on WhatsApp": "Per WhatsApp bestellen",
    "Episodes appear here once Supabase is connected. Watch on YouTube meanwhile.": "Folgen erscheinen hier, sobald Supabase verbunden ist. Schau solange auf YouTube.",
    "Loading episodes…": "Folgen werden geladen…", "The first episode is coming soon.": "Die erste Folge kommt bald.", "Place / link": "Ort / Link",
    "Log in with your approved team account to see this page.": "Melde dich mit deinem freigegebenen Team-Konto an, um diese Seite zu sehen.",
    "Your account is waiting for approval from the TunRW admin.": "Dein Konto wartet auf die Freigabe durch den TunRW-Admin.",
    "Your account does not have team access. Ask the TunRW admin.": "Dein Konto hat keinen Team-Zugriff. Frage den TunRW-Admin.",
    "Loading…": "Laden…", "No meetings scheduled yet.": "Noch keine Meetings geplant.", "No team info yet.": "Noch keine Team-Infos.",
    "No accounts yet.": "Noch keine Konten.", "No member found.": "Kein Mitglied gefunden.", "Visitor": "Besucher", "Reject": "Ablehnen",
    "Roles (titles only, a person can have several):": "Rollen (nur Titel, mehrere möglich):", "Allowed to post or edit (red = allowed, off by default):": "Darf posten oder bearbeiten (rot = erlaubt, standardmäßig aus):",
    "Roles and access": "Rollen und Zugriff", "No name": "Kein Name", "Waiting for approval": "Wartet auf Freigabe", "Team member": "Teammitglied", "Admin": "Admin",
    "Access declined": "Zugriff abgelehnt", "The site is not connected to Supabase yet.": "Die Seite ist noch nicht mit Supabase verbunden.",
    "Logging in…": "Anmeldung läuft…", "Creating account…": "Konto wird erstellt…",
    "Account created. Check your email to confirm it, then log in. The TunRW admin will approve your account.": "Konto erstellt. Du kannst dich jetzt anmelden. Der TunRW-Admin prüft dein Konto.",
    "Choose at least one photo.": "Wähle mindestens ein Foto.", "Show password": "Passwort anzeigen", "Hide password": "Passwort verbergen", "Forgot password?": "Passwort vergessen?",
    "Type your email above first.": "Gib zuerst oben deine E-Mail ein.", "If this email has an account, a reset link is on its way. Check your inbox.": "Falls es ein Konto mit dieser E-Mail gibt, ist ein Link zum Zurücksetzen unterwegs. Prüfe dein Postfach.",
    "New password": "Neues Passwort", "Save new password": "Neues Passwort speichern", "Choose a new password": "Wähle ein neues Passwort", "New password (8 characters or more)": "Neues Passwort (mindestens 8 Zeichen)",
    "Password changed.": "Passwort geändert.", "Notifying the team": "Team wird benachrichtigt", "Sending texts to the team…": "SMS an das Team werden gesendet…",
    "Meeting posted": "Meeting gepostet", "The meeting is posted, but the texts could not be sent.": "Das Meeting ist gepostet, aber die SMS konnten nicht gesendet werden.",
    "Email confirmed": "E-Mail bestätigt", "Link problem": "Link-Problem",
    "Your account is verified. You are now authenticated as a Visitor.": "Dein Konto ist verifiziert. Du bist jetzt als Besucher angemeldet.",
    "This confirmation link is invalid or expired. Create the account again or log in.": "Dieser Bestätigungslink ist ungültig oder abgelaufen. Erstelle das Konto neu oder melde dich an.",
    "Saving…": "Speichern…", "Saved.": "Gespeichert.", "Sending…": "Senden…", "Copied.": "Kopiert.", "Past": "Vergangen", "Meeting": "Meeting", "Info": "Info", "Pending": "Ausstehend", "Rejected": "Abgelehnt",
    "Markdown supported: **bold**, *italic*, - lists, [text](https://link)": "Markdown möglich: **fett**, *kursiv*, - Listen, [Text](https://link)",
    "Google Form link (optional, Info only)": "Google-Formular-Link (optional, nur Info)", "Use HR form": "HR-Formular verwenden",
    "Form": "Formular", "Send answers": "Antworten senden", "Thank you, your answers were sent.": "Danke, deine Antworten wurden gesendet.",
    "You already answered this form.": "Du hast dieses Formular bereits beantwortet.", "Answer again": "Erneut antworten",
    "Please answer: ": "Bitte beantworten: ", "Responses": "Antworten", "No responses yet.": "Noch keine Antworten.", "Reading the form…": "Formular wird gelesen…",
    "Could not read the form.": "Das Formular konnte nicht gelesen werden.", "Choose…": "Auswählen…", "Could not load the form.": "Das Formular konnte nicht geladen werden.",
    "Everyone": "Alle", "Role": "Rolle", "Role (who gets the message)": "Rolle (wer die Nachricht bekommt)", "Media": "Medien", "President": "Pr\u00e4sident", "Treasurer": "Schatzmeister", "Sponsor": "Sponsoring", "Team leader (meetings for own role)": "Teamleiter (Meetings f\u00fcr die eigene Rolle)", "Only team page editors can post info.": "Nur Team-Seiten-Editoren d\u00fcrfen Infos posten.", "You can only post meetings for your own role.": "Du kannst nur Meetings f\u00fcr deine eigene Rolle posten.",
    "Required": "Pflichtfeld", "Your answer": "Deine Antwort", "Member": "Mitglied", "Email confirmed ✓": "E-Mail bestätigt ✓"
  };
  var DEP = [
    [/^Signed in as (.*)$/, function (m) {
      return "Angemeldet als " + m[1].replace(/Team member/g, "Teammitglied").replace(/\bVisitor\b/g, "Besucher").replace(/Waiting for approval/g, "Wartet auf Freigabe").replace(/Access declined/g, "Zugriff abgelehnt");
    }],
    [/^View more \((\d+) more\)$/, function (m) { return "Mehr anzeigen (" + m[1] + " weitere)"; }],
    [/^Texts sent to (\d+) team member\(s\)\.(.*)$/, function (m) { return "SMS an " + m[1] + " Teammitglied(er) gesendet." + m[2].replace("Failed:", "Fehlgeschlagen:"); }],
    [/^The meeting is posted, but the texts failed: (.*)$/, function (m) { return "Das Meeting ist gepostet, aber die SMS sind fehlgeschlagen: " + m[1]; }],
    [/^Open details: (.*)$/, function (m) { return "Details öffnen: " + m[1]; }],
    [/^Hi TunRW, I want to order (.*)$/, function (m) { return "Hallo TunRW, ich möchte bestellen: " + m[1]; }]
  ];
  function T(en) { return LANG === "de" && DE[en] ? DE[en] : en; }
  function tr(raw) {
    var t = raw.replace(/\s+/g, " ").trim();
    if (!t) return null;
    if (Object.prototype.hasOwnProperty.call(DE, t)) return DE[t];
    for (var i = 0; i < DEP.length; i++) { var m = t.match(DEP[i][0]); if (m) return DEP[i][1](m); }
    return null;
  }
  var ours = new WeakMap();
  function doText(n) {
    var raw = n.nodeValue, o = ours.get(n);
    if (o && o === raw) return;
    var p = n.parentElement;
    if (!p || p.closest("script,style,textarea,[data-nt]")) return;
    var d = tr(raw);
    if (d == null) return;
    var lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0];
    var nv = lead + d + trail;
    ours.set(n, nv);
    n.nodeValue = nv;
  }
  var ATTRS = ["placeholder", "aria-label", "title", "alt"];
  function doAttrs(e) {
    ATTRS.forEach(function (a) {
      var v = e.getAttribute && e.getAttribute(a);
      if (!v) return;
      var d = tr(v);
      if (d != null && d !== v) e.setAttribute(a, d);
    });
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    if (root.matches && root.matches("script,style")) return;
    doAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else if (!n.matches("script,style")) doAttrs(n); }
  }
  function startI18n() {
    if (LANG !== "de") return;
    walk(document.body);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        if (m.type === "childList") m.addedNodes.forEach(walk);
        else if (m.type === "characterData") doText(m.target);
        else if (m.type === "attributes") doAttrs(m.target);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  /* ---------- styles ---------- */
  function css() {
    var s = el("style", { text:
      ".md-p{margin:0 0 .65em;overflow-wrap:anywhere}.md>*:last-child{margin-bottom:0}" +
      ".md-h{margin:.8em 0 .35em;font-family:inherit;line-height:1.2;overflow-wrap:anywhere}" +
      ".md-l{margin:0 0 .65em;padding-left:1.3em}.md-l li{margin:.15em 0}" +
      ".md-q{margin:0 0 .65em;padding:.2em 0 .2em .9em;border-left:3px solid var(--red);color:var(--muted,inherit);overflow-wrap:anywhere}" +
      ".md-code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.9em;background:var(--soft,#f7f2f1);padding:.1em .35em;border-radius:5px}" +
      ".md-pre{margin:0 0 .65em;padding:12px;background:var(--soft,#f7f2f1);border-radius:10px;overflow-x:auto;font-size:.88em}" +
      ".md-hr{border:0;border-top:1px solid var(--line,#e8dcdb);margin:.9em 0}" +
      ".mdhint{display:block;margin-top:4px;font-size:.78rem;opacity:.7;font-weight:400}" +
      ".lang-switch{font:inherit;font-weight:700;font-size:.8rem;letter-spacing:.04em;border:1.5px solid var(--line,#e8dcdb);background:transparent;color:inherit;border-radius:999px;padding:6px 11px;cursor:pointer;margin-right:8px;transition:border-color .2s,color .2s}" +
      ".lang-switch:hover{border-color:var(--red);color:var(--red)}" +
      ".contact-box{margin-top:14px;padding-top:14px;border-top:1px solid var(--line,#e8dcdb);display:grid;gap:8px;text-align:left}" +
      ".contact-box h4{margin:0;font-size:.8rem;text-transform:uppercase;letter-spacing:.08em;opacity:.7}" +
      ".contact-box a{font-weight:700;color:var(--red);text-decoration:none;overflow-wrap:anywhere}.contact-box a:hover{text-decoration:underline}" +
      ".contact-box .cb-row{display:flex;gap:8px;flex-wrap:wrap;align-items:baseline}.contact-box .cb-k{min-width:78px;opacity:.7;font-size:.88rem}" +
      ".qform{display:grid;gap:14px;margin-top:18px;padding-top:16px;border-top:1px solid var(--line,#e8dcdb)}" +
      ".qform .q{display:grid;gap:6px}.qform .q>strong{overflow-wrap:anywhere}.qform .q small{opacity:.7}" +
      ".qform .opt{display:flex;gap:8px;align-items:flex-start;font-weight:400}.qform .opt input{width:auto;margin-top:4px;flex:none}" +
      ".qform .scale{display:flex;gap:10px;flex-wrap:wrap}.qform .scale .opt{flex-direction:column;align-items:center;gap:2px}" +
      ".qform input[type=text],.qform input[type=date],.qform input[type=time],.qform select,.qform textarea{width:100%;font:inherit;padding:10px 12px;border:1.5px solid var(--line,#e8dcdb);border-radius:10px;background:var(--paper,#fff);color:inherit}" +
      ".qform textarea{min-height:90px;resize:vertical}" +
      ".qform .resp{border:1px solid var(--line,#e8dcdb);border-radius:10px;padding:8px 12px}.qform .resp summary{cursor:pointer;font-weight:600}.qform .resp p{margin:6px 0 0;overflow-wrap:anywhere}" +
      ".fz-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}"
    });
    document.head.append(s);
  }

  /* ---------- sponsors contact ---------- */
  var PHONE = "+491777269051", PHONE_SHOW = "+49 177 7269051", MAIL = "info.tunrw@gmail.com";
  function contactBlock() {
    var slot = document.querySelector("#sponsGrid .slot");
    if (!slot || slot.querySelector(".contact-box")) return;
    var a = slot.querySelector("a.btn");
    if (a) a.href = "https://wa.me/491777269051?text=" + encodeURIComponent("Hi TunRW, we would like to sponsor you.");
    function row(k, link) { return el("div", { class: "cb-row" }, el("span", { class: "cb-k", text: k }), link); }
    slot.append(el("div", { class: "contact-box" },
      el("h4", { text: "Contact" }),
      row("Phone", el("a", { href: "tel:" + PHONE, text: PHONE_SHOW })),
      row("WhatsApp", el("a", { href: "https://wa.me/" + PHONE.slice(1), target: "_blank", rel: "noopener noreferrer", text: PHONE_SHOW })),
      row("Email", el("a", { href: "mailto:" + MAIL, text: MAIL }))
    ));
  }

  /* ---------- language switch ---------- */
  function langButton() {
    var box = document.querySelector(".actions");
    if (!box || box.querySelector(".lang-switch")) return;
    var b = el("button", { type: "button", class: "lang-switch", "data-nt": "1", text: LANG === "de" ? "EN" : "DE", "aria-label": LANG === "de" ? "Switch to English" : "Auf Deutsch wechseln" });
    b.addEventListener("click", function () {
      try { localStorage.setItem("tunrw-lang", LANG === "de" ? "en" : "de"); } catch (e) { /* ignore */ }
      location.reload();
    });
    box.insertBefore(b, box.firstChild);
  }

  /* ---------- markdown hints under text areas ---------- */
  function hintFor(ta) {
    if (ta.dataset.mdhint) return;
    ta.dataset.mdhint = "1";
    var hnt = el("small", { class: "mdhint", text: T("Markdown supported: **bold**, *italic*, - lists, [text](https://link)") });
    ta.insertAdjacentElement("afterend", hnt);
  }
  function hints(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.tagName === "TEXTAREA") { hintFor(root); return; }
    root.querySelectorAll && root.querySelectorAll("textarea").forEach(hintFor);
  }

  /* ---------- team forms ---------- */
  function sbc() { return window.TUNRW_SB || null; }
  function fnError(r) {
    return Promise.resolve().then(function () {
      var ctx = r.error && r.error.context;
      if (ctx && ctx.json) return ctx.json().then(function (j) { return (j && j.error) || r.error.message; }, function () { return r.error.message; });
      return r.error ? r.error.message : "Error";
    });
  }
  window.TUNRW_MAKEFORM = function (url) {
    var sb = sbc();
    if (!sb) return Promise.reject(new Error("Not connected"));
    return sb.functions.invoke("parse-form", { body: { url: url } }).then(function (r) {
      if (r.error) return fnError(r).then(function (m) { throw new Error(T("Could not read the form.") + " " + m); });
      var f = r.data;
      if (!f || !f.questions || !f.questions.length) throw new Error(T("Could not read the form."));
      return sb.from("forms").insert({ title: f.title, description: f.description || null, questions: f.questions, source_url: url }).select("id").single().then(function (x) {
        if (x.error) throw x.error;
        return x.data.id;
      });
    });
  };
  function teamFormField() {
    var f = document.getElementById("teamForm");
    if (!f || document.getElementById("tFormUrl")) return;
    var submitRow = f.querySelector("button[type=submit]");
    submitRow = submitRow && submitRow.parentElement;
    var inp = el("input", { id: "tFormUrl", type: "url", maxlength: "400", placeholder: "https://docs.google.com/forms/d/e/…/viewform" });
    var hr = el("button", { type: "button", class: "link-btn", text: T("Use HR form") });
    hr.addEventListener("click", function () { inp.value = "https://docs.google.com/forms/d/e/1FAIpQLSdQ8JZZegdSHVTj73BNVHQXTDgrRhQQiOcnmEixMWqTAijyHQ/viewform"; });
    var lab = el("label", { for: "tFormUrl", id: "tFormWrap" }, el("span", { text: T("Google Form link (optional, Info only)") }), inp, hr);
    f.insertBefore(lab, submitRow);
    var kind = document.getElementById("tKind");
    function sync() { lab.hidden = !(kind && kind.value === "info"); }
    if (kind) kind.addEventListener("change", sync);
    sync();
    f.addEventListener("reset", function () { setTimeout(sync, 0); });
  }

  function questionInput(q, idx) {
    var name = "q" + idx, box = el("div", { class: "q" });
    box.append(el("strong", { text: q.title + (q.required ? " *" : "") }));
    if (q.help) box.append(el("small", { text: q.help }));
    var get;
    if (q.type === "short") { var i1 = el("input", { type: "text", maxlength: "500" }); box.append(i1); get = function () { return i1.value.trim(); }; }
    else if (q.type === "long") { var t1 = el("textarea", { maxlength: "3000" }); box.append(t1); get = function () { return t1.value.trim(); }; }
    else if (q.type === "date") { var d1 = el("input", { type: "date" }); box.append(d1); get = function () { return d1.value; }; }
    else if (q.type === "time") { var tm = el("input", { type: "time" }); box.append(tm); get = function () { return tm.value; }; }
    else if (q.type === "dropdown") {
      var sel = el("select", null, el("option", { value: "", text: T("Choose…") }));
      (q.options || []).forEach(function (o) { sel.append(el("option", { value: o, text: o })); });
      box.append(sel); get = function () { return sel.value; };
    } else {
      var multi = q.type === "checkbox", wrap = el("div", { class: q.type === "scale" ? "scale" : "" }), ins = [];
      (q.options || []).forEach(function (o) {
        var inp = el("input", { type: multi ? "checkbox" : "radio", name: name, value: o });
        ins.push(inp);
        wrap.append(el("label", { class: "opt" }, inp, el("span", { text: o })));
      });
      box.append(wrap);
      get = function () {
        var v = ins.filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
        return multi ? v.join(", ") : (v[0] || "");
      };
    }
    return { box: box, get: get, q: q };
  }

  window.TUNRW_FORM = function (x) {
    var sb = sbc();
    if (!x || !x.form_id || !sb) return null;
    var host = el("div", { class: "qform", "data-lenis-prevent": "" }, el("p", { class: "md-p", text: T("Reading the form…") }));
    Promise.all([
      sb.from("forms").select("*").eq("id", x.form_id).single(),
      sb.auth.getSession(),
      sb.rpc("has_access", { a: "team" })
    ]).then(function (res) {
      var fr = res[0], uid = res[1] && res[1].data && res[1].data.session ? res[1].data.session.user.id : null, poster = !!(res[2] && res[2].data);
      if (fr.error || !fr.data) { host.replaceChildren(el("p", { class: "md-p", text: T("Could not load the form.") })); return; }
      var form = fr.data;
      return sb.from("form_responses").select("id,user_id,answers,created_at").eq("form_id", form.id).order("created_at", { ascending: false }).limit(300).then(function (rr) {
        var mine = (rr.data || []).filter(function (r) { return r.user_id === uid; });
        host.replaceChildren(el("h3", { class: "md-h", style: "margin-top:0", text: form.title || T("Form") }));
        if (form.description) host.append(el("div", { class: "md" }, md(form.description)));
        var area = el("div", { style: "display:grid;gap:14px" });
        host.append(area);
        function showForm() {
          area.replaceChildren();
          var fields = (form.questions || []).map(questionInput);
          fields.forEach(function (f) { area.append(f.box); });
          var msg = el("p", { class: "form-msg", role: "status", style: "margin:0" });
          var btn = el("button", { class: "btn btn-red", type: "button", text: T("Send answers") });
          btn.addEventListener("click", function () {
            var answers = [];
            for (var i = 0; i < fields.length; i++) {
              var v = fields[i].get();
              if (fields[i].q.required && !v) { msg.textContent = T("Please answer: ") + fields[i].q.title; return; }
              answers.push({ q: fields[i].q.title, a: v });
            }
            btn.disabled = true; msg.textContent = T("Saving…");
            sb.from("form_responses").insert({ form_id: form.id, answers: answers }).then(function (r) {
              if (r.error) { msg.textContent = r.error.message; btn.disabled = false; return; }
              area.replaceChildren(el("p", { class: "md-p", text: T("Thank you, your answers were sent.") }));
            });
          });
          area.append(btn, msg);
        }
        if (mine.length) {
          var again = el("button", { class: "link-btn", type: "button", text: T("Answer again") });
          again.addEventListener("click", showForm);
          area.append(el("p", { class: "md-p", text: T("You already answered this form.") }), again);
        } else showForm();
        if (poster) {
          var list = rr.data || [];
          var ids = list.map(function (r) { return r.user_id; }).filter(Boolean);
          var box = el("div", { style: "display:grid;gap:8px;margin-top:6px" }, el("h4", { class: "md-h", text: T("Responses") + " (" + list.length + ")" }));
          host.append(box);
          var namesP = ids.length ? sb.from("profiles").select("id,full_name").in("id", ids) : Promise.resolve({ data: [] });
          namesP.then(function (np) {
            var names = {}; ((np && np.data) || []).forEach(function (p) { names[p.id] = p.full_name; });
            if (!list.length) box.append(el("p", { class: "md-p", text: T("No responses yet.") }));
            list.forEach(function (r) {
              var det = el("details", { class: "resp" }, el("summary", { text: (names[r.user_id] || T("Member")) + " · " + new Date(r.created_at).toLocaleDateString(LANG === "de" ? "de-DE" : "en-GB") }));
              (r.answers || []).forEach(function (a) { det.append(el("p", null, el("strong", { text: a.q + ": " }), a.a || "-")); });
              box.append(det);
            });
          });
        }
      });
    }).catch(function () { host.replaceChildren(el("p", { class: "md-p", text: T("Could not load the form.") })); });
    return host;
  };

  /* ---------- start ---------- */
  function init() {
    css();
    langButton();
    contactBlock();
    teamFormField();
    hints(document.body);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) { m.addedNodes.forEach(hints); });
      teamFormField(); contactBlock();
    }).observe(document.body, { childList: true, subtree: true });
    startI18n();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
