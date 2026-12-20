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
    "Make Team": "Zum Team machen", "Make Visitor": "Zum Besucher machen",
    "Manage": "Verwalten",
    "You are subscribed. We sent you a confirmation email (please check your spam folder).": "Du bist angemeldet. Wir haben dir eine Bestätigungs-E-Mail geschickt (bitte auch den Spam-Ordner prüfen).",
    "Get a reminder the day before our events, and news about TunRW. Free, and you can leave any time.": "Erhalte am Tag vorher eine Erinnerung an unsere Events und Neuigkeiten zu TunRW. Kostenlos, jederzeit abbestellbar.",
    "Log in to subscribe": "Zum Abonnieren anmelden", "Unsubscribe": "Abbestellen",
    "Send a message": "Nachricht senden", "What do you want to send?": "Was möchtest du senden?", "Meeting alert to team members": "Meeting-Hinweis an Teammitglieder",
    "Title": "Titel", "Message": "Nachricht", "Date": "Datum", "Time": "Uhrzeit", "Place": "Ort", "Team": "Team", "All team members": "Alle Teammitglieder", "Send": "Senden", "Close": "Schließen",
    "Sent to": "Gesendet an", "No one to send to yet.": "Noch keine Empfänger.", "Please add a title.": "Bitte gib einen Titel ein.", "Not allowed.": "Nicht erlaubt.",
    "Mail is not set up yet.": "E-Mail ist noch nicht eingerichtet.", "Could not send. Try again.": "Senden fehlgeschlagen. Versuche es erneut.", "Only HR sees this button.": "Nur HR sieht diesen Button.",
    "Stay in the loop": "Bleib auf dem Laufenden", "Get a reminder the day before our events, and news about new ones. Free, and you can leave any time.": "Erhalte am Tag vorher eine Erinnerung an unsere Events und Neuigkeiten zu neuen. Kostenlos, jederzeit abbestellbar.",
    "Your email": "Deine E-Mail", "Subscribe": "Abonnieren", "Event reminders": "Event-Erinnerungen", "News about TunRW": "Neuigkeiten zu TunRW",
    "We only use your email for this newsletter. Every email has an unsubscribe link.": "Wir nutzen deine E-Mail nur für diesen Newsletter. Jede E-Mail enthält einen Abmelde-Link.",
    "Please enter a valid email.": "Bitte gib eine gültige E-Mail ein.", "Check your inbox and tap Confirm.": "Schau in dein Postfach und tippe auf Bestätigen.",
    "You are already subscribed.": "Du bist bereits angemeldet.", "Could not subscribe right now. Try again later.": "Anmeldung gerade nicht möglich. Versuche es später erneut.",
    "You are subscribed. Thank you!": "Du bist angemeldet. Danke!", "You are unsubscribed.": "Du bist abgemeldet.", "This link is not valid anymore.": "Dieser Link ist nicht mehr gültig.",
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
    "Team members only": "Nur für Teammitglieder", "Add a meeting or team protocol (only you see this)": "Meeting oder Team-Protokoll hinzufügen (nur für dich sichtbar)",
    "Meeting (schedule)": "Meeting (Termin)", "Team protocols": "Team-Protokolle", "Date (for meetings)": "Datum (für Meetings)", "Time": "Uhrzeit",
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
    "Save changes": "Änderungen speichern", "Cancel": "Abbrechen", "Title under the polaroid": "Titel unter dem Polaroid", "Events": "Events", "Close": "Schließen", "Previous month": "Voriger Monat", "Next month": "Nächster Monat", "Today": "Heute", "Passed event": "Vergangenes Event", "Upcoming event": "Kommendes Event", "No photo yet": "Noch kein Foto", "Not allowed.": "Nicht erlaubt.", "Event title": "Titel", "Date": "Datum", "Time (optional)": "Uhrzeit (optional)", "Place (optional)": "Ort (optional)", "Save event": "Event speichern", "Cancel edit": "Bearbeitung abbrechen", "Add an event (event team only)": "Event hinzufügen (nur Event-Team)", "Edit event": "Event bearbeiten", "Saved.": "Gespeichert.", "Text": "Text", "Save": "Speichern", "Contact": "Kontakt", "Our events": "Unsere Events", "Event calendar": "Event-Kalender", "Moments from our events": "Momente unserer Events", "The TunRW event is made to bring all students and many Tunisians in Aachen together, so they meet each other and have fun.": "Das TunRW-Event bringt alle Studierenden und viele Tunesier in Aachen zusammen, damit sie sich kennenlernen und Spaß haben.", "We have many events like Play Night, Study With Me, Karting, Hiking, Infowochenende and many more.": "Wir haben viele Events wie Play Night, Study With Me, Karting, Wandern, Infowochenende und viele mehr.", "Click a circle to see the event.": "Klicke auf einen Kreis, um das Event zu sehen.", "Click a polaroid to see all photos.": "Klicke auf ein Polaroid, um alle Fotos zu sehen.", "Inventory": "Inventar", "Add an item (team members only)": "Gegenstand hinzufügen (nur Teammitglieder)", "Item name": "Name des Gegenstands", "Details (optional)": "Details (optional)", "Photo": "Foto", "Post item": "Gegenstand posten", "No items yet.": "Noch keine Gegenstände.", "Please add a name.": "Bitte einen Namen angeben.", "Photo must be an image under 10 MB.": "Das Foto muss ein Bild unter 10 MB sein.", "Posted.": "Gepostet.", "Inventory is for team members only.": "Das Inventar ist nur für Teammitglieder.", "RWTH Association (but not exclusive)": "RWTH-Verein (aber nicht exklusiv)", "Students from FH, language schools, Azubis and Alumnis are also welcome.": "Studierende von FHs, Sprachschulen, Azubis und Alumni sind ebenfalls willkommen.", "Founded in 2014": "Gegründet 2014", "It has faced a lot of challenges and overcome many barriers.": "Er hat viele Herausforderungen gemeistert und viele Hürden überwunden.", "Reborn in 2022": "Neugeboren 2022", "We're stronger and more motivated with new goals.": "Wir sind stärker und motivierter mit neuen Zielen.", "Things the team took home after events, like bags and decorations.": "Dinge, die das Team nach Events mitgenommen hat, wie Taschen und Dekoration.", "You can't access this form.": "Du hast keinen Zugriff auf dieses Formular.", "Team leader": "Teamleiter", "Board": "Vorstand", "Sponsors": "Sponsoren", "All teams": "Alle Teams", "Team of this form": "Team dieses Formulars", "Import all team protocol forms": "Alle Team-Protokolle importieren", "Importing": "Importiere", "imported": "importiert", "already there": "schon vorhanden", "Failed:": "Fehlgeschlagen:", "New protocol": "Neues Protokoll", "View only": "Nur Ansicht", "No protocols yet.": "Noch keine Protokolle.", "Print / PDF": "Drucken / PDF", "Save protocol": "Protokoll speichern", "The link must start with https://": "Der Link muss mit https:// beginnen.",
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
    "Loading…": "Laden…", "No meetings scheduled yet.": "Noch keine Meetings geplant.", "No team protocols yet.": "Noch keine Team-Protokolle.",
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
  var PHONE = "+491708249381", PHONE_SHOW = "+49 170 8249381", MAIL = "info.tunrw@gmail.com";
  var SPLOGO = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"20 36 224 46\"><path fill=\"currentColor\" d=\"M130.6 78.1C130.3 78.1 129.6 77.9 129.2 77.8C128.8 77.6 128.1 77.4 127.7 77.3C124.2 76.4 121 73.3 118.6 68.4C115.3 61.6 114.9 61.2 110.9 61.3C108 61.3 108.3 60.9 108.2 64.6C108.1 69.2 108.1 69.2 109.1 69.7C110 70.2 110 71 109.1 71.2C108.2 71.3 101.8 71.1 101.6 70.9C101.2 70.6 101.4 70.2 102 69.8C103.2 69 103.1 70.2 103.1 56.9C103.1 43.9 103.2 44.8 102.2 44.2C101.3 43.6 101.3 43.3 102 42.9C102.5 42.7 114.7 42.6 115.7 42.9C124.7 45.3 126.3 55.2 118.5 59.7C117.2 60.4 117.2 60.5 118.9 61.8C120.4 63 121.4 64.2 122.5 65.8C123.6 67.3 124.2 68.4 124.4 68.8C125.6 71.9 129.7 76.4 131.8 76.9C133.8 77.3 132.7 78.5 130.6 78.1ZM135.8 71C135.3 70.8 134.9 70.3 134.7 69.3C134.6 68.9 134.4 68.2 134.2 67.9C134 67.6 133.8 66.9 133.7 66.5C133.6 66 133.3 65.3 133.2 65C133 64.7 132.8 64 132.7 63.5C132.6 63 132.4 62.3 132.2 62C132 61.7 131.8 61 131.7 60.6C131.6 60.1 131.4 59.5 131.2 59.1C131 58.8 130.8 58.1 130.7 57.6C130.6 57.1 130.3 56.4 130.1 56C129.9 55.6 129.7 54.9 129.6 54.5C129.5 54.1 129.3 53.4 129.2 53.1C129 52.8 128.8 52.2 128.7 51.7C128.6 51.2 128.4 50.5 128.2 50.1C128 49.8 127.8 49.1 127.7 48.6C127.4 47.4 126.9 46.4 125.9 45.4C124.7 44.2 125.1 44.1 129.4 44.1C133.7 44.1 133.9 44.1 132.8 45.1C131.9 46 131.8 47.1 132.8 49.3C133 49.8 133.2 50.5 133.3 50.9C133.3 51.3 133.6 52 133.8 52.4C134 52.9 134.2 53.5 134.3 53.9C134.3 54.3 134.6 54.9 134.8 55.4C135 55.9 135.2 56.6 135.3 57C135.3 57.4 135.5 58.1 135.7 58.5C135.9 58.9 136.2 59.6 136.3 60.1C136.4 61 137.1 62.4 137.4 62.4C137.7 62.4 138.5 60.8 138.6 59.9C138.7 59.4 138.9 58.7 139.1 58.2C139.3 57.7 139.6 57 139.6 56.5C139.7 56.1 140 55.3 140.2 54.8C140.4 54.2 140.6 53.5 140.7 53.2C140.7 52.8 140.9 52.2 141 51.7C141.2 50.8 141.2 50.8 141 50C140.9 49.6 140.7 48.9 140.7 48.6C140.6 48.2 140.5 47.7 140.4 47.5C140 46.6 139.1 45.3 138.9 45.1C138.6 44.8 138.6 44.5 138.8 44.2C139.2 44 145.9 43.9 146.3 44.2C146.8 44.5 146.7 44.7 146.1 45.1C145 45.8 144.9 47.7 145.8 49.7C146 50.1 146.2 50.8 146.3 51.2C146.3 51.7 146.6 52.4 146.8 52.9C147 53.4 147.2 54.2 147.3 54.8C147.4 55.5 147.6 56.2 147.7 56.5C147.9 56.9 148.1 57.6 148.2 58.2C148.4 58.8 148.6 59.7 148.8 60.1C149 60.5 149.2 61.2 149.2 61.6C149.5 63.5 150.4 63.5 150.7 61.7C150.7 61.3 150.9 60.7 151.1 60.3C151.3 59.8 151.6 59.1 151.6 58.7C151.7 58.3 151.9 57.6 152.1 57.1C152.3 56.7 152.6 55.9 152.7 55.5C152.8 55 153 54.4 153.2 54C153.3 53.7 153.6 53 153.7 52.5C153.8 52 154 51.4 154.2 51C154.4 50.7 154.6 50 154.7 49.5C154.8 49 155 48.3 155.2 47.9C155.8 46.6 155.5 45.8 154.3 45.2C152.3 44.3 154.5 43.7 158 44.1C159.4 44.3 159.5 44.4 158.3 45.6C157.6 46.3 157.2 46.9 157.1 47.2C157 47.5 156.8 48 156.7 48.4C156.5 48.8 156.3 49.5 156.2 49.8C156.2 50.2 155.9 50.9 155.8 51.4C155.6 51.9 155.4 52.6 155.3 52.9C155.3 53.2 155.1 53.9 154.9 54.4C154.7 55 154.4 55.8 154.3 56.3C154.2 56.8 154 57.5 153.8 57.8C153.6 58.1 153.4 58.8 153.3 59.3C153.2 59.9 153 60.6 152.8 60.9C152.6 61.2 152.5 61.8 152.4 62.3C152.3 62.7 152 63.5 151.8 63.9C151.6 64.4 151.4 65.1 151.3 65.4C151.3 65.8 151.1 66.4 150.9 66.9C150.7 67.4 150.4 68.1 150.3 68.6C149.6 71.9 147.5 71.6 146.7 68.1C146.6 67.6 146.3 66.9 146.1 66.5C145.9 66.1 145.7 65.4 145.6 64.9C145.6 64.4 145.4 63.7 145.2 63.4C145 63 144.8 62.2 144.7 61.7C144.6 61.2 144.4 60.5 144.2 60.2C144 59.8 143.8 59.1 143.7 58.5C143.6 58 143.4 57.3 143.2 56.9C143.1 56.6 142.8 56 142.8 55.7C142.4 54.4 141.6 55.3 141.3 57.3C141.3 57.7 141.1 58.3 140.9 58.8C140.7 59.3 140.4 60.1 140.3 60.6C140.2 61.1 140 61.9 139.8 62.2C139.6 62.6 139.4 63.4 139.3 63.9C139.2 64.5 139 65.3 138.8 65.7C138.6 66.2 138.4 66.9 138.3 67.5C137.8 69.9 136.8 71.2 135.8 71ZM48.8 70.9C48.1 70.7 48.1 70.4 48.8 69.7C49.8 68.8 49.8 69.8 49.8 57.2C49.8 43.9 50 45.3 47.9 45.1C47.2 45 45.9 44.8 45.1 44.7C40.4 43.7 36.2 44 33.3 45.4C32.2 45.9 32 45.6 32.9 44.6C33.9 43.6 37 42.1 38.6 41.9C42.5 41.4 44.1 41.3 46.2 41.5C46.8 41.6 48.5 41.7 49.9 41.8C51.7 41.9 52.8 42.1 53.7 42.3C54.4 42.5 55.9 42.7 57 42.8C58.1 42.9 59.7 43.2 60.4 43.3C61.6 43.6 62.2 43.7 64.7 43.7C67.8 43.8 67.7 43.8 70.1 43C71.3 42.6 71.5 42.6 71.5 42.8C71.5 43.3 69.6 44.7 68.1 45.2C67.7 45.4 67.1 45.6 66.8 45.7C65.6 46.2 62.1 46.3 55.3 46.2C54.1 46.2 54.2 45.1 54.2 57.7C54.2 70.1 54.1 69 55.2 69.9C55.7 70.4 55.7 70.7 55.2 70.9C54.9 71 49.3 71 48.8 70.9ZM80.7 70.9C80.3 70.6 80.5 70.3 81 70C83 69.1 83 69.3 83 60.9C83 52.1 83 52 81.3 51.1C79.8 50.3 80.4 50 83.8 50C86.7 50 87 50.1 87.9 51.5C88.2 51.8 89.4 53.5 90.6 55.1C91.7 56.7 93.1 58.7 93.7 59.5C95.8 62.6 95.9 62.6 95.9 56.7C95.9 51.8 95.9 51.8 94.9 51.2C93.3 50.3 94.4 49.8 97.9 49.9C99.9 50 100.4 50.7 98.9 51.2C97.2 51.8 97.2 51.7 97.3 60.9C97.3 65.2 97.3 69 97.3 69.5C97.1 71.3 96 71.2 94.9 69.2C94.7 68.9 94 67.9 93.3 66.9C92.6 65.9 91.7 64.6 91.4 64.1C91 63.6 90.3 62.6 89.8 61.9C89.3 61.2 88.6 60.2 88.2 59.6C87.8 58.9 87.1 58 86.7 57.4C86.3 56.9 85.8 56.1 85.5 55.6C83.9 53.3 83.9 53.5 83.9 61.6C83.9 69.4 83.9 69.2 85.1 69.9C85.8 70.3 85.9 70.6 85.5 70.9C85.2 71 81 71 80.7 70.9ZM113.2 59.5C118.1 58 120 52.5 117.4 47.4C116.2 45 114.6 44.2 111.1 44.2C107.9 44.2 108.1 44 108.1 47.6C108.1 49 108.1 52.2 108.1 54.6C108.1 59.2 108.1 59.4 108.7 59.6C109 59.8 112.7 59.7 113.2 59.5ZM57.8 50.2L66.9 50.2L66.9 51.1L65.6 51.5L65.6 64.6C65.9 67.6 67.8 69.4 70.3 69.4C72.8 69.4 74.7 67.8 75.2 64.6L75.2 51.5L73.4 51.1L73.4 50.2L78.9 50.2L78.9 51.1L77 51.5L77 63.8C76.5 68.5 73.6 71.4 70.2 71.4C65.6 71.4 62 69 60.7 65.4C60.3 64.4 60.2 63 60.2 61L60.2 51.5L58.4 51.1Z\"/><rect x=\"166.6\" y=\"42\" width=\".9\" height=\"36\" fill=\"currentColor\" opacity=\".55\"/><path fill=\"#e20a18\" stroke=\"#e20a18\" stroke-width=\"67.2\" stroke-linejoin=\"round\" transform=\"matrix(0.01339 0 0 -0.01440 194.835 70.741)\" d=\"M630 -18C1007 -18 1237 145 1286 440C1323 666 1213 825 895 896L778 922C642 952 589 993 601 1064C612 1130 675 1178 800 1178C931 1178 984 1121 975 1024H1363C1409 1316 1192 1510 831 1510C477 1510 221 1319 175 1036C136 803 275 672 529 616L674 584C833 549 885 507 874 440C862 366 784 314 655 314C499 314 420 387 436 524H52C-8 150 241 -18 630 -18ZM1337 0H1741L1814 442H2038C2378 442 2639 642 2692 962C2745 1280 2558 1490 2226 1490H1584ZM1866 756 1934 1166H2076C2219 1166 2292 1091 2270 962C2249 836 2151 756 2008 756Z\"/><circle cx=\"237.4\" cy=\"60.2\" r=\"3.3\" fill=\"#e20a18\"/></svg>";
  var spShine = null, spLoading = false;
  function spCss() {
    if (document.querySelector("style[data-spx]")) return;
    var s = document.createElement("style"); s.setAttribute("data-spx", "1");
    s.textContent = "#sponsGrid .card[data-dyn]{position:relative;overflow:hidden;border:1px solid color-mix(in srgb,var(--sh,#d7141a) 38%,transparent);box-shadow:0 10px 34px color-mix(in srgb,var(--sh,#d7141a) 16%,transparent);transition:box-shadow .3s,transform .3s}" +
      "#sponsGrid .card[data-dyn]:hover{box-shadow:0 14px 44px color-mix(in srgb,var(--sh,#d7141a) 34%,transparent)}" +
      "#sponsGrid .card[data-dyn]::after{content:'';position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(105deg,transparent 38%,rgba(255,255,255,.14) 47%,color-mix(in srgb,var(--sh,#d7141a) 55%,white) 50%,color-mix(in srgb,var(--sh,#d7141a) 22%,transparent) 54%,transparent 64%);opacity:.55;transform:translateX(-110%);animation:pgShine 5s ease-in-out infinite}" +
      ".sp-shine{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px;font-size:.82rem;font-weight:600;position:relative;z-index:4}.sp-shine input[type=color]{width:34px;height:26px;padding:0;border:1px solid var(--line);border-radius:8px;background:none;cursor:pointer}.sp-shine button{font:inherit;font-size:.78rem;background:none;border:0;color:var(--red);cursor:pointer;text-decoration:underline;padding:0}" +
      "#sponsGrid .slot.sp-box{position:relative;overflow:hidden;align-items:center;justify-content:center;text-align:center;gap:16px;padding:30px 28px;border:1px solid rgba(215,20,26,.28);border-radius:24px;background-image:radial-gradient(120% 140% at 0% 0%,rgba(215,20,26,.16),transparent 55%);box-shadow:0 12px 40px rgba(215,20,26,.12),inset 0 1px 0 rgba(255,255,255,.08)}" +
      "#sponsGrid .slot.sp-box::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 38%,rgba(255,255,255,.20) 48%,rgba(255,255,255,.34) 50%,rgba(215,20,26,.14) 54%,transparent 64%);transform:translateX(-110%);animation:pgShine 5s ease-in-out infinite}" +
      ".sp-logo{display:block;width:min(300px,100%);line-height:0;color:#fff;position:relative;z-index:1}.sp-logo svg{display:block;width:100%;height:auto}[data-theme=light] .sp-logo{color:#1a1414}" +
      ".sp-lead{margin:0;position:relative;z-index:1;font-family:Space Grotesk,Inter,system-ui,sans-serif;font-size:clamp(1.1rem,2.2vw,1.35rem);font-weight:600;line-height:1.4;letter-spacing:-.01em}" +
      ".sp-btn{margin-top:22px;position:relative;z-index:1;overflow:hidden;display:inline-flex;align-items:center;padding:14px 30px;border:0;border-radius:999px;font-family:Space Grotesk,Inter,system-ui,sans-serif;font-size:1rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;text-decoration:none;color:#fff;background:linear-gradient(135deg,#ff3b41 0%,#d7141a 55%,#9c0b10 100%);box-shadow:0 8px 24px rgba(215,20,26,.45),inset 0 1px 0 rgba(255,255,255,.35);transition:transform .2s,box-shadow .2s}.sp-btn:hover{transform:translateY(-2px) scale(1.03);box-shadow:0 12px 32px rgba(215,20,26,.6),inset 0 1px 0 rgba(255,255,255,.4)}" +
      "@media (prefers-reduced-motion:reduce){#sponsGrid .card[data-dyn]::after,#sponsGrid .slot.sp-box::after{animation:none;display:none}}";
    document.head.append(s);
  }
  function spCanEdit() {
    var ps = (typeof profState !== "undefined") ? profState : null, p = ps && ps.profile; if (!p) return false;
    return p.role === "admin" || (p.role === "team" && ((p.teams || []).indexOf("sponsor") > -1 || (p.teams || []).indexOf("hr") > -1));
  }
  function spLoad() {
    var sb = sbc(); if (!sb || spLoading) return; spLoading = true;
    sb.from("sponsors").select("id,name,shine").then(function (r) {
      spLoading = false; if (r.error) { spShine = spShine || {}; return; }
      spShine = {}; (r.data || []).forEach(function (x) { spShine[x.name] = x; });
      spApply(true);
    }, function () { spLoading = false; });
  }
  function spApply(force) {
    var cards = document.querySelectorAll("#sponsGrid .card[data-dyn]"); if (!cards.length) return;
    var edit = spCanEdit();
    cards.forEach(function (c) {
      var nm = (c.querySelector("h3") || {}).textContent || "", row = spShine && spShine[nm];
      if (row && row.shine) c.style.setProperty("--sh", row.shine); else c.style.removeProperty("--sh");
      var ctl = c.querySelector(".sp-shine");
      if (!edit || !row) { if (ctl) ctl.remove(); return; }
      if (ctl && !force) return;
      if (ctl) ctl.remove();
      var inp = el("input", { type: "color", "aria-label": "Shine color" }); inp.value = row.shine || "#d7141a";
      var reset = el("button", { type: "button", text: "Reset" });
      function save(v) {
        row.shine = v; if (v) c.style.setProperty("--sh", v); else c.style.removeProperty("--sh");
        sbc().from("sponsors").update({ shine: v }).eq("id", row.id).then(function () {});
      }
      inp.addEventListener("change", function () { save(inp.value); });
      reset.addEventListener("click", function () { inp.value = "#d7141a"; save(null); });
      var box = el("div", { class: "sp-shine" }); box.append(el("span", { text: "Shine color" }), inp, reset);
      c.append(box);
    });
  }
  function contactBlock() {
    var slot = document.querySelector("#sponsGrid .slot");
    if (!slot) return;
    spCss();
    var a = slot.querySelector("a.btn, a.sp-btn");
    if (a) a.href = "https://wa.me/491708249381?text=" + encodeURIComponent("Hi TunRW, we would like to sponsor you.");
    if (!slot.classList.contains("sp-box") && a) {
      slot.classList.add("sp-box");
      var lg = el("span", { class: "sp-logo", role: "img", "aria-label": "TunRW Sponsors" }); lg.innerHTML = SPLOGO;
      var lead = el("p", { class: "sp-lead", text: "Put your brand next to ours and reach students across Aachen." });
      a.className = "sp-btn"; slot.textContent = ""; slot.append(lg, lead, a);
    }
    if (spShine === null) spLoad(); else spApply(false);
  }

  (function () { var s = document.createElement("style"); s.setAttribute("data-pg", "1"); s.textContent = "article.post{position:relative;overflow:hidden;border-radius:24px;border:1px solid rgba(215,20,26,.28);transition:box-shadow .3s,transform .3s}article.post:hover{box-shadow:0 12px 40px rgba(215,20,26,.3),inset 0 1px 0 rgba(255,255,255,.08)}article.post::after{content:\"\";position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(105deg,transparent 38%,rgba(255,255,255,.18) 48%,rgba(255,255,255,.30) 50%,rgba(215,20,26,.12) 54%,transparent 64%);transform:translateX(-110%)}article.post:hover::after{animation:pgShine 5s ease-in-out infinite}@keyframes pgShine{0%{transform:translateX(-110%)}28%,100%{transform:translateX(110%)}}article.post .pad h3{font-family:\"Space Grotesk\",Inter,system-ui,sans-serif;font-size:clamp(1.25rem,2.4vw,1.55rem);font-weight:700;line-height:1.25;letter-spacing:-.01em}article.post .pad a.btn-red{position:relative;overflow:hidden;display:inline-flex;align-items:center;padding:11px 24px;border:0;border-radius:999px;font-family:\"Space Grotesk\",Inter,system-ui,sans-serif;font-size:.85rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#fff;background:linear-gradient(135deg,#ff3b41 0%,#d7141a 55%,#9c0b10 100%);box-shadow:0 8px 24px rgba(215,20,26,.45),inset 0 1px 0 rgba(255,255,255,.35);transition:transform .2s,box-shadow .2s}article.post .pad a.btn-red::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.55) 50%,transparent 60%);transform:translateX(-120%)}article.post:hover .pad a.btn-red::after{animation:pgShine 5s ease-in-out infinite}article.post .pad a.btn-red:hover{transform:translateY(-2px) scale(1.03);box-shadow:0 12px 32px rgba(215,20,26,.6),inset 0 1px 0 rgba(255,255,255,.4)}@media (prefers-reduced-motion:reduce){article.post::after,article.post .pad a.btn-red::after{animation:none;display:none}}"; document.head.appendChild(s); })();

  (function () {
    var s = document.createElement("style"); s.setAttribute("data-file", ""); s.textContent = "input[type=file]{box-sizing:border-box;max-width:100%;width:auto;padding:6px 14px 6px 6px;border:1.5px dashed var(--line);border-radius:999px;background:var(--soft);color:var(--muted);font-family:inherit;font-size:.88rem;cursor:pointer}input[type=file]::file-selector-button{margin-right:12px;border:0;border-radius:999px;padding:.55rem 1.15rem;font-family:inherit;font-weight:700;font-size:.85rem;color:#fff;background:linear-gradient(135deg,#e5232a,#A80F14);box-shadow:0 4px 12px rgba(215,20,26,.3);cursor:pointer;transition:transform .2s,box-shadow .2s}input[type=file]:hover::file-selector-button{transform:translateY(-1px);box-shadow:0 8px 18px rgba(215,20,26,.45)}input[type=file]:hover{border-color:var(--red)}#profDlg .prow input[type=file]{padding:6px 14px 6px 6px;border:1.5px dashed var(--line)}"; document.head.append(s);
  })();
  (function () { var s = document.createElement("style"); s.setAttribute("data-pg2", "1"); s.textContent = "#merchGrid .card.item,#episodes article.ep{position:relative;overflow:hidden;border:1px solid rgba(215,20,26,.28);transition:box-shadow .3s,transform .3s}#merchGrid .card.item:hover,#episodes article.ep:hover{box-shadow:0 12px 40px rgba(215,20,26,.3),inset 0 1px 0 rgba(255,255,255,.08)}#merchGrid .card.item::after,#episodes article.ep::after{content:\"\";position:absolute;inset:0;z-index:3;pointer-events:none;background:linear-gradient(105deg,transparent 38%,rgba(255,255,255,.18) 48%,rgba(255,255,255,.30) 50%,rgba(215,20,26,.12) 54%,transparent 64%);transform:translateX(-110%)}#merchGrid .card.item:hover::after,#episodes article.ep:hover::after{animation:pgShine 5s ease-in-out infinite}#merchGrid .card.item h3,#episodes article.ep h3{font-family:\"Space Grotesk\",Inter,system-ui,sans-serif;font-weight:700;letter-spacing:-.01em}#merchGrid .card.item a.btn,#episodes article.ep a.btn{border:0;border-radius:999px;font-family:\"Space Grotesk\",Inter,system-ui,sans-serif;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#fff;background:linear-gradient(135deg,#ff3b41 0%,#d7141a 55%,#9c0b10 100%);box-shadow:0 8px 24px rgba(215,20,26,.45),inset 0 1px 0 rgba(255,255,255,.35);transition:transform .2s,box-shadow .2s}#merchGrid .card.item a.btn:hover,#episodes article.ep a.btn:hover{transform:translateY(-2px);box-shadow:0 12px 30px rgba(215,20,26,.6),inset 0 1px 0 rgba(255,255,255,.4)}"; document.head.append(s); })();
  (function () { var s = document.createElement("style"); s.setAttribute("data-pg3", "1"); s.textContent = "#episodes article.ep{border-color:rgba(240,192,42,.3)}#episodes article.ep:hover{box-shadow:0 12px 40px rgba(240,192,42,.28),inset 0 1px 0 rgba(255,255,255,.06)}#episodes article.ep::after{background:linear-gradient(105deg,transparent 38%,rgba(255,255,255,.12) 48%,rgba(240,192,42,.30) 50%,rgba(240,192,42,.10) 54%,transparent 64%)}#episodes article.ep a.btn{color:#0C0A0A;background:linear-gradient(135deg,#ffd95a 0%,#f0c02a 55%,#c99a12 100%);box-shadow:0 8px 24px rgba(240,192,42,.4),inset 0 1px 0 rgba(255,255,255,.5)}#episodes article.ep a.btn:hover{box-shadow:0 12px 30px rgba(240,192,42,.55),inset 0 1px 0 rgba(255,255,255,.5)}"; document.head.append(s); })();
  (function () { var s = document.createElement("style"); s.setAttribute("data-glass", "1"); s.textContent = "html .nav .nav-pill,html[data-theme=dark] .nav .nav-pill{background:linear-gradient(180deg,rgba(255,255,255,.5),rgba(215,20,26,.10) 55%,rgba(255,255,255,.22));-webkit-backdrop-filter:blur(3px) saturate(1.9) brightness(1.08);backdrop-filter:blur(3px) saturate(1.9) brightness(1.08);border:1px solid rgba(255,255,255,.7);box-shadow:inset 0 1px 1px rgba(255,255,255,.95),inset 0 -10px 16px rgba(255,255,255,.2),inset 0 0 0 1px rgba(215,20,26,.18),0 10px 24px rgba(215,20,26,.25),0 2px 6px rgba(20,16,16,.12)}html[data-theme=dark] .nav .nav-pill{background:linear-gradient(180deg,rgba(255,255,255,.3),rgba(215,20,26,.16) 55%,rgba(255,255,255,.1));border-color:rgba(255,255,255,.35);box-shadow:inset 0 1px 1px rgba(255,255,255,.6),inset 0 -10px 16px rgba(255,255,255,.08),0 10px 26px rgba(215,20,26,.35)}.nav-pill::before{content:'';position:absolute;left:10%;right:10%;top:3px;height:42%;border-radius:999px;background:linear-gradient(180deg,rgba(255,255,255,.75),rgba(255,255,255,0));pointer-events:none}html:root .nav a[aria-current=page],html:root .nav a[aria-current=page]:hover,html[data-theme=dark] .nav a[aria-current=page],html[data-theme=dark] .nav a[aria-current=page]:hover{color:var(--ink)}"; document.head.append(s); })();
  /* liquid glass lens on the nav pill */
  (function () {
    var css = "html .nav .nav-pill,html[data-theme=dark] .nav .nav-pill{z-index:2;background:linear-gradient(180deg,rgba(255,255,255,.18),rgba(255,255,255,.02) 60%,rgba(255,255,255,.12));-webkit-backdrop-filter:saturate(1.4);backdrop-filter:saturate(1.4);-webkit-backdrop-filter:url(#tunrwLens) saturate(1.4);backdrop-filter:url(#tunrwLens) saturate(1.4);border:1px solid rgba(255,255,255,.55);box-shadow:inset 0 1px 1px rgba(255,255,255,.9),inset 0 -2px 6px rgba(255,255,255,.25),inset 0 0 14px rgba(255,255,255,.18),0 8px 22px rgba(20,16,16,.22)}" +
      "html[data-theme=dark] .nav .nav-pill{border-color:rgba(255,255,255,.4);box-shadow:inset 0 1px 1px rgba(255,255,255,.7),inset 0 -2px 6px rgba(255,255,255,.15),inset 0 0 14px rgba(255,255,255,.12),0 8px 24px rgba(0,0,0,.5)}" +
      ".nav-pill::before{height:34%;opacity:.55}";
    var st = document.createElement("style"); st.setAttribute("data-lens", "1"); st.textContent = css; document.head.append(st);
    var map = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100" preserveAspectRatio="none">' +
      '<defs><linearGradient id="x" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="rgb(255,0,0)"/><stop offset=".16" stop-color="rgb(128,0,0)"/><stop offset=".84" stop-color="rgb(128,0,0)"/><stop offset="1" stop-color="rgb(0,0,0)"/></linearGradient>' +
      '<linearGradient id="y" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="rgb(0,255,0)"/><stop offset=".22" stop-color="rgb(0,128,0)"/><stop offset=".78" stop-color="rgb(0,128,0)"/><stop offset="1" stop-color="rgb(0,0,0)"/></linearGradient></defs>' +
      '<rect width="100" height="100" fill="#000"/><rect width="100" height="100" fill="url(#x)" style="mix-blend-mode:screen"/><rect width="100" height="100" fill="url(#y)" style="mix-blend-mode:screen"/></svg>';
    var host = document.createElement("div");
    host.setAttribute("aria-hidden", "true"); host.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    host.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><filter id="tunrwLens" filterUnits="userSpaceOnUse" x="0" y="0" width="100" height="40" color-interpolation-filters="sRGB"><feImage id="tunrwLensMap" href="data:image/svg+xml;utf8,' + encodeURIComponent(map) + '" x="0" y="0" width="100" height="40" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="8" xChannelSelector="R" yChannelSelector="G"/></filter></svg>';
    document.body.append(host);
    var f = host.querySelector("filter"), fi = host.querySelector("feImage"), lw = 0, lh = 0;
    (function tick() {
      var p = document.querySelector(".nav-pill");
      if (p) {
        var r = p.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
        if (w && h && (w !== lw || h !== lh)) {
          lw = w; lh = h;
          [f, fi].forEach(function (n) { n.setAttribute("width", w); n.setAttribute("height", h); });
        }
      }
      requestAnimationFrame(tick);
    })();
  })();
  /* ---------- newsletter ---------- */
  function newsletterBlock() {
    var cfg = window.TUNRW_CONFIG || {};
    var anchor = document.getElementById("contact");
    if (!anchor || !cfg.supabaseUrl || document.getElementById("newsletter")) return;
    var st = el("style", { "data-nt": "1" });
    st.textContent = "#newsletter .nl{display:grid;gap:16px;max-width:560px;justify-items:start;position:relative;z-index:1}#newsletter .nl-msg{font-weight:600;min-height:1.2em}#newsletter .nl-logo{position:absolute;top:26px;right:30px;width:min(320px,36%);color:#fff;z-index:1;line-height:0}#newsletter .nl-logo svg{display:block;width:100%;height:auto}[data-theme=light] #newsletter .nl-logo{color:#1a1414}@media (max-width:1000px){#newsletter .nl-logo{position:static;display:block;width:220px;max-width:100%;margin:0 0 18px}}#newsletter .nl-card{position:relative;overflow:hidden;padding:34px 32px;border-radius:24px;border:1px solid rgba(215,20,26,.28);box-shadow:0 12px 40px rgba(215,20,26,.12),inset 0 1px 0 rgba(255,255,255,.08);background-image:radial-gradient(120% 140% at 0% 0%,rgba(215,20,26,.16),transparent 55%)}#newsletter .nl-card::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 38%,rgba(255,255,255,.20) 48%,rgba(255,255,255,.34) 50%,rgba(215,20,26,.14) 54%,transparent 64%);transform:translateX(-110%);animation:nlShine 5s ease-in-out infinite}@keyframes nlShine{0%{transform:translateX(-110%)}28%,100%{transform:translateX(110%)}}#newsletter .nl-lead{margin:0;font-family:\"Space Grotesk\",Inter,system-ui,sans-serif;font-size:clamp(1.15rem,2.6vw,1.45rem);font-weight:600;line-height:1.4;letter-spacing:-.01em}#newsletter .nl-btn{position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:10px;padding:14px 30px;border:0;border-radius:999px;font-family:\"Space Grotesk\",Inter,system-ui,sans-serif;font-size:1rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#fff;cursor:pointer;background:linear-gradient(135deg,#ff3b41 0%,#d7141a 55%,#9c0b10 100%);box-shadow:0 8px 24px rgba(215,20,26,.45),inset 0 1px 0 rgba(255,255,255,.35);transition:transform .2s,box-shadow .2s}#newsletter .nl-btn::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.55) 50%,transparent 60%);transform:translateX(-120%);animation:nlShine 5s ease-in-out infinite}#newsletter .nl-btn:hover{transform:translateY(-2px) scale(1.03);box-shadow:0 12px 32px rgba(215,20,26,.6),inset 0 1px 0 rgba(255,255,255,.4)}#newsletter .nl-btn:active{transform:scale(.98)}#newsletter .nl-btn:disabled{opacity:.7;cursor:default;transform:none}#newsletter .nl-btn.nl-off{background:rgba(128,128,128,.22);box-shadow:inset 0 0 0 1px rgba(128,128,128,.4);color:inherit}#newsletter .nl-btn.nl-off::after{display:none}@media (prefers-reduced-motion:reduce){#newsletter .nl-card::after,#newsletter .nl-btn::after{animation:none;display:none}}";
    document.head.appendChild(st);
    var sec = el("div", { class: "sec wrap", id: "newsletter" });
    var head = el("div", { class: "sec-head" }); head.appendChild(el("h2", { text: T("Stay in the loop") })); sec.appendChild(head);
    var card = el("div", { class: "card nl-card" });
    var body = el("div", { class: "nl", id: "nlBody" });
    var flash = "";
    var m = /[?&]nl=(\w+)/.exec(location.search);
    if (m) flash = T(m[1] === "bye" ? "You are unsubscribed." : "This link is not valid anymore.");
    var lg = el("span", { class: "nl-logo", role: "img", "aria-label": "TunRW News" }); lg.innerHTML = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"20 36 224 46\"><path fill=\"currentColor\" d=\"M130.6 78.1C130.3 78.1 129.6 77.9 129.2 77.8C128.8 77.6 128.1 77.4 127.7 77.3C124.2 76.4 121 73.3 118.6 68.4C115.3 61.6 114.9 61.2 110.9 61.3C108 61.3 108.3 60.9 108.2 64.6C108.1 69.2 108.1 69.2 109.1 69.7C110 70.2 110 71 109.1 71.2C108.2 71.3 101.8 71.1 101.6 70.9C101.2 70.6 101.4 70.2 102 69.8C103.2 69 103.1 70.2 103.1 56.9C103.1 43.9 103.2 44.8 102.2 44.2C101.3 43.6 101.3 43.3 102 42.9C102.5 42.7 114.7 42.6 115.7 42.9C124.7 45.3 126.3 55.2 118.5 59.7C117.2 60.4 117.2 60.5 118.9 61.8C120.4 63 121.4 64.2 122.5 65.8C123.6 67.3 124.2 68.4 124.4 68.8C125.6 71.9 129.7 76.4 131.8 76.9C133.8 77.3 132.7 78.5 130.6 78.1ZM135.8 71C135.3 70.8 134.9 70.3 134.7 69.3C134.6 68.9 134.4 68.2 134.2 67.9C134 67.6 133.8 66.9 133.7 66.5C133.6 66 133.3 65.3 133.2 65C133 64.7 132.8 64 132.7 63.5C132.6 63 132.4 62.3 132.2 62C132 61.7 131.8 61 131.7 60.6C131.6 60.1 131.4 59.5 131.2 59.1C131 58.8 130.8 58.1 130.7 57.6C130.6 57.1 130.3 56.4 130.1 56C129.9 55.6 129.7 54.9 129.6 54.5C129.5 54.1 129.3 53.4 129.2 53.1C129 52.8 128.8 52.2 128.7 51.7C128.6 51.2 128.4 50.5 128.2 50.1C128 49.8 127.8 49.1 127.7 48.6C127.4 47.4 126.9 46.4 125.9 45.4C124.7 44.2 125.1 44.1 129.4 44.1C133.7 44.1 133.9 44.1 132.8 45.1C131.9 46 131.8 47.1 132.8 49.3C133 49.8 133.2 50.5 133.3 50.9C133.3 51.3 133.6 52 133.8 52.4C134 52.9 134.2 53.5 134.3 53.9C134.3 54.3 134.6 54.9 134.8 55.4C135 55.9 135.2 56.6 135.3 57C135.3 57.4 135.5 58.1 135.7 58.5C135.9 58.9 136.2 59.6 136.3 60.1C136.4 61 137.1 62.4 137.4 62.4C137.7 62.4 138.5 60.8 138.6 59.9C138.7 59.4 138.9 58.7 139.1 58.2C139.3 57.7 139.6 57 139.6 56.5C139.7 56.1 140 55.3 140.2 54.8C140.4 54.2 140.6 53.5 140.7 53.2C140.7 52.8 140.9 52.2 141 51.7C141.2 50.8 141.2 50.8 141 50C140.9 49.6 140.7 48.9 140.7 48.6C140.6 48.2 140.5 47.7 140.4 47.5C140 46.6 139.1 45.3 138.9 45.1C138.6 44.8 138.6 44.5 138.8 44.2C139.2 44 145.9 43.9 146.3 44.2C146.8 44.5 146.7 44.7 146.1 45.1C145 45.8 144.9 47.7 145.8 49.7C146 50.1 146.2 50.8 146.3 51.2C146.3 51.7 146.6 52.4 146.8 52.9C147 53.4 147.2 54.2 147.3 54.8C147.4 55.5 147.6 56.2 147.7 56.5C147.9 56.9 148.1 57.6 148.2 58.2C148.4 58.8 148.6 59.7 148.8 60.1C149 60.5 149.2 61.2 149.2 61.6C149.5 63.5 150.4 63.5 150.7 61.7C150.7 61.3 150.9 60.7 151.1 60.3C151.3 59.8 151.6 59.1 151.6 58.7C151.7 58.3 151.9 57.6 152.1 57.1C152.3 56.7 152.6 55.9 152.7 55.5C152.8 55 153 54.4 153.2 54C153.3 53.7 153.6 53 153.7 52.5C153.8 52 154 51.4 154.2 51C154.4 50.7 154.6 50 154.7 49.5C154.8 49 155 48.3 155.2 47.9C155.8 46.6 155.5 45.8 154.3 45.2C152.3 44.3 154.5 43.7 158 44.1C159.4 44.3 159.5 44.4 158.3 45.6C157.6 46.3 157.2 46.9 157.1 47.2C157 47.5 156.8 48 156.7 48.4C156.5 48.8 156.3 49.5 156.2 49.8C156.2 50.2 155.9 50.9 155.8 51.4C155.6 51.9 155.4 52.6 155.3 52.9C155.3 53.2 155.1 53.9 154.9 54.4C154.7 55 154.4 55.8 154.3 56.3C154.2 56.8 154 57.5 153.8 57.8C153.6 58.1 153.4 58.8 153.3 59.3C153.2 59.9 153 60.6 152.8 60.9C152.6 61.2 152.5 61.8 152.4 62.3C152.3 62.7 152 63.5 151.8 63.9C151.6 64.4 151.4 65.1 151.3 65.4C151.3 65.8 151.1 66.4 150.9 66.9C150.7 67.4 150.4 68.1 150.3 68.6C149.6 71.9 147.5 71.6 146.7 68.1C146.6 67.6 146.3 66.9 146.1 66.5C145.9 66.1 145.7 65.4 145.6 64.9C145.6 64.4 145.4 63.7 145.2 63.4C145 63 144.8 62.2 144.7 61.7C144.6 61.2 144.4 60.5 144.2 60.2C144 59.8 143.8 59.1 143.7 58.5C143.6 58 143.4 57.3 143.2 56.9C143.1 56.6 142.8 56 142.8 55.7C142.4 54.4 141.6 55.3 141.3 57.3C141.3 57.7 141.1 58.3 140.9 58.8C140.7 59.3 140.4 60.1 140.3 60.6C140.2 61.1 140 61.9 139.8 62.2C139.6 62.6 139.4 63.4 139.3 63.9C139.2 64.5 139 65.3 138.8 65.7C138.6 66.2 138.4 66.9 138.3 67.5C137.8 69.9 136.8 71.2 135.8 71ZM48.8 70.9C48.1 70.7 48.1 70.4 48.8 69.7C49.8 68.8 49.8 69.8 49.8 57.2C49.8 43.9 50 45.3 47.9 45.1C47.2 45 45.9 44.8 45.1 44.7C40.4 43.7 36.2 44 33.3 45.4C32.2 45.9 32 45.6 32.9 44.6C33.9 43.6 37 42.1 38.6 41.9C42.5 41.4 44.1 41.3 46.2 41.5C46.8 41.6 48.5 41.7 49.9 41.8C51.7 41.9 52.8 42.1 53.7 42.3C54.4 42.5 55.9 42.7 57 42.8C58.1 42.9 59.7 43.2 60.4 43.3C61.6 43.6 62.2 43.7 64.7 43.7C67.8 43.8 67.7 43.8 70.1 43C71.3 42.6 71.5 42.6 71.5 42.8C71.5 43.3 69.6 44.7 68.1 45.2C67.7 45.4 67.1 45.6 66.8 45.7C65.6 46.2 62.1 46.3 55.3 46.2C54.1 46.2 54.2 45.1 54.2 57.7C54.2 70.1 54.1 69 55.2 69.9C55.7 70.4 55.7 70.7 55.2 70.9C54.9 71 49.3 71 48.8 70.9ZM80.7 70.9C80.3 70.6 80.5 70.3 81 70C83 69.1 83 69.3 83 60.9C83 52.1 83 52 81.3 51.1C79.8 50.3 80.4 50 83.8 50C86.7 50 87 50.1 87.9 51.5C88.2 51.8 89.4 53.5 90.6 55.1C91.7 56.7 93.1 58.7 93.7 59.5C95.8 62.6 95.9 62.6 95.9 56.7C95.9 51.8 95.9 51.8 94.9 51.2C93.3 50.3 94.4 49.8 97.9 49.9C99.9 50 100.4 50.7 98.9 51.2C97.2 51.8 97.2 51.7 97.3 60.9C97.3 65.2 97.3 69 97.3 69.5C97.1 71.3 96 71.2 94.9 69.2C94.7 68.9 94 67.9 93.3 66.9C92.6 65.9 91.7 64.6 91.4 64.1C91 63.6 90.3 62.6 89.8 61.9C89.3 61.2 88.6 60.2 88.2 59.6C87.8 58.9 87.1 58 86.7 57.4C86.3 56.9 85.8 56.1 85.5 55.6C83.9 53.3 83.9 53.5 83.9 61.6C83.9 69.4 83.9 69.2 85.1 69.9C85.8 70.3 85.9 70.6 85.5 70.9C85.2 71 81 71 80.7 70.9ZM113.2 59.5C118.1 58 120 52.5 117.4 47.4C116.2 45 114.6 44.2 111.1 44.2C107.9 44.2 108.1 44 108.1 47.6C108.1 49 108.1 52.2 108.1 54.6C108.1 59.2 108.1 59.4 108.7 59.6C109 59.8 112.7 59.7 113.2 59.5ZM57.8 50.2L66.9 50.2L66.9 51.1L65.6 51.5L65.6 64.6C65.9 67.6 67.8 69.4 70.3 69.4C72.8 69.4 74.7 67.8 75.2 64.6L75.2 51.5L73.4 51.1L73.4 50.2L78.9 50.2L78.9 51.1L77 51.5L77 63.8C76.5 68.5 73.6 71.4 70.2 71.4C65.6 71.4 62 69 60.7 65.4C60.3 64.4 60.2 63 60.2 61L60.2 51.5L58.4 51.1Z\"/><rect x=\"166.6\" y=\"42\" width=\".9\" height=\"36\" fill=\"currentColor\" opacity=\".55\"/><path fill=\"#e20a18\" stroke=\"#e20a18\" stroke-width=\"103.8\" stroke-linejoin=\"round\" transform=\"matrix(0.00867 0 0 -0.01440 175.974 70.741)\" d=\"M3 0H419L509 544C525 642 542 806 558 977C603 810 639 695 706 544L947 0H1387L1634 1490H1218L1127 944C1109 835 1092 652 1077 500C1043 669 1002 782 948 905L690 1490H250ZM1549 0H2619L2673 326H2007L2051 594H2665L2718 912H2104L2146 1164H2816L2870 1490H1796ZM3138 0H3595L3844 607C3890 718 3926 841 3963 964C3960 840 3959 717 3967 607L4015 0H4472L5114 1490H4662L4446 912C4393 772 4342 599 4293 436C4293 452 4293 468 4294 484C4296 633 4298 786 4290 912L4254 1490H3850L3622 912C3566 771 3512 596 3460 431C3460 446 3460 461 3461 475C3466 627 3470 783 3465 912L3442 1490H2990ZM5606 -18C5983 -18 6213 145 6262 440C6299 666 6189 825 5871 896L5754 922C5618 952 5565 993 5577 1064C5588 1130 5651 1178 5776 1178C5907 1178 5960 1121 5951 1024H6339C6385 1316 6168 1510 5807 1510C5453 1510 5197 1319 5151 1036C5112 803 5251 672 5505 616L5650 584C5809 549 5861 507 5850 440C5838 366 5760 314 5631 314C5475 314 5396 387 5412 524H5028C4968 150 5217 -18 5606 -18Z\"/><circle cx=\"237.4\" cy=\"60.2\" r=\"3.3\" fill=\"#e20a18\"/></svg>"; card.appendChild(lg); card.appendChild(body); sec.appendChild(card);
    anchor.parentNode.insertBefore(sec, anchor);
    function call(token, on) {
      return fetch(cfg.supabaseUrl + "/functions/v1/newsletter?a=me", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: cfg.supabaseKey, Authorization: "Bearer " + token },
        body: JSON.stringify({ on: on })
      }).then(function (r) { return r.json().catch(function () { return {}; }); });
    }
    function draw(session, subscribed, note) {
      body.textContent = "";
      body.appendChild(el("p", { text: T("Get a reminder the day before our events, and news about TunRW. Free, and you can leave any time."), class: "nl-lead", style: "margin:0" }));
      var msg = el("div", { class: "nl-msg", role: "status", "aria-live": "polite", text: note || "" });
      var b;
      if (!session) {
        b = el("button", { type: "button", class: "nl-btn", text: T("Log in to subscribe") });
        b.addEventListener("click", function () {
          var l = Array.prototype.slice.call(document.querySelectorAll("button,a")).filter(function (x) { return /^(Login|Anmelden)$/.test(x.textContent.trim()); })[0];
          if (l) l.click();
        });
      } else {
        b = el("button", { type: "button", class: subscribed ? "nl-btn nl-off" : "nl-btn", text: T(subscribed ? "Unsubscribe" : "Subscribe") });
        b.addEventListener("click", function () {
          b.disabled = true; msg.textContent = "...";
          call(session.access_token, !subscribed).then(function (d) {
            if (d && d.ok) draw(session, !!d.subscribed, T(d.subscribed ? "You are subscribed. We sent you a confirmation email (please check your spam folder)." : "You are unsubscribed."));
            else { b.disabled = false; msg.textContent = T("Could not subscribe right now. Try again later."); }
          }).catch(function () { b.disabled = false; msg.textContent = T("Could not subscribe right now. Try again later."); });
        });
        if (subscribed && !note) msg.textContent = T("You are subscribed. Thank you!");
      }
      body.appendChild(b); body.appendChild(msg);
    }
    function refresh() {
      var sb = sbc(); if (!sb) return;
      sb.auth.getSession().then(function (r) {
        var s = r.data && r.data.session;
        if (!s) { draw(null, false, flash); flash = ""; return; }
        return call(s.access_token, null).then(function (d) { draw(s, !!(d && d.subscribed), flash); flash = ""; });
      }).catch(function () { /* ignore */ });
    }
    draw(null, false, flash);
    var tries = 0, h = setInterval(function () {
      var sb = sbc();
      if (sb) {
        clearInterval(h);
        refresh();
        try { var _u1; sb.auth.onAuthStateChange(function (e, s) { var u = s && s.user && s.user.id; if (_u1 !== undefined && u === _u1 && e !== "USER_UPDATED") return; _u1 = u; setTimeout(refresh, 400); }); } catch (e) { /* ignore */ }
      } else if (++tries > 40) clearInterval(h);
    }, 500);
  }

  /* ---------- HR send tool ---------- */
  var nlHrOk = false;
  function nlHrCheck() {
    var sb = sbc(), host = document.querySelector("#newsletter .card");
    if (!sb || !host) return;
    sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) return null;
      return sb.from("profiles").select("role,teams").eq("id", s.user.id).maybeSingle();
    }).then(function (r) {
      var p = r && r.data;
      nlHrOk = !!p && (p.role === "admin" || (p.role === "team" && (p.teams || []).indexOf("hr") > -1));
      var b = document.getElementById("hrSendBtn");
      if (!nlHrOk) { if (b) b.remove(); return; }
      if (b) return;
      b = el("button", { type: "button", id: "hrSendBtn", class: "btn btn-ghost", "data-nt": "1", text: T("Send a message"), style: "display:flex;margin:14px 0 0 auto" });
      b.addEventListener("click", hrDialog);
      host.appendChild(b);
    }).catch(function () { /* ignore */ });
  }
  function nlHrWatch() {
    var tries = 0, h = setInterval(function () {
      var sb = sbc();
      if (sb) {
        clearInterval(h);
        nlHrCheck();
        try { var _u2; sb.auth.onAuthStateChange(function (e, s) { var u = s && s.user && s.user.id; if (_u2 !== undefined && u === _u2 && e !== "USER_UPDATED") return; _u2 = u; setTimeout(nlHrCheck, 400); }); } catch (e) { /* ignore */ }
      } else if (++tries > 40) clearInterval(h);
    }, 500);
  }
  function hrDialog() {
    if (!nlHrOk || document.getElementById("hrSendBox")) return;
    var cfg = window.TUNRW_CONFIG || {};
    var ov = el("div", { id: "hrSendBox", "data-nt": "1", role: "dialog", "aria-modal": "true", style: "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px" });
    var box = el("form", { novalidate: "novalidate", style: "background:var(--paper);color:var(--ink);border:1px solid var(--line);border-radius:18px;padding:20px;width:100%;max-width:460px;max-height:90vh;overflow:auto;display:grid;gap:10px" });
    var fs = "padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:inherit;width:100%";
    box.appendChild(el("h3", { text: T("Send a message"), style: "margin:0" }));
    box.appendChild(el("div", { text: T("What do you want to send?"), style: "font-weight:600" }));
    var kinds = [["events", "Event reminders"], ["news", "News about TunRW"], ["meeting", "Meeting alert to team members"]], kind = "events", radios = [];
    kinds.forEach(function (k, i) {
      var l = el("label", { style: "display:flex;gap:8px;align-items:center" });
      var r = el("input", { type: "radio", name: "hrkind", value: k[0] }); if (!i) r.checked = true;
      r.addEventListener("change", function () { kind = k[0]; sync(); });
      l.appendChild(r); l.appendChild(document.createTextNode(T(k[1]))); box.appendChild(l); radios.push(r);
    });
    function field(label, node) { var w = el("label", { style: "display:grid;gap:4px;font-size:14px" }); w.appendChild(document.createTextNode(T(label))); w.appendChild(node); box.appendChild(w); return w; }
    var title = el("input", { type: "text", maxlength: "120", style: fs }); field("Title", title);
    var msg = el("textarea", { rows: "4", maxlength: "2000", style: fs, "data-nt": "1" }); field("Message", msg);
    var team = el("select", { style: fs });
    team.appendChild(el("option", { value: "all", text: T("All team members") }));
    Object.keys(TEAM_NAMES).forEach(function (k) { team.appendChild(el("option", { value: k, text: TEAM_NAMES[k] })); });
    var wTeam = field("Team", team);
    var date = el("input", { type: "date", style: fs }), time = el("input", { type: "text", maxlength: "40", placeholder: "18:00", style: fs }), place = el("input", { type: "text", maxlength: "120", style: fs });
    var wDate = field("Date", date), wTime = field("Time", time), wPlace = field("Place", place);
    function sync() { wTeam.style.display = kind === "meeting" ? "" : "none"; var d = kind === "news" ? "none" : ""; wDate.style.display = d; wTime.style.display = d; wPlace.style.display = d; }
    sync();
    var out = el("div", { role: "status", "aria-live": "polite", style: "font-weight:600;min-height:1.2em" }); box.appendChild(out);
    var row = el("div", { style: "display:flex;gap:8px;justify-content:flex-end" });
    var close = el("button", { type: "button", class: "btn btn-ghost", text: T("Close") });
    var send = el("button", { type: "submit", class: "btn btn-red", text: T("Send") });
    row.appendChild(close); row.appendChild(send); box.appendChild(row);
    function shut() { ov.remove(); }
    close.addEventListener("click", shut);
    ov.addEventListener("click", function (e) { if (e.target === ov) shut(); });
    box.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!title.value.trim()) { out.textContent = T("Please add a title."); return; }
      var sb = sbc(); if (!sb) return;
      send.disabled = true; out.textContent = "...";
      sb.auth.getSession().then(function (r) {
        var s = r.data && r.data.session; if (!s) throw new Error("auth");
        return fetch(cfg.supabaseUrl + "/functions/v1/newsletter?a=send", {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: cfg.supabaseKey, Authorization: "Bearer " + s.access_token },
          body: JSON.stringify({ kind: kind, title: title.value.trim(), message: msg.value.trim(), date: date.value, time: time.value.trim(), place: place.value.trim(), team: team.value })
        });
      }).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (d) {
        if (d && d.ok) out.textContent = d.total ? T("Sent to") + " " + d.sent + "/" + d.total : T("No one to send to yet.");
        else out.textContent = T(d && d.error === "forbidden" ? "Not allowed." : d && d.error === "mail" ? "Mail is not set up yet." : "Could not send. Try again.");
      }).catch(function () { out.textContent = T("Could not send. Try again."); }).then(function () { send.disabled = false; });
    });
    document.addEventListener("keydown", function esc1(e) { if (e.key === "Escape") { shut(); document.removeEventListener("keydown", esc1); } });
    ov.appendChild(box); document.body.appendChild(ov); title.focus();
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
  var TEAM_NAMES = { nawarni: "Nawarni", media: "Media", events: "Events", sponsor: "Sponsors", ga: "GA", hr: "HR", board: "Board" };
  var G = "https://docs.google.com/forms/d/e/";
  var PROTOCOLS = [
    ["nawarni", G + "1FAIpQLSfoqsax6Zsb1FHtk4qGgTA7BJsSXNv-JSv4SZVZ7BZFTDWCUQ/viewform"],
    ["media", G + "1FAIpQLSc47mSK8ryz-22H31KEZTTrk79AWuF7VNydNN_2UkHfe08qxA/viewform"],
    ["events", G + "1FAIpQLSffAizPLwR7HUgKSA994Jk122SedW9XDLndNx-STjcmMaQJCQ/viewform"],
    ["sponsor", G + "1FAIpQLSc9KVt1T7WEtcjxGwgE9xNN-btQ640mNn7lQUpibyssV8S4RQ/viewform"],
    ["ga", G + "1FAIpQLSdQ8JZZegdSHVTj73BNVHQXTDgrRhQQiOcnmEixMWqTAijyHQ/viewform"],
    ["hr", G + "1FAIpQLSdiB8QrtSMm8Scl2_ZWAJI8-jQIq0F5yeachNh0RJJdQHDomg/viewform"]
  ];
  function tname(k) { return T(TEAM_NAMES[k] || k || ""); }

  function makeForm2(url, team) {
    var sb = sbc();
    if (!sb) return Promise.reject(new Error("Not connected"));
    return sb.functions.invoke("parse-form", { body: { url: url } }).then(function (r) {
      if (r.error) return fnError(r).then(function (m) { throw new Error(T("Could not read the form.") + " " + m); });
      var f = r.data;
      if (!f || !f.questions || !f.questions.length) throw new Error(T("Could not read the form."));
      return sb.from("forms").insert({ title: team === "board" ? "Protocol Board" : f.title, description: f.description || null, questions: f.questions, source_url: url, team: team || null }).select("id,title").single().then(function (x) {
        if (x.error) throw x.error;
        return x.data;
      });
    });
  }
  window.TUNRW_MAKEFORM = function (url, team) { return makeForm2(url, team).then(function (f) { return f.id; }); };

  function importAll(msg) {
    var sb = sbc(), done = 0, kept = 0, fails = [], chain = Promise.resolve();
    PROTOCOLS.forEach(function (p) {
      chain = chain.then(function () {
        msg.textContent = T("Importing") + " " + tname(p[0]) + "…";
        return sb.from("forms").select("id,title").eq("source_url", p[1]).eq("team", p[0]).limit(1).then(function (ex) {
          if (ex.data && ex.data.length) return ex.data[0];
          return makeForm2(p[1], p[0]);
        }).then(function (f) {
          return sb.from("team_items").select("id").eq("form_id", f.id).limit(1).then(function (c) {
            if (c.data && c.data.length) { kept++; return; }
            return sb.from("team_items").insert({ kind: "info", title: f.title, team: p[0], form_id: f.id }).then(function (r) {
              if (r.error) throw r.error;
              done++;
            });
          });
        }).catch(function (e) { fails.push(tname(p[0]) + ": " + ((e && e.message) || e)); });
      });
    });
    return chain.then(function () {
      msg.textContent = done + " " + T("imported") + ", " + kept + " " + T("already there") + "." + (fails.length ? " " + T("Failed:") + " " + fails.join("; ") : "");
      if (done) setTimeout(function () { location.reload(); }, 1500);
    });
  }

  function teamFormField() {
    var f = document.getElementById("teamForm");
    if (!f || document.getElementById("tFormUrl")) return;
    var submitRow = f.querySelector("button[type=submit]");
    submitRow = submitRow && submitRow.parentElement;
    var inp = el("input", { id: "tFormUrl", type: "url", maxlength: "400", placeholder: "https://docs.google.com/forms/d/e/…/viewform" });
    var sel = el("select", { id: "tFormTeam" }, el("option", { value: "", text: T("Choose…") }));
    PROTOCOLS.forEach(function (p) { sel.append(el("option", { value: p[0], text: tname(p[0]) })); });
    sel.append(el("option", { value: "board", text: "Board" }));
    var lab = el("label", { for: "tFormUrl", id: "tFormWrap" }, el("span", { text: T("Google Form link (optional, Info only)") }), inp);
    var lab2 = el("label", { for: "tFormTeam", id: "tFormTeamWrap" }, el("span", { text: T("Team of this form") }), sel);
    var msg = el("p", { class: "form-msg", role: "status", style: "margin:0" });
    var all = el("button", { type: "button", class: "btn", text: T("Import all team protocol forms") });
    all.addEventListener("click", function () { all.disabled = true; importAll(msg).then(function () { all.disabled = false; }); });
    var box = el("div", { id: "tFormBox", style: "display:grid;gap:12px" }, lab, lab2, el("div", null, all), msg);
    f.insertBefore(box, submitRow);
    var kind = document.getElementById("tKind");
    var plain = ["tDate", "tTime", "tPlace", "tTitle", "tBody"];
    function wrapOf(id) { var e = document.getElementById(id); return e && (e.closest("label") || e.parentElement); }
    function fillUrl() {
      var p = PROTOCOLS.filter(function (x) { return x[0] === sel.value; })[0];
      inp.value = p ? p[1] : (sel.value === "board" ? PROTOCOLS.filter(function (x) { return x[0] === "ga"; })[0][1] : "");
      var ti = document.getElementById("tTitle"); if (ti) ti.value = p ? "Protocol " + tname(p[0]) : (sel.value === "board" ? "Protocol Board" : "");
    }
    sel.addEventListener("change", fillUrl);
    function sync() {
      var info = !!(kind && kind.value === "info");
      box.hidden = !info; lab.hidden = true;
      plain.forEach(function (id) { var w = wrapOf(id); if (w) w.hidden = info; var e = document.getElementById(id); if (e) e.required = !info && id === "tTitle"; });
      document.querySelectorAll("#teamForm .md-hint, #teamForm .hint").forEach(function (h) { h.hidden = info; });
      if (info) fillUrl();
    }
    if (kind) kind.addEventListener("change", sync);
    sync();
    f.addEventListener("reset", function () { setTimeout(sync, 0); });
  }

  /* ----- question inputs ----- */
  function uniq(a) { var s = {}, o = []; a.forEach(function (x) { if (x && !s[x]) { s[x] = 1; o.push(x); } }); return o; }
  function gridInput(q, names, init, idx) {
    var tbl = el("table", { class: "gtab" }), head = el("tr", null, el("th"));
    (q.options || []).forEach(function (c) { head.append(el("th", { text: c })); });
    tbl.append(head);
    var rows = [];
    names.forEach(function (n, ri) {
      var tr = el("tr", null, el("td", { text: n })), ins = [];
      (q.options || []).forEach(function (c) {
        var inp = el("input", { type: "radio", name: "g" + idx + "_" + ri, value: c, "aria-label": n + " " + c });
        if (init && init[n] === c) inp.checked = true;
        ins.push(inp); tr.append(el("td", null, inp));
      });
      tbl.append(tr); rows.push({ n: n, ins: ins });
    });
    return {
      node: el("div", { class: "gwrap" }, tbl),
      get: function () { var o = {}; rows.forEach(function (r) { var c = r.ins.filter(function (i) { return i.checked; })[0]; if (c) o[r.n] = c.value; }); return o; },
      empty: function () { return rows.some(function (r) { return !r.ins.some(function (i) { return i.checked; }); }); }
    };
  }
  function questionInput(q, idx, ctx) {
    var box = el("div", { class: "q" }), init = ctx.init;
    box.append(el("strong", { text: q.title + (q.required ? " *" : "") }));
    if (q.help) box.append(el("small", { text: q.help }));
    var get, empty;
    var useRoster = !!q.roster || /present members|anwesend/i.test(q.title || "");
    if (q.type === "grid") {
      var names = useRoster ? uniq((ctx.roster || []).concat(init && typeof init === "object" ? Object.keys(init) : [])) : (q.rows || []);
      var g = gridInput(q, names, init && typeof init === "object" ? init : null, idx);
      box.append(g.node); get = g.get; empty = g.empty;
    } else if (useRoster || q.type === "checkbox" || q.type === "choice") {
      var multi = useRoster || q.type === "checkbox";
      var opts = useRoster ? uniq((ctx.roster || []).concat(Array.isArray(init) ? init : [])) : (q.options || []);
      var wrap = el("div", { class: "optlist" }), ins = [];
      var cur = Array.isArray(init) ? init : (init ? [init] : []);
      opts.forEach(function (o) {
        var inp = el("input", { type: multi ? "checkbox" : "radio", name: "q" + idx, value: o });
        if (cur.indexOf(o) > -1) inp.checked = true;
        ins.push(inp); wrap.append(el("label", { class: "opt" }, inp, el("span", { text: o })));
      });
      box.append(wrap);
      get = function () { var v = ins.filter(function (x) { return x.checked; }).map(function (x) { return x.value; }); return multi ? v : (v[0] || ""); };
      empty = function () { var v = get(); return multi ? !v.length : !v; };
    } else if (q.type === "dropdown") {
      var sel = el("select", null, el("option", { value: "", text: T("Choose…") }));
      (q.options || []).forEach(function (o) { sel.append(el("option", { value: o, text: o })); });
      if (init) sel.value = init;
      box.append(sel); get = function () { return sel.value; }; empty = function () { return !sel.value; };
    } else {
      var kind = q.type === "long" ? "textarea" : "input";
      var f = kind === "textarea" ? el("textarea", { maxlength: "4000" }) : el("input", { type: q.type === "date" ? "date" : (q.type === "time" ? "time" : "text"), maxlength: "500" });
      if (init) f.value = init;
      box.append(f); get = function () { return f.value.trim(); }; empty = function () { return !f.value.trim(); };
    }
    return { box: box, get: get, empty: empty, q: q };
  }

  /* ----- printing ----- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function answerHtml(a) {
    var v = a.a;
    if (Array.isArray(v)) return v.length ? "<ul>" + v.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "<p>-</p>";
    if (v && typeof v === "object") {
      var keys = Object.keys(v);
      if (!keys.length) return "<p>-</p>";
      return "<table>" + keys.map(function (k) { return "<tr><td>" + esc(k) + "</td><td>" + esc(v[k]) + "</td></tr>"; }).join("") + "</table>";
    }
    return "<p>" + (v ? esc(v).replace(/\n/g, "<br>") : "-") + "</p>";
  }
  function protocolHtml(form, r) {
    var css = "body{font-family:Arial,Helvetica,sans-serif;color:#141010;margin:0;padding:24px}.card{border:1px solid #ddd;border-top:10px solid #D7141A;border-radius:8px;padding:22px 26px;margin-bottom:14px}" +
      "h1{margin:0 0 6px;font-size:26px}.sub{color:#555;font-size:13px}.q{border:1px solid #ddd;border-radius:8px;padding:14px 20px;margin-bottom:10px;page-break-inside:avoid}.q h2{font-size:15px;margin:0 0 8px}" +
      ".q p{margin:0;font-size:14px}.q ul{margin:0;padding-left:20px;font-size:14px}table{border-collapse:collapse;width:100%;font-size:13px}td{border:1px solid #ddd;padding:5px 8px}.foot{color:#777;font-size:11px;margin-top:16px}@page{size:A4;margin:14mm}";
    var h = "<!doctype html><html><head><meta charset=\"utf-8\"><title>" + esc(form.title) + "</title><style>" + css + "</style></head><body>";
    h += "<div class=\"card\"><h1>" + esc(form.title) + "</h1><div class=\"sub\">TunRW Aachen · " + esc(tname(form.team)) + (form.description ? " · " + esc(form.description) : "") + "</div></div>";
    (r.answers || []).forEach(function (a) { h += "<div class=\"q\"><h2>" + esc(a.q) + "</h2>" + answerHtml(a) + "</div>"; });
    h += "<div class=\"foot\">" + esc(new Date(r.created_at).toLocaleDateString(LANG === "de" ? "de-DE" : "en-GB")) + "</div></body></html>";
    return h;
  }
  function printHtml(html) {
    var f = el("iframe", { style: "position:fixed;width:0;height:0;border:0;right:0;bottom:0", title: "print" });
    document.body.append(f);
    var d = f.contentWindow.document; d.open(); d.write(html); d.close();
    setTimeout(function () {
      try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { /* ignore */ }
      setTimeout(function () { f.remove(); }, 4000);
    }, 400);
  }

  /* ----- the protocol form in the popup ----- */
  function showValue(v) {
    if (Array.isArray(v)) return v.join(", ") || "-";
    if (v && typeof v === "object") {
      return Object.keys(v).map(function (k) { return k + ": " + v[k]; }).join("\n") || "-";
    }
    return v || "-";
  }
  window.TUNRW_FORM = function (x) {
    var sb = sbc();
    if (!x || !x.form_id || !sb) return null;
    var host = el("div", { class: "qform", "data-lenis-prevent": "" }, el("p", { class: "md-p", text: T("Reading the form…") }));
    var form = null, roster = [], canWrite = false, canRead = true, list = [], names = {};
    function loadList() {
      return sb.from("form_responses").select("id,user_id,answers,created_at").eq("form_id", form.id).order("created_at", { ascending: false }).limit(200).then(function (rr) {
        list = rr.data || [];
        var ids = uniq(list.map(function (r) { return r.user_id; }));
        return ids.length ? sb.from("profiles").select("id,full_name").in("id", ids).then(function (np) { ((np && np.data) || []).forEach(function (p) { names[p.id] = p.full_name; }); }, function () {}) : null;
      });
    }
    function head() {
      var k = el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;align-items:center" }, el("h3", { class: "md-h", style: "margin:0", text: form.title || T("Form") }));
      if (form.team) k.append(el("span", { class: "pill pill-event", text: tname(form.team) }));
      host.append(k);
      if (form.description) host.append(el("div", { class: "md" }, md(form.description)));
    }
    function summary(r) {
      var d = "", p = "";
      (r.answers || []).forEach(function (a) { if (/^date/i.test(a.q) && !d) d = a.a; if (/^place/i.test(a.q) && !p) p = a.a; });
      var dd = d ? new Date(d + "T00:00:00") : null;
      var ds = dd && !isNaN(dd) ? dd.toLocaleDateString(LANG === "de" ? "de-DE" : "en-GB") : new Date(r.created_at).toLocaleDateString(LANG === "de" ? "de-DE" : "en-GB");
      return ds + (p ? " · " + p : "") + (names[r.user_id] ? " · " + names[r.user_id] : "");
    }
    function showList() {
      host.replaceChildren(); head();
      if (!canRead) { host.append(el("p", { class: "md-p", text: T("You can't access this form.") })); return; }
      var bar = el("div", { class: "fz-row" });
      if (canWrite) {
        var nb = el("button", { class: "btn btn-red", type: "button", text: T("New protocol") });
        nb.addEventListener("click", function () { showEdit(null); });
        bar.append(nb);
      } else bar.append(el("span", { class: "muted", text: T("View only") }));
      host.append(bar);
      if (!list.length) host.append(el("p", { class: "md-p", text: T("No protocols yet.") }));
      list.forEach(function (r) {
        var det = el("details", { class: "resp" }, el("summary", { text: summary(r) }));
        (r.answers || []).forEach(function (a) { det.append(el("p", { style: "white-space:pre-line" }, el("strong", { text: a.q + ": " }), showValue(a.a))); });
        var act = el("div", { class: "fz-row", style: "margin-top:10px" });
        var pr = el("button", { class: "link-btn", type: "button", text: T("Print / PDF") });
        pr.addEventListener("click", function () { printHtml(protocolHtml(form, r)); });
        act.append(pr);
        if (canWrite) {
          var ed = el("button", { class: "link-btn", type: "button", text: T("Edit") });
          ed.addEventListener("click", function () { showEdit(r); });
          var dl = el("button", { class: "link-btn", type: "button", text: T("Delete") }), armed = false;
          dl.addEventListener("click", function () {
            if (!armed) { armed = true; dl.textContent = T("Tap again to delete"); setTimeout(function () { armed = false; dl.textContent = T("Delete"); }, 4000); return; }
            sb.from("form_responses").delete().eq("id", r.id).then(function (res) { if (res.error) { dl.textContent = res.error.message; return; } loadList().then(showList); });
          });
          act.append(ed, dl);
        }
        det.append(act); host.append(det);
      });
    }
    function showEdit(r) {
      host.replaceChildren(); head();
      var byQ = {}; if (r) (r.answers || []).forEach(function (a) { byQ[a.q] = a.a; });
      var fields = (form.questions || []).map(function (q, i) { return questionInput(q, i, { roster: roster, init: r ? byQ[q.title] : null }); });
      var area = el("div", { style: "display:grid;gap:14px;margin-top:12px" });
      fields.forEach(function (f) { area.append(f.box); });
      var msg = el("p", { class: "form-msg", role: "status", style: "margin:0" });
      var save = el("button", { class: "btn btn-red", type: "button", text: T("Save protocol") });
      var back = el("button", { class: "link-btn", type: "button", text: T("Cancel") });
      back.addEventListener("click", showList);
      save.addEventListener("click", function () {
        var answers = [];
        for (var i = 0; i < fields.length; i++) {
          if (fields[i].q.required && fields[i].empty()) { msg.textContent = T("Please answer: ") + fields[i].q.title; return; }
          answers.push({ q: fields[i].q.title, a: fields[i].get() });
        }
        save.disabled = true; msg.textContent = T("Saving…");
        var op = r ? sb.from("form_responses").update({ answers: answers }).eq("id", r.id) : sb.from("form_responses").insert({ form_id: form.id, answers: answers });
        op.then(function (res) {
          if (res.error) { msg.textContent = res.error.message; save.disabled = false; return; }
          loadList().then(showList);
        });
      });
      host.append(area, el("div", { class: "fz-row" }, save, back), msg);
    }
    Promise.resolve(sb.from("forms").select("*").eq("id", x.form_id).single()).then(function (fr) {
      if (fr.error || !fr.data) throw new Error("form");
      form = fr.data;
      var t = form.team || x.team || null;
      return Promise.all([
        t ? sb.rpc("team_roster", { t: t }) : Promise.resolve({ data: [] }),
        sb.rpc("can_write_form", { t: form.team || null }),
        form.team && form.team !== "ga" ? sb.rpc("in_team", { t: form.team }) : Promise.resolve({ data: true })
      ]);
    }).then(function (res) {
      roster = ((res[0] && res[0].data) || []).map(function (p) { return p.full_name; });
      canWrite = !!(res[1] && res[1].data);
      canRead = !!(res[2] && res[2].data);
      return canRead ? loadList() : null;
    }).then(showList).catch(function () { host.replaceChildren(el("p", { class: "md-p", text: T("Could not load the form.") })); });
    return host;
  };

  /* ---------- extra styles ---------- */
  function css2() {
    var s = el("style", { text:
      ".gwrap{overflow-x:auto;max-width:100%}.gtab{border-collapse:collapse;width:100%;font-size:.9rem}.gtab th,.gtab td{border-bottom:1px solid var(--line,#e8dcdb);padding:6px 8px;text-align:center}.gtab th:first-child,.gtab td:first-child{text-align:left;min-width:150px;white-space:nowrap}" +
      ".gtab input{width:auto}.optlist{display:grid;gap:4px;max-height:260px;overflow:auto}" +
      "#sponsGrid .slot{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}" +
      "#sponsGrid .slot a.btn{font-size:1.2rem;padding:16px 36px}" +
      ".contact-box{width:100%;justify-items:center;text-align:center;gap:14px;margin-top:22px;padding-top:22px}" +
      ".contact-box h4{font-size:1rem}.contact-box .cb-row{justify-content:center;flex-direction:column;align-items:center;gap:2px}" +
      ".contact-box .cb-k{min-width:0;font-size:1rem}.contact-box a{font-size:1.45rem}"
    });
    document.head.append(s);
  }

  /* ---------- inventory ---------- */
  var invState = null, invBusy = false, invBound = false, invNames = {};
  function invCss() {
    document.head.append(el("style", { text:
      ".inv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}" +
      ".inv-card{padding:0;overflow:hidden;display:flex;flex-direction:column}.inv-card img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}" +
      ".inv-card .pad{padding:16px;display:grid;gap:8px}.inv-card h3{margin:0;overflow-wrap:anywhere}.inv-card .meta{font-size:.85rem;opacity:.7;margin:0}"
    }));
  }
  function invCanDel(r) {
    var p = invState && invState.profile, s = invState && invState.session;
    if (!p || !s) return false;
    return r.created_by === s.user.id || p.role === "admin" || (p.teams || []).indexOf("hr") > -1;
  }
  function invRender(rows) {
    var grid = document.getElementById("invGrid"); if (!grid) return;
    grid.className = "inv-grid"; grid.replaceChildren();
    if (!rows.length) { grid.append(el("div", { class: "empty", text: T("No items yet.") })); return; }
    var sb = sbc();
    rows.forEach(function (r) {
      var card = el("div", { class: "card inv-card" });
      if (r.image_url) card.append(el("a", { href: r.image_url, target: "_blank", rel: "noopener noreferrer" }, el("img", { src: r.image_url, alt: r.title || "", loading: "lazy" })));
      var pad = el("div", { class: "pad" }, el("h3", { text: r.title || "" }));
      if (r.body) pad.append(el("div", { class: "md" }, md(r.body)));
      var d = new Date(r.created_at);
      pad.append(el("p", { class: "meta", text: (invNames[r.created_by] || "") + (invNames[r.created_by] ? " · " : "") + d.toLocaleDateString(LANG === "de" ? "de-DE" : "en-GB") }));
      if (invCanDel(r)) {
        var dl = el("button", { class: "link-btn", type: "button", text: T("Delete") }), armed = false;
        dl.addEventListener("click", function () {
          if (!armed) { armed = true; dl.textContent = T("Tap again to delete"); setTimeout(function () { armed = false; dl.textContent = T("Delete"); }, 4000); return; }
          sb.from("inventory").delete().eq("id", r.id).then(function (res) { if (res.error) { dl.textContent = res.error.message; return; } invLoad(); });
        });
        pad.append(el("div", null, dl));
      }
      card.append(pad); grid.append(card);
    });
  }
  function invLoad() {
    var sb = sbc(); if (!sb || invBusy) return;
    invBusy = true;
    sb.from("inventory").select("*").order("created_at", { ascending: false }).limit(200).then(function (res) {
      var rows = res.data || [];
      var ids = uniq(rows.map(function (r) { return r.created_by; }));
      var p = ids.length ? sb.from("profiles").select("id,full_name").in("id", ids).then(function (np) { ((np && np.data) || []).forEach(function (x) { invNames[x.id] = x.full_name; }); }, function () {}) : Promise.resolve();
      return Promise.resolve(p).then(function () { invRender(rows); });
    }).then(function () { invBusy = false; }, function () { invBusy = false; });
  }
  function invBind() {
    if (invBound) return;
    var f = document.getElementById("invForm"); if (!f) return;
    invBound = true;
    var msg = document.getElementById("invMsg");
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var sb = sbc(); if (!sb) return;
      var title = document.getElementById("invTitle").value.trim(), body = document.getElementById("invBody").value.trim();
      var file = document.getElementById("invImage").files[0];
      if (!title) { msg.textContent = T("Please add a name."); return; }
      if (file && (!/^image\//.test(file.type) || file.size > 10 * 1024 * 1024)) { msg.textContent = T("Photo must be an image under 10 MB."); return; }
      var btn = f.querySelector("button[type=submit]"); btn.disabled = true; msg.textContent = T("Saving…");
      var up = Promise.resolve(null);
      if (file) {
        var ext = ((file.name.split(".").pop() || "jpg") + "").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        var path = "inventory/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
        up = sb.storage.from("media").upload(path, file, { contentType: file.type, upsert: false }).then(function (r) {
          if (r.error) throw r.error;
          return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
        });
      }
      up.then(function (url) { return sb.from("inventory").insert({ title: title, body: body || null, image_url: url }); }).then(function (r) {
        if (r && r.error) throw r.error;
        f.reset(); msg.textContent = T("Posted."); invLoad();
      }).catch(function (e) { msg.textContent = (e && e.message) || "Error"; }).then(function () { btn.disabled = false; });
    });
  }
  window.TUNRW_INV = function (state) {
    invState = state;
    var sb = sbc(); if (!sb || !document.getElementById("invGrid")) return;
    var role = state && state.profile && state.profile.role;
    var team = role === "team" || role === "admin";
    var locked = document.getElementById("invLocked"), open = document.getElementById("invOpen");
    if (locked) locked.hidden = team; if (open) open.hidden = !team;
    if (!team) return;
    invBind(); invLoad();
  };

  /* ---------- events page ---------- */
  var evCan = false, evCanFor = "", evRows = [], evSlots = [], evView = null, evLoaded = false, evBusy = false, evEdit = null, evBuilt = false;
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function evKey(y, m, d) { return y + "-" + p2(m + 1) + "-" + p2(d); }
  function evTodayKey() { var d = new Date(); return evKey(d.getFullYear(), d.getMonth(), d.getDate()); }
  function evLoc() { return LANG === "de" ? "de-DE" : "en-GB"; }
  function evCss() {
    document.head.append(el("style", { text:
      ".ev-cal{max-width:1000px;margin:0 auto}.ev-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px}" +
      ".ev-title{margin:0;font-size:clamp(1.4rem,3.5vw,2.2rem);text-transform:capitalize}.ev-nav{display:flex;gap:8px}" +
      ".ev-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px}.ev-wd{text-align:center;font-weight:700;font-size:.85rem;opacity:.7;padding:6px 0;text-transform:uppercase;letter-spacing:.06em}" +
      ".ev-c{min-height:92px;border:1px solid rgba(255,255,255,.14);border-radius:14px;display:grid;place-items:center;padding:6px}.ev-empty{border:0}.ev-today{outline:2px solid currentColor;outline-offset:-2px}.ev-n{opacity:.7;font-size:1.05rem}" +
      ".ev-dot{width:58px;height:58px;max-width:100%;border-radius:50%;border:0;color:#fff;font-weight:700;font-size:1.15rem;font-family:inherit;cursor:pointer;transition:transform .2s}.ev-dot:hover{transform:scale(1.12)}.ev-red{background:#D7141A}.ev-green{background:#1f9d55}" +
      ".ev-legend{display:flex;gap:10px;align-items:center;justify-content:center;margin-top:16px;flex-wrap:wrap}.ev-key{width:16px;height:16px;border-radius:50%;display:inline-block}" +
      "@media(max-width:640px){.ev-c{min-height:52px;padding:2px;border-radius:10px}.ev-dot{width:38px;height:38px;font-size:.9rem}.ev-grid{gap:4px}}" +
      ".evm{position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:9999;overflow:auto;padding:24px 16px}.evm-card{max-width:860px;margin:0 auto;background:var(--bg,#141010);color:var(--fg,#f4efef);border-radius:18px;padding:28px 26px;position:relative;display:grid;gap:14px}.evm-x{position:absolute;top:14px;right:18px}" +
      ".evm-card h3{margin:0;padding-right:70px}.evm-card label{display:grid;gap:6px}.ev-item{border-top:1px solid rgba(255,255,255,.14);padding-top:14px;display:grid;gap:8px}.ev-item h3{padding-right:0}" +
      ".pol-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:30px;padding:10px}" +
      ".pol{background:#fff;color:#141010;border:0;padding:10px 10px 52px;box-shadow:0 10px 26px rgba(0,0,0,.4);transform:rotate(var(--r,0deg));transition:transform .25s;cursor:pointer;position:relative;text-align:center;font-family:inherit}" +
      ".pol:hover{transform:rotate(0deg) scale(1.05);z-index:2}.pol .ph{aspect-ratio:1/1;background:#d9d4d4;display:grid;place-items:center;color:#777;font-size:.85rem;overflow:hidden}.pol .ph img{width:100%;height:100%;object-fit:cover;display:block}" +
      ".pol .cap{position:absolute;left:8px;right:8px;bottom:14px;font-family:Caveat,'Comic Sans MS',cursive;font-size:1.3rem;font-weight:700;overflow-wrap:anywhere}" +
      ".pol-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:22px;margin-top:6px}.pol-row .pol{cursor:default;padding-bottom:10px}.pol-row .pol:hover{transform:rotate(var(--r,0deg));scale:1}" +
      ".pol .ph.tx{display:block;background:#fff;border:1px dashed #bbb;padding:14px;text-align:left;overflow:auto;overflow-wrap:anywhere;font-size:.95rem;color:#141010}" +
      "@media(max-width:960px){.pol-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}}"
    }));
  }
  function evModal(build) {
    var ov = el("div", { class: "evm", "data-lenis-prevent": "" });
    var card = el("div", { class: "evm-card" });
    var x = el("button", { class: "link-btn evm-x", type: "button", text: T("Close") });
    function close() { ov.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") close(); }
    x.addEventListener("click", close);
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    document.addEventListener("keydown", onKey);
    card.append(x); ov.append(card); document.body.append(ov);
    build(card, close);
  }
  function evUpload(file) {
    var sb = sbc();
    var ext = ((file.name.split(".").pop() || "jpg") + "").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    var path = "events/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
    return sb.storage.from("media").upload(path, file, { contentType: file.type, upsert: false }).then(function (r) {
      if (r.error) throw r.error;
      return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
    });
  }

  /* calendar */
  function evRenderCal() {
    var box = document.getElementById("evCal"); if (!box) return;
    var now = new Date(); if (!evView) evView = { y: now.getFullYear(), m: now.getMonth() };
    box.className = "ev-cal"; box.replaceChildren();
    var prev = el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "‹", "aria-label": T("Previous month") });
    var next = el("button", { type: "button", class: "btn btn-ghost btn-sm", text: "›", "aria-label": T("Next month") });
    var tod = el("button", { type: "button", class: "btn btn-ghost btn-sm", text: T("Today") });
    prev.addEventListener("click", function () { evView.m--; if (evView.m < 0) { evView.m = 11; evView.y--; } evRenderCal(); });
    next.addEventListener("click", function () { evView.m++; if (evView.m > 11) { evView.m = 0; evView.y++; } evRenderCal(); });
    tod.addEventListener("click", function () { var n = new Date(); evView = { y: n.getFullYear(), m: n.getMonth() }; evRenderCal(); });
    box.append(el("div", { class: "ev-head" },
      el("h3", { class: "ev-title", text: new Date(evView.y, evView.m, 1).toLocaleDateString(evLoc(), { month: "long", year: "numeric" }) }),
      el("div", { class: "ev-nav" }, prev, tod, next)));
    var grid = el("div", { class: "ev-grid" });
    for (var i = 0; i < 7; i++) grid.append(el("div", { class: "ev-wd", text: new Date(2024, 0, 1 + i).toLocaleDateString(evLoc(), { weekday: "short" }) }));
    var first = (new Date(evView.y, evView.m, 1).getDay() + 6) % 7;
    var dim = new Date(evView.y, evView.m + 1, 0).getDate();
    for (var e = 0; e < first; e++) grid.append(el("div", { class: "ev-c ev-empty" }));
    var tk = evTodayKey();
    for (var d = 1; d <= dim; d++) {
      (function (day) {
        var key = evKey(evView.y, evView.m, day);
        var list = evRows.filter(function (r) { return r.event_date === key; });
        var cell = el("div", { class: "ev-c" + (key === tk ? " ev-today" : "") });
        if (list.length) {
          var b = el("button", { type: "button", class: "ev-dot " + (key < tk ? "ev-red" : "ev-green"), text: String(day), "aria-label": list[0].title });
          b.addEventListener("click", function () { evDay(key, list); });
          cell.append(b);
        } else cell.append(el("span", { class: "ev-n", text: String(day) }));
        grid.append(cell);
      })(d);
    }
    box.append(grid);
    box.append(el("div", { class: "ev-legend" }, el("span", { class: "ev-key ev-red" }), el("span", { text: T("Passed event") }), el("span", { class: "ev-key ev-green", style: "margin-left:14px" }), el("span", { text: T("Upcoming event") })));
  }
  function evDay(key, list) {
    evModal(function (card, close) {
      card.append(el("h3", { text: new Date(key + "T00:00:00").toLocaleDateString(evLoc(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }) }));
      list.forEach(function (r) {
        var it = el("div", { class: "ev-item" }, el("h3", { text: r.title }));
        var meta = [r.time_text, r.place].filter(Boolean).join(" · ");
        if (meta) it.append(el("p", { class: "meta", text: meta }));
        if (r.body) it.append(el("div", { class: "md" }, md(r.body)));
        if (evCan) {
          var ed = el("button", { class: "link-btn", type: "button", text: T("Edit") });
          ed.addEventListener("click", function () { close(); evStartEdit(r); });
          var dl = el("button", { class: "link-btn", type: "button", text: T("Delete") }), armed = false;
          dl.addEventListener("click", function () {
            if (!armed) { armed = true; dl.textContent = T("Tap again to delete"); setTimeout(function () { armed = false; dl.textContent = T("Delete"); }, 4000); return; }
            sbc().from("tunrw_events").delete().eq("id", r.id).select().then(function (res) {
              if (res.error || !res.data || !res.data.length) { dl.textContent = T("Not allowed."); return; }
              close(); evLoad();
            });
          });
          it.append(el("div", { style: "display:flex;gap:14px" }, ed, dl));
        }
        card.append(it);
      });
    });
  }

  /* composer for the events team */
  function evBuildComposer() {
    var box = document.getElementById("evComposerBox"); if (!box) return;
    box.hidden = !evCan;
    if (!evCan || evBuilt) return;
    evBuilt = true;
    var f = el("form", { id: "evForm" });
    function lab(id, text, input) { input.id = id; return el("label", { for: id }, el("span", { text: T(text) }), input); }
    var t = lab("evT", "Event title", el("input", { type: "text", maxlength: "120", required: "" }));
    var dt = lab("evD", "Date", el("input", { type: "date", required: "" }));
    var tm = lab("evTm", "Time (optional)", el("input", { type: "text", maxlength: "40", placeholder: "18:00" }));
    var pl = lab("evP", "Place (optional)", el("input", { type: "text", maxlength: "200" }));
    var bd = lab("evB", "Details (optional)", el("textarea", { maxlength: "2000" }));
    var save = el("button", { class: "btn btn-red", type: "submit", text: T("Save event") });
    var cancel = el("button", { class: "link-btn", type: "button", text: T("Cancel edit"), hidden: "" });
    var msg = el("p", { class: "form-msg", role: "status" });
    var sum = el("summary", { id: "evSum", text: T("Add an event (event team only)") });
    function reset() { f.reset(); evEdit = null; cancel.hidden = true; sum.textContent = T("Add an event (event team only)"); }
    cancel.addEventListener("click", reset);
    f.append(t, dt, tm, pl, bd, el("div", { style: "display:flex;gap:14px;align-items:center" }, save, cancel), msg);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var sb = sbc(); if (!sb) return;
      var row = { title: t.querySelector("input").value.trim(), event_date: dt.querySelector("input").value, time_text: tm.querySelector("input").value.trim() || null, place: pl.querySelector("input").value.trim() || null, body: bd.querySelector("textarea").value.trim() || null };
      if (!row.title || !row.event_date) return;
      save.disabled = true; msg.textContent = T("Saving…");
      var op = evEdit ? sb.from("tunrw_events").update(row).eq("id", evEdit).select() : sb.from("tunrw_events").insert(row).select();
      op.then(function (res) {
        if (res.error || !res.data || !res.data.length) throw new Error(T("Not allowed."));
        reset(); msg.textContent = T("Saved."); evLoad();
      }).catch(function (e) { msg.textContent = (e && e.message) || "Error"; }).then(function () { save.disabled = false; });
    });
    var det = el("details", { class: "composer", id: "evDet" }, sum, f);
    box.replaceChildren(det);
    window.__evReset = reset;
  }
  function evStartEdit(r) {
    var det = document.getElementById("evDet"); if (!det) return;
    evEdit = r.id;
    document.getElementById("evT").querySelector ? 0 : 0;
    document.querySelector("#evT").value = r.title || "";
    document.querySelector("#evD").value = r.event_date || "";
    document.querySelector("#evTm").value = r.time_text || "";
    document.querySelector("#evP").value = r.place || "";
    document.querySelector("#evB").value = r.body || "";
    document.getElementById("evSum").textContent = T("Edit event");
    var c = document.querySelector("#evForm .link-btn"); if (c) c.hidden = false;
    det.open = true; det.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* polaroids */
  function evFrames(s) {
    var f = Array.isArray(s.frames) ? s.frames.slice(0, 5) : [];
    while (f.length < 5) f.push(f.length < 3 ? { img: null } : { text: "" });
    return f;
  }
  function evRenderPol() {
    var box = document.getElementById("evPolaroids"); if (!box) return;
    box.className = "pol-grid"; box.replaceChildren();
    evSlots.forEach(function (s, i) {
      var fr = evFrames(s);
      var first = fr.filter(function (f, k) { return k < 3 && f.img; })[0];
      var ph = el("div", { class: "ph" });
      if (first) ph.append(el("img", { src: first.img, alt: s.title, loading: "lazy" })); else ph.append(el("span", { text: T("No photo yet") }));
      var pol = el("button", { type: "button", class: "pol", style: "--r:" + (((i % 4) - 1.5) * 1.6) + "deg", "aria-label": s.title }, ph, el("span", { class: "cap", text: s.title }));
      pol.addEventListener("click", function () { evSlot(s); });
      box.append(pol);
    });
  }
  function evSlot(s) {
    evModal(function (card, close) {
      var body = el("div", { style: "display:grid;gap:14px" });
      card.append(body);
      var fr = evFrames(s);
      function deckCss() {
        if (document.getElementById("evDeckCss")) return;
        var st = el("style", { id: "evDeckCss", text:
          ".pol-deck{position:relative;width:min(340px,100%);margin:14px auto 30px;aspect-ratio:1/1.08;outline:none;user-select:none}" +
          ".pol-deck .pol.dk{position:absolute;inset:0;cursor:pointer;padding:10px;display:flex;flex-direction:column;transition:transform .5s cubic-bezier(.22,.8,.3,1),opacity .35s}" +
          ".pol-deck .pol.dk .ph{flex:1;aspect-ratio:auto;min-height:0}" +
          ".pol-deck .pol.dk .ph.tx{font-size:1.05rem;line-height:1.5}" +
          ".deck-nav{display:flex;gap:14px;align-items:center;justify-content:center}.deck-nav span{font-size:.9rem;opacity:.75;min-width:56px;text-align:center}" +
          ".pol-edit .ph{position:relative}.pol-edit .ph textarea{width:100%;height:100%;min-height:170px;border:0;background:transparent;resize:none;font:inherit;color:inherit;padding:0;outline:none}" +
          ".pol-edit .pick{position:absolute;left:50%;bottom:10px;transform:translateX(-50%)}"
        });
        document.head.append(st);
      }
      function view() {
        deckCss();
        body.replaceChildren(el("h3", { text: s.title }));
        var order = [0, 3, 1, 4, 2], n = order.length, idx = 0, busy = false;
        var deck = el("div", { class: "pol-deck", tabindex: "0", "aria-label": s.title });
        var cards = order.map(function (k) {
          var f = fr[k], ph;
          if (k < 3) {
            ph = el("div", { class: "ph" });
            if (f.img) ph.append(el("img", { src: f.img, alt: s.title, draggable: "false" })); else ph.append(el("span", { text: T("No photo yet") }));
          } else {
            ph = el("div", { class: "ph tx" });
            if (f.text) ph.append(md(f.text)); else ph.append(el("span", { style: "color:#999", text: "—" }));
          }
          var c = el("div", { class: "pol dk" }, ph);
          deck.append(c); return c;
        });
        var cnt = el("span");
        function layout() {
          cards.forEach(function (c, i) {
            var pos = (i - idx + n) % n, sg = pos % 2 ? 1 : -1;
            c.style.zIndex = String(n - pos);
            c.style.transform = pos === 0 ? "rotate(0deg)" : "translate(" + (sg * pos * 9) + "px," + (pos * 9) + "px) rotate(" + (sg * pos * 2.4) + "deg) scale(" + (1 - pos * 0.035) + ")";
            c.style.opacity = pos <= 3 ? "1" : "0";
            c.style.pointerEvents = pos === 0 ? "auto" : "none";
          });
          cnt.textContent = (idx + 1) + " / " + n;
        }
        function next() {
          if (busy) return; busy = true;
          var top = cards[idx];
          var a = top.animate([{ transform: "rotate(0deg)", opacity: 1 }, { transform: "translateX(75%) rotate(16deg)", opacity: 0 }], { duration: 280, easing: "ease-in", fill: "forwards" });
          a.onfinish = function () {
            top.style.transition = "none"; idx = (idx + 1) % n; layout();
            void top.offsetWidth; a.cancel(); top.style.transition = ""; busy = false;
          };
        }
        function prev() { if (busy) return; idx = (idx - 1 + n) % n; layout(); }
        deck.addEventListener("click", next);
        deck.addEventListener("keydown", function (ev) {
          if (ev.key === "ArrowRight" || ev.key === " " || ev.key === "Enter") { ev.preventDefault(); next(); }
          else if (ev.key === "ArrowLeft") { ev.preventDefault(); prev(); }
        });
        layout();
        var pb = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "‹", "aria-label": T("Previous") });
        var nb = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "›", "aria-label": T("Next") });
        pb.addEventListener("click", prev); nb.addEventListener("click", next);
        body.append(deck, el("div", { class: "deck-nav" }, pb, cnt, nb), el("p", { class: "pnote", style: "text-align:center;margin:0", text: T("Click the photo for the next one.") }));
        if (evCan) {
          var eb = el("button", { class: "btn btn-red", type: "button", text: T("Edit") });
          eb.addEventListener("click", edit);
          body.append(el("div", null, eb));
        }
      }
      function edit() {
        body.replaceChildren(el("h3", { text: T("Edit") }));
        var ti = el("input", { type: "text", maxlength: "80", value: s.title });
        body.append(el("label", null, el("span", { text: T("Title under the polaroid") }), ti));
        var files = [], texts = [];
        var grid = el("div", { class: "pol-row pol-edit" });
        [0, 3, 1, 4, 2].forEach(function (k) {
          var f = fr[k], ph;
          if (k < 3) {
            ph = el("div", { class: "ph" });
            if (f.img) ph.append(el("img", { src: f.img, alt: "" })); else ph.append(el("span", { text: T("No photo yet") }));
            var fi = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif", style: "display:none" });
            files[k] = fi;
            var pick = el("button", { class: "btn btn-red btn-sm pick", type: "button", text: T("Change photo") });
            pick.addEventListener("click", function () { fi.click(); });
            fi.addEventListener("change", function () {
              var fl = fi.files[0]; if (!fl) return;
              ph.querySelectorAll("img,span").forEach(function (e) { e.remove(); });
              ph.prepend(el("img", { src: URL.createObjectURL(fl), alt: "" }));
            });
            ph.append(fi, pick);
          } else {
            ph = el("div", { class: "ph tx" });
            var ta = el("textarea", { maxlength: "1500", placeholder: T("Write something about this event.") }); ta.value = f.text || "";
            texts[k] = ta; ph.append(ta);
          }
          grid.append(el("div", { class: "pol", style: "--r:" + ((k % 3 - 1) * 1.4) + "deg;cursor:default" }, ph));
        });
        body.append(grid);
        var msg = el("p", { class: "form-msg", role: "status" });
        var sv = el("button", { class: "btn btn-red", type: "button", text: T("Save") });
        var cn = el("button", { class: "link-btn", type: "button", text: T("Cancel") });
        cn.addEventListener("click", view);
        sv.addEventListener("click", function () {
          var title = ti.value.trim(); if (!title) { msg.textContent = T("Please add a name."); return; }
          for (var k = 0; k < 3; k++) { var fl = files[k].files[0]; if (fl && (!/^image\//.test(fl.type) || fl.size > 10 * 1024 * 1024)) { msg.textContent = T("Photo must be an image under 10 MB."); return; } }
          sv.disabled = true; msg.textContent = T("Saving…");
          var next = fr.map(function (f) { return { img: f.img || null, text: f.text || "" }; });
          var chain = Promise.resolve();
          [0, 1, 2].forEach(function (k) {
            var fl = files[k].files[0];
            if (fl) chain = chain.then(function () { return evUpload(fl); }).then(function (u) { next[k] = { img: u }; });
          });
          chain.then(function () {
            [3, 4].forEach(function (k) { next[k] = { text: texts[k].value.trim() }; });
            return sbc().from("tunrw_event_slots").update({ title: title, frames: next, updated_at: new Date().toISOString() }).eq("slot", s.slot).select();
          }).then(function (res) {
            if (res.error || !res.data || !res.data.length) throw new Error(T("Not allowed."));
            s.title = title; s.frames = next; fr = evFrames(s);
            evLoad(); view();
          }).catch(function (e) { msg.textContent = (e && e.message) || "Error"; sv.disabled = false; });
        });
        body.append(el("div", { style: "display:flex;gap:14px;align-items:center" }, sv, cn), msg);
      }
      view();
    });
  }

  function evRenderAll() { evRenderCal(); evRenderPol(); evBuildComposer(); }
  function evLoad() {
    var sb = sbc(); if (!sb || evBusy) return Promise.resolve();
    evBusy = true;
    return Promise.all([
      sb.from("tunrw_events").select("*").order("event_date", { ascending: true }).limit(1000),
      sb.from("tunrw_event_slots").select("*").order("slot", { ascending: true })
    ]).then(function (r) { evRows = r[0].data || []; evSlots = r[1].data || []; evLoaded = true; evBusy = false; evRenderAll(); }, function () { evBusy = false; });
  }
  window.TUNRW_EVT = function (state) {
    var sb = sbc(); if (!sb || !document.getElementById("evCal")) return;
    var uid = state && state.session ? state.session.user.id : "";
    var p = Promise.resolve();
    if (uid !== evCanFor) {
      evCanFor = uid;
      if (!uid) evCan = false;
      else p = Promise.resolve(sb.rpc("can_edit_events")).then(function (r) { evCan = !!(r && r.data === true); }, function () { evCan = false; });
    }
    p.then(function () { if (!evLoaded) evLoad(); else evRenderAll(); });
  };

  /* ---------- event check-in QR + attendance charts ---------- */
  var ATT_BASE = "https://tunrw.com/#checkin/";
  var attMonth = "", attCan = false, attUid = null, attSel = "", attStats = [], attTimes = [], attTimer = null, attBusy = false, attBuilt = false;
  function attDevice() {
    var k = "tunrw-device", v = "";
    try { v = localStorage.getItem(k) || ""; } catch (e) { v = ""; }
    if (!v) {
      v = "d" + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + Date.now().toString(36);
      try { localStorage.setItem(k, v); } catch (e) { /* ignore */ }
    }
    return v.slice(0, 60);
  }
  function attCheckin(id) {
    var sb = sbc(); if (!sb) return;
    cardCss();
    var old = document.getElementById("attDlg"); if (old) old.remove();
    var dlg = el("dialog", { id: "attDlg", class: "mc-dlg", "aria-label": "Event check-in" });
    var box = el("div", { class: "mc" }, el("div", { class: "mc-bad" }, el("h2", { text: "Checking you in…" })));
    dlg.append(box); document.body.append(dlg);
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    function close() {
      try { dlg.close(); } catch (e) { /* ignore */ }
      dlg.remove();
      if (/^#checkin\//.test(location.hash)) { try { history.replaceState(null, "", location.pathname + location.search + "#home"); } catch (e) { /* ignore */ } }
    }
    dlg.addEventListener("cancel", function (ev) { ev.preventDefault(); close(); });
    sb.rpc("event_checkin", { p_event: id, p_device: attDevice() }).then(function (r) {
      var d = r && r.data; box.textContent = "";
      var closeBtn = el("button", { class: "mc-x", type: "button", text: "Close", onclick: close });
      var top = el("div", { class: "mc-top" }, el("b", { text: "TunRW" }), el("span", { text: "EVENT CHECK-IN" }));
      if (!d || r.error || !d.ok) {
        var msg = "This check-in link is not valid.";
        if (d && d.error === "closed") msg = "Check-in for this event is not open right now.";
        box.append(el("div", { class: "mc-bad" }, el("h2", { text: d && d.title ? d.title : "Check-in" }), el("p", { text: msg })), closeBtn);
        return;
      }
      var body = el("div", { class: "mc-body", style: "padding-top:26px" },
        el("div", { style: "font-size:3rem;line-height:1;color:#1c7a3d", text: "✓" }),
        el("h2", { text: d.already ? "You are already counted" : "Welcome!" }),
        el("p", { class: "mc-kv", text: d.title }),
        el("p", { class: "mc-ok", text: d.already ? "Your check-in was saved before. Enjoy the event!" : "You are checked in. Enjoy the event!" }));
      box.append(top, body, closeBtn);
    });
  }
  function attHash() {
    var m = /^#checkin\/([0-9a-fA-F-]{36})$/.exec(location.hash || "");
    if (m) attCheckin(m[1]);
  }
  window.addEventListener("hashchange", attHash);
  window.addEventListener("load", function () { setTimeout(attHash, 500); });

function attPosterHtml(title, dateStr, link, qr) {
  var wave = "<svg class='bg' viewBox='0 0 210 296' preserveAspectRatio='none' xmlns='http://www.w3.org/2000/svg'><defs><linearGradient id='g1' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='#d4161c'/><stop offset='1' stop-color='#ef3a3f'/></linearGradient><linearGradient id='g2' x1='0' y1='1' x2='1' y2='0'><stop offset='0' stop-color='#e4e4e6'/><stop offset='1' stop-color='#ffffff'/></linearGradient></defs>" +
    "<path d='M0 0H210V10C160 12 128 40 78 54C42 64 12 80 0 108Z' fill='url(#g1)'/>" +
    "<path d='M0 108C12 80 42 64 78 54C128 40 160 12 210 10V24C168 28 138 54 92 68C52 80 18 98 0 132Z' fill='url(#g2)'/>" +
    "<path d='M0 132C18 98 52 80 92 68C138 54 168 28 210 24V27C170 32 140 58 96 72C56 84 22 104 0 138Z' fill='#cfcfd3' opacity='.55'/>" +
    "<path d='M210 196C200 232 176 262 128 278C92 289 48 292 0 296H210Z' fill='url(#g1)'/>" +
    "<path d='M210 222C196 250 168 274 124 286C92 293 52 295 20 296H210Z' fill='#a10f14' opacity='.55'/></svg>";
  return "<!doctype html><html><head><meta charset='utf-8'><title>Check-in QR</title><style>@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@500;600&display=swap');@page{size:A4;margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:Inter,Arial,sans-serif;color:#141010}.pg{position:relative;width:210mm;height:296mm;overflow:hidden;background:#fff;text-align:center}.bg{position:absolute;left:0;top:0;width:210mm;height:296mm}.br{position:absolute;left:14mm;top:11mm;color:#fff;font-family:'Space Grotesk',Arial,sans-serif;font-weight:700;font-size:7mm;letter-spacing:.3mm;text-align:left}.br small{display:block;font-family:Inter,Arial,sans-serif;font-weight:500;font-size:3mm;letter-spacing:.5mm;opacity:.9;margin-top:1mm}.c{position:absolute;left:18mm;right:18mm;top:60mm}.k{font-weight:600;font-size:3.6mm;letter-spacing:1.4mm;color:#d4161c;margin:0 0 4mm}h1{font-family:'Space Grotesk',Arial,sans-serif;font-weight:700;font-size:15mm;line-height:1.05;margin:0;letter-spacing:-.3mm}.d{display:inline-block;margin-top:6mm;padding:2mm 7mm;border-radius:10mm;background:#141010;color:#fff;font-weight:600;font-size:4.4mm}.card{display:inline-block;margin-top:8mm;padding:7mm;background:#fff;border:1.2mm solid #d4161c;border-radius:9mm}.card svg{display:block;width:80mm;height:80mm}.s{font-family:'Space Grotesk',Arial,sans-serif;font-weight:700;font-size:9mm;letter-spacing:1.2mm;color:#d4161c;margin:7mm 0 0}.t{font-size:4mm;color:#555;margin:2mm 0 0}.l{font-size:3.3mm;color:#888;margin:3mm 0 0}</style></head><body><div class='pg'>" + wave +
    "<div class='br'>TunRW<small>TUNISIAN RELATIONS' WINDOW E.V. · AACHEN</small></div><div class='c'><p class='k'>EVENT CHECK-IN</p><h1>" + title + "</h1><div class='d'>" + dateStr + "</div><br><div class='card'>" + qr + "</div><p class='s'>SCAN TO CHECK IN</p><p class='t'>Open your phone camera and point it at the code</p><p class='l'>" + link + "</p></div></div></body></html>";
}
  function attPrintHtml(html) {
    if (matchMedia("(pointer:coarse)").matches) { memPrintMobile(html); return; }
    var fr = document.createElement("iframe");
    fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.append(fr);
    var d = fr.contentWindow.document; d.open(); d.write(html); d.close();
    var done = function () { fr.remove(); };
    fr.contentWindow.onafterprint = done; setTimeout(done, 120000);
    setTimeout(function () { fr.contentWindow.focus(); fr.contentWindow.print(); }, 1300);
  }
  function attBars(items, hl) {
    var n = items.length; if (!n) return "";
    var slot = 80, padL = 46, padR = 30, W = Math.max(300, (n - 1) * slot + padL + padR + 60), H = 200, base = H - 46, top = 28;
    var max = 1; items.forEach(function (it) { if (it.value > max) max = it.value; });
    var tstep = max > 60 ? 50 : Math.max(1, Math.ceil(max / 3)), tn = Math.max(1, Math.ceil(max / tstep)), tmax = tstep * tn;
    var inner = W - padL - padR, step = n > 1 ? inner / (n - 1) : 0;
    function X(i) { return n > 1 ? padL + i * step : W / 2; }
    function Y(v) { return base - Math.round(v / tmax * (base - top)); }
    var s = "<svg viewBox='0 0 " + W + " " + H + "' style='width:" + W + "px;max-width:100%;height:auto;display:block' role='img'>", k, i, pts = [];
    for (k = 0; k <= tn; k++) { var gy = base - k * (base - top) / tn; s += "<line x1='" + padL + "' y1='" + gy + "' x2='" + (W - padR) + "' y2='" + gy + "' stroke='currentColor' stroke-opacity='" + (k ? ".1" : ".25") + "'/>" + "<text x='" + (padL - 8) + "' y='" + (gy + 4) + "' text-anchor='end' font-size='11' fill='currentColor' fill-opacity='.7'>" + (k * tstep) + "</text>"; }
    for (i = 0; i < n; i++) pts.push(X(i) + "," + Y(items[i].value));
    if (n > 1) {
      s += "<path d='M" + X(0) + "," + base + " L" + pts.join(" L") + " L" + X(n - 1) + "," + base + " Z' fill='rgba(215,20,26,.13)'/>";
      s += "<polyline points='" + pts.join(" ") + "' fill='none' stroke='#D7141A' stroke-width='2.5' stroke-linejoin='round' stroke-linecap='round'/>";
    }
    items.forEach(function (it, j) {
      var on = j === hl, x = X(j), y = Y(it.value);
      s += "<circle cx='" + x + "' cy='" + y + "' r='" + (on ? 6 : 4) + "' fill='#D7141A' stroke='#fff' stroke-width='" + (on ? 2 : 1.5) + "'><title>" + esc(it.label + ": " + it.value) + "</title></circle>";
      var lb = it.label.length > 12 ? it.label.slice(0, 11) + "…" : it.label;
      s += "<text x='" + x + "' y='" + (base + 17) + "' text-anchor='middle' font-size='10.5' fill='currentColor' fill-opacity='.75'>" + esc(lb) + "</text>";
      if (it.sub) s += "<text x='" + x + "' y='" + (base + 31) + "' text-anchor='middle' font-size='9.5' fill='currentColor' fill-opacity='.55'>" + esc(it.sub.length > 14 ? it.sub.slice(0, 13) + "\u2026" : it.sub) + "</text>";
    });
    return s + "</svg>";
  }
  function attBuckets(times) {
    if (!times.length) return [];
    var ts = times.map(function (t) { return new Date(t).getTime(); }).sort(function (a, b) { return a - b; });
    var span = ts[ts.length - 1] - ts[0], step = span <= 6 * 3600e3 ? 900e3 : span <= 48 * 3600e3 ? 3600e3 : 86400e3;
    var start = Math.floor(ts[0] / step) * step, cnt = Math.floor((ts[ts.length - 1] - start) / step) + 1;
    if (cnt > 60) { step = 86400e3; start = Math.floor(ts[0] / step) * step; cnt = Math.floor((ts[ts.length - 1] - start) / step) + 1; }
    var out = [], i;
    for (i = 0; i < cnt; i++) {
      var d = new Date(start + i * step);
      out.push({ value: 0, label: step >= 86400e3 ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) });
    }
    ts.forEach(function (t) { var k = Math.floor((t - start) / step); if (out[k]) out[k].value++; });
    return out;
  }
  function attMonthBar() {
    var cur = new Date().toISOString().slice(0, 7);
    function shift(k) { var q = attMonth.split("-"); return new Date(Date.UTC(+q[0], +q[1] - 1 + k, 1)).toISOString().slice(0, 7); }
    var p = attMonth.split("-"), name = new Date(Date.UTC(+p[0], +p[1] - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
    var prev = el("button", { class: "btn btn-ghost btn-sm", type: "button", "aria-label": "Previous month", text: "‹", onclick: function () { attMonth = shift(-1); attRender(); } });
    var next = el("button", { class: "btn btn-ghost btn-sm", type: "button", "aria-label": "Next month", text: "›", onclick: function () { attMonth = shift(1); attRender(); } });
    if (attMonth >= cur) next.disabled = true;
    return el("div", { style: "display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px" }, el("h3", { style: "margin:0;flex:1 1 auto", text: "Visitors per event" }), prev, el("span", { style: "font-weight:700;min-width:130px;text-align:center", text: name }), next);
  }
  function attEvLabel(r) { return (r.title || "Event") + " (" + (r.event_date || "") + ")"; }
  function attLoad() {
    var sb = sbc(); if (!sb || !attCan || attBusy) return;
    attBusy = true;
    var q1 = sb.rpc("attendance_stats");
    var q2 = attSel ? sb.rpc("attendance_times", { p_event: attSel }) : Promise.resolve({ data: [] });
    Promise.all([q1, q2]).then(function (r) {
      attBusy = false;
      attStats = (r[0] && r[0].data) || [];
      attTimes = ((r[1] && r[1].data) || []).map(function (x) { return x.ts; });
      attRender();
    }, function () { attBusy = false; });
  }
  function attRender() {
    var host = document.getElementById("evAttend"); if (!host) return;
    host.hidden = !attCan;
    if (!attCan) { host.textContent = ""; return; }
    cardCss();
    if (!attStats.length) { host.textContent = ""; host.append(el("div", { class: "sec-head" }, el("h2", { text: "Visitor check-in" })), el("p", { class: "meta", text: "Add an event to the calendar first. Then its check-in QR code shows up here." })); return; }
    if (!attSel || !attStats.some(function (s) { return s.event_id === attSel; })) {
      var today = new Date().toISOString().slice(0, 10), pick = null;
      attStats.forEach(function (s) { if (!pick && s.event_date >= today) pick = s; });
      attSel = (pick || attStats[attStats.length - 1]).event_id;
      attTimes = []; attLoad(); return;
    }
    var cur = attStats.filter(function (s) { return s.event_id === attSel; })[0];
    var link = ATT_BASE + attSel;
    host.textContent = "";
    var sel = el("select", { class: "msearch", "aria-label": "Event", style: "max-width:100%;min-width:0" });
    attStats.slice().reverse().forEach(function (s) { var o = el("option", { value: s.event_id, text: attEvLabel(s) }); if (s.event_id === attSel) o.selected = true; sel.append(o); });
    sel.addEventListener("change", function () { attSel = sel.value; attTimes = []; attRender(); attLoad(); });
    var qrBox = el("div", { style: "width:200px;height:200px;background:#fff;border-radius:14px;padding:6px;flex:none;display:grid;place-items:center;color:#555;font-size:.8rem", text: "QR…" });
    loadQr().then(function () { qrBox.textContent = ""; qrBox.innerHTML = qrSvg(link, 188); }).catch(function () { qrBox.textContent = "QR tool not loaded"; });
    var cp = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Copy link" });
    cp.addEventListener("click", function () {
      function ok() { cp.textContent = "Copied"; setTimeout(function () { cp.textContent = "Copy link"; }, 1500); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(ok, function () { window.prompt("Copy this link", link); }); else window.prompt("Copy this link", link);
    });
    var pr = el("button", { class: "btn btn-red btn-sm", type: "button", text: "Print QR poster" });
    pr.addEventListener("click", function () {
      loadQr().then(function () {
        attPrintHtml(attPosterHtml(esc(cur.title), esc(new Date(cur.event_date + "T12:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })), esc(link.replace("https://", "")), qrSvg(link, 600)));
      });
    });
    var info = el("div", { style: "flex:1 1 240px;min-width:0" },
      el("div", { class: "meta", text: "People checked in" }),
      el("div", { style: "font:800 3.4rem Space Grotesk,Arial,sans-serif;line-height:1.05;color:var(--red)", text: String(cur.total) }),
      el("p", { class: "meta", text: "Show this QR code at the entrance. Each visitor scans it once with their phone. Check-in works from the day before until two days after the event." }),
      el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;margin-top:10px" }, pr, cp));
    var top = el("div", { class: "card", style: "padding:18px;display:flex;gap:22px;flex-wrap:wrap;align-items:center" }, qrBox, info);
    if (!attMonth) attMonth = new Date().toISOString().slice(0, 7);
    var idx = -1; var inMonth = attStats.filter(function (s) { return (s.event_date || "").slice(0, 7) === attMonth; });
    var items = inMonth.map(function (s, i) { if (s.event_id === attSel) idx = i; return { label: new Date((s.event_date || "") + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }), sub: s.title || "Event", value: Number(s.total) }; });
    var c1 = el("div", { class: "card", style: "padding:16px;margin-top:16px" }, attMonthBar(), el("div", { style: "overflow-x:auto", "data-lenis-prevent": "" }));
    c1.lastChild.innerHTML = items.length ? attBars(items, idx) : "<p class='meta'>No events in this month.</p>";
    var b = attBuckets(attTimes);
    var c2 = el("div", { class: "card", style: "padding:16px;margin-top:16px" }, el("h3", { style: "margin:0 0 10px", text: "Check-ins over time: " + cur.title }));
    if (!b.length) c2.append(el("p", { class: "meta", text: "No check-ins yet." }));
    else { var w = el("div", { style: "overflow-x:auto", "data-lenis-prevent": "" }); w.innerHTML = attBars(b, -1); c2.append(w); }
    host.append(el("div", { class: "sec-head" }, el("h2", { text: "Visitor check-in" })), el("p", { class: "meta", text: "Only team leaders and HR can see this." }), el("div", { style: "margin:12px 0" }, sel), top, c1, c2);
  }
  function attInit(state) {
    var sb = sbc(); if (!sb || !document.getElementById("evAttend")) return;
    var uid = state && state.session ? state.session.user.id : "";
    if (uid !== attUid) {
      attUid = uid; attCan = false; attStats = []; attTimes = []; attSel = "";
      if (uid) {
        Promise.resolve(sb.rpc("can_see_attendance")).then(function (r) { attCan = !!(r && r.data === true); attRender(); if (attCan) attLoad(); }, function () { attCan = false; });
      } else attRender();
    }
    if (!attTimer) attTimer = setInterval(function () { if (attCan && document.body.dataset.page === "events" && !document.hidden) attLoad(); }, 20000);
  }
  var _evtPrev = window.TUNRW_EVT;
  window.TUNRW_EVT = function (state) { if (_evtPrev) _evtPrev(state); attInit(state); };

/* ---------- profile menu ---------- */
  var profState = null;
  var PROF_ROLE = { pending: "Waiting for approval", visitor: "Visitor", team: "Team member", admin: "Admin", rejected: "Access declined" };
  function profCss() {
    document.head.append(el("style", { text:
      "#logoutBtn{display:none!important}" +
      ".prof{position:relative;display:inline-block}" +
      ".prof-btn{width:40px;height:40px;border-radius:50%;border:2px solid var(--red);background:var(--soft);color:var(--ink);font:700 .95rem var(--display);cursor:pointer;padding:0;overflow:hidden;display:grid;place-items:center}" +
      ".prof-btn img,.prof-av img{width:100%;height:100%;object-fit:cover;display:block}" +
      ".prof-pop{position:absolute;right:0;top:calc(100% + 10px);min-width:230px;background:var(--paper);color:var(--ink);border:1.5px solid var(--line);border-radius:16px;box-shadow:0 14px 40px rgba(0,0,0,.22);padding:8px;z-index:60;transform-origin:top right;animation:profIn .2s cubic-bezier(.22,.8,.3,1)}" +
      "@keyframes profIn{from{opacity:0;transform:translateY(-6px) scale(.97)}to{opacity:1;transform:none}}" +
      ".prof-who{padding:10px 12px 12px;border-bottom:1px solid var(--line);margin-bottom:6px}.prof-who b{display:block;overflow-wrap:anywhere}.prof-who span{font-size:.82rem;opacity:.7}" +
      ".prof-item{display:block;width:100%;text-align:left;background:none;border:0;color:inherit;font:500 .95rem var(--body);padding:10px 12px;border-radius:10px;cursor:pointer}.prof-item:hover{background:var(--soft)}.prof-item.out{color:var(--red)}" +
      "#profDlg{border:1.5px solid var(--line);border-radius:20px;padding:0;width:min(480px,calc(100% - 32px));max-height:90vh;background:var(--paper);color:var(--ink)}" +
      "#profDlg .pd{padding:22px;display:grid;gap:14px}#profDlg h2{margin:0;font-size:1.4rem}#profDlg h3{margin:10px 0 0;font-size:1.05rem}" +
      "#profDlg label{display:grid;gap:6px;font-size:.85rem;font-weight:600}" +
      "#profDlg input,#profDlg textarea{font:400 1rem var(--body);padding:.65rem .8rem;border-radius:12px;border:1.5px solid var(--line);background:var(--paper);color:var(--ink);width:100%}" +
      "#profDlg input:disabled{opacity:.6;background:var(--soft)}" +
      "#profDlg .prof-av{flex:none;aspect-ratio:1;width:84px;height:84px;border-radius:50%;overflow:hidden;border:2px solid var(--red);display:grid;place-items:center;background:var(--soft);font:700 1.6rem var(--display)}" +
      "#profDlg .prow{display:flex;gap:14px;align-items:center}#profDlg .prow input{border:0;padding:0}" +
      "#profDlg .pnote{font-size:.8rem;opacity:.65;margin:0}"
    }));
  }
  function profInitials(n) {
    var p = (n || "?").trim().split(/\s+/);
    return ((p[0] || "?").charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : "")).toUpperCase();
  }
  function profFill(node, url, name) {
    node.textContent = "";
    if (url) node.append(el("img", { src: url, alt: "" })); else node.textContent = profInitials(name);
  }
  function profField(text, input) { var l = el("label"); l.append(text, input); return l; }
  function profContact() {
    location.hash = "#home";
    setTimeout(function () { var c = document.getElementById("contact"); if (c) c.scrollIntoView({ behavior: "smooth", block: "start" }); }, 450);
  }
  function profBuild() {
    var pop = null;
    var btn = el("button", { class: "prof-btn", type: "button", "aria-label": "Profile menu", "aria-haspopup": "true", "aria-expanded": "false" });
    var wrap = el("div", { class: "prof", id: "profMenu" });
    wrap.append(btn);
    function close() { if (pop) { pop.remove(); pop = null; btn.setAttribute("aria-expanded", "false"); } }
    function item(t, cls, fn) {
      return el("button", { class: "prof-item " + cls, type: "button", role: "menuitem", text: t, onclick: function () { close(); fn(); } });
    }
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (pop) { close(); return; }
      var s = profState || {}, p = s.profile || {}, u = (s.session && s.session.user) || {};
      var lab = PROF_ROLE[p.role] || "";
      if (p.role === "team" && (p.post_access || []).indexOf("leader") > -1) lab = "Team leader";
      var who = el("div", { class: "prof-who" }, el("b", { text: p.full_name || u.email || "" }), el("span", { text: lab }));
      pop = el("div", { class: "prof-pop", role: "menu" }, who,
        item("Settings", "", profSettings),
        item("Contact", "", profContact),
        item("Log out", "out", function () { var sb = sbc(); if (sb) sb.auth.signOut(); }));
      wrap.append(pop); btn.setAttribute("aria-expanded", "true");
    });
    document.addEventListener("click", function (ev) { if (pop && !wrap.contains(ev.target)) close(); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") close(); });
    return wrap;
  }
/* ---------- print member list (HR) ---------- */
  function memTeamLabel(t) {
    if (t === "hr") return "HR"; if (t === "ga") return "GA";
    return String(t).replace(/_/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }
  function memDay(s) { var d = s ? new Date(s) : null; return d && !isNaN(d) ? d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : ""; }
  function memPrintMobile(html) {
    var old = document.getElementById("memPrintView"); if (old) old.remove();
    var ob = document.getElementById("memPrintBar"); if (ob) ob.remove();
    var os = document.getElementById("memPrintCss"); if (os) os.remove();
    var doc = new DOMParser().parseFromString(html, "text/html");
    var css = doc.querySelector("style").textContent.replace(/@page\{[^}]*\}/, "").replace("body{", ".w{");
    var host = document.createElement("div"); host.id = "memPrintView";
    var sr = host.attachShadow({ mode: "open" });
    sr.innerHTML = "<style>" + css + ".w{background:#fff;overflow-x:auto}@media screen{table{min-width:900px}}@media print{.w{overflow:visible}}</style><div class='w'>" + doc.body.innerHTML + "</div>";
    var st = document.createElement("style"); st.id = "memPrintCss";
    st.textContent = "#memPrintView{position:fixed;inset:0;z-index:99998;background:#fff;overflow:auto;padding:60px 12px 12px}#memPrintBar{position:fixed;left:0;right:0;top:0;z-index:99999;display:flex;gap:10px;justify-content:space-between;align-items:center;padding:10px 12px;background:#111;color:#fff}@media print{@page{size:A4 landscape;margin:12mm}body>*:not(#memPrintView){display:none!important}#memPrintBar{display:none!important}#memPrintView{position:static;padding:0;overflow:visible}}";
    var bar = document.createElement("div"); bar.id = "memPrintBar";
    var pr = document.createElement("button"); pr.type = "button"; pr.className = "btn btn-sm btn-red"; pr.textContent = "Print / Save as PDF";
    var cl = document.createElement("button"); cl.type = "button"; cl.className = "btn btn-sm btn-ghost"; cl.style.color = "#fff"; cl.textContent = "Close";
    pr.addEventListener("click", function () { window.print(); });
    cl.addEventListener("click", function () { host.remove(); bar.remove(); st.remove(); });
    bar.append(pr, cl);
    document.head.append(st); document.body.append(host, bar);
    setTimeout(function () { try { window.print(); } catch (e) { /* use the button */ } }, 400);
  }
  function memPrintDo(state) {
    var list = ((state && state.members) || []).slice().sort(function (a, b) { return (a.full_name || "").localeCompare(b.full_name || "", undefined, { sensitivity: "base" }); });
    var rows = list.map(function (m, i) {
      var access = (m.post_access || []).map(function (a) { return a === "leader" ? "Team leader" : memTeamLabel(a); }).join(", ");
      return "<tr><td>" + (i + 1) + "</td><td>" + esc(m.full_name || "") + "</td><td>" + esc(m.email || "") + "</td><td>" + esc(m.phone || "") + "</td><td>" + esc(m.role || "") + "</td><td>" + esc((m.teams || []).map(memTeamLabel).join(", ")) + "</td><td>" + esc(access) + "</td><td>" + esc(memDay(m.created_at)) + "</td><td>" + esc(m.bio || "") + "</td></tr>";
    }).join("");
    var html = "<!doctype html><html><head><meta charset=\"utf-8\"><title>TunRW member list</title><style>@page{size:A4 landscape;margin:12mm}body{font:11px Arial,sans-serif;color:#000}h1{font-size:18px;margin:0 0 4px}p{margin:0 0 12px;color:#555}table{width:100%;border-collapse:collapse}th,td{border:1px solid #bbb;padding:4px 6px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#eee}tr{page-break-inside:avoid}</style></head><body><h1>TunRW Aachen - Member list</h1><p>Printed " + esc(memDay(new Date().toISOString())) + " - " + list.length + " members</p><table><thead><tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th>Team roles</th><th>Access</th><th>Member since</th><th>Bio</th></tr></thead><tbody>" + rows + "</tbody></table></body></html>";
    if (matchMedia("(pointer:coarse)").matches) { memPrintMobile(html); return; }
    var fr = document.createElement("iframe");
    fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.append(fr);
    var d = fr.contentWindow.document; d.open(); d.write(html); d.close();
    var done = function () { fr.remove(); };
    fr.contentWindow.onafterprint = done; setTimeout(done, 120000);
    setTimeout(function () { fr.contentWindow.focus(); fr.contentWindow.print(); }, 300);
  }
  function logDlg() {
    var dlg = document.getElementById("logDlg"); if (dlg) dlg.remove();
    dlg = el("dialog", { id: "logDlg", style: "width:min(94vw,760px);max-height:88vh;padding:0;overflow:hidden" });
    var wrap = el("div", { style: "display:flex;flex-direction:column;max-height:88vh" });
    var head = el("div", { style: "display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 18px 10px" });
    var ttl = el("h3", { style: "margin:0;font-family:Space Grotesk,sans-serif", text: "Activity log" });
    var live = el("span", { style: "font-size:.72rem;font-weight:700;color:var(--red);letter-spacing:.08em", text: "LIVE" });
    var x = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Close" });
    var left = el("div", { style: "display:flex;align-items:center;gap:10px" }); left.append(ttl, live);
    head.append(left, x);
    var tabs = el("div", { style: "display:flex;gap:8px;padding:0 18px 12px;border-bottom:1px solid var(--line)" });
    var tA = el("button", { class: "btn btn-sm", type: "button", text: "Activity" });
    var tS = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Subscribers" });
    tabs.append(tA, tS);
    var body = el("div", { style: "overflow:auto;padding:6px 18px 18px;min-height:240px;max-height:62vh" });
    wrap.append(head, tabs, body); dlg.append(wrap); document.body.append(dlg);
    var tab = "a", timer = null;
    function fmt(s) { try { return new Date(s).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }); } catch (e) { return s; } }
    function msg(s) { body.textContent = ""; body.append(el("p", { class: "muted", style: "padding:14px 0", text: s })); }
    function badge(ok, label) {
      return el("span", { style: "display:inline-block;padding:2px 9px;border-radius:999px;font-size:.75rem;font-weight:700;margin-right:6px;border:1px solid " + (ok ? "#1f9d55" : "var(--line)") + ";color:" + (ok ? "#1f9d55" : "var(--muted)"), text: (ok ? "✓ " : "✗ ") + label });
    }
    async function loadA() {
      var r = await sbc().from("activity_log").select("*").order("created_at", { ascending: false }).limit(200);
      if (r.error) return msg("Could not load: " + r.error.message);
      var rows = r.data || []; if (!rows.length) return msg("No activity yet.");
      var top = body.scrollTop; body.textContent = "";
      rows.forEach(function (x) {
        var row = el("div", { style: "padding:10px 0;border-bottom:1px solid var(--line)" });
        var l1 = el("div", { style: "display:flex;flex-wrap:wrap;gap:6px;align-items:baseline" });
        l1.append(el("strong", { text: x.actor_name || "System" }), el("span", { text: x.action }), el("span", { class: "muted", text: x.area ? "· " + x.area : "" }));
        row.append(l1);
        if (x.detail) row.append(el("div", { style: "font-size:.9rem;overflow-wrap:anywhere", text: x.detail }));
        row.append(el("div", { class: "muted", style: "font-size:.78rem;font-variant-numeric:tabular-nums", text: fmt(x.created_at) }));
        body.append(row);
      });
      body.scrollTop = top;
    }
    async function loadS() {
      var r = await sbc().rpc("subscription_status");
      if (r.error) return msg("Could not load: " + r.error.message);
      var rows = r.data || []; if (!rows.length) return msg("No members yet.");
      rows.sort(function (a, b) { return (b.subscribed ? 1 : 0) - (a.subscribed ? 1 : 0) || String(a.full_name || a.email).localeCompare(String(b.full_name || b.email)); });
      var yes = rows.filter(function (x) { return x.subscribed; }).length;
      var top = body.scrollTop; body.textContent = "";
      body.append(el("p", { class: "muted", style: "padding:10px 0 4px;font-size:.88rem", text: yes + " subscribed · " + (rows.length - yes) + " not subscribed" }));
      rows.forEach(function (x) {
        var row = el("div", { style: "display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;padding:10px 0;border-bottom:1px solid var(--line)" });
        var a = el("div", { style: "min-width:0" });
        a.append(el("strong", { text: x.full_name || x.email || "Guest" }), el("div", { class: "muted", style: "font-size:.8rem;overflow-wrap:anywhere", text: (x.email || "") + (x.role ? " · " + x.role : " · guest") }));
        var b = el("div", {});
        if (x.subscribed) b.append(badge(!!x.news, "News"), badge(!!x.events, "Alerts")); else b.append(badge(false, "Not subscribed"));
        row.append(a, b); body.append(row);
      });
      body.scrollTop = top;
    }
    function go() { (tab === "a" ? loadA() : loadS()).catch(function (e) { msg("Error: " + e.message); }); }
    function sel(k) {
      tab = k; tA.className = "btn btn-sm" + (k === "a" ? "" : " btn-ghost"); tS.className = "btn btn-sm" + (k === "s" ? "" : " btn-ghost");
      msg("Loading..."); go();
    }
    tA.addEventListener("click", function () { sel("a"); });
    tS.addEventListener("click", function () { sel("s"); });
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    x.addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("close", function () { stop(); dlg.remove(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.showModal(); sel("a"); timer = setInterval(go, 4000);
  }
  function memPrint(state) {
    var host = document.getElementById("p-members"); if (!host) return;
    var p = state && state.profile;
    var hr = !!p && (p.role === "admin" || (p.role === "team" && (p.teams || []).indexOf("hr") > -1));
    var b = document.getElementById("memPrintBtn");
    if (!hr) { if (b) b.remove(); var lb0 = document.getElementById("memLogBtn"); if (lb0) lb0.remove(); return; }
    if (b) return;
    b = el("button", { id: "memPrintBtn", class: "btn btn-ghost btn-sm", type: "button", style: "margin-top:10px", text: "Print member list" });
    b.addEventListener("click", function () { memPrintDo(profState); });
    var msg = document.getElementById("memberMsg");
    (msg && msg.parentNode ? msg.parentNode : host).append(b);
    var lb = el("button", { id: "memLogBtn", class: "btn btn-ghost btn-sm", type: "button", style: "margin:10px 0 0 10px", text: "Activity log" });
    lb.addEventListener("click", logDlg);
    b.after(lb);
  }
  window.TUNRW_PROF = function (state) {
    profState = state; memPrint(state);
    var box = document.querySelector(".actions"); if (!box) return;
    var u = state && state.session && state.session.user, p = state && state.profile;
    var wrap = document.getElementById("profMenu");
    if (!u) { if (wrap) wrap.hidden = true; return; }
    if (!wrap) { wrap = profBuild(); box.append(wrap); }
    wrap.hidden = false;
    profFill(wrap.querySelector(".prof-btn"), p && p.avatar_url, (p && p.full_name) || u.email);
  };
  function profCropper(file) {
    var BOX = 240, url = URL.createObjectURL(file), zoom = 1, ox = 0, oy = 0, nw = 0, nh = 0, base = 1;
    var img = el("img", { alt: "", draggable: "false", style: "position:absolute;max-width:none;user-select:none;-webkit-user-drag:none;pointer-events:none" });
    var box = el("div", { style: "position:relative;width:" + BOX + "px;height:" + BOX + "px;border-radius:50%;overflow:hidden;border:2px solid var(--red);background:var(--soft);cursor:grab;touch-action:none;margin:0 auto" });
    box.append(img);
    var zr = el("input", { type: "range", min: "1", max: "4", step: "0.01", value: "1", "aria-label": "Zoom" });
    var node = el("div", { style: "display:grid;gap:10px;justify-items:center" });
    var hint = el("p", { class: "pnote", text: "Drag to move. Use the slider to zoom." });
    zr.style.maxWidth = "280px";
    node.append(box, zr, hint);
    function geo() { var s = base * zoom, w = nw * s, h = nh * s; return { w: w, h: h }; }
    function draw() {
      if (!nw) return;
      var g = geo(), mx = Math.max(0, (g.w - BOX) / 2), my = Math.max(0, (g.h - BOX) / 2);
      ox = Math.min(mx, Math.max(-mx, ox)); oy = Math.min(my, Math.max(-my, oy));
      img.style.width = g.w + "px"; img.style.height = g.h + "px";
      img.style.left = ((BOX - g.w) / 2 + ox) + "px"; img.style.top = ((BOX - g.h) / 2 + oy) + "px";
    }
    img.onload = function () { nw = img.naturalWidth; nh = img.naturalHeight; base = Math.max(BOX / nw, BOX / nh); draw(); };
    img.src = url;
    zr.addEventListener("input", function () { zoom = parseFloat(zr.value) || 1; draw(); });
    var drag = null;
    box.addEventListener("pointerdown", function (ev) { drag = { x: ev.clientX, y: ev.clientY, ox: ox, oy: oy }; box.setPointerCapture(ev.pointerId); box.style.cursor = "grabbing"; });
    box.addEventListener("pointermove", function (ev) { if (!drag) return; ox = drag.ox + ev.clientX - drag.x; oy = drag.oy + ev.clientY - drag.y; draw(); });
    function end() { drag = null; box.style.cursor = "grab"; }
    box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
    box.addEventListener("wheel", function (ev) {
      ev.preventDefault(); zoom = Math.min(4, Math.max(1, zoom + (ev.deltaY < 0 ? 0.08 : -0.08))); zr.value = String(zoom); draw();
    }, { passive: false });
    function getBlob() {
      return new Promise(function (res, rej) {
        var OUT = 512, f = OUT / BOX, g = geo(), cv = document.createElement("canvas");
        cv.width = OUT; cv.height = OUT;
        var cx = cv.getContext("2d"); cx.fillStyle = "#ffffff"; cx.fillRect(0, 0, OUT, OUT);
        cx.drawImage(img, ((BOX - g.w) / 2 + ox) * f, ((BOX - g.h) / 2 + oy) * f, g.w * f, g.h * f);
        cv.toBlob(function (b) { if (b) res(b); else rej(new Error("Could not process the photo.")); }, "image/jpeg", 0.9);
      });
    }
    return { node: node, getBlob: getBlob };
  }
  function profSettings() {
    var s = profState, sb = sbc(); if (!s || !s.session || !sb) return;
    var u = s.session.user, p = s.profile || {};
    var old = document.getElementById("profDlg"); if (old) old.remove();
    var d = el("dialog", { id: "profDlg", "data-lenis-prevent": "", "aria-label": "Settings" });
    var av = el("div", { class: "prof-av" }); profFill(av, p.avatar_url, p.full_name || u.email);
    var file = el("input", { type: "file", accept: "image/*" });
    var cropBox = el("div"), crop = null;
    file.addEventListener("change", function () {
      var f = file.files && file.files[0]; cropBox.textContent = ""; crop = null;
      if (!f) return;
      crop = profCropper(f); cropBox.append(crop.node);
    });
    var name = el("input", { type: "text", disabled: "" }); name.value = p.full_name || "";
    var phone = el("input", { type: "text", disabled: "" }); phone.value = p.phone || "";
    var mail = el("input", { type: "text", disabled: "" }); mail.value = u.email || "";
    var bio = el("textarea", { maxlength: "500", rows: "4", placeholder: "Write a short bio" }); bio.value = p.bio || "";
    var msg = el("p", { class: "form-msg", role: "status" });
    var save = el("button", { class: "btn btn-red", type: "button", text: "Save profile" });
    save.addEventListener("click", function () {
      var f = file.files && file.files[0], up = Promise.resolve(p.avatar_url || null);
      if (f && crop) {
        var path = "avatars/" + u.id + "/" + Date.now() + ".jpg";
        up = crop.getBlob().then(function (blob) { return sb.storage.from("media").upload(path, blob, { contentType: "image/jpeg", upsert: false }); }).then(function (r) {
          if (r.error) throw r.error;
          return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
        });
      }
      msg.textContent = "Saving...";
      up.then(function (url) {
        var b = bio.value.trim();
        return sb.rpc("update_my_profile", { p_bio: b, p_avatar: url }).then(function (r) {
          if (r.error) throw r.error;
          s.profile = Object.assign({}, s.profile, { bio: b, avatar_url: url });
          window.TUNRW_PROF(s); cropBox.textContent = ""; crop = null; file.value = ""; profFill(av, url, p.full_name || u.email); msg.textContent = "Saved.";
        });
      }).catch(function (e) { msg.textContent = (e && e.message) || "Could not save."; });
    });
    var oldp = el("input", { type: "password", autocomplete: "current-password" });
    var newp = el("input", { type: "password", autocomplete: "new-password" });
    var conf = el("input", { type: "password", autocomplete: "new-password" });
    var pm = el("p", { class: "form-msg", role: "status" });
    var pb = el("button", { class: "btn btn-ghost", type: "button", text: "Change password" });
    pb.addEventListener("click", function () {
      var o = oldp.value, n = newp.value;
      if (!o || !n) { pm.textContent = "Fill all fields."; return; }
      if (n.length < 6) { pm.textContent = "New password needs at least 6 characters."; return; }
      if (n !== conf.value) { pm.textContent = "New passwords do not match."; return; }
      pm.textContent = "Checking...";
      sb.auth.signInWithPassword({ email: u.email, password: o }).then(function (r) {
        if (r.error) { pm.textContent = "Old password is wrong."; return; }
        return sb.auth.updateUser({ password: n }).then(function (r2) {
          if (r2.error) { pm.textContent = r2.error.message; return; }
          pm.textContent = "Password changed."; oldp.value = ""; newp.value = ""; conf.value = "";
        });
      }).catch(function (e) { pm.textContent = (e && e.message) || "Could not change password."; });
    });
    var closeB = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Close", onclick: function () { d.close(); } });
    var pd = el("div", { class: "pd" });
    var head = el("div", { style: "display:flex;justify-content:space-between;align-items:center" }, el("h2", { text: "Settings" }), closeB);
    var row = el("div", { class: "prow" }); row.append(av, file);
    pd.append(head, row, cropBox,
      profField("Name", name), profField("Phone", phone), profField("Email", mail),
      el("p", { class: "pnote", text: "Name and phone can only be changed by an admin." }),
      profField("Bio", bio), save, msg,
      el("h3", { text: "Change password" }),
      profField("Old password", oldp), profField("New password", newp), profField("Repeat new password", conf), pb, pm);
    d.append(pd);
    d.addEventListener("click", function (ev) { if (ev.target === d) d.close(); });
    d.addEventListener("close", function () { d.remove(); });
    document.body.append(d); d.showModal();
  }

  /* ---------- home circle link ---------- */
  function discCss() {
    document.head.append(el("style", { text: ".disc{cursor:pointer}.disc:hover{filter:brightness(1.07)}.disc:focus-visible{outline:3px solid var(--red);outline-offset:6px}" }));
  }
  function evNearest() {
    var tk = evTodayKey(), t0 = new Date(tk + "T00:00:00").getTime(), best = null, bd = 1e18;
    evRows.forEach(function (r) {
      if (!r.event_date) return;
      if (!best || r.event_date > best) best = r.event_date;
    });
    if (best) { var p = best.split("-"); evView = { y: +p[0], m: +p[1] - 1 }; evRenderCal(); }
    return best;
  }
  function discGo() {
    var d = document.querySelector(".disc"); if (!d || d._busy) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { location.hash = "#events"; return; }
    d._busy = true;
    var r = d.getBoundingClientRect(), bg = getComputedStyle(d).backgroundColor;
    if (!bg || /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) bg = "#D7141A";
    var fly = el("div", { style: "position:fixed;left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px;border-radius:50%;z-index:300;pointer-events:none;box-shadow:0 10px 40px rgba(0,0,0,.25);background:" + bg });
    document.body.append(fly);
    location.hash = "#events"; window.scrollTo(0, 0);
    var pg = document.getElementById("p-events");
    if (pg) pg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-out" });
    var tries = 0;
    (function find() {
      var cal = document.getElementById("evCal"), dot = null;
      if (evRows && evRows.length) {
        var key = evNearest(); cal = document.getElementById("evCal");
        var dn = key ? String(+key.slice(8)) : "";
        dot = [].slice.call(cal.querySelectorAll(".ev-dot")).filter(function (b) { return b.textContent === dn; })[0] || null;
      } else if (tries++ < 20) { setTimeout(find, 100); return; }
      var t = dot || cal;
      if (t) t.scrollIntoView({ block: "center", behavior: "instant" });
      setTimeout(function () {
        var tr, col = "#1F9D55";
        if (dot) { tr = dot.getBoundingClientRect(); col = getComputedStyle(dot).backgroundColor || col; }
        else if (cal) { var c = cal.getBoundingClientRect(); tr = { left: c.left + c.width / 2 - 7, top: c.top + c.height / 2 - 7, width: 14, height: 14 }; }
        else tr = { left: innerWidth / 2 - 7, top: innerHeight / 2 - 7, width: 14, height: 14 };
        var a = fly.animate([
          { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", backgroundColor: bg },
          { left: tr.left + "px", top: tr.top + "px", width: tr.width + "px", height: tr.height + "px", backgroundColor: col }
        ], { duration: 1100, easing: "cubic-bezier(.65,0,.25,1)", fill: "forwards" });
        a.onfinish = function () {
          if (dot) dot.animate([{ transform: "scale(1)" }, { transform: "scale(2)" }, { transform: "scale(1)" }], { duration: 600, easing: "ease-in-out" });
          var b = fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
          b.onfinish = function () { fly.remove(); d._busy = false; };
        };
      }, 120);
    })();
  }
  function discLink() {
    var d = document.querySelector(".disc"); if (!d) return;
    d.setAttribute("role", "link"); d.setAttribute("tabindex", "0"); d.setAttribute("aria-label", "Go to the Events page");
    d.addEventListener("click", function (ev) { if (ev.target.closest("a,button")) return; discGo(); });
    d.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); discGo(); } });
  }

  /* ---------- image crop everywhere ---------- */
  function imgCropCss() {
    document.head.append(el("style", { text:
      "#imgCropDlg{border:1.5px solid var(--line);border-radius:20px;padding:0;width:min(440px,calc(100% - 24px));max-height:92vh;background:var(--paper);color:var(--ink)}" +
      "#imgCropDlg .pd{padding:20px;display:grid;gap:14px;justify-items:center}#imgCropDlg h2{margin:0;font-size:1.3rem;justify-self:start}" +
      "#imgCropDlg .asp{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}" +
      "#imgCropDlg .asp button[aria-pressed=true]{background:var(--red);color:#fff;border-color:var(--red)}" +
      "#imgCropDlg input[type=range]{width:100%;max-width:300px}" +
      "#imgCropDlg .acts{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}"
    }));
  }
  function imgCrop(file, aspect, done) {
    var d = el("dialog", { id: "imgCropDlg", "data-lenis-prevent": "", "aria-label": "Crop photo" });
    var url = URL.createObjectURL(file);
    var BW = 320, BH = 240, asp = aspect, zoom = 1, ox = 0, oy = 0, nw = 0, nh = 0, base = 1, finished = false;
    var img = el("img", { alt: "", draggable: "false", style: "position:absolute;max-width:none;user-select:none;-webkit-user-drag:none;pointer-events:none" });
    var box = el("div", { style: "position:relative;overflow:hidden;border-radius:12px;border:2px solid var(--red);background:var(--soft);cursor:grab;touch-action:none" });
    box.append(img);
    function draw() {
      if (!nw) return;
      var s = base * zoom, w = nw * s, h = nh * s, mx = Math.max(0, (w - BW) / 2), my = Math.max(0, (h - BH) / 2);
      ox = Math.min(mx, Math.max(-mx, ox)); oy = Math.min(my, Math.max(-my, oy));
      img.style.width = w + "px"; img.style.height = h + "px";
      img.style.left = ((BW - w) / 2 + ox) + "px"; img.style.top = ((BH - h) / 2 + oy) + "px";
    }
    function size() {
      BW = asp >= 1 ? 320 : Math.round(300 * asp); BH = Math.round(BW / asp);
      box.style.width = BW + "px"; box.style.height = BH + "px";
      if (nw) base = Math.max(BW / nw, BH / nh);
      ox = 0; oy = 0; draw();
    }
    img.onload = function () { nw = img.naturalWidth; nh = img.naturalHeight; size(); };
    img.src = url;
    var zr = el("input", { type: "range", min: "1", max: "4", step: "0.01", value: "1", "aria-label": "Zoom" });
    zr.addEventListener("input", function () { zoom = parseFloat(zr.value) || 1; draw(); });
    var drag = null;
    box.addEventListener("pointerdown", function (ev) { drag = { x: ev.clientX, y: ev.clientY, ox: ox, oy: oy }; box.setPointerCapture(ev.pointerId); box.style.cursor = "grabbing"; });
    box.addEventListener("pointermove", function (ev) { if (!drag) return; ox = drag.ox + ev.clientX - drag.x; oy = drag.oy + ev.clientY - drag.y; draw(); });
    function end() { drag = null; box.style.cursor = "grab"; }
    box.addEventListener("pointerup", end); box.addEventListener("pointercancel", end);
    box.addEventListener("wheel", function (ev) {
      ev.preventDefault(); zoom = Math.min(4, Math.max(1, zoom + (ev.deltaY < 0 ? 0.08 : -0.08))); zr.value = String(zoom); draw();
    }, { passive: false });
    var chips = el("div", { class: "asp" }), cb = [];
    [["1:1", 1], ["4:3", 4 / 3], ["16:9", 16 / 9], ["3:4", 3 / 4]].forEach(function (a) {
      var b = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: a[0], "aria-pressed": Math.abs(a[1] - asp) < 0.01 ? "true" : "false" });
      b.addEventListener("click", function () {
        asp = a[1]; cb.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); size();
      });
      cb.push(b); chips.append(b);
    });
    function finish(res) {
      if (finished) return; finished = true;
      try { d.close(); } catch (e) { }
      d.remove(); URL.revokeObjectURL(url); done(res);
    }
    var use = el("button", { class: "btn btn-red", type: "button", text: "Use photo" });
    use.addEventListener("click", function () {
      var outW = asp >= 1 ? 1600 : Math.round(1600 * asp), outH = Math.round(outW / asp), f = outW / BW;
      var s = base * zoom, w = nw * s, h = nh * s;
      var cv = document.createElement("canvas"); cv.width = outW; cv.height = outH;
      var cx = cv.getContext("2d"), png = file.type === "image/png";
      if (!png) { cx.fillStyle = "#ffffff"; cx.fillRect(0, 0, outW, outH); }
      cx.drawImage(img, ((BW - w) / 2 + ox) * f, ((BH - h) / 2 + oy) * f, w * f, h * f);
      cv.toBlob(function (b) {
        if (!b) { finish(file); return; }
        var base0 = (file.name || "photo").replace(/\.[^.]+$/, "");
        finish(new File([b], base0 + (png ? ".png" : ".jpg"), { type: png ? "image/png" : "image/jpeg" }));
      }, png ? "image/png" : "image/jpeg", 0.9);
    });
    var orig = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Use original" });
    orig.addEventListener("click", function () { finish(file); });
    var cancel = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Cancel" });
    cancel.addEventListener("click", function () { finish(null); });
    d.addEventListener("close", function () { finish(null); });
    var pd = el("div", { class: "pd" });
    pd.append(el("h2", { text: "Crop photo" }), chips, box, zr, el("p", { style: "margin:0;font-size:.8rem;opacity:.65", text: "Drag to move. Use the slider to zoom." }));
    var acts = el("div", { class: "acts" }); acts.append(use, orig, cancel); pd.append(acts);
    d.append(pd); document.body.append(d); d.showModal();
  }
  function imgCropInit() {
    imgCropCss();
    document.addEventListener("change", function (ev) {
      var inp = ev.target;
      if (!inp || inp.tagName !== "INPUT" || inp.type !== "file" || inp._skipCrop || inp.multiple) return;
      if (inp.closest("#profDlg, #imgCropDlg")) return;
      if (!/image/.test(inp.accept || "")) return;
      var f = inp.files && inp.files[0];
      if (!f || !/^image\/(png|jpe?g|webp)$/.test(f.type)) return;
      ev.stopImmediatePropagation();
      imgCrop(f, inp.closest(".evm-card") ? 1 : 4 / 3, function (res) {
        if (!res) { inp.value = ""; return; }
        if (res !== f) { var dt = new DataTransfer(); dt.items.add(res); inp.files = dt.files; }
        inp._skipCrop = true; inp.dispatchEvent(new Event("change", { bubbles: true })); inp._skipCrop = false;
      });
    }, true);
  }

    /* ---------- start ---------- */
  function init() {
    css(); css2(); invCss(); evCss(); profCss(); discCss(); discLink(); imgCropInit();
    langButton();
    contactBlock();
    newsletterBlock();
    nlHrWatch();
    teamFormField();
    hints(document.body);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) { m.addedNodes.forEach(hints); });
      teamFormField(); contactBlock();
    }).observe(document.body, { childList: true, subtree: true });
    startI18n();
  }
  /* ---------- member cards (NFC / QR) ---------- */
  var CARD_BASE = "https://tunrw.com/#card/";
  var cardCodes = {}, cardsLoaded = false, cardsBusy = false, cardsFailed = false, cardsSt = null, cardsQ = "", qrLoading = null;
  function cardCss() {
    if (document.getElementById("cardCss")) return;
    var s = document.createElement("style"); s.id = "cardCss";
    s.textContent = [
      ".mc-dlg{border:0;padding:0;background:transparent;width:min(420px,94vw);max-height:94vh;overflow:visible}",
      ".mc-dlg::backdrop{background:rgba(10,6,6,.72);backdrop-filter:blur(6px)}",
      ".mc{background:#fff;color:#141010;border-radius:22px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.45);text-align:center;font-family:Inter,Arial,sans-serif}",
      ".mc-top{background:linear-gradient(135deg,#D7141A,#A80F14);padding:18px 20px 70px;color:#fff;display:flex;align-items:center;justify-content:space-between}",
      ".mc-top span{font-size:.72rem;letter-spacing:.16em;font-weight:700}",
      ".mc-top b{font:800 1.5rem Space Grotesk,Arial,sans-serif;letter-spacing:.02em}",
      ".mc-av{width:132px;height:132px;border-radius:50%;margin:-66px auto 0;border:5px solid #fff;background:#141010;color:#fff;display:grid;place-items:center;font:700 2.8rem Space Grotesk,Arial,sans-serif;overflow:hidden;position:relative}",
      ".mc-av img{width:100%;height:100%;object-fit:cover;display:block}",
      ".mc-body{padding:14px 24px 22px}",
      ".mc-body h2{margin:6px 0 10px;font:700 1.65rem Space Grotesk,Arial,sans-serif;overflow-wrap:anywhere;color:#141010}",
      ".mc-pill{display:inline-block;background:#D7141A;color:#fff;font-size:.74rem;font-weight:700;letter-spacing:.08em;padding:5px 12px;border-radius:999px;text-transform:uppercase}",
      ".mc-teams{margin-top:10px;display:flex;gap:6px;flex-wrap:wrap;justify-content:center}",
      ".mc-teams b{font-size:.78rem;background:#f3eceb;border-radius:999px;padding:4px 10px;color:#141010}",
      ".mc-kv{margin:16px 0 0;color:#5b4f4e;font-size:.92rem}",
      ".mc-bio{margin:12px 0 0;font-size:.95rem;line-height:1.5;overflow-wrap:anywhere;color:#141010}",
      ".mc-ok{margin-top:16px;font-size:.8rem;color:#1c7a3d;font-weight:700}",
      ".mc-bad{padding:34px 24px;color:#141010}.mc-bad h2{margin:0 0 8px;font:700 1.4rem Space Grotesk,Arial,sans-serif}",
      ".mc-x{display:block;width:100%;border:0;border-top:1px solid #eee;background:#faf6f5;padding:14px;font:600 .95rem Inter,Arial,sans-serif;color:#D7141A;cursor:pointer}",
      ".cd-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 14px;border:1px solid rgba(128,128,128,.28);border-radius:14px;margin-bottom:10px}",
      ".cd-av{width:42px;height:42px;border-radius:50%;background:#141010;color:#fff;display:grid;place-items:center;font-weight:700;overflow:hidden;flex:none}",
      ".cd-av img{width:100%;height:100%;object-fit:cover}",
      ".cd-name{flex:1 1 160px;min-width:0;font-weight:700;overflow-wrap:anywhere}",
      ".cd-id{font:700 1rem Space Grotesk,Arial,sans-serif;letter-spacing:.12em}",
      ".cd-none{opacity:.6;font-size:.9rem}",
      ".cd-act{display:flex;gap:6px;flex-wrap:wrap}"
    ].join("");
    document.head.append(s);
  }
  function loadQr() {
    if (window.qrcode) return Promise.resolve();
    if (qrLoading) return qrLoading;
    qrLoading = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js";
      s.onload = res; s.onerror = function () { qrLoading = null; rej(new Error("qr")); };
      document.head.append(s);
    });
    return qrLoading;
  }
  function qrSvg(text, px) {
    var q = window.qrcode(0, "M"); q.addData(text); q.make();
    var n = q.getModuleCount(), d = "", r, c;
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) if (q.isDark(r, c)) d += "M" + c + " " + r + "h1v1h-1z";
    var t = n + 8;
    return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='-4 -4 " + t + " " + t + "' width='" + px + "' height='" + px + "' shape-rendering='crispEdges'><rect x='-4' y='-4' width='" + t + "' height='" + t + "' fill='#fff'/><path d='" + d + "' fill='#000'/></svg>";
  }
  function cardOpen(code) {
    var sb = sbc(); if (!sb) return;
    cardCss();
    var old = document.getElementById("cardDlg"); if (old) old.remove();
    var dlg = el("dialog", { id: "cardDlg", class: "mc-dlg", "aria-label": "TunRW member card", "data-lenis-prevent": "" });
    var box = el("div", { class: "mc" }, el("div", { class: "mc-bad" }, el("h2", { text: "Loading card…" })));
    dlg.append(box); document.body.append(dlg);
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    function close() {
      try { dlg.close(); } catch (e) { /* ignore */ }
      dlg.remove();
      if (/^#card\//.test(location.hash)) { try { history.replaceState(null, "", location.pathname + location.search + "#home"); } catch (e) { /* ignore */ } }
    }
    dlg.addEventListener("cancel", function (ev) { ev.preventDefault(); close(); });
    dlg.addEventListener("click", function (ev) { if (ev.target === dlg) close(); });
    sb.rpc("get_member_card", { p_code: String(code) }).then(function (r) {
      var d = r && r.data; box.textContent = "";
      var closeBtn = el("button", { class: "mc-x", type: "button", text: "Close", onclick: close });
      if (!d || r.error) {
        box.append(el("div", { class: "mc-bad" }, el("h2", { text: "Card not found" }), el("p", { text: "This member card is not valid or was replaced." })), closeBtn);
        return;
      }
      var name = d.name || "TunRW member";
      var av = el("div", { class: "mc-av" });
      if (d.avatar && /^https:\/\//.test(d.avatar)) av.append(el("img", { src: d.avatar, alt: "" })); else av.textContent = name.trim().charAt(0).toUpperCase();
      var top = el("div", { class: "mc-top" }, el("b", { text: "TunRW" }), el("span", { text: "MEMBER CARD" }));
      var body = el("div", { class: "mc-body" }, el("h2", { text: name }), el("span", { class: "mc-pill", text: (d.role === "team" || d.role === "admin") ? "Team member" : "Member" }));
      var teams = (d.teams || []).filter(Boolean);
      if (teams.length) { var tw = el("div", { class: "mc-teams" }); teams.forEach(function (t) { tw.append(el("b", { text: memTeamLabel(t) })); }); body.append(tw); }
      var since = memDay(d.since); if (since) body.append(el("p", { class: "mc-kv", text: "Member since " + since }));
      if (d.bio) body.append(el("p", { class: "mc-bio", text: d.bio }));
      if (d.email) body.append(el("p", { class: "mc-kv", style: "margin-top:14px" }, el("a", { href: "mailto:" + d.email, style: "color:inherit;overflow-wrap:anywhere", text: d.email })));
      if (d.phone) body.append(el("p", { class: "mc-kv", style: "margin-top:4px" }, el("a", { href: "tel:" + String(d.phone).replace(/[^+0-9]/g, ""), style: "color:inherit", text: d.phone })));
      body.append(el("p", { class: "mc-ok", text: "✓ Valid TunRW member · ID " + code }));
      box.append(top, av, body, closeBtn);
    });
  }
  function cardHash() {
    var m = /^#card\/(\d{6})$/.exec(location.hash || "");
    if (m) cardOpen(m[1]);
  }
  window.addEventListener("hashchange", cardHash);
  window.addEventListener("load", function () { setTimeout(cardHash, 400); });

  function cardPrint(items) {
    loadQr().then(function () {
      var cells = items.map(function (it) {
        var url = CARD_BASE + it.code;
        return "<div class='c'><div class='q'>" + qrSvg(url, 200) + "</div><div class='n'>" + esc(it.name) + "</div><div class='i'>ID " + esc(it.code) + "</div><div class='u'>" + esc(url.replace("https://", "")) + "</div></div>";
      }).join("");
      var html = "<!doctype html><html><head><meta charset='utf-8'><title>TunRW member cards</title><style>@page{size:A4;margin:10mm}body{font:12px Arial,sans-serif;color:#000;margin:0}h1{font-size:16px;margin:0 0 8px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:8mm}.c{border:1px solid #bbb;border-radius:8px;padding:10px;text-align:center;break-inside:avoid}.q svg{width:44mm;height:44mm}.n{font-weight:700;font-size:14px;margin-top:6px}.i{font-size:13px;letter-spacing:1px;margin-top:2px}.u{font-size:10px;color:#555;margin-top:3px;word-break:break-all}</style></head><body><h1>TunRW member cards</h1><div class='g'>" + cells + "</div></body></html>";
      if (matchMedia("(pointer:coarse)").matches) { memPrintMobile(html); return; }
      var fr = document.createElement("iframe");
      fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
      document.body.append(fr);
      var d = fr.contentWindow.document; d.open(); d.write(html); d.close();
      var done = function () { fr.remove(); };
      fr.contentWindow.onafterprint = done; setTimeout(done, 120000);
      setTimeout(function () { fr.contentWindow.focus(); fr.contentWindow.print(); }, 400);
    }).catch(function () { var m = document.getElementById("cardsMsg"); if (m) m.textContent = "Could not load the QR code tool. Check your connection."; });
  }
  function cardSaveSvg(name, code) {
    loadQr().then(function () {
      var svg = qrSvg(CARD_BASE + code, 600);
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      a.download = "TunRW-card-" + code + ".svg";
      document.body.append(a); a.click(); a.remove();
    });
  }
  function cardsMsg(t) { var m = document.getElementById("cardsMsg"); if (m) m.textContent = t || ""; }
  function cardsRender() {
    var host = document.getElementById("cardsBody"); if (!host) return;
    var sb = sbc();
    var list = ((cardsSt && cardsSt.members) || []).filter(function (m) { return m.role === "team" || m.role === "admin"; })
      .sort(function (a, b) { return (a.full_name || "").localeCompare(b.full_name || "", undefined, { sensitivity: "base" }); });
    host.textContent = "";
    if (!list.length) return;
    cardCss();
    if (!cardsLoaded) { host.append(el("p", { class: "meta", text: cardsFailed ? "Could not load cards." : "Loading cards…" })); return; }
    var q = el("input", { class: "msearch", type: "search", placeholder: "Search members", "aria-label": "Search members", autocomplete: "off", style: "flex:1 1 220px;min-width:0" });
    q.value = cardsQ;
    var mk = el("button", { class: "btn btn-red btn-sm", type: "button", text: "Create all missing cards" });
    var pa = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Print all QR codes" });
    var tools = el("div", { style: "display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px" }, q, mk, pa);
    var rows = el("div");
    host.append(tools, rows);
    function issue(m, fresh) {
      return sb.rpc("issue_member_card", { p_id: m.id, p_new: !!fresh }).then(function (r) {
        if (r.error) { cardsMsg("Not allowed."); return; }
        cardCodes[m.id] = r.data; cardsMsg("");
      });
    }
    function paint() {
      rows.textContent = "";
      var f = cardsQ.trim().toLowerCase();
      list.filter(function (m) { return !f || (m.full_name || "").toLowerCase().indexOf(f) > -1 || (cardCodes[m.id] || "").indexOf(f) > -1; }).forEach(function (m) {
        var code = cardCodes[m.id], nm = m.full_name || m.email || "Member";
        var av = el("div", { class: "cd-av" });
        if (m.avatar_url && /^https:\/\//.test(m.avatar_url)) av.append(el("img", { src: m.avatar_url, alt: "" })); else av.textContent = nm.trim().charAt(0).toUpperCase();
        var row = el("div", { class: "cd-row" }, av, el("div", { class: "cd-name", text: nm }));
        var act = el("div", { class: "cd-act" });
        if (!code) {
          row.append(el("span", { class: "cd-none", text: "No card yet" }));
          act.append(el("button", { class: "btn btn-red btn-sm", type: "button", text: "Create card", onclick: function () { issue(m, false).then(paint); } }));
        } else {
          row.append(el("span", { class: "cd-id", text: code }));
          var cp = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Copy link" });
          cp.addEventListener("click", function () {
            var url = CARD_BASE + code;
            function ok() { cp.textContent = "Copied"; setTimeout(function () { cp.textContent = "Copy link"; }, 1500); }
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function () { window.prompt("Copy this link", url); });
            else window.prompt("Copy this link", url);
          });
          act.append(
            cp,
            el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Print QR", onclick: function () { cardPrint([{ name: nm, code: code }]); } }),
            el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "QR file", onclick: function () { cardSaveSvg(nm, code); } }),
            el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Preview", onclick: function () { cardOpen(code); } }),
            el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "New ID", onclick: function () { if (window.confirm("Make a new ID for " + nm + "? The old card stops working.")) issue(m, true).then(paint); } }),
            el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Remove", onclick: function () { if (window.confirm("Remove the card of " + nm + "? The old card stops working.")) sb.rpc("revoke_member_card", { p_id: m.id }).then(function (r) { if (r.error) cardsMsg("Not allowed."); else { delete cardCodes[m.id]; paint(); } }); } })
          );
        }
        row.append(act); rows.append(row);
      });
      if (!rows.childNodes.length) rows.append(el("p", { class: "meta", text: "No members found." }));
    }
    q.addEventListener("input", function () { cardsQ = q.value; paint(); });
    mk.addEventListener("click", function () {
      var todo = list.filter(function (m) { return !cardCodes[m.id]; });
      if (!todo.length) { cardsMsg("Everyone already has a card."); return; }
      mk.disabled = true; cardsMsg("Creating " + todo.length + " cards…");
      todo.reduce(function (p, m) { return p.then(function () { return issue(m, false); }); }, Promise.resolve()).then(function () { mk.disabled = false; cardsMsg("Done."); paint(); });
    });
    pa.addEventListener("click", function () {
      var items = list.filter(function (m) { return cardCodes[m.id]; }).map(function (m) { return { name: m.full_name || m.email || "Member", code: cardCodes[m.id] }; });
      if (!items.length) { cardsMsg("Create cards first."); return; }
      cardPrint(items);
    });
    paint();
  }
  window.TUNRW_CARDS = function (state) {
    cardsSt = state;
    var host = document.getElementById("cardsBody"), sb = sbc();
    if (!host || !sb) return;
    if (!((state && state.members) || []).length) { host.textContent = ""; return; }
    if (!cardsLoaded && !cardsBusy && !cardsFailed) {
      cardsBusy = true;
      sb.rpc("list_member_cards").then(function (r) {
        cardsBusy = false;
        if (r.error) { cardsFailed = true; } else { cardsLoaded = true; cardCodes = {}; (r.data || []).forEach(function (x) { cardCodes[x.member_id] = x.code; }); }
        cardsRender();
      });
    }
    cardsRender();
  };

  /* ---------- protocol files (upload) ---------- */
  var pfLoaded = false, pfBusy = false, pfRows = [], pfSt = null, pfUid = "";
  function pfSize(n) { n = Number(n) || 0; return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  var pfObs = null;
  function pfRender() {
    var host = document.getElementById("protoFiles"); if (host) host.textContent = "";
    Array.prototype.forEach.call(document.querySelectorAll("#teamInfo .pf-box"), function (b) { b.remove(); });
    if (!pfObs && window.MutationObserver) {
      pfObs = new MutationObserver(function () { var d = document.getElementById("teamDlg"); if (d && !d.querySelector(".pf-box")) pfRender(); });
      pfObs.observe(document.body, { childList: true });
    }
    var dlg = document.getElementById("teamDlg"); if (!dlg) return;
    var old = dlg.querySelector(".pf-box"); if (old) old.remove();
    var sb = sbc(), p = pfSt && pfSt.profile, uid = pfSt && pfSt.session ? pfSt.session.user.id : "";
    if (!p || !(p.role === "team" || p.role === "admin") || !sb) return;
    var form = dlg.querySelector(".dlg-form"); if (!form) return;
    var h2 = form.querySelector("h2"), title = h2 ? h2.textContent.trim() : "", key = "";
    Array.prototype.forEach.call(document.querySelectorAll("#teamInfo > *"), function (c) {
      var h3 = c.querySelector("h3"), pill = c.querySelector(".pill-event");
      if (!key && h3 && pill && h3.textContent.trim() === title) key = pill.textContent.trim().toLowerCase();
    });
    if (!key) return;
    var myTeams = p.teams || [];
    var hr = p.role === "admin" || myTeams.indexOf("hr") > -1;
    var canUp = hr || myTeams.indexOf(key) > -1;
    var rows = pfRows.filter(function (r) { return (r.team || "nawarni") === key; });
    var box = el("div", { class: "pf-box", style: "margin-top:18px;padding-top:14px;border-top:1px solid rgba(128,128,128,.3)" });
    box.append(el("h3", { style: "margin:0 0 10px", text: "Files" }));
    var msg = el("p", { class: "meta", style: "margin:8px 0 0", role: "status" });
    if (canUp) {
      var inp = el("input", { type: "file", multiple: "", accept: ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.png,.jpg,.jpeg,.zip", style: "display:none" });
      var up = el("button", { class: "btn btn-red btn-sm", type: "button", text: "Upload PDF or file" });
      up.addEventListener("click", function () { inp.click(); });
      inp.addEventListener("change", function () {
        var files = Array.prototype.slice.call(inp.files || []); inp.value = "";
        if (!files.length) return;
        up.disabled = true; msg.textContent = "Uploading…";
        files.reduce(function (pr, f) {
          return pr.then(function () {
            if (f.size > 20 * 1048576) { msg.textContent = f.name + " is bigger than 20 MB."; return; }
            var safe = f.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-80), path = uid + "/" + Date.now() + "-" + safe;
            return sb.storage.from("protocol-files").upload(path, f, { contentType: f.type || "application/octet-stream" }).then(function (r) {
              if (r.error) { msg.textContent = "Upload failed."; return; }
              return sb.from("protocol_files").insert({ name: f.name, path: path, size: f.size, mime: f.type || null, uploader_name: p.full_name || "", team: key }).then(function (r2) { if (r2.error) msg.textContent = "Could not save the file entry."; });
            });
          });
        }, Promise.resolve()).then(function () { pfLoad(true); });
      });
      box.append(up, inp);
    }
    if (!rows.length) box.append(el("p", { class: "meta", style: "margin:10px 0 0", text: "No files yet." }));
    rows.forEach(function (r) {
      var open = el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Open" });
      open.addEventListener("click", function () {
        var w = window.open("", "_blank");
        sb.storage.from("protocol-files").createSignedUrl(r.path, 300).then(function (s) {
          if (s.error || !s.data) { if (w) w.close(); msg.textContent = "Could not open the file."; return; }
          if (w) w.location.href = s.data.signedUrl; else location.href = s.data.signedUrl;
        });
      });
      var act = el("div", { style: "display:flex;gap:6px" }, open);
      if (hr || r.uploaded_by === uid) act.append(el("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Delete", onclick: function () {
        if (!window.confirm("Delete " + r.name + "?")) return;
        sb.storage.from("protocol-files").remove([r.path]).then(function () { return sb.from("protocol_files").delete().eq("id", r.id); }).then(function () { pfLoad(true); });
      } }));
      box.append(el("div", { style: "display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-top:10px" },
        el("div", { style: "min-width:0;overflow-wrap:anywhere" }, el("div", { style: "font-weight:600;font-size:14px", text: r.name }), el("div", { class: "meta", text: pfSize(r.size) + " · " + (r.uploader_name || "Team") + " · " + memDay(r.created_at) })), act));
    });
    box.append(msg);
    form.append(box);
  }
  function pfLoad(force) {
    var sb = sbc(); if (!sb || pfBusy) return;
    if (pfLoaded && !force) return;
    pfBusy = true;
    sb.from("protocol_files").select("*").order("created_at", { ascending: false }).limit(300).then(function (r) { pfBusy = false; pfRows = r.data || []; pfLoaded = true; pfRender(); }, function () { pfBusy = false; });
  }
  function pfInit(state) {
    pfSt = state;
    var uid = state && state.session ? state.session.user.id : "";
    if (uid !== pfUid) { pfUid = uid; pfLoaded = false; pfRows = []; }
    var p = state && state.profile;
    if (p && (p.role === "team" || p.role === "admin") && !pfLoaded) pfLoad(false);
    pfRender();
  }
  var _cardsPrev = window.TUNRW_CARDS;
  window.TUNRW_CARDS = function (state) { if (_cardsPrev) _cardsPrev(state); pfInit(state); };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
