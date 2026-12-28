/* Conditions d'accès gratuit : fenêtre d'acceptation affichée au coach concerné à sa connexion.
   Fichier autonome : il s'appuie sur window.PCW.backend() (assets/api.js). */
(function () {
  "use strict";
  var busy = false;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function inline(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); }

  // Petit convertisseur de texte (titres, listes, tableaux, gras) : le contenu vient de notre base, pas du visiteur.
  function render(md) {
    var lines = String(md).split("\n"), out = [], list = null, table = null;
    function endList() { if (list) { out.push("</" + list + ">"); list = null; } }
    function endTable() { if (table) { out.push("</tbody></table></div>"); table = null; } }
    lines.forEach(function (ln) {
      var m;
      if (/^\|/.test(ln)) {
        var cells = ln.replace(/^\||\|$/g, "").split("|").map(function (c) { return c.trim(); });
        if (cells.every(function (c) { return /^-+$/.test(c); })) return;
        endList();
        if (!table) { table = true; out.push('<div class="pcw-agr__tw"><table><thead><tr>' + cells.map(function (c) { return "<th>" + inline(c) + "</th>"; }).join("") + "</tr></thead><tbody>"); }
        else out.push("<tr>" + cells.map(function (c) { return "<td>" + inline(c) + "</td>"; }).join("") + "</tr>");
        return;
      }
      endTable();
      if ((m = ln.match(/^(#{2,3}) (.*)/))) { endList(); out.push("<h" + (m[1].length + 1) + ">" + inline(m[2]) + "</h" + (m[1].length + 1) + ">"); }
      else if ((m = ln.match(/^\d+\. (.*)/))) { if (list !== "ol") { endList(); out.push("<ol>"); list = "ol"; } out.push("<li>" + inline(m[1]) + "</li>"); }
      else if ((m = ln.match(/^- (.*)/))) { if (list !== "ul") { endList(); out.push("<ul>"); list = "ul"; } out.push("<li>" + inline(m[1]) + "</li>"); }
      else if (ln.trim() === "") endList();
      else { endList(); out.push("<p>" + inline(ln) + "</p>"); }
    });
    endList(); endTable();
    return out.join("\n");
  }

  var CSS = ".pcw-agr{position:fixed;inset:0;z-index:100000;background:rgba(5,12,28,.82);display:flex;align-items:center;justify-content:center;padding:14px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}" +
    ".pcw-agr__box{background:#fff;color:#14233d;border-radius:16px;max-width:760px;width:100%;max-height:100%;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.45)}" +
    ".pcw-agr__head{padding:18px 22px 12px;border-bottom:1px solid #e3e8f0}.pcw-agr__head h1{margin:0 0 4px;font-size:20px}.pcw-agr__head p{margin:0;font-size:14px;color:#52607a}" +
    ".pcw-agr__body{padding:6px 22px 14px;overflow:auto;flex:1;font-size:14.5px;line-height:1.55}" +
    ".pcw-agr__body h3{font-size:18px;margin:22px 0 6px}.pcw-agr__body h4{font-size:15.5px;margin:16px 0 4px}.pcw-agr__body p{margin:8px 0}.pcw-agr__body ul,.pcw-agr__body ol{margin:6px 0 6px 20px;padding:0}.pcw-agr__body li{margin:4px 0}" +
    ".pcw-agr__tw{overflow:auto;margin:10px 0}.pcw-agr__body table{border-collapse:collapse;font-size:13px;width:100%}.pcw-agr__body th,.pcw-agr__body td{border:1px solid #d5dce8;padding:6px 8px;text-align:left;vertical-align:top}.pcw-agr__body th{background:#f0f3f9}" +
    ".pcw-agr__foot{padding:14px 22px 18px;border-top:1px solid #e3e8f0;background:#f7f9fc;border-radius:0 0 16px 16px}" +
    ".pcw-agr__chk{display:flex;gap:10px;align-items:flex-start;font-size:14.5px;font-weight:600;cursor:pointer}.pcw-agr__chk input{width:22px;height:22px;flex:none;margin-top:1px}" +
    ".pcw-agr__btn{margin-top:12px;width:100%;padding:13px;border:0;border-radius:10px;font-size:16px;font-weight:700;background:#0e2a52;color:#fff;cursor:pointer}.pcw-agr__btn:disabled{opacity:.4;cursor:not-allowed}" +
    ".pcw-agr__err{color:#b3261e;font-size:13.5px;margin-top:8px}";

  function show(api, pending, i) {
    var a = pending[i];
    if (!a) { busy = false; return; }
    if (!document.getElementById("pcw-agr-css")) { var st = document.createElement("style"); st.id = "pcw-agr-css"; st.textContent = CSS; document.head.appendChild(st); }
    var el = document.createElement("div");
    el.className = "pcw-agr"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.innerHTML = '<div class="pcw-agr__box"><div class="pcw-agr__head"><h1>' + esc(a.title) + '</h1><p>Version du ' + esc(a.version) + ' · Pour continuer vers votre espace' + (a.coach_name ? " (" + esc(a.coach_name) + ")" : "") + ', lisez ce document jusqu’en bas, puis acceptez-le.</p></div>' +
      '<div class="pcw-agr__body">' + render(a.body) + '</div>' +
      '<div class="pcw-agr__foot"><label class="pcw-agr__chk"><input type="checkbox" id="pcw-agr-chk"><span>J’ai lu et j’accepte les conditions d’accès gratuit, l’annexe RGPD et les CGV de PCW Padel Coach.</span></label>' +
      '<button type="button" class="pcw-agr__btn" id="pcw-agr-ok" disabled>Accepter et continuer</button><div class="pcw-agr__err" id="pcw-agr-err" hidden></div></div></div>';
    document.body.appendChild(el);
    var chk = el.querySelector("#pcw-agr-chk"), ok = el.querySelector("#pcw-agr-ok"), err = el.querySelector("#pcw-agr-err");
    chk.addEventListener("change", function () { ok.disabled = !chk.checked; });
    ok.addEventListener("click", function () {
      ok.disabled = true; ok.textContent = "Enregistrement…"; err.hidden = true;
      api.acceptAgreement(a.coach_id, a.document_id).then(function () {
        el.remove(); show(api, pending, i + 1);
      }, function (e) {
        ok.disabled = false; ok.textContent = "Accepter et continuer";
        err.textContent = "L’enregistrement a échoué : " + ((e && e.message) || "réessayez dans un instant.") ; err.hidden = false;
      });
    });
  }

  function check() {
    if (busy || !window.PCW || !window.PCW.backend) return;
    window.PCW.backend().then(function (api) {
      if (!api || !api.myPendingAgreements) return;
      return api.myPendingAgreements().then(function (list) {
        if (list && list.length) { busy = true; show(api, list, 0); }
      });
    }).catch(function () {});
  }

  function start() {
    check();
    window.PCW.backend().then(function (api) {
      if (api && api.onAuthChange) api.onAuthChange(function (evt) { if (evt === "SIGNED_IN" || evt === "INITIAL_SESSION") setTimeout(check, 400); });
    }).catch(function () {});
    window.addEventListener("focus", check);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
