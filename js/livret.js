/* Le livret d'origine : onglets, cartes, calculateurs. */
'use strict';
(function () {
  var $ = App.$, fmt = App.fmt;
  var ORDER = ['journal', 'profil', 'calories', 'aliments', 'macros', 'omad', 'recettes', 'desserts', 'corps', 'regles', '8020', 'reglages'];
  var NAMES = { journal: 'Journal', profil: 'Profil', calories: 'Calories', aliments: 'Aliments', macros: 'Macros', omad: 'OMAD', recettes: 'Recettes', desserts: 'Desserts', corps: 'Corps', regles: 'Règles', '8020': '80/20', reglages: 'Réglages' };
  var MAIN = ['journal', 'profil', 'calories', 'aliments', 'macros'];
  var cur = 'journal';

  /* ---- Tes chiffres dans les textes du livret ---- */
  App.chiffres = function () {
    var p = App.d.profil, w = App.poidsTries(), c = App.cible, un = function (n) { return n === null ? '—' : fmt(n, 1); };
    var poids = w.length ? w[w.length - 1].v : null, dep = App.num(p.depart), obj = App.num(p.objectif), taille = App.num(p.taille);
    var perdu = poids && dep ? dep - poids : null, reste = poids && obj ? Math.max(0, poids - obj) : null;
    var pct = poids && dep && obj && dep > obj ? Math.max(0, Math.min(100, Math.round((dep - poids) / (dep - obj) * 100))) : null;
    var sem = reste === null ? '—' : reste === 0 ? '0' : Math.ceil(reste / 0.5) + '-' + Math.ceil(reste / 0.3);
    var kP = c('p') * 4, kG = c('g') * 4, kL = c('l') * 9;
    return { poids: un(poids), depart: un(dep), objectif: un(obj), perdu: perdu === null ? '—' : fmt(Math.abs(perdu), 1), reste: un(reste), pct: pct === null ? '—' : pct, semaines: sem,
      kcal: fmt(c('kcal')), kcalMin: c('kcalMin'), kcalMax: c('kcalMax'), prot: fmt(c('p')), glu: fmt(c('g')), lip: fmt(c('l')), kcalP: kP, kcalG: kG, kcalL: kL, kcalMacros: Math.round((kP + kG + kL) / 50) * 50,
      mb: App.num(p.mb) || '—', ratio: poids ? fmt(c('p') / poids, 1) : '—', prot2g: poids ? Math.round(poids * 2 / 10) * 10 : '—',
      sommeil: p.sommeil || null, entete: [p.nom, p.age && p.age + ' ans', taille && taille + ' cm', p.but && 'Objectif : ' + p.but].filter(Boolean).join(' · ') || null,
      _: { poids: poids, dep: dep, obj: obj, pct: pct, perdu: perdu, reste: reste, taille: taille } };
  };
  function remplir() {
    var v = App.chiffres(), p = App.d.profil, esc = App.esc;
    document.querySelectorAll('[data-v]').forEach(function (e) {
      if (e.dataset.defaut === undefined) e.dataset.defaut = e.textContent;
      var x = v[e.dataset.v]; e.textContent = x === null || x === undefined ? e.dataset.defaut : x;
    });
    $('heroRing').style.strokeDashoffset = 326.7 * (1 - (v._.pct || 0) / 100);
    $('heroPct').textContent = v._.pct === null ? '—' : v._.pct + '%';
    var st = function (val, u, l, n) { return '<div class="stat-item"><div class="stat-value">' + esc(val) + (u ? '<span style="font-size:0.7rem">' + esc(u) + '</span>' : '') + '</div><div class="stat-label">' + esc(l) + '</div>' + (n ? '<div class="stat-note">' + esc(n) + '</div>' : '') + '</div>'; };
    var h = '', imc = v._.poids && v._.taille ? v._.poids / Math.pow(v._.taille / 100, 2) : null;
    if (App.num(p.score)) h += '<div class="score-wrap"><div class="score-ring" style="background:conic-gradient(var(--green) 0% ' + App.num(p.score) + '%,var(--bg3) ' + App.num(p.score) + '% 100%)"><div class="score-inner"><div class="score-num">' + esc(p.score) + '</div><div class="score-label">Score</div></div></div><div class="score-desc">Score de la balance à impédance (indicatif, elle reste approximative)</div></div>';
    h += '<div class="stats-grid">' + st(v.poids, 'kg', 'Poids actuel', v._.perdu > 0 ? '-' + v.perdu + 'kg depuis ' + v.depart + 'kg ✅' : '') + st(v._.taille || '—', 'cm', 'Taille');
    if (imc) h += st(fmt(imc, 1), '', 'IMC', imc >= 25 ? 'Au-dessus de 25, indicatif' : 'Indicatif');
    (Array.isArray(p.stats) ? p.stats : []).forEach(function (s) { h += st(s.v, s.u, s.l, s.n); });
    $('perso-stats').innerHTML = h + '</div>' + (v._.taille ? '' : '<p class="petit" style="margin-top:12px">Pour voir tes chiffres ici, importe ton fichier de profil ou remplis « Mon profil » dans Plus, Réglages.</p>');
    $('perso-objectif').innerHTML = (Array.isArray(p.objectifTextes) && p.objectifTextes.length ? p.objectifTextes : ['Perdre du gras en gardant le muscle, à un rythme de 0,3 à 0,5 kg par semaine.']).map(function (t, i) { return '<div class="alert alert-' + (i ? 'green' : 'orange') + '">' + esc(t) + '</div>'; }).join('');
    var et = (Array.isArray(p.etapes) ? p.etapes : []).slice();
    if (v._.poids) et.push({ t: 'Maintenant — ' + v.poids + ' kg', d: 'Dernière pesée : ' + App.lisible(App.poidsTries().pop().j) });
    if (v._.obj) et.push({ t: 'Objectif — ' + v.objectif + ' kg', d: v._.taille ? 'Objectif fixé pour ' + v._.taille + ' cm' : '', o: 1 });
    $('perso-evolution').innerHTML = et.map(function (e, i) { return '<div class="timeline-item"><div class="timeline-dot">' + (e.o ? '🎯' : i + 1) + '</div><div class="timeline-content"><strong>' + esc(e.t) + '</strong>' + esc(e.d) + '</div></div>'; }).join('') || '<p class="petit">Note ton poids dans le Journal pour commencer.</p>';
    if ($('tab-macros').classList.contains('active')) donut();
    tracker(); calculs.forEach(function (f) { f(); });
  }
  App.ecoute.push(remplir);
  var calculs = [];

  /* ---- Onglets ---- */
  function closeSheet() { $('sheet').classList.remove('open'); $('sheetBg').classList.remove('open'); $('sheet').inert = true; }
  App.onglet = function (id) {
    if (ORDER.indexOf(id) < 0) return;
    cur = id;
    document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.toggle('active', p.id === 'tab-' + id); });
    document.querySelectorAll('#bnav .bn[data-tab], .sheet-grid button').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === id); });
    $('bnMore').classList.toggle('active', MAIN.indexOf(id) < 0);
    closeSheet();
    try { history.replaceState(null, '', '#' + id); } catch (e) {}
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (id === 'macros') setTimeout(donut, 80);
  };
  function donut() {
    var C = 276.5, a = [App.cible('p') * 4, App.cible('g') * 4, App.cible('l') * 9], tot = a[0] + a[1] + a[2], off = 0;
    ['dP', 'dG', 'dL'].forEach(function (id, i) { var x = a[i] / tot * C, e = $(id); e.setAttribute('stroke-dasharray', (x - 2) + ' ' + (C - x + 2)); e.setAttribute('stroke-dashoffset', -off); off += x; });
  }

  /* ---- Suivi 80/20 ---- */
  function tracker() {
    var s = App.d.tracker, good = 0, cheat = 0;
    $('tracker').innerHTML = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(function (d, i) {
      var x = s[i]; if (x === 'good') good++; if (x === 'cheat') cheat++;
      return '<button data-jour="' + i + '" aria-label="' + d + ' : ' + (x === 'good' ? 'bien mangé' : x === 'cheat' ? 'plaisir' : 'non marqué') + '" style="min-height:52px;background:' + (x === 'good' ? '#003d2a' : x === 'cheat' ? '#2a1500' : 'var(--bg3)') + ';border:1.5px solid ' + (x === 'good' ? 'var(--green)' : x === 'cheat' ? 'var(--orange)' : 'var(--border)') + ';border-radius:10px;padding:8px 2px;cursor:pointer;font-family:inherit"><div style="font-size:0.6rem;color:var(--text3);margin-bottom:4px">' + d + '</div><div style="font-size:1rem">' + (x === 'good' ? '✅' : x === 'cheat' ? '🎉' : '⬜') + '</div></button>';
    }).join('');
    var t = good + cheat, pct = t ? Math.round(good / t * 100) : 0;
    $('tracker-msg').textContent = t ? good + 'j bons · ' + cheat + 'j plaisir · ' + pct + '% de rigueur ' + (pct >= 80 ? '✅ Objectif atteint !' : '⚠️ Vise 80%+') : 'Appuie sur un jour pour le marquer';
  }

  App.demarrerLivret = function () {
    document.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { App.onglet(b.dataset.tab); }); });
    $('bnMore').addEventListener('click', function () { $('sheet').inert = false; $('sheet').classList.add('open'); $('sheetBg').classList.add('open'); });
    $('sheetBg').addEventListener('click', closeSheet);
    $('tracker').addEventListener('click', function (e) {
      var b = e.target.closest('[data-jour]'); if (!b) return;
      var i = b.dataset.jour, s = ['empty', 'good', 'cheat']; App.d.tracker[i] = s[(s.indexOf(App.d.tracker[i] || 'empty') + 1) % 3]; App.sauver();
    });
    $('trackerReset').addEventListener('click', function () { App.d.tracker = {}; App.sauver(); });

    /* Cartes d'aliments : valeurs par portion, calculateur à l'ouverture */
    App.aliments.filter(function (a) { return a.livret; }).forEach(function (a) {
      var det = $('food-' + a.livret), card = det.previousElementSibling, m = App.mangeable('a:' + a.id) || { n: {}, unite: 'g' };
      var isP = m.unite === 'portion', box = document.createElement('div');
      card.querySelector('.food-cal').textContent = '~' + fmt(m.n.kcal * a.portion);
      card.querySelector('.food-cal-label').textContent = 'kcal / ' + (a.portionNom || fmt(a.portion, 1) + ' ' + m.unite);
      box.className = 'fc';
      box.innerHTML = '<label class="fc-top"><span>' + (isP ? 'Portions :' : 'Quantité (g) :') + '</span><input type="number" inputmode="decimal" min="0" step="any" value="' + a.portion + '"></label><div class="fc-grid"><div><b data-k></b><span>kcal</span></div><div><b data-p></b><span>prot. g</span></div><div><b data-c></b><span>gluc. g</span></div><div><b data-l></b><span>lip. g</span></div></div><div class="fc-note"></div>';
      det.insertBefore(box, det.firstChild);
      var lab = document.createElement('div'); lab.className = 'discret'; lab.textContent = m.unite === 'g' ? 'Repères du livret (pour 100 g sauf mention) :' : 'Repères du livret :'; box.after(lab);
      var inp = box.querySelector('input');
      function upd() {
        var q = App.num(inp.value) || 0;
        [['k', 'kcal', 0], ['p', 'p', 1], ['c', 'g', 1], ['l', 'l', 1]].forEach(function (r) { box.querySelector('[data-' + r[0] + ']').textContent = fmt(m.n[r[1]] * q, r[2]); });
        box.querySelector('.fc-note').textContent = Math.round(m.n.kcal * q / App.cible('kcal') * 100) + ' % de ~' + fmt(App.cible('kcal')) + ' kcal' + (m.n.f ? ' · Fibres : ' + fmt(m.n.f * q, 1) + ' g' : '') + '. ' + (a.note || '') + ' Source : ' + a.source + '.';
      }
      inp.addEventListener('input', upd); calculs.push(upd);
      function ouvrir() { var o = det.classList.toggle('open'); card.classList.toggle('expanded', o); card.setAttribute('aria-expanded', o); }
      card.setAttribute('aria-expanded', 'false');
      card.addEventListener('click', ouvrir);
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrir(); } });
    });
    $('foodSearch').addEventListener('input', function () {
      var q = App.sansAccent(this.value);
      document.querySelectorAll('.food-card').forEach(function (c) {
        var show = !q || App.sansAccent(c.textContent).indexOf(q) > -1;
        c.style.display = show ? '' : 'none'; $('food-' + c.dataset.food).style.display = show ? '' : 'none';
      });
    });

    /* Patate douce */
    var pd = App.aliments.find(function (a) { return a.id === 'patate-douce'; });
    function spCalc(src) {
      var g = $('spG'), r = $('spR');
      if (src === 'r') g.value = r.value; else r.value = Math.min(1500, App.num(g.value) || 0);
      var m = (App.num(g.value) || 0) / 100, v = { K: pd.kcal * m, C: pd.g * m, S: pd.s * m, F: pd.f * m, P: pd.p * m, L: pd.l * m };
      $('spK').textContent = Math.round(v.K);
      ['C', 'S', 'F', 'P', 'L'].forEach(function (k) { $('sp' + k).textContent = fmt(v[k], 1); });
      [['k', v.K, App.cible('kcal')], ['c', v.C, 290], ['f', v.F, 30]].forEach(function (a) { var pc = a[1] / a[2] * 100; $('spB' + a[0]).style.width = Math.min(100, pc) + '%'; $('spT' + a[0]).textContent = Math.round(pc) + ' % de la cible (' + a[2] + ')'; });
      $('spAlert').style.display = v.F > 30 ? 'block' : 'none';
      $('spAlert').textContent = '⚠ ' + Math.round(v.F) + " g de fibres d'un coup : risque de gaz. Mange lentement et bois avant le repas.";
    }
    $('spG').addEventListener('input', function () { spCalc(); }); $('spR').addEventListener('input', function () { spCalc('r'); });
    document.querySelectorAll('[data-sp]').forEach(function (b) { b.addEventListener('click', function () { $('spG').value = b.dataset.sp; spCalc(); }); });
    calculs.push(function () { spCalc(); });

    /* Que contient mon assiette ? */
    var sel = $('cFood'), q = $('cQty'); sel.setAttribute('aria-label', 'Aliment'); q.setAttribute('aria-label', 'Quantité en grammes');
    function liste() {
      var avant = sel.value;
      sel.innerHTML = App.tousAliments().filter(function (a) { return a.ref === '100 g'; }).map(function (a) { return '<option value="' + App.esc(a.id) + '">' + App.esc(a.nom) + '</option>'; }).join('');
      if (avant) sel.value = avant; if (!sel.value) sel.selectedIndex = 0;
    }
    function calc() {
      var f = App.mangeable('a:' + sel.value), m = App.num(q.value) || 0; if (!f) return;
      [['K', 'kcal', 0], ['P', 'p', 1], ['G', 'g', 1], ['L', 'l', 1]].forEach(function (r) {
        var x = f.n[r[1]]; $('o' + r[0]).textContent = x === null ? '?' : fmt(x * m, r[2]); if (r[0] === 'K') return;
        var pc = (x || 0) * m / App.cible(r[1]) * 100; $('b' + r[0]).style.width = Math.min(100, pc) + '%'; $('t' + r[0]).textContent = Math.round(pc) + ' % de la cible (' + App.cible(r[1]) + ' g)';
      });
    }
    sel.addEventListener('change', calc); q.addEventListener('input', calc); calculs.push(function () { liste(); calc(); });

    /* Desserts */
    [['gateau', 'gateau-chocolat'], ['tarte', 'tarte-pommes']].forEach(function (x) {
      var box = $('dc-' + x[0]), t = App.recettes.find(function (r) { return r.id === x[1]; }).total, n = box.querySelector('[data-n]'), e = box.querySelector('[data-e]');
      function upd() {
        var m = (App.num(e.value) || 0) / Math.max(1, App.num(n.value) || 1);
        box.querySelector('[data-k]').textContent = Math.round(t.kcal * m);
        [['p', 'p'], ['c', 'g'], ['l', 'l']].forEach(function (r) { box.querySelector('[data-' + r[0] + ']').textContent = fmt(t[r[1]] * m, 1); });
        box.querySelector('[data-x]').textContent = Math.round(t.kcal * m / App.cible('kcal') * 100) + ' % de ~' + fmt(App.cible('kcal')) + ' kcal · ' + Math.round(m * 100) + ' % de la recette';
      }
      n.addEventListener('input', upd); e.addEventListener('input', upd); calculs.push(upd);
    });

    /* Sommaire + replier/déplier */
    document.querySelectorAll('.tab-panel').forEach(function (p) {
      var tc = [].slice.call(p.querySelectorAll(':scope > .card')).filter(function (c) { return c.querySelector(':scope > .card-title'); });
      tc.forEach(function (c, i) { c.id = c.id || 'c-' + p.id + '-' + i; c.querySelector(':scope > .card-title').addEventListener('click', function () { c.classList.toggle('collapsed'); }); });
      if (tc.length < 3) return;
      var bar = document.createElement('div'), toc = document.createElement('div'), fold = document.createElement('button');
      bar.className = 'tools'; toc.className = 'toc'; fold.className = 'fold-all'; fold.textContent = '⇕ Replier';
      tc.forEach(function (c) {
        var a = document.createElement('a'); a.href = '#' + c.id; a.textContent = c.querySelector(':scope > .card-title').textContent.trim();
        a.addEventListener('click', function (e) { e.preventDefault(); c.classList.remove('collapsed'); c.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
        toc.appendChild(a);
      });
      fold.addEventListener('click', function () {
        var ferme = tc.every(function (c) { return c.classList.contains('collapsed'); });
        tc.forEach(function (c) { c.classList.toggle('collapsed', !ferme); }); fold.textContent = ferme ? '⇕ Replier' : '⇕ Déplier';
      });
      bar.appendChild(toc); bar.appendChild(fold); p.insertBefore(bar, p.firstChild);
    });

    /* Glisser à gauche ou à droite pour changer d'onglet */
    var x0 = null, y0 = null, ok = false;
    document.addEventListener('touchstart', function (e) { ok = e.touches.length === 1 && !e.target.closest('input,select,textarea,.toc,table,.sheet,.courbe,.saisie'); x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (x0 === null || !ok) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) < 90 || Math.abs(dx) < Math.abs(dy) * 2) return;
      var id = ORDER[ORDER.indexOf(cur) + (dx < 0 ? 1 : -1)]; if (id) { App.onglet(id); App.toast(NAMES[id]); }
    }, { passive: true });

    var hd = document.querySelector('.header');
    window.addEventListener('scroll', function () {
      var h = document.documentElement.scrollHeight - innerHeight;
      hd.classList.toggle('compact', scrollY > 50); $('scrollBtn').classList.toggle('visible', scrollY > 300 && cur !== 'journal');
      $('readBar').style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';
    }, { passive: true });
    $('scrollBtn').addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    var h = location.hash.slice(1); App.onglet(ORDER.indexOf(h) > -1 ? h : 'journal');
  };
})();
