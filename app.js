(function () {
  "use strict";
  var CFG = window.TUNRW_CONFIG || {};
  var configured = !!(CFG.supabaseUrl && CFG.supabaseKey && String(CFG.supabaseUrl).indexOf("YOUR") < 0 && window.supabase);
  var sb = configured ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey) : null;
  window.TUNRW_SB = sb;
  var $ = function (s) { return document.querySelector(s); };
  var SIGNUP = "https://l.instagram.com/?u=https%3A%2F%2Fdocs.google.com%2Fforms%2Fd%2Fe%2F1FAIpQLScoJC615em3C7VC911gsHPzwxYhgztD2-uTR5A4e-uBlE1sxw%2Fviewform%3Fusp%3Dheader%26utm_source%3Dig%26utm_medium%3Dsocial%26utm_content%3Dlink_in_bio&e=AUAb2nIJ0bqP0zi9CIH25gdIXgqyR5uy8Gct2S6HgjcobUomRgPkZjQj7596y1INMh7k406C9Ash4ekAchAS_0tU7qjewjbqvR07X3BOrgxvz85FiV6k9Fs125a3Wh-T42QMoXyu6gEf2DSzmU70nXk";

  var state = { session: null, profile: null, posts: [], photos: [], sponsors: [], merch: [], postsReady: false, eps: [], epsReady: false, team: [], teamReady: false, members: [], loadErr: false };

  document.querySelectorAll("[data-signup]").forEach(function (a) { a.href = SIGNUP; });

  /* ---------- helpers ---------- */
  function h(tag, attrs) {
    var e = document.createElement(tag), a = attrs || {};
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k === "md") e.append(window.TUNRW_MD ? window.TUNRW_MD(v) : document.createTextNode(String(v || "")));
      else if (k.indexOf("on") === 0) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; e.append(c); }
    return e;
  }
  function safeUrl(u) { return /^(https:\/\/|assets\/)/i.test(u || "") ? u : null; }
  function httpsOnly(u) { return /^https:\/\//i.test(u || "") ? u : null; }
  function fmtDate(s) {
    if (!s) return "";
    var d = new Date(s + "T00:00:00"); if (isNaN(d)) return "";
    return d.toLocaleDateString(window.TUNRW_LANG === "de" ? "de-DE" : "en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  }
  function role() { return state.profile ? state.profile.role : null; }
  function isAdmin() { return role() === "admin"; }
  var TEAMS = [["president", "President"], ["vice_president", "Vice President"], ["hr", "HR"], ["nawarni", "Nawarni"], ["events", "Events"], ["treasurer", "Treasurer"], ["sponsor", "Sponsor"], ["media", "Media"], ["board", "Board"]];
  var TEAM_LABEL = {}; TEAMS.forEach(function (t) { TEAM_LABEL[t[0]] = t[1]; }); TEAM_LABEL.ga = "GA"; TEAM_LABEL.leaders = "Leaders";
  function myTeams() { return (state.profile && state.profile.teams) || []; }
  function tmList(s) { return String(s || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean); }
  function tmLabel(s) { return tmList(s).map(function (k) { return TEAM_LABEL[k] || k; }).join(", "); }
  function canView(x) {
    if (!x.team) return true; if (isAdmin() || meetFull()) return true;
    var l = tmList(x.team), mine = myTeams(); if (l.indexOf("ga") > -1) return true;
    if (l.indexOf("leaders") > -1 && role() === "team" && hasAccess("leader")) return true;
    return l.some(function (k) { return mine.indexOf(k) > -1; });
  }
  function teamPicker(selected, roles) {
    var cur = selected.slice(), box = h("div", { class: "member-actions", style: "flex-wrap:wrap;gap:8px" });
    function draw() {
      box.replaceChildren();
      roles.forEach(function (r) {
        var on = cur.indexOf(r) > -1;
        box.append(h("button", { class: "btn btn-sm " + (on ? "btn-red" : "btn-ghost"), type: "button", "aria-pressed": on ? "true" : "false", text: TEAM_LABEL[r] || r, onclick: function () { var i = cur.indexOf(r); if (i > -1) cur.splice(i, 1); else cur.push(r); draw(); } }));
      });
    }
    draw();
    return { el: box, get: function () { return cur.slice(); }, set: function (a) { cur = a.slice(); draw(); } };
  }
  var meetPick = null;
  var ACCESS = [["home", "Home posts and photos"], ["episodes", "Nawarni episodes"], ["team", "Team page"], ["sponsors", "Sponsors page"], ["merch", "Merch page"], ["members", "Manage members"], ["leader", "Team leader (meetings for own role)"]];
  function myAccess() { return (state.profile && state.profile.post_access) || []; }
  function hasAccess(a) { return isAdmin() || ((role() === "team" || role() === "visitor") && myAccess().indexOf(a) > -1); }
  function canHome() { return hasAccess("home"); }
  function canEps() { return hasAccess("episodes"); }
  function canTeamPage() { return hasAccess("team"); }
  function canSponsors() { return hasAccess("sponsors"); }
  function canMerch() { return hasAccess("merch"); }
  function canManage() { return hasAccess("members"); }
  var MEET_ROLES = ["events", "hr", "media", "nawarni", "board", "sponsor", "ga", "leaders"];
  function meetFull() { return canTeamPage() || (role() === "team" && (myTeams().indexOf("hr") > -1 || myTeams().indexOf("board") > -1)); }
  function canMeetFor(t) { if (meetFull()) return true; var l = tmList(t); return role() === "team" && hasAccess("leader") && l.length > 0 && l.every(function (k) { return myTeams().indexOf(k) > -1; }); }
  function meetRoles() { if (meetFull()) return MEET_ROLES.slice(); return (role() === "team" && hasAccess("leader")) ? MEET_ROLES.filter(function (r) { return myTeams().indexOf(r) > -1; }) : []; }
  function fillMeetForm() {
    var sel = $("#tTeam"), kind = $("#tKind"), wrap = $("#tTeamWrap"); if (!sel || !kind) return;
    var roles = meetRoles(), key = roles.join(",") + (meetFull() ? "F" : "") + (canTeamPage() ? "I" : "");
    if (sel.dataset.key !== key) {
      sel.dataset.key = key; sel.replaceChildren();
      if (wrap) wrap.style.display = "none";
      var oldBox = document.getElementById("tTeamBox"); if (oldBox) oldBox.remove();
      meetPick = teamPicker([], roles);
      var tb = h("div", { id: "tTeamBox", style: "margin:4px 0 12px" }, h("p", { style: "margin:0 0 8px;font-weight:600;font-size:.9rem", text: meetFull() ? "Role (who can see it, none = everyone)" : "Role (who can see it)" }), meetPick.el);
      if (wrap) wrap.after(tb);
      if (meetFull()) sel.append(h("option", { value: "", text: "Everyone" }));
      roles.forEach(function (r) { sel.append(h("option", { value: r, text: TEAM_LABEL[r] || r })); });
      var inf = kind.querySelector('option[value="info"]'); if (inf) { inf.disabled = !canTeamPage(); inf.hidden = !canTeamPage(); }
      if (!canTeamPage()) kind.value = "meeting";
    }
    if (wrap) wrap.hidden = kind.value !== "meeting";
    var tbx = document.getElementById("tTeamBox"); if (tbx) tbx.hidden = kind.value !== "meeting";
    if (!kind.dataset.wired) { kind.dataset.wired = "1"; kind.addEventListener("change", fillMeetForm); }
  }
  function isTeam() { return role() === "team" || role() === "admin"; }
  function errText(e) { return (e && e.message) || "Something went wrong. Try again."; }
  function delBtn(table, id) {
    var armed = false, b = h("button", { class: "link-btn", type: "button", text: "Delete" });
    b.addEventListener("click", function () {
      if (!armed) { armed = true; b.textContent = "Tap again to delete"; setTimeout(function () { armed = false; b.textContent = "Delete"; }, 4000); return; }
      sb.from(table).delete().eq("id", id).then(function (r) {
        if (r.error) { b.textContent = "Could not delete"; return; }
        reloadData();
      });
    });
    return b;
  }

  var SHAPES = { orig: "auto", wide: "16 / 9", square: "1 / 1", tall: "4 / 5" };
  function parsePos(v, def) {
    var p = String(v || "").split(" ");
    return { x: isNaN(+p[0]) || p[0] === "" ? 50 : +p[0], y: isNaN(+p[1]) || p[1] === "" ? 50 : +p[1], shape: SHAPES[p[2]] ? p[2] : def };
  }
  function applyPos(img, v) {
    if (!v) return;
    var p = parsePos(v, "orig");
    img.style.objectPosition = p.x + "% " + p.y + "%";
    if (p.shape !== "orig") { img.style.aspectRatio = SHAPES[p.shape]; img.style.objectFit = "cover"; img.style.height = "auto"; }
    else { img.style.aspectRatio = "auto"; img.style.objectFit = "fill"; }
  }
  var EDIT = {
    posts: { image: true, def: "orig", fields: [["kind", "select", "Type", [["event", "Event"], ["info", "Information"], ["photo", "Photo"]]], ["title", "text", "Title"], ["when_date", "date", "Date"], ["place", "text", "Place"], ["body", "textarea", "Text"], ["link", "url", "Instagram link (https)"]] },
    photos: { image: true, def: "tall", fields: [["title", "text", "Caption (optional)", true]] },
    episodes: { image: true, def: "wide", fields: [["title", "text", "Title"], ["when_date", "date", "Date"], ["body", "textarea", "Text"], ["link", "url", "Link (https)"]] },
    sponsors: { image: true, nopos: true, fields: [["name", "text", "Sponsor name"], ["body", "textarea", "About the sponsor"], ["link", "url", "Website (https)"]] },
    merch: { image: true, def: "tall", fields: [["name", "text", "Name"], ["body", "textarea", "Description (optional)", true], ["price", "text", "Price (optional)", true]] },
    team_items: { image: false, fields: [["kind", "select", "Type", [["meeting", "Meeting"], ["info", "Info"]]], ["title", "text", "Title"], ["when_date", "date", "Date"], ["time_text", "time", "Time"], ["place", "text", "Place"], ["body", "textarea", "Text"]] }
  };
  function openEdit(table, row) {
    var cfg = EDIT[table], old = document.getElementById("editDlg"); if (old) old.remove();
    var dlg2 = h("dialog", { id: "editDlg", "data-lenis-prevent": "", "aria-label": "Edit" });
    var form = h("form", { class: "dlg-form" }), inputs = {}, msg = h("p", { class: "form-msg", role: "status" });
    cfg.fields.forEach(function (f) {
      var el = f[1] === "select" ? h("select", null) : f[1] === "textarea" ? h("textarea", { maxlength: "2000" }) : h("input", { type: f[1], maxlength: f[1] === "text" ? "120" : null });
      if (f[1] === "select") f[3].forEach(function (o) { el.append(h("option", { value: o[0], text: o[1] })); });
      el.value = row[f[0]] || (f[1] === "select" ? f[3][0][0] : "");
      inputs[f[0]] = el; form.append(h("label", null, f[2], el));
    });
    var teamSel = null, editPick = null;
    if (table === "team_items" && row.kind === "meeting") {
      var er = meetFull() ? MEET_ROLES.slice() : meetRoles(); tmList(row.team).forEach(function (k) { if (er.indexOf(k) < 0) er.push(k); });
      editPick = teamPicker(tmList(row.team), er);
      form.append(h("div", null, h("p", { style: "margin:12px 0 8px;font-weight:600;font-size:.9rem", text: "Role (who can see it, none = everyone)" }), editPick.el));
    }
    if (table === "team_items" && !editPick) {
      teamSel = h("select", null);
      var tr = (meetFull() ? [""] : []).concat(meetRoles()); if (row.team && tr.indexOf(row.team) < 0) tr.push(row.team);
      tr.forEach(function (r) { teamSel.append(h("option", { value: r, text: r ? (TEAM_LABEL[r] || r) : "Everyone" })); });
      teamSel.value = row.team || ""; if (teamSel.value !== (row.team || "")) teamSel.value = tr[0] || "";
      form.append(h("label", null, "Role (who gets the message)", teamSel));
    }
    var fileEl = null, xr, yr, sh, prev;
    if (cfg.image) {
      var pos = parsePos(row.image_pos, cfg.def);
      prev = h("img", { alt: "Preview", style: "width:100%;border-radius:12px;display:block;max-height:260px;object-fit:cover" });
      if (safeUrl(row.image_url)) prev.src = safeUrl(row.image_url); else prev.hidden = true;
      fileEl = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif" });
      if (!cfg.nopos) {
        xr = h("input", { type: "range", min: "0", max: "100", value: String(pos.x) });
        yr = h("input", { type: "range", min: "0", max: "100", value: String(pos.y) });
        sh = h("select", null, h("option", { value: "orig", text: "Original" }), h("option", { value: "wide", text: "Wide 16:9" }), h("option", { value: "square", text: "Square" }), h("option", { value: "tall", text: "Portrait 4:5" }));
        sh.value = pos.shape;
        var upd = function () { applyPos(prev, xr.value + " " + yr.value + " " + sh.value); };
        [xr, yr, sh].forEach(function (e) { e.addEventListener("input", upd); }); upd();
      }
      fileEl.addEventListener("change", function () {
        var f = fileEl.files[0]; if (!f) return;
        prev.src = URL.createObjectURL(f); prev.hidden = false;
      });
      form.append(prev, h("label", null, "Replace photo (optional)", fileEl));
      if (!cfg.nopos) form.append(h("label", null, "Shape", sh), h("label", null, "Move photo left / right", xr), h("label", null, "Move photo up / down", yr));
    }
    var save = h("button", { class: "btn btn-red", type: "submit", text: "Save changes" });
    var cancel = h("button", { class: "link-btn", type: "button", text: "Cancel", onclick: function () { dlg2.close(); dlg2.remove(); } });
    form.append(h("div", { class: "member-actions" }, save, cancel), msg);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var upd2 = {};
      cfg.fields.forEach(function (f) { var v = inputs[f[0]].value.trim(); upd2[f[0]] = (v === "" && (f[3] || (f[0] !== "title" && f[0] !== "name" && f[0] !== "kind"))) ? null : v; });
      if (teamSel) upd2.team = teamSel.value || null;
      if (editPick) upd2.team = editPick.get().join(",") || null;
      if (upd2.link && !httpsOnly(upd2.link)) { msg.textContent = "The link must start with https://"; return; }
      if ((("title" in upd2) && !upd2.title && !cfg.fields.some(function (f) { return f[0] === "title" && f[3]; })) || ("name" in upd2 && !upd2.name)) { msg.textContent = "Title is required."; return; }
      msg.textContent = "Saving…"; save.disabled = true;
      Promise.resolve().then(function () { return cfg.image && fileEl.files[0] ? upload(fileEl.files[0], table) : null; })
        .then(function (u) {
          if (cfg.image) { if (u) upd2.image_url = u; if (!cfg.nopos) upd2.image_pos = xr.value + " " + yr.value + " " + sh.value; }
          return sb.from(table).update(upd2).eq("id", row.id);
        }).then(must).then(function () { dlg2.close(); dlg2.remove(); return reloadData(); })
        .catch(function (e) { msg.textContent = errText(e); save.disabled = false; });
    });
    dlg2.append(h("div", { class: "dlg-head" }, h("strong", { text: "Edit" })), form);
    document.body.append(dlg2);
    if (typeof dlg2.showModal === "function") dlg2.showModal(); else dlg2.setAttribute("open", "");
  }
  function rowActions(table, row) {
    return h("div", { class: "member-actions" }, h("button", { class: "link-btn", type: "button", text: "Edit", onclick: function () { openEdit(table, row); } }), delBtn(table, row.id));
  }

  /* ---------- router ---------- */
  var routes = ["home", "nawarni", "events", "merch", "sponsors", "team", "inventory", "members", "cards"], sections = ["updates", "about", "contact"];
  function route(keep) {
    var hsh = (location.hash || "#home").slice(1), page = hsh, scrollTo = null;
    if (sections.indexOf(hsh) > -1) { page = "home"; scrollTo = hsh; }
    if (routes.indexOf(page) < 0) page = "home";
    if (page === "members" && !canManage()) page = "home";
    if (page === "cards" && !canManage()) page = "home";
    if (page === "inventory" && !isTeam()) page = "home";
    document.body.dataset.page = page;
    document.querySelectorAll("[data-route]").forEach(function (s) { s.hidden = s.dataset.route !== page; });
    document.querySelectorAll("[data-nav]").forEach(function (a) {
      if (a.dataset.nav === page) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    movePill();
    var t = scrollTo && document.getElementById(scrollTo);
    if (keep) { /* keep scroll position */ } else if (t) goTo(t); else if (lenis) lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", function () { route(); });

  /* sliding nav pill: stretches like a drop of liquid */
  var navEl = document.querySelector(".nav"), pill = null, pillAnim = null, pl = 0, pw = 0, pillFirst = true;
  if (navEl) { pill = h("span", { class: "nav-pill", "aria-hidden": "true" }); navEl.prepend(pill); }
  function movePill() {
    if (!pill) return;
    var cur = navEl.querySelector('a[aria-current="page"]');
    if (!cur || cur.hidden || !cur.offsetWidth) { pill.style.opacity = "0"; pillFirst = true; return; }
    var l1 = cur.offsetLeft, w1 = cur.offsetWidth, top = cur.offsetTop, hgt = cur.offsetHeight;
    pill.style.opacity = "1"; pill.style.top = top + "px"; pill.style.height = hgt + "px";
    var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (pillFirst || reduce || !pill.animate) {
      pill.style.left = l1 + "px"; pill.style.width = w1 + "px"; pl = l1; pw = w1; pillFirst = false; return;
    }
    if (pillAnim) { pl = parseFloat(getComputedStyle(pill).left) || pl; pw = parseFloat(getComputedStyle(pill).width) || pw; pillAnim.cancel(); }
    if (Math.abs(l1 - pl) < 1 && Math.abs(w1 - pw) < 1) return;
    var right = l1 > pl, K = 0.22, stretchL = right ? pl : pl - K * (pl - l1), stretchW = right ? pw + K * (l1 + w1 - pl - pw) : pw + K * (pl - l1);
    var dist = Math.min(1, Math.abs(l1 - pl) / 300);
    pillAnim = pill.animate([
      { left: pl + "px", width: pw + "px", transform: "scale(1,1)", easing: "cubic-bezier(.25,.9,.3,1)" },
      { left: stretchL + "px", width: stretchW + "px", transform: "scale(1," + (1 - 0.04 * (0.4 + dist)).toFixed(3) + ")", offset: 0.42, easing: "cubic-bezier(.3,1.2,.5,1)" },
      { left: l1 + "px", width: w1 + "px", transform: "scale(1,1)" }
    ], { duration: 440, fill: "forwards" });
    var started = pillAnim, tl = l1, tw = w1;
    started.onfinish = function () { pill.style.left = tl + "px"; pill.style.width = tw + "px"; started.cancel(); if (pillAnim === started) pillAnim = null; pl = tl; pw = tw; };
    pl = l1; pw = w1;
  }
  window.addEventListener("resize", function () { pillFirst = true; movePill(); });
  window.addEventListener("load", function () { pillFirst = true; movePill(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { pillFirst = true; movePill(); });

  /* smooth wheel scrolling (Lenis) */
  var lenis = null;
  try {
    if (window.Lenis && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true, wheelMultiplier: 1 });
      (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })(performance.now());
    }
  } catch (e) { lenis = null; }
  function goTo(target) {
    if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -90, duration: 1.2 });
    else if (target === 0) window.scrollTo(0, 0); else target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- dark / light switch ---------- */
  var themeSw = $("#themeSwitch");
  function setTheme(t, save) {
    document.documentElement.dataset.theme = t;
    if (themeSw) themeSw.setAttribute("aria-checked", t === "dark" ? "true" : "false");
    if (save) { try { localStorage.setItem("tunrw-theme", t); } catch (e) {} }
  }
  setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light", false);
  if (themeSw) themeSw.addEventListener("click", function () { setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true); });

  /* ---------- scroll reveal ---------- */
  (function () {
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var SEL = ".post, .ep, .card, .merch-photo, .gallery figure, .sec-head, .hero-grid, .disc, .spons-logo, .aud, .pin";
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (en) {
        var el = en.target;
        if (en.isIntersecting) { el.style.transitionDelay = Math.min(n, 5) * 70 + "ms"; n++; el.classList.add("in"); }
        else { el.style.transitionDelay = "0ms"; el.classList.remove("in"); }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });
    function watch(root) {
      if (root.nodeType !== 1) return;
      var list = root.matches && root.matches(SEL) ? [root] : [];
      list = list.concat([].slice.call(root.querySelectorAll(SEL)));
      list.forEach(function (el) { if (!el.dataset.rv) { el.dataset.rv = "1"; el.classList.add("rv"); io.observe(el); } });
    }
    watch(document.body);
    new MutationObserver(function (muts) { muts.forEach(function (m) { m.addedNodes.forEach(watch); }); }).observe(document.body, { childList: true, subtree: true });
  })();

  /* ---------- copy phone ---------- */
  var cp = $("#copyPhone");
  if (cp) cp.addEventListener("click", function () {
    var msg = $("#copyMsg"), txt = $("#phoneTxt").textContent;
    function fallback() {
      var r = document.createRange(); r.selectNodeContents($("#phoneTxt"));
      var s = getSelection(); s.removeAllRanges(); s.addRange(r); msg.textContent = "Number selected. Copy it.";
    }
    try { navigator.clipboard.writeText(txt).then(function () { msg.textContent = "Copied."; }, fallback); } catch (e) { fallback(); }
  });

  /* ---------- gallery ---------- */
  var gal = $("#gallery");
  function galMove(d) { gal.scrollTo({ left: gal.scrollLeft + d * Math.max(260, gal.clientWidth * 0.8), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
  $("#galPrev").addEventListener("click", function () { galMove(-1); });
  $("#galNext").addEventListener("click", function () { galMove(1); });
  gal.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") { e.preventDefault(); galMove(-1); } else if (e.key === "ArrowRight") { e.preventDefault(); galMove(1); } });

  /* ---------- renderers ---------- */
  function renderTeaser() {
    var box = $("#teaser"); if (!state.postsReady || !state.posts.length) return;
    var today = new Date().toISOString().slice(0, 10);
    var ev = state.posts.filter(function (p) { return p.kind === "event"; });
    var up = ev.filter(function (p) { return p.when_date && p.when_date >= today; }).sort(function (a, b) { return a.when_date < b.when_date ? -1 : 1; })[0];
    var pick = up || ev[0] || state.posts[0];
    box.replaceChildren(
      h("span", { class: "label", text: up ? "Next event" : (pick.kind === "event" ? "Latest event" : "Latest news") }),
      h("h3", { text: pick.title || "" }),
      h("p", { text: [fmtDate(pick.when_date), pick.place].filter(Boolean).join(" · ") })
    );
    box.setAttribute("data-date", pick.kind === "event" && pick.when_date ? pick.when_date : "");
  }
  function postCard(p) {
    var kind = ["event", "info", "photo"].indexOf(p.kind) > -1 ? p.kind : "info";
    var meta = [fmtDate(p.when_date), p.place].filter(Boolean).join(" · ");
    var img = safeUrl(p.image_url), vid = safeUrl(p.video_url), pos = safeUrl(p.poster_url), link = httpsOnly(p.link);
    var media = vid ? h("video", { src: vid, poster: pos, controls: true, controlslist: "nodownload noremoteplayback", disablepictureinpicture: true, oncontextmenu: function (e) { e.preventDefault(); }, preload: "metadata", playsinline: true, "aria-label": p.title || "Video" })
      : (img ? h("img", { src: img, alt: p.title || "Photo", loading: "lazy" }) : null);
    if (media && !vid) applyPos(media, p.image_pos);
    var pad = h("div", { class: "pad" },
      h("div", null, h("span", { class: "pill pill-" + kind, text: kind === "info" ? "Info" : kind })),
      h("h3", { text: p.title || "" }),
      meta ? h("p", { class: "meta", text: meta }) : null,
      p.body ? h("div", { class: "body md", md: p.body }) : null,
      link ? h("div", null, h("a", { class: "btn btn-red btn-sm", href: link, target: "_blank", rel: "noopener noreferrer", text: "View on Instagram" })) : null,
      canHome() ? rowActions("posts", p) : null
    );
    return h("article", { class: "post" }, media, pad);
  }
  function renderFeed() {
    var feed = $("#feed"); feed.replaceChildren();
    if (!sb) { feed.append(h("div", { class: "empty", text: "The site is not connected to Supabase yet. See README.md." })); return; }
    if (state.loadErr) { feed.append(h("div", { class: "empty", text: "Could not load updates. Try again later." })); return; }
    if (!state.postsReady) { feed.append(h("div", { class: "empty", text: "Loading updates…" })); return; }
    if (!state.posts.length) { feed.append(h("div", { class: "empty", text: "No updates yet. New events and information will appear here." })); return; }
    state.posts.forEach(function (p) { feed.append(postCard(p)); });
  }
  function renderGallery() {
    var imgs = state.photos.filter(function (p) { return safeUrl(p.image_url); });
    $("#photos").hidden = !imgs.length && !canHome();
    gal.replaceChildren();
    imgs.forEach(function (p) {
      var gi = h("img", { src: safeUrl(p.image_url), alt: p.title || "TunRW photo", loading: "lazy" }); applyPos(gi, p.image_pos);
      gal.append(h("figure", null, gi, h("figcaption", { text: p.title || "" }), canHome() ? rowActions("photos", p) : null));
    });
  }
  function aokSvg() {
    var ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), u = document.createElementNS(ns, "use");
    svg.setAttribute("viewBox", "0 0 3228 1000"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "AOK");
    u.setAttribute("href", "#aok-mark"); svg.appendChild(u); return svg;
  }
  function renderSponsors() {
    var grid = $("#sponsGrid"); if (!grid) return;
    grid.querySelectorAll("[data-dyn]").forEach(function (n) { n.remove(); });
    var slot = grid.querySelector(".slot");
    state.sponsors.forEach(function (sp) {
      var logo = safeUrl(sp.image_url), link = httpsOnly(sp.link);
      var card = h("div", { class: "card", "data-dyn": "1" },
        sp.image_url === "builtin:aok" ? h("div", { class: "spons-logo" }, aokSvg()) : (logo ? h("div", { class: "spons-logo" }, h("img", { src: logo, alt: sp.name || "Sponsor logo", loading: "lazy" })) : null),
        h("h3", { text: sp.name || "" }),
        sp.body ? h("div", { class: "md", style: "margin-top:8px;overflow-wrap:anywhere", md: sp.body }) : null,
        link ? h("p", { style: "margin-top:12px" }, h("a", { href: link, target: "_blank", rel: "noopener noreferrer", style: "font-weight:600;overflow-wrap:anywhere", text: link.replace(/^https:\/\//, "").replace(/\/$/, "") })) : null,
        canSponsors() ? h("div", { style: "margin-top:12px" }, rowActions("sponsors", sp)) : null
      );
      grid.insertBefore(card, slot);
    });
  }
  var DEFAULT_MERCH = [
    { id: "d1", name: "Hat", body: "TunRW cap.", image_url: "assets/hat.jpg" },
    { id: "d2", name: "T-shirt", body: "TunRW tee.", image_url: "assets/tshirt.jpg" },
    { id: "d3", name: "Hoodie", body: "TunRW hoodie.", image_url: "assets/hoodie.jpg" }
  ];
  function renderMerch() {
    var grid = $("#merchGrid"); if (!grid) return;
    grid.textContent = "";
    var items = state.merchReady ? state.merch : DEFAULT_MERCH;
    items.forEach(function (m) {
      var img = safeUrl(m.image_url), photo = null;
      if (img) { var im = h("img", { src: img, alt: m.name || "Merch", loading: "lazy" }); applyPos(im, m.image_pos); photo = h("div", { class: "merch-photo" }, im); }
      var msg = "Hi TunRW, I want to order " + (m.name ? "the " + m.name : "merch") + ".";
      grid.append(h("div", { class: "card item" },
        photo,
        h("h3", { text: m.name || "" }),
        m.body ? h("div", { class: "md", style: "overflow-wrap:anywhere", md: m.body }) : null,
        m.price ? h("p", { style: "font-weight:700", text: m.price }) : null,
        h("a", { class: "btn btn-red", target: "_blank", rel: "noopener noreferrer", href: "https://wa.me/21626223523?text=" + encodeURIComponent(msg), text: "Order on WhatsApp" }),
        canMerch() && state.merchReady ? rowActions("merch", m) : null));
    });
  }
  function renderEpisodes() {
    var g = $("#episodes"); g.replaceChildren();
    if (!sb) { g.append(h("div", { class: "empty", text: "Episodes appear here once Supabase is connected. Watch on YouTube meanwhile." })); return; }
    if (!state.epsReady) { g.append(h("div", { class: "empty", text: "Loading episodes…" })); return; }
    if (!state.eps.length) { g.append(h("div", { class: "empty", text: "The first episode is coming soon." })); return; }
    state.eps.forEach(function (e) {
      var link = httpsOnly(e.link), img = safeUrl(e.image_url);
      g.append(h("article", { class: "ep" },
        img ? (function () { var ei = h("img", { src: img, alt: e.title || "Episode", loading: "lazy" }); applyPos(ei, e.image_pos); return ei; })() : null,
        e.when_date ? h("p", { class: "meta", text: fmtDate(e.when_date) }) : null,
        h("h3", { text: e.title || "" }),
        e.body ? h("div", { class: "body md", md: e.body }) : null,
        link ? h("a", { class: "btn btn-yel btn-sm", href: link, target: "_blank", rel: "noopener noreferrer", text: /youtu/i.test(link) ? "Watch on YouTube" : "Listen" }) : null,
        canEps() ? rowActions("episodes", e) : null
      ));
    });
  }
  /* ---------- team items: small cards, full details in a popup ---------- */
  function linkify(text) {
    var frag = document.createDocumentFragment(), re = /https:\/\/[^\s<>"']+/g, last = 0, m;
    text = String(text || "");
    while ((m = re.exec(text))) {
      var url = m[0].replace(/[.,;:!?)]+$/, "");
      if (m.index > last) frag.append(text.slice(last, m.index));
      frag.append(h("a", { href: url, target: "_blank", rel: "noopener noreferrer", style: "font-weight:700;text-decoration:underline;color:var(--red);word-break:break-all", text: url }));
      last = m.index + url.length; re.lastIndex = last;
    }
    if (last < text.length) frag.append(text.slice(last));
    return frag;
  }
  function openTeamItem(x) {
    var old = document.getElementById("teamDlg"); if (old) old.remove();
    var d = h("dialog", { id: "teamDlg", "data-lenis-prevent": "", "aria-label": x.title || "Details", style: "width:min(680px,94vw);max-height:90vh" });
    var isMeet = x.kind === "meeting";
    var rows = [];
    if (isMeet) {
      if (x.when_date) rows.push(["Date", fmtDate(x.when_date)]);
      if (x.time_text) rows.push(["Time", x.time_text]);
      if (x.place) rows.push(["Place / link", x.place]);
      if (x.team) rows.push(["Role", tmLabel(x.team)]);
    }
    var info = h("div", { style: "display:grid;gap:8px;margin:10px 0 14px" });
    rows.forEach(function (r) { info.append(h("p", { style: "margin:0;overflow-wrap:anywhere" }, h("strong", { text: r[0] + ": " }), linkify(r[1]))); });
    var closeBtn = h("button", { class: "link-btn", type: "button", text: "Close", onclick: function () { d.close(); d.remove(); } });
    d.append(h("div", { class: "dlg-head" }, h("span", { class: "pill " + (isMeet ? "pill-event" : "pill-info"), text: isMeet ? "Meeting" : "Info" }), closeBtn),
      h("div", { class: "dlg-form" },
        h("h2", { style: "margin:0;overflow-wrap:anywhere", text: x.title || "" }),
        info,
        x.body ? h("div", { class: "body md", style: "overflow-wrap:anywhere;margin:0", md: x.body }) : null,
        window.TUNRW_FORM ? window.TUNRW_FORM(x) : null));
    d.addEventListener("click", function (e) { if (e.target === d) { d.close(); d.remove(); } });
    document.body.append(d);
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
  }
  function teamCard(x, style, pad) {
    var card = h("article", { class: "post", style: style, tabindex: "0", role: "button", "aria-label": "Open details: " + (x.title || "") }, pad);
    card.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".member-actions")) return; openTeamItem(x); });
    card.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target === card) { e.preventDefault(); openTeamItem(x); } });
    return card;
  }
  var CLAMP = "display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere";
  function renderTeam() {
    fillMeetForm();
    var locked = $("#teamLocked"), open = $("#teamOpen");
    var pend = role() === "pending";
    locked.hidden = isTeam() || pend; open.hidden = !(isTeam() || pend);
    if (!isTeam() && !pend) {
      var txt, btn = $("#teamLoginBtn");
      if (!state.session) { txt = "Log in with your approved team account to see this page."; btn.hidden = false; btn.textContent = "Login"; }
      else if (role() === "pending") { txt = "Your account is waiting for approval from the TunRW admin."; btn.hidden = true; }
      else { txt = "Your account does not have team access. Ask the TunRW admin."; btn.hidden = true; }
      $("#teamLockedText").textContent = txt;
      return;
    }
    var sg = $("#teamSched"), ig = $("#teamInfo"); sg.replaceChildren(); ig.replaceChildren();
    if (!state.teamReady) { sg.append(h("div", { class: "empty", text: "Loading…" })); return; }
    var today = new Date().toISOString().slice(0, 10);
    var meets = state.team.filter(function (x) { return x.kind === "meeting" && canView(x); });
    var infosAll = pend ? [] : state.team.filter(function (x) { return x.kind !== "meeting"; });
    ig.hidden = pend; if (ig.previousElementSibling) ig.previousElementSibling.hidden = pend;
    var oldChips = $("#infoTeams"); if (oldChips) oldChips.remove();
    var tk = []; infosAll.forEach(function (x) { if (x.team && tk.indexOf(x.team) < 0) tk.push(x.team); });
    if (state.infoTeam && tk.indexOf(state.infoTeam) < 0) state.infoTeam = null;
    if (tk.length > 1) {
      var chips = h("div", { id: "infoTeams", style: "display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px" });
      [[null, "All teams"]].concat(tk.map(function (k) { return [k, TEAM_LABEL[k] || k]; })).forEach(function (c) {
        var on = (state.infoTeam || null) === c[0];
        var b = h("button", { type: "button", class: "btn" + (on ? " btn-red" : ""), text: c[1] });
        b.addEventListener("click", function () { state.infoTeam = c[0]; renderTeam(); });
        chips.append(b);
      });
      ig.parentNode.insertBefore(chips, ig);
    }
    var infos = infosAll.filter(function (x) { return !state.infoTeam || x.team === state.infoTeam; });
    var up = meets.filter(function (x) { return !x.when_date || x.when_date >= today; }).sort(function (a, b) { return (a.when_date || "9") < (b.when_date || "9") ? -1 : 1; });
    var past = meets.filter(function (x) { return x.when_date && x.when_date < today; }).sort(function (a, b) { return a.when_date < b.when_date ? 1 : -1; });
    if (!meets.length) sg.append(h("div", { class: "empty", text: "No meetings scheduled yet." }));
    up.concat(past).forEach(function (m) {
      var isPast = m.when_date && m.when_date < today;
      var meta = [fmtDate(m.when_date), m.time_text, m.place].filter(Boolean).join(" · ");
      sg.append(teamCard(m, isPast ? "opacity:.6;cursor:pointer" : "cursor:pointer", h("div", { class: "pad" },
        h("div", null, h("span", { class: "pill " + (isPast ? "pill-photo" : "pill-event"), text: isPast ? "Past" : "Meeting" }), m.team ? h("span", { class: "pill pill-info", style: "margin-left:6px", text: tmLabel(m.team) }) : null),
        h("h3", { text: m.title || "" }),
        meta ? h("p", { class: "meta", style: "overflow-wrap:anywhere", text: meta }) : null,
        m.body ? h("p", { class: "body", style: CLAMP, text: window.TUNRW_MDTEXT ? window.TUNRW_MDTEXT(m.body) : m.body }) : null,
        canMeetFor(m.team) ? rowActions("team_items", m) : null
      )));
    });
    if (!infos.length && !pend) ig.append(h("div", { class: "empty", text: "No team protocols yet." }));
    infos.forEach(function (x) {
      ig.append(teamCard(x, "cursor:pointer", h("div", { class: "pad" },
        h("div", null, h("span", { class: "pill pill-info", text: "Info" }), x.team ? h("span", { class: "pill pill-event", style: "margin-left:6px", text: TEAM_LABEL[x.team] || x.team }) : null),
        h("h3", { text: x.title || "" }),
        x.body ? h("p", { class: "body", style: CLAMP, text: window.TUNRW_MDTEXT ? window.TUNRW_MDTEXT(x.body) : x.body }) : null,
        (role() === "admin" || (role() === "team" && myTeams().indexOf("hr") > -1)) ? rowActions("team_items", x) : null
      )));
    });
  }
  function setRole(id, r) {
    sb.from("profiles").update({ role: r }).eq("id", id).then(function (res) {
      if (res.error) { alert_(res.error); return; }
      loadMembers();
    });
  }
  function setTeams(m, teams) {
    sb.from("profiles").update({ teams: teams }).eq("id", m.id).then(function (res) {
      if (res.error) { alert_(res.error); return; }
      loadMembers();
    });
  }
  function setAccess(m, list) {
    sb.from("profiles").update({ post_access: list }).eq("id", m.id).then(function (res) {
      if (res.error) { alert_(res.error); return; }
      loadMembers();
    });
  }
  function alert_(e) { var m = $("#memberMsg"); if (m) m.textContent = errText(e); }
  var memLimit = 12, memMore = null, memOpen = {};
  function updMore(total) {
    var g = $("#memberList");
    if (!memMore) { memMore = h("button", { class: "btn btn-ghost", type: "button", style: "margin:22px auto 0;display:none" }); memMore.addEventListener("click", function () { memLimit += 12; renderMembers(); }); g.after(memMore); }
    var left = total - memLimit;
    memMore.style.display = left > 0 ? "block" : "none";
    memMore.textContent = "View more (" + left + " more)";
  }
var memSort = "";
  var SORTS = [["", "Default"], ["az", "Name A to Z"], ["za", "Name Z to A"], ["old", "Oldest first"], ["new", "Newest first"]];
  function fmtDay(s) { if (!s) return ""; var d = new Date(s); return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); }
  function resetMembers() {
    memSort = "";
    ["#memberRoleF", "#memberTeamF", "#memberSearch"].forEach(function (s) { var e = $(s); if (e) e.value = ""; });
    memLimit = 12; renderMembers();
  }
  function sortWidget() {
    var ICON = '<svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M1 2h16M1 7h11M1 12h6"/></svg>';
    var wrap = h("div", { style: "position:relative;margin-left:auto;display:flex;gap:8px;align-items:center" });
    var btn = h("button", { class: "btn btn-ghost btn-sm", type: "button", "aria-label": "Sort and filter members", "aria-haspopup": "true", style: "display:inline-flex;align-items:center;gap:8px" });
    function nAct() { return (memSort ? 1 : 0) + (($("#memberRoleF") || {}).value ? 1 : 0) + (($("#memberTeamF") || {}).value ? 1 : 0); }
    function updBtn() {
      var n = nAct();
      btn.innerHTML = ICON + (n ? '<b style="background:var(--red);color:#fff;border-radius:999px;padding:0 7px;font-size:.75rem">' + n + "</b>" : "");
    }
    var rev = h("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Revert", onclick: function () { resetMembers(); updBtn(); } });
    var pop = null;
    function close() { if (pop) { pop.remove(); pop = null; } }
    function sect(t) { return h("p", { style: "margin:8px 12px 2px;font:700 .72rem var(--body);letter-spacing:.06em;text-transform:uppercase;opacity:.6", text: t }); }
    function opt(label, on, fn) {
      return h("button", { type: "button", role: "menuitemradio", "aria-checked": on ? "true" : "false", style: "display:block;width:100%;text-align:left;background:" + (on ? "var(--soft)" : "none") + ";border:0;color:inherit;font:" + (on ? "700" : "500") + " .92rem var(--body);padding:8px 12px;border-radius:9px;cursor:pointer", text: (on ? "✓ " : "") + label, onclick: function () { fn(); close(); memLimit = 12; renderMembers(); updBtn(); } });
    }
    function selOpts(id) {
      var s = $(id); var out = [];
      if (!s) return out;
      [].slice.call(s.options).forEach(function (o) {
        out.push(opt(o.text, s.value === o.value, function () { s.value = o.value; }));
      });
      return out;
    }
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (pop) { close(); return; }
      pop = h("div", { style: "position:absolute;right:0;top:calc(100% + 8px);min-width:210px;max-height:70vh;overflow:auto;background:var(--paper);color:var(--ink);border:1.5px solid var(--line);border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.2);padding:6px;z-index:40" });
      pop.append(sect("Sort by"));
      SORTS.forEach(function (o) { pop.append(opt(o[1], memSort === o[0], function () { memSort = o[0]; })); });
      pop.append(sect("Status"));
      selOpts("#memberRoleF").forEach(function (n) { pop.append(n); });
      pop.append(sect("Team role"));
      selOpts("#memberTeamF").forEach(function (n) { pop.append(n); });
      wrap.append(pop);
    });
    document.addEventListener("click", function (ev) { if (pop && !wrap.contains(ev.target)) close(); });
    updBtn();
    wrap.append(rev, btn);
    return wrap;
  }
  function renderMembers() {
    var g = $("#memberList"); g.replaceChildren();
    var pend = state.members.filter(function (m) { return m.role === "pending"; }).length;
    var badge = $("#pendBadge"); badge.hidden = !pend; badge.textContent = pend;
    if (!state.members.length) { g.append(h("div", { class: "empty", text: "No accounts yet." })); return; }
    var order = { pending: 0, team: 1, visitor: 2, admin: 3, rejected: 4 };
    var qs = $("#memberSearch"), q = qs ? qs.value.trim().toLowerCase() : "";
    if (!$("#memberFilters")) {
      var fb = h("div", { id: "memberFilters", style: "display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 16px" });
      var fr = h("select", { id: "memberRoleF", "aria-label": "Filter by status" });
      [["", "All statuses"], ["pending", "Pending"], ["team", "Team"], ["visitor", "Visitor"], ["admin", "Admin"], ["rejected", "Declined"]].forEach(function (o) { fr.append(h("option", { value: o[0], text: o[1] })); });
      var ft = h("select", { id: "memberTeamF", "aria-label": "Filter by team role" });
      ft.append(h("option", { value: "", text: "All team roles" }));
      TEAMS.forEach(function (o) { ft.append(h("option", { value: o[0], text: o[1] })); });
      ft.append(h("option", { value: "__leader", text: "Team leaders" }));
      [fr, ft].forEach(function (s) { s.addEventListener("change", function () { memLimit = 12; renderMembers(); }); s.style.display = "none"; fb.append(s); });
      fb.append(sortWidget()); g.parentNode.insertBefore(fb, g);
    }
    var rf = ($("#memberRoleF") || {}).value || "", tf = ($("#memberTeamF") || {}).value || "";
    var list = state.members.filter(function (m) {
      if (rf && m.role !== rf) return false;
      if (tf === "__leader") { if ((m.post_access || []).indexOf("leader") < 0) return false; }
      else if (tf && (m.teams || []).indexOf(tf) < 0) return false;
      return true;
    }).filter(function (m) { return !q || ((m.full_name || "") + " " + (m.email || "") + " " + (m.phone || "")).toLowerCase().indexOf(q) > -1; });
    if ((q || rf || tf) && !list.length) { g.append(h("div", { class: "empty", text: "No member found." })); updMore(0); return; }
    var sorted = list.slice().sort(function (a, b) {
      if (memSort === "az" || memSort === "za") { var c = (a.full_name || "").localeCompare(b.full_name || "", undefined, { sensitivity: "base" }); return memSort === "az" ? c : -c; }
      if (memSort === "old") return a.created_at < b.created_at ? -1 : 1;
      if (memSort === "new") return a.created_at < b.created_at ? 1 : -1;
      return (order[a.role] - order[b.role]) || (a.created_at < b.created_at ? 1 : -1);
    });
    updMore(sorted.length);
    sorted.slice(0, memLimit).forEach(function (m) {
      var mine = state.session && m.id === state.session.user.id;
      var actions = h("div", { class: "member-actions" });
      if (!mine && m.role !== "admin") {
        [["visitor", "Visitor"], ["pending", "Pending"], ["team", "Team"], ["rejected", "Reject"]].forEach(function (a) {
          var cur = m.role === a[0];
          actions.append(h("button", { class: "btn btn-sm " + (cur && a[0] === "team" ? "btn-red" : "btn-ghost"), type: "button", "aria-pressed": cur ? "true" : "false", style: cur && a[0] !== "team" ? "background:rgba(128,128,128,.3)" : "", text: a[1], onclick: function () { if (!cur) setRole(m.id, a[0]); } }));
        });
      }
      var chips = null;
      if (!mine && (m.role === "pending" || m.role === "team")) {
        chips = h("div", { class: "member-actions" });
        TEAMS.forEach(function (t) {
          var on = (m.teams || []).indexOf(t[0]) > -1;
          chips.append(h("button", { class: "btn btn-sm " + (on ? "btn-red" : "btn-ghost"), type: "button", "aria-pressed": on ? "true" : "false", text: t[1], onclick: function () {
            var cur = (m.teams || []).slice(), i = cur.indexOf(t[0]);
            if (i > -1) cur.splice(i, 1); else cur.push(t[0]);
            setTeams(m, cur);
          } }));
        });
      }
      var acc = null;
      if (!mine && m.role === "team") {
        acc = h("div", { class: "member-actions" });
        ACCESS.forEach(function (a) {
          if (a[0] === "members" && !isAdmin()) return;
          var on = (m.post_access || []).indexOf(a[0]) > -1;
          acc.append(h("button", { class: "btn btn-sm " + (on ? "btn-red" : "btn-ghost"), type: "button", "aria-pressed": on ? "true" : "false", text: a[1], onclick: function () {
            var cur = (m.post_access || []).slice(), i = cur.indexOf(a[0]);
            if (i > -1) cur.splice(i, 1); else cur.push(a[0]);
            setAccess(m, cur);
          } }));
        });
      }
      var det = null;
      if (chips || acc || actions.childNodes.length) {
        var body = h("div", { class: "mbody", style: "overflow:hidden" },
          chips ? h("p", { class: "meta", text: "Roles (titles only, a person can have several):" }) : null,
          chips,
          acc ? h("p", { class: "meta", text: "Allowed to post or edit (red = allowed, off by default):" }) : null,
          acc,
          actions);
        var sum = h("summary", { class: "msum" }, h("span", { class: "arr", "aria-hidden": "true" }), h("span", { text: "Roles and access" }));
        det = h("details", { class: "mdet", style: "margin-top:10px" }, sum, body);
        if (memOpen[m.id]) { det.open = true; det.dataset.open = "1"; }
        (function (det, body, sum, id) {
          sum.addEventListener("click", function (ev) {
            ev.preventDefault();
            if (det._anim) det._anim.cancel();
            var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (!det.open) {
              det.open = true; det.dataset.open = "1"; memOpen[id] = true;
              if (!reduce) det._anim = body.animate([{ height: "0px", opacity: 0 }, { height: body.scrollHeight + "px", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.22,.8,.3,1)" });
            } else {
              det.dataset.open = "0"; memOpen[id] = false;
              if (reduce) { det.open = false; return; }
              var a = body.animate([{ height: body.offsetHeight + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 320, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
              det._anim = a;
              a.onfinish = function () { det.open = false; a.cancel(); };
            }
          });
        })(det, body, sum, m.id);
      }
      g.append(h("article", { class: "post", style: "position:relative" }, h("div", { class: "pad" },
        h("div", null, h("span", { class: "pill " + (m.role === "pending" ? "pill-event" : "pill-info"), text: m.role })),
        h("div", { style: "display:flex;align-items:center;gap:12px;margin:8px 0" }, m.avatar_url ? h("img", { src: m.avatar_url, alt: "", style: "width:46px;height:46px;border-radius:50%;object-fit:cover;flex:none" }) : null, h("h3", { style: "margin:0", text: m.full_name || "No name" })),
        h("p", { class: "meta", text: m.email || "" }),
        h("p", { class: "meta", text: m.phone || "" }),
        h("p", { class: "meta", text: "Member since " + fmtDay(m.created_at) }),
        m.bio ? h("p", { class: "meta", text: m.bio }) : null,
        det
      ), canManage() ? memEditPill(m) : null));
    });
  }
  function memEditPill(m) {
    return h("button", { class: "btn btn-ghost btn-sm", type: "button", text: "Edit", style: "position:absolute;top:14px;right:14px;z-index:2", onclick: function () { openMemberEdit(m); } });
  }
  function openMemberEdit(m) {
    var old = document.getElementById("memEditDlg"); if (old) old.remove();
    var dlg2 = h("dialog", { id: "memEditDlg", "data-lenis-prevent": "", "aria-label": "Edit member" });
    var form = h("form", { class: "dlg-form" }), msg = h("p", { class: "form-msg", role: "status" }), f = {};
    function add(k, label, el, val) { el.value = val || ""; f[k] = el; form.append(h("label", null, label, el)); }
    add("name", "Name", h("input", { type: "text", maxlength: "120" }), m.full_name);
    add("email", "Email", h("input", { type: "email", maxlength: "200" }), m.email);
    add("phone", "Phone", h("input", { type: "text", maxlength: "60" }), m.phone);
    add("bio", "About", h("textarea", { maxlength: "1000" }), m.bio);
    var d = new Date(m.created_at);
    add("day", "Member since", h("input", { type: "date" }), isNaN(d) ? "" : d.toISOString().slice(0, 10));
    var save = h("button", { class: "btn btn-red", type: "submit", text: "Save changes" });
    var cancel = h("button", { class: "link-btn", type: "button", text: "Cancel", onclick: function () { dlg2.close(); dlg2.remove(); } });
    form.append(h("div", { class: "member-actions" }, save, cancel), msg);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var em = f.email.value.trim();
      if (em && em.indexOf("@") < 1) { msg.textContent = "Enter a valid email."; return; }
      msg.textContent = "Saving…"; save.disabled = true;
      sb.rpc("set_member_details", { p_id: m.id, p_name: f.name.value, p_email: em, p_phone: f.phone.value, p_bio: f.bio.value, p_day: f.day.value || null }).then(function (r) {
        if (r.error) { msg.textContent = "Not allowed."; save.disabled = false; return; }
        dlg2.close(); dlg2.remove(); loadMembers();
      });
    });
    dlg2.append(h("div", { class: "dlg-head" }, h("strong", { text: "Edit member" })), form);
    document.body.append(dlg2);
    if (typeof dlg2.showModal === "function") dlg2.showModal(); else dlg2.setAttribute("open", "");
  }
  function renderAuth() {
    var u = state.session ? state.session.user : null;
    $("#loginBtn").hidden = !!u; $("#signupBtn").hidden = !!u; $("#logoutBtn").hidden = !u;
    $("#navMembers").hidden = !canManage(); var nc = $("#navCards"); if (nc) nc.hidden = !canManage(); var ni = $("#navInventory"); if (ni) ni.hidden = !isTeam(); movePill();
    var bar = $("#statusBar"), txt = $("#statusTxt");
    if (u && state.profile) {
      var who = state.profile.full_name || u.email;
      var label = { pending: "Waiting for approval", visitor: "Visitor", team: "Team member", admin: "Admin", rejected: "Access declined" }[role()] || role();
      if (role() === "team" && hasAccess("leader")) label = "Team leader";
      txt.textContent = "Signed in as " + who + " · " + label + (myTeams().length ? " · " + myTeams().map(function (t) { return TEAM_LABEL[t] || t; }).join(", ") : "");
      bar.hidden = false;
    } else bar.hidden = true;
    [["#sponsorComposer", canSponsors()], ["#merchComposer", canMerch()], ["#postComposer", canHome()], ["#photoComposer", canHome()], ["#epComposer", canEps()], ["#teamComposer", canTeamPage() || meetRoles().length > 0]].forEach(function (x) { $(x[0]).hidden = !x[1]; });
  }
  function renderAll() { renderAuth(); renderSponsors(); renderMerch(); renderTeaser(); renderFeed(); renderGallery(); renderEpisodes(); renderTeam(); renderMembers(); if (window.TUNRW_INV) window.TUNRW_INV(state); if (window.TUNRW_CARDS) window.TUNRW_CARDS(state); if (window.TUNRW_EVT) window.TUNRW_EVT(state); if (window.TUNRW_PROF) window.TUNRW_PROF(state); }

  /* ---------- data ---------- */
  function loadPublic() {
    if (!sb) { state.postsReady = state.epsReady = true; renderAll(); return Promise.resolve(); }
    return Promise.all([
      sb.from("posts").select("*").order("created_at", { ascending: false }).limit(60),
      sb.from("episodes").select("*").order("created_at", { ascending: false }).limit(60),
      sb.from("photos").select("*").order("created_at", { ascending: false }).limit(200),
      sb.from("sponsors").select("*").order("created_at", { ascending: true }).limit(100),
      sb.from("merch").select("*").order("created_at", { ascending: true }).limit(100)
    ]).then(function (r) {
      if (r[0].error || r[1].error) state.loadErr = true;
      state.posts = r[0].data || []; state.eps = r[1].data || []; state.photos = r[2].data || []; state.sponsors = r[3].data || []; state.merch = r[4].data || []; state.merchReady = !r[4].error;
      state.postsReady = state.epsReady = true; renderAll();
    });
  }
  function loadTeam() {
    if (!sb || (!isTeam() && role() !== "pending")) { state.team = []; state.teamReady = false; return Promise.resolve(); }
    return sb.from("team_items").select("*").order("created_at", { ascending: false }).limit(200).then(function (r) {
      state.team = r.data || []; if (role() === "pending") state.team = state.team.filter(function (x) { return x.kind === "meeting"; }); state.team = state.team.filter(function (x) { return x.kind !== "meeting" || canView(x); }); state.teamReady = true; renderAll();
    });
  }
  function loadMembers() {
    if (!sb || !canManage()) { state.members = []; return Promise.resolve(); }
    return sb.from("profiles").select("*").then(function (r) { state.members = r.data || []; renderAll(); });
  }
  function reloadData() { return Promise.all([loadPublic(), loadTeam()]); }
  function keepY(fn) {
    var y = window.scrollY || 0; fn();
    if (y > 0) { if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y); }
  }
  function refreshUser() {
    if (!sb) { renderAll(); return Promise.resolve(); }
    if (!state.session) { state.profile = null; state.team = []; state.members = []; state.teamReady = false; keepY(function () { renderAll(); route(true); }); return Promise.resolve(); }
    return sb.from("profiles").select("*").eq("id", state.session.user.id).maybeSingle().then(function (r) {
      state.profile = r.data || null; renderAll();
      return Promise.all([loadTeam(), loadMembers()]);
    }).then(function () { keepY(function () { renderAll(); route(true); }); });
  }

  /* ---------- auth dialog ---------- */
  var dlg = $("#authDlg");
  function openDlg(tab) {
    showTab(tab);
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }
  function closeDlg() { if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open"); }
  function showTab(tab) {
    var login = tab !== "signup";
    $("#loginForm").hidden = !login; $("#signupForm").hidden = login;
    $("#tabLogin").setAttribute("aria-selected", login ? "true" : "false");
    $("#tabSignup").setAttribute("aria-selected", login ? "false" : "true");
    $("#loginMsg").textContent = ""; $("#signupMsg").textContent = "";
  }
  $("#loginBtn").addEventListener("click", function () { openDlg("login"); });
  $("#signupBtn").addEventListener("click", function () { openDlg("signup"); });
  $("#teamLoginBtn").addEventListener("click", function () { openDlg("login"); });
  $("#tabLogin").addEventListener("click", function () { showTab("login"); });
  $("#tabSignup").addEventListener("click", function () { showTab("signup"); });
  $("#dlgClose").addEventListener("click", closeDlg);
  $("#logoutBtn").addEventListener("click", function () { if (sb) sb.auth.signOut(); });

  $("#loginForm").addEventListener("submit", function (ev) {
    ev.preventDefault(); var m = $("#loginMsg");
    if (!sb) { m.textContent = "The site is not connected to Supabase yet."; return; }
    m.textContent = "Logging in…";
    sb.auth.signInWithPassword({ email: $("#lEmail").value.trim(), password: $("#lPass").value }).then(function (r) {
      if (r.error) { m.textContent = r.error.message; return; }
      $("#loginForm").reset(); m.textContent = ""; closeDlg();
    });
  });
  $("#signupForm").addEventListener("submit", function (ev) {
    ev.preventDefault(); var m = $("#signupMsg");
    if (!sb) { m.textContent = "The site is not connected to Supabase yet."; return; }
    m.textContent = "Creating account…";
    sb.auth.signUp({
      email: $("#sEmail").value.trim(), password: $("#sPass").value,
      options: { emailRedirectTo: location.origin + location.pathname + "?confirmed=1", data: { full_name: $("#sName").value.trim(), phone: $("#sPhone").value.trim() } }
    }).then(function (r) {
      if (r.error) { m.textContent = r.error.message; return; }
      $("#signupForm").reset();
      m.textContent = "Account created. Check your email to confirm it, then log in. The TunRW admin will approve your account.";
    });
  });

  /* ---------- admin forms ---------- */
  /* big photos are resized in the browser (sharp, max 1400 px) so they stay light and clean */
  function prepImage(file) {
    var big = file.size > 600000;
    if (!file.type || file.type.indexOf("image/") !== 0 || /gif|svg/.test(file.type) || !window.createImageBitmap) return Promise.resolve(file);
    return createImageBitmap(file).then(function (bmp) {
      var MAX = 1400, sc = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
      if (sc === 1 && !big) return file;
      var w = Math.round(bmp.width * sc), h = Math.round(bmp.height * sc);
      var cur = bmp, cw = bmp.width, ch = bmp.height;
      /* step-down halving gives a smooth, grain-free downscale */
      while (cw / 2 > w) {
        var nw = Math.round(cw / 2), nh = Math.round(ch / 2), c = document.createElement("canvas");
        c.width = nw; c.height = nh; var x = c.getContext("2d"); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high"; x.drawImage(cur, 0, 0, nw, nh);
        cur = c; cw = nw; ch = nh;
      }
      var out = document.createElement("canvas"); out.width = w; out.height = h;
      var ctx = out.getContext("2d"); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.drawImage(cur, 0, 0, w, h);
      var png = file.type === "image/png";
      return new Promise(function (res) {
        out.toBlob(function (b) {
          if (!b || b.size >= file.size) return res(file);
          res(new File([b], file.name.replace(/\.[^.]+$/, "") + (png ? ".png" : ".jpg"), { type: png ? "image/png" : "image/jpeg" }));
        }, png ? "image/png" : "image/jpeg", 0.9);
      });
    }).catch(function () { return file; });
  }
  function upload(file0, folder) {
    return prepImage(file0).then(function (file) {
      var ext = ((file.name.split(".").pop() || "bin") + "").toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
      var path = folder + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
      return sb.storage.from("media").upload(path, file, { contentType: file.type || undefined, upsert: false }).then(function (r) {
        if (r.error) throw r.error;
        return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
      });
    });
  }
  function wire(formId, msgId, fn) {
    var f = $(formId), m = $(msgId); if (!f) return;
    f.addEventListener("submit", function (ev) {
      ev.preventDefault(); m.textContent = "Saving…";
      Promise.resolve().then(fn).then(function () { f.reset(); m.textContent = "Saved."; return reloadData(); }, function (e) { m.textContent = errText(e); });
    });
  }
  function must(r) { if (r.error) throw r.error; }
  wire("#postForm", "#pMsg", function () {
    var photo = $("#pPhoto").files[0], video = $("#pVideo").files[0];
    var row = { kind: $("#pKind").value, title: $("#pTitle").value.trim(), body: $("#pBody").value.trim(), place: $("#pPlace").value.trim() || null, when_date: $("#pDate").value || null, link: $("#pLink").value.trim() || null };
    if (row.link && !httpsOnly(row.link)) throw { message: "The link must start with https://" };
    return Promise.resolve().then(function () { return photo ? upload(photo, "posts") : null; })
      .then(function (u) { row.image_url = u; return video ? upload(video, "posts") : null; })
      .then(function (u) { row.video_url = u; return sb.from("posts").insert(row); }).then(must);
  });
  wire("#photoForm", "#phMsg", function () {
    var files = Array.prototype.slice.call($("#phFiles").files), cap = $("#phTitle").value.trim() || null;
    if (!files.length) throw { message: "Choose at least one photo." };
    return files.reduce(function (p, f) {
      return p.then(function () { return upload(f, "photos"); }).then(function (u) { return sb.from("photos").insert({ title: cap, image_url: u }); }).then(must);
    }, Promise.resolve());
  });
  wire("#sponsorForm", "#spMsg", function () {
    var link = $("#spLink").value.trim(), logo = $("#spLogo").files[0];
    if (link && !httpsOnly(link)) throw { message: "The link must start with https://" };
    var row = { name: $("#spName").value.trim(), body: $("#spBody").value.trim() || null, link: link || null };
    return Promise.resolve().then(function () { return logo ? upload(logo, "sponsors") : null; })
      .then(function (u) { row.image_url = u; return sb.from("sponsors").insert(row); }).then(must);
  });
  wire("#merchForm", "#mMsg", function () {
    var img = $("#mImage").files[0];
    var row = { name: $("#mName").value.trim(), body: $("#mBody").value.trim() || null, price: $("#mPrice").value.trim() || null };
    return Promise.resolve().then(function () { return img ? upload(img, "merch") : null; })
      .then(function (u) { row.image_url = u; return sb.from("merch").insert(row); }).then(must);
  });
  var ms = $("#memberSearch"); if (ms) ms.addEventListener("input", function () { memLimit = 12; renderMembers(); });
  wire("#epForm", "#eMsg", function () {
    var link = $("#eLink").value.trim(), img = $("#eImage").files[0];
    if (link && !httpsOnly(link)) throw { message: "The link must start with https://" };
    var row = { title: $("#eTitle").value.trim(), body: $("#eBody").value.trim(), when_date: $("#eDate").value || null, link: link || null };
    return Promise.resolve().then(function () { return img ? upload(img, "episodes") : null; })
      .then(function (u) { row.image_url = u; return sb.from("episodes").insert(row); }).then(must);
  });
  wire("#teamForm", "#tMsg", function () {
    var row = { kind: $("#tKind").value, title: $("#tTitle").value.trim(), body: $("#tBody").value.trim(), when_date: $("#tDate").value || null, time_text: $("#tTime").value || null, place: $("#tPlace").value.trim() || null, team: null };
    if (row.kind === "meeting") row.team = (meetPick ? meetPick.get().join(",") : "") || null;
    if (row.kind === "info" && !canTeamPage()) throw new Error("Only team page editors can post info.");
    if (row.kind === "meeting" && !canMeetFor(row.team)) throw new Error("You can only post meetings for your own role.");
    if (row.kind === "info") row.team = ($("#tFormTeam") || {}).value || null;
    var fu = ($("#tFormUrl") || {}).value;
    var pre = (fu && fu.trim() && row.kind === "info" && window.TUNRW_MAKEFORM) ? window.TUNRW_MAKEFORM(fu.trim(), row.team) : Promise.resolve(null);
    return pre.then(function (fid) { if (fid) row.form_id = fid; return sb.from("team_items").insert(row); }).then(must).then(function () { if (row.kind === "meeting") { if (meetPick) meetPick.set([]); notifyTeam(row); } });
  });

  /* ---------- show password, forgot password ---------- */
  function addEye(id) {
    var inp = $(id); if (!inp) return;
    var b = h("button", { type: "button", class: "link-btn", text: "Show password", "aria-pressed": "false" });
    b.addEventListener("click", function () {
      var show = inp.type === "password"; inp.type = show ? "text" : "password";
      b.textContent = show ? "Hide password" : "Show password"; b.setAttribute("aria-pressed", show ? "true" : "false");
    });
    inp.parentNode.after(h("div", { style: "margin:-6px 0 8px" }, b));
  }
  addEye("#lPass"); addEye("#sPass");
  (function () {
    var lf = $("#loginForm"); if (!lf) return;
    var fb = h("button", { type: "button", class: "link-btn", text: "Forgot password?" });
    fb.addEventListener("click", function () {
      var m = $("#loginMsg"), em = $("#lEmail").value.trim();
      if (!sb) { m.textContent = "The site is not connected to Supabase yet."; return; }
      if (!em) { m.textContent = "Type your email above first."; return; }
      m.textContent = "Sending…";
      sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname }).then(function (r) {
        m.textContent = r.error ? r.error.message : "If this email has an account, a reset link is on its way. Check your inbox.";
      });
    });
    lf.insertBefore(h("div", null, fb), $("#loginMsg"));
  })();
  function openRecovery() {
    var old = document.getElementById("recDlg"); if (old) old.remove();
    var d = h("dialog", { id: "recDlg", "aria-label": "New password" });
    var inp = h("input", { type: "password", autocomplete: "new-password", minlength: "8", required: true });
    var msg = h("p", { class: "form-msg", role: "status" });
    var eye = h("button", { type: "button", class: "link-btn", text: "Show password", onclick: function () { var s = inp.type === "password"; inp.type = s ? "text" : "password"; eye.textContent = s ? "Hide password" : "Show password"; } });
    var save = h("button", { class: "btn btn-red", type: "submit", text: "Save new password" });
    var f = h("form", { class: "dlg-form" }, h("strong", { text: "Choose a new password" }), h("label", null, "New password (8 characters or more)", inp), eye, save, msg);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault(); msg.textContent = "Saving…";
      sb.auth.updateUser({ password: inp.value }).then(function (r) {
        if (r.error) { msg.textContent = r.error.message; return; }
        msg.textContent = "Password changed."; setTimeout(function () { d.close(); d.remove(); }, 1200);
      });
    });
    d.append(f); document.body.append(d);
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
  }

  /* ---------- text (SMS) every team member about a new meeting ---------- */
  function notifyTeam(row) {
    var old = document.getElementById("notifyDlg"); if (old) old.remove();
    var d = h("dialog", { id: "notifyDlg", "aria-label": "Notifying the team", style: "width:min(520px,94vw)" });
    var st = h("p", { style: "margin:0;overflow-wrap:anywhere", text: "Emailing the team\u2026" });
    d.append(h("div", { class: "dlg-head" }, h("strong", { text: "Meeting posted" }), h("button", { class: "link-btn", type: "button", text: "Close", onclick: function () { d.close(); d.remove(); } })), h("div", { class: "dlg-form" }, st));
    document.body.append(d);
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
    var cfg = window.TUNRW_CONFIG || {};
    fetch(cfg.supabaseUrl + "/functions/v1/newsletter?a=run", { method: "POST", headers: { "Content-Type": "application/json", apikey: cfg.supabaseKey }, body: "{}" })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok) st.textContent = "Email alert sent to the team.";
        else st.textContent = "The meeting is posted, but the email alert is not set up yet.";
      })
      .catch(function () { st.textContent = "The meeting is posted, but the email alert could not be sent. It retries automatically."; });
  }
  /* ---------- email confirmed page ---------- */
  var CONFIRMED = /[?&]confirmed=1/.test(location.search), LINK_ERR = /error_description=([^&]*)/.exec(location.hash);
  function showConfirmed() {
    var d = h("dialog", { "aria-label": "Email confirmed" });
    var ok = !LINK_ERR;
    var f = h("div", { class: "dlg-form", style: "text-align:center" },
      h("h2", { text: ok ? "Email confirmed \u2713" : "Link problem" }),
      h("p", { text: ok ? "Your account is verified. You are now authenticated as a Visitor." : "This confirmation link is invalid or expired. Create the account again or log in." }),
      h("button", { class: "btn btn-red", type: "button", text: "Continue", onclick: function () { d.close(); d.remove(); } }));
    d.append(f); document.body.append(d);
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
    try { history.replaceState(null, "", location.pathname + "#home"); } catch (e) {}
  }
  if (CONFIRMED || LINK_ERR) window.addEventListener("load", function () { setTimeout(showConfirmed, 900); });

  /* ---------- start ---------- */
  route(); renderAll();
  loadPublic();
  if (sb) {
    sb.auth.getSession().then(function (r) { state.session = r.data ? r.data.session : null; refreshUser(); });
    sb.auth.onAuthStateChange(function (evt, session) {
      if (evt === "PASSWORD_RECOVERY") setTimeout(openRecovery, 300);
      var nu = session && session.user && session.user.id, ou = state.session && state.session.user && state.session.user.id;
      if (nu && ou && nu === ou && evt !== "USER_UPDATED" && evt !== "PASSWORD_RECOVERY") { state.session = session; return; }
      setTimeout(function () { state.session = session; refreshUser(); }, 0);
    });
  }
})();
