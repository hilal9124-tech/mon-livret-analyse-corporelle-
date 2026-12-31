/* Journal : repas, poids, jeûne, eau, récap de la semaine. */
'use strict';
(function () {
  var $ = App.$, fmt = App.fmt, esc = App.esc, jour, choisi = null;
  var BARRES = [['p', 'Protéines', 'g', '#00c896'], ['g', 'Glucides', 'g', '#f5a623'], ['l', 'Lipides', 'g', '#e85d00'], ['f', 'Fibres', 'g', '#00c896'], ['s', 'Sucres (plafond)', 'g', '#f5a623'], ['sat', 'Graisses saturées (plafond)', 'g', '#e85d00']];
  function duJour(j) { return App.d.repas[j] || []; }

  /* ---- Repas ---- */
  function bilan() {
    var t = App.somme(duJour(jour)), c = App.cible('kcal'), reste = c - t.kcal, h;
    h = '<div class="total"><b>' + fmt(t.kcal) + ' kcal</b><span>' + (reste >= 0 ? 'Reste ~' + fmt(reste) + ' kcal' : '~' + fmt(-reste) + ' kcal au-dessus') + '<br>sur ~' + fmt(c) + '</span></div>';
    h += '<div class="bar-track" style="margin:8px 0 14px"><div class="bar-fill" style="width:' + Math.min(100, t.kcal / c * 100) + '%;background:#e85d00"></div></div>';
    BARRES.forEach(function (b) {
      var x = App.cible(b[0]), v = t[b[0]];
      h += '<div class="bar-line"><div class="bar-tete"><span>' + b[1] + '</span><span><b>' + (t.manque[b[0]] ? 'au moins ' : '') + fmt(v) + '</b> / ' + fmt(x) + ' g</span></div><div class="bar-track"><div class="bar-fill" style="width:' + Math.min(100, v / x * 100) + '%;background:' + b[3] + '"></div></div></div>';
    });
    if (t.s > App.cible('s')) h += '<div class="alert alert-orange">Environ ' + fmt(t.s) + " g de sucres aujourd'hui, au-dessus de ton repère de " + fmt(App.cible('s')) + ' g. Un jour isolé ne change rien, regarde la semaine.</div>';
    h += '<p class="discret">Estimations à ±15-20 %.' + (Object.keys(t.manque).length ? ' « Au moins » : une valeur est inconnue pour un aliment.' : '') + '</p>';
    $('jBilan').innerHTML = h;
  }
  function liste() {
    $('jListe').innerHTML = duJour(jour).map(function (r) {
      return '<div class="elt" data-id="' + esc(r.id) + '"><div class="nom">' + esc(r.nom) + (r.plaisir ? ' 🎉' : '') + '<small>' + fmt(r.n.kcal === null ? null : r.n.kcal * r.q) + ' kcal · ' + fmt(r.n.p === null ? null : r.n.p * r.q, 1) + ' g prot.</small></div><input class="champ" inputmode="decimal" type="text" value="' + String(r.q).replace('.', ',') + '" aria-label="Quantité de ' + esc(r.nom) + '"><span class="discret">' + esc(r.unite) + '</span><button class="btn lien" data-sup aria-label="Retirer ' + esc(r.nom) + '">✕</button></div>';
    }).join('') || '<p class="petit">Rien de noté ce jour-là.</p>';
    $('jHier').hidden = !duJour(App.decale(jour, -1)).length;
  }
  function recents() {
    var vus = {}, r = [];
    App.d.favoris.concat(Object.keys(App.d.repas).sort().reverse().slice(0, 14).reduce(function (a, j) { return a.concat(App.d.repas[j].map(function (x) { return x.ref; })); }, []))
      .forEach(function (ref) { if (ref && !vus[ref] && App.mangeable(ref)) { vus[ref] = 1; r.push(ref); } });
    return r.slice(0, 8);
  }
  function propositions() {
    var q = App.sansAccent($('jCherche').value.trim()), refs;
    if (!q) {
      refs = recents(); if (!refs.length) refs = ['a:avoine', 'a:steak', 'a:fromage-blanc', 'a:patate-douce', 'r:bol-avoine'].filter(App.mangeable);
      $('jPropos').innerHTML = '<div class="chips">' + refs.map(function (ref) { var m = App.mangeable(ref); return '<button class="chip" data-fav="' + esc(ref) + '">' + (App.d.favoris.indexOf(ref) > -1 ? '★ ' : '') + esc(m.emoji + ' ' + m.nom) + '</button>'; }).join('') + '</div>';
      return;
    }
    refs = App.tousAliments().map(function (a) { return ['a:' + a.id, a.nom]; }).concat(App.toutesRecettes().map(function (r) { return ['r:' + r.id, r.nom]; }))
      .filter(function (x) { return App.sansAccent(x[1]).indexOf(q) > -1; }).slice(0, 8);
    $('jPropos').innerHTML = refs.map(function (x) { var m = App.mangeable(x[0]); return '<div class="elt"><button class="nom" data-fav="' + esc(x[0]) + '">' + esc(m.emoji + ' ' + m.nom) + '<small>' + fmt(m.n.kcal * m.portion) + ' kcal pour ' + esc(m.portionNom || fmt(m.portion, 1) + ' ' + m.unite) + (x[0][0] === 'r' ? ' · recette' : '') + '</small></button></div>'; }).join('')
      || '<p class="petit" style="margin-top:8px">Pas trouvé. Tu peux l\'ajouter dans Aliments, « Ma base d\'aliments ».</p>';
  }
  App.choisir = function (ref) {
    var m = App.mangeable(ref); if (!m) return; choisi = m;
    var q = App.num(App.d.quantites[ref]) || m.portion;
    $('jSaisie').innerHTML = '<form class="saisie"><h4>' + esc(m.emoji + ' ' + m.nom) + '</h4><div class="ligne"><label>Quantité (' + esc(App.unite(m.unite, 2)) + ')<input class="champ" id="jQ" type="text" inputmode="decimal" value="' + String(q).replace('.', ',') + '" autocomplete="off"></label><button class="btn" type="button" id="jFav" aria-pressed="false"></button></div>'
      + '<div class="fc-grid"><div><b id="jK"></b><span>kcal</span></div><div><b id="jP"></b><span>prot. g</span></div><div><b id="jG"></b><span>gluc. g</span></div><div><b id="jL"></b><span>lip. g</span></div></div><p class="discret" id="jN"></p>'
      + '<label class="coche"><input type="checkbox" id="jPl"' + (m.plaisir ? ' checked' : '') + '> Compter comme un plaisir (80/20)</label><div class="ligne"><button class="btn" type="button" id="jAnn">Annuler</button><button class="btn plein" style="flex:1" type="submit">Ajouter</button></div></form>';
    var fav = function () { var o = App.d.favoris.indexOf(ref) > -1; $('jFav').textContent = o ? '★ Favori' : '☆ Favori'; $('jFav').setAttribute('aria-pressed', o); };
    var upd = function () {
      var x = App.num($('jQ').value) || 0, v = function (k, d) { return m.n[k] === null ? '?' : fmt(m.n[k] * x, d); };
      $('jK').textContent = v('kcal'); $('jP').textContent = v('p', 1); $('jG').textContent = v('g', 1); $('jL').textContent = v('l', 1);
      $('jN').textContent = [m.prix ? 'Coût ~' + (m.prix * x).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }) : '', m.note || '', m.source ? 'Source : ' + m.source + ' (fiabilité ' + m.fiabilite + ')' : ''].filter(Boolean).map(function (t) { return t.replace(/\.$/, ''); }).join('. ') + '.';
      if ($('jN').textContent === '.') $('jN').textContent = '';
    };
    fav(); upd(); $('jQ').addEventListener('input', upd);
    $('jFav').addEventListener('click', function () { var i = App.d.favoris.indexOf(ref); if (i > -1) App.d.favoris.splice(i, 1); else App.d.favoris.push(ref); fav(); App.sauver(); });
    $('jAnn').addEventListener('click', fermer);
    $('jSaisie').firstChild.addEventListener('submit', function (e) {
      e.preventDefault(); var x = App.num($('jQ').value); if (!x) { App.toast('Entre une quantité'); return; }
      (App.d.repas[jour] = duJour(jour)).push({ id: App.id(), ref: ref, nom: m.nom, q: x, unite: m.unite, n: m.n, plaisir: $('jPl').checked });
      App.d.quantites[ref] = x; $('jCherche').value = ''; fermer(); App.sauver(); App.toast('Ajouté');
    });
    $('jSaisie').scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  function fermer() { choisi = null; $('jSaisie').innerHTML = ''; }

  /* ---- Poids ---- */
  function moyenne(pts, j) { var d = App.decale(j, -6), a = pts.filter(function (p) { return p.j >= d && p.j <= j; }); return a.length ? a.reduce(function (s, p) { return s + p.v; }, 0) / a.length : null; }
  App.moyenne7 = moyenne;
  // Tendance = pente (kg par jour) d'une droite sur les 28 derniers jours. Rien si trop peu de pesées.
  App.tendance = function (pts) {
    if (!pts.length) return null;
    var fin = pts[pts.length - 1].j, a = pts.filter(function (p) { return App.ecart(p.j, fin) <= 28; });
    if (a.length < 4 || App.ecart(a[0].j, fin) < 10) return null;
    var n = a.length, xs = a.map(function (p) { return App.ecart(a[0].j, p.j); }), mx = xs.reduce(function (s, x) { return s + x; }, 0) / n, my = a.reduce(function (s, p) { return s + p.v; }, 0) / n, c = 0, v = 0;
    a.forEach(function (p, i) { c += (xs[i] - mx) * (p.v - my); v += Math.pow(xs[i] - mx, 2); });
    return c / v;
  };
  function poids() {
    var pts = App.poidsTries(), c = App.chiffres(), x = c._, h = '';
    if (!pts.length) { $('pBilan').innerHTML = '<p class="petit" style="margin-top:12px">Note ton premier poids. Le mieux : le matin, à jeun, toujours dans les mêmes conditions.</p>'; return; }
    var der = pts[pts.length - 1], moy = moyenne(pts, der.j);
    h += '<div class="stats-grid" style="margin-top:14px"><div class="stat-item"><div class="stat-value">' + fmt(moy, 1) + '</div><div class="stat-label">Moyenne 7 jours (kg)</div></div><div class="stat-item"><div class="stat-value">' + fmt(der.v, 1) + '</div><div class="stat-label">Dernière pesée, ' + App.lisible(der.j) + '</div></div>';
    if (x.perdu !== null) h += '<div class="stat-item"><div class="stat-value">' + (x.perdu < 0 ? '+' : '-') + c.perdu + '</div><div class="stat-label">kg depuis ' + c.depart + '</div></div>';
    if (x.obj) h += '<div class="stat-item"><div class="stat-value">' + c.reste + '</div><div class="stat-label">kg jusqu\'à ' + c.objectif + (x.pct === null ? '' : ' (' + x.pct + ' % fait)') + '</div></div>';
    h += '</div>';
    if (pts.length > 1) h += '<div class="courbe" id="courbe"></div><div class="cles"><span><i class="pt"></i>Pesée</span><span><i style="border-color:#f5a623"></i>Moyenne sur 7 jours</span>' + (x.obj ? '<span><i style="border-color:#00c896;border-top-style:dashed"></i>Objectif</span>' : '') + '</div>';
    var pente = App.tendance(pts), msg;
    if (x.obj && moy <= x.obj) msg = 'Ta moyenne est à ton objectif. Tu peux passer en maintien.';
    else if (pente === null) msg = "Pour estimer une date d'arrivée, il faut au moins 4 pesées étalées sur 10 jours ou plus.";
    else if (pente > -0.1 / 7) msg = 'Sur 4 semaines, ton poids est stable ou en légère hausse : pas de date à annoncer.';
    else {
      var sem = -pente * 7; msg = 'Tendance sur 4 semaines : environ -' + fmt(sem, 1) + ' kg par semaine.';
      if (x.obj) msg += " À ce rythme, l'objectif serait atteint vers " + App.lisible(App.decale(der.j, Math.round((moy - x.obj) / -pente)), { month: 'long', year: 'numeric' }) + ". C'est une estimation : la perte ralentit souvent vers la fin.";
      if (sem > 0.8) msg += ' C\'est plus rapide que le rythme visé (0,3 à 0,5 kg) : mange un peu plus.';
    }
    h += '<div class="alert alert-green" style="margin-top:12px">' + msg + '</div><p class="discret">Ton poids varie de 1 à 2 kg d\'un jour à l\'autre (eau, sel, repas). Regarde la moyenne, pas la pesée du jour.</p>';
    h += '<details><summary>Toutes mes pesées (' + pts.length + ')</summary>' + pts.slice().reverse().map(function (p) { return '<div class="elt"><div class="nom">' + App.lisible(p.j, { day: 'numeric', month: 'long', year: 'numeric' }) + '</div><b>' + fmt(p.v, 1) + ' kg</b><button class="btn lien" data-poids="' + p.j + '" aria-label="Supprimer la pesée du ' + App.lisible(p.j) + '">✕</button></div>'; }).join('') + '</details>';
    var ouvert = $('pBilan').querySelector('details[open]'); $('pBilan').innerHTML = h; if (ouvert) $('pBilan').querySelector('details').open = true;
    if (pts.length > 1) courbe(pts, x.obj);
  }
  function courbe(tous, obj) {
    var fin = tous[tous.length - 1].j, pts = tous.filter(function (p) { return App.ecart(p.j, fin) <= 90; }); if (pts.length < 2) pts = tous.slice(-2);
    var W = 340, H = 180, g = 30, d = 10, h = 10, b = 22, deb = pts[0].j, dur = App.ecart(deb, fin) || 1;
    var vs = pts.map(function (p) { return p.v; }); if (obj) vs.push(obj);
    var lo = Math.floor(Math.min.apply(0, vs) - 0.5), hi = Math.ceil(Math.max.apply(0, vs) + 0.5), pas = Math.max(1, Math.ceil((hi - lo) / 4));
    var X = function (j) { return g + App.ecart(deb, j) / dur * (W - g - d); }, Y = function (v) { return h + (hi - v) / (hi - lo) * (H - h - b); }, s = '';
    for (var v = lo; v <= hi; v += pas) s += '<line x1="' + g + '" x2="' + (W - d) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#262630"/><text x="' + (g - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    if (obj) s += '<line x1="' + g + '" x2="' + (W - d) + '" y1="' + Y(obj) + '" y2="' + Y(obj) + '" stroke="#00c896" stroke-width="1.5" stroke-dasharray="5 4"/>';
    s += '<text x="' + g + '" y="' + (H - 4) + '">' + App.lisible(deb) + '</text><text x="' + (W - d) + '" y="' + (H - 4) + '" text-anchor="end">' + App.lisible(fin) + '</text>';
    pts.forEach(function (p) { s += '<circle cx="' + X(p.j) + '" cy="' + Y(p.v) + '" r="3" fill="#98958e"/>'; });
    s += '<polyline fill="none" stroke="#f5a623" stroke-width="2" stroke-linejoin="round" points="' + pts.map(function (p) { return X(p.j).toFixed(1) + ',' + Y(moyenne(tous, p.j)).toFixed(1); }).join(' ') + '"/><line id="cur" y1="' + h + '" y2="' + (H - b) + '" stroke="#98958e" visibility="hidden"/>';
    var e = $('courbe'); e.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Courbe de poids, de ' + App.lisible(deb) + ' à ' + App.lisible(fin) + '. Les valeurs sont dans la liste des pesées.">' + s + '</svg><div class="bulle"></div>';
    var bu = e.querySelector('.bulle'), cur = e.querySelector('#cur');
    function montre(ev) {
      var r = e.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, p = pts.reduce(function (a, q) { return Math.abs(X(q.j) - x) < Math.abs(X(a.j) - x) ? q : a; });
      cur.setAttribute('x1', X(p.j)); cur.setAttribute('x2', X(p.j)); cur.setAttribute('visibility', 'visible');
      bu.innerHTML = App.lisible(p.j) + ' : <b>' + fmt(p.v, 1) + ' kg</b><br>moyenne ' + fmt(moyenne(tous, p.j), 1) + ' kg'; bu.style.display = 'block';
      bu.style.left = Math.max(0, Math.min(r.width - bu.offsetWidth, X(p.j) / W * r.width - bu.offsetWidth / 2)) + 'px';
    }
    e.addEventListener('pointermove', montre); e.addEventListener('pointerdown', montre);
    e.addEventListener('pointerleave', function () { bu.style.display = 'none'; cur.setAttribute('visibility', 'hidden'); });
  }

  /* ---- Temps depuis le dernier repas ---- */
  function duree(ms) { var m = Math.max(0, Math.floor(ms / 6e4)); return Math.floor(m / 60) + ' h ' + ('0' + m % 60).slice(-2); }
  function local(iso) { var d = new Date(iso); return App.jour(d) + 'T' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function jeune() {
    var f = App.d.jeune, h = '', H = f.histo.filter(function (x) { return new Date(x.fin) > new Date(x.debut); });
    if (f.debut) {
      var ms = Date.now() - new Date(f.debut);
      h += '<div class="minuteur" id="fTemps">' + duree(ms) + '</div><label>Fin de mon dernier repas<input class="champ" type="datetime-local" id="fDebut" value="' + local(f.debut) + '" max="' + local(new Date()) + '"></label><button class="btn plein large" data-f="manger">🍽️ Je commence à manger</button>';
      if (ms > 864e5) h += '<div class="alert alert-orange" style="margin-top:10px">Plus de 24 h. Bois, et mange si tu te sens faible, étourdi ou si tu as très froid. Pour des jeûnes longs, demande l\'avis de ton médecin.</div>';
    } else {
      if (f.repas) h += '<p class="petit">Repas commencé il y a ' + duree(Date.now() - new Date(f.repas)) + '.</p>';
      h += '<button class="btn plein large" data-f="fini">✅ J\'ai fini de manger</button>';
    }
    if (H.length) {
      var max = H.reduce(function (a, x) { return Math.max(a, new Date(x.fin) - new Date(x.debut)); }, 0), fen = [];
      H.forEach(function (x) { if (x.repas) fen.push(new Date(x.debut) - new Date(x.repas)); });
      h += '<details><summary>Historique (le plus long : ' + duree(max) + ')</summary>' + (fen.length ? '<p class="petit">Durée moyenne de tes repas : ' + duree(fen.reduce(function (a, x) { return a + x; }, 0) / fen.length) + '.</p>' : '') + H.slice(-15).reverse().map(function (x) { return '<div class="elt"><div class="nom">' + App.lisible(App.jour(new Date(x.debut))) + '</div>' + duree(new Date(x.fin) - new Date(x.debut)) + '<button class="btn lien" data-fsup="' + esc(x.debut) + '" aria-label="Supprimer">✕</button></div>'; }).join('') + '</details>';
    }
    h += '<p class="discret" style="margin-top:8px">Un simple repère. Plus long ne veut pas dire mieux, et répartir les mêmes calories sur 2 ou 3 repas marche aussi.</p>';
    $('fBilan').innerHTML = h;
  }

  /* ---- Eau et semaine ---- */
  function eau() {
    var v = App.d.eau[jour] || 0, c = App.cible('eau');
    $('eBilan').innerHTML = '<div class="total"><b>' + fmt(v / 1000, 2) + ' L</b><span>repère : ' + fmt(c / 1000, 1) + ' L<br>' + App.lisible(jour) + '</span></div><div class="bar-track" style="margin:8px 0 12px"><div class="bar-fill" style="width:' + Math.min(100, v / c * 100) + '%;background:#00c896"></div></div><div class="ligne"><button class="btn" data-eau="-250" aria-label="Retirer 250 ml">−</button><button class="btn plein" style="flex:1" data-eau="250">+ 250 ml</button><button class="btn" style="flex:1" data-eau="500">+ 500 ml</button></div>';
  }
  function semaine() {
    var js = [], i; for (i = 6; i >= 0; i--) js.push(App.decale(App.jour(), -i));
    var notes = js.filter(function (j) { return duJour(j).length; }), k = 0, p = 0, ok = 0, pl = 0, inc = false;
    notes.forEach(function (j) { var t = App.somme(duJour(j)); k += t.kcal; p += t.p; if (t.manque.p) inc = true; if (t.p >= App.cible('p') * 0.95) ok++; pl += App.somme(duJour(j).filter(function (r) { return r.plaisir; })).kcal; });
    var pts = App.poidsTries(), a = moyenne(pts, js[6]), b = moyenne(pts, App.decale(js[0], -1)), n = notes.length, h = '';
    var st = function (v, l, x) { return '<div class="stat-item"><div class="stat-value">' + v + '</div><div class="stat-label">' + l + '</div>' + (x ? '<div class="stat-note">' + x + '</div>' : '') + '</div>'; };
    if (n) h += st(fmt(k / n), 'kcal par jour', n + (n > 1 ? ' jours notés' : ' jour noté') + ' sur 7') + st((inc ? '≥ ' : '') + fmt(p / n) + ' g', 'Protéines par jour') + st(ok + ' / ' + n, 'Jours à ta cible de protéines') + st(k ? Math.round(pl / k * 100) + ' %' : '0 %', 'Calories « plaisir »', 'repère : environ 20 %');
    if (a !== null && b !== null) h += st((a > b ? '+' : '') + fmt(a - b, 1) + ' kg', 'Poids moyen, contre les 7 jours d\'avant');
    $('sBilan').innerHTML = h ? '<div class="stats-grid">' + h + '</div>' : '<p class="petit">Note quelques repas et pesées : le bilan apparaîtra ici.</p>';
  }

  function accueil() {
    var vide = !Object.keys(App.d.poids).length && !Object.keys(App.d.repas).length && !App.d.profil.objectif, h = '';
    if (App.blocage) h += '<div class="alert alert-red">' + esc(App.blocage) + '</div>';
    if (vide) h += '<div class="card"><h2 style="font-size:1.05rem;margin-bottom:6px">Bienvenue</h2><p class="petit">Importe ton fichier de profil pour retrouver tes chiffres, ou note simplement ton poids plus bas.</p><button class="btn plein large" data-importer>⬆️ Importer mon profil</button></div>';
    var der = App.d.sauvegarde, prem = App.poidsTries()[0] || null, ref = der ? App.jour(new Date(der)) : Object.keys(App.d.repas).sort()[0] || null;
    if (!vide && ref && App.ecart(ref, App.jour()) >= 30) h += '<div class="card"><p class="petit">' + (der ? 'Ta dernière sauvegarde a plus de 30 jours.' : "Tu n'as pas encore fait de sauvegarde.") + ' Deux secondes et tes données sont à l\'abri.</p><button class="btn plein large" data-exporter>⬇️ Sauvegarder maintenant</button></div>';
    $('accueil').innerHTML = h;
  }
  function tout() { $('jDate').value = jour; $('jSuiv').disabled = jour >= App.jour(); accueil(); bilan(); liste(); propositions(); poids(); jeune(); eau(); semaine(); }

  App.demarrerJournal = function () {
    jour = App.jour(); $('pDate').value = jour; $('pDate').max = jour; $('jDate').max = jour; App.ecoute.push(tout);
    function va(j) { if (/^\d{4}/.test(j)) { jour = j > App.jour() ? App.jour() : j; fermer(); tout(); } }
    $('jPrec').addEventListener('click', function () { va(App.decale(jour, -1)); }); $('jSuiv').addEventListener('click', function () { va(App.decale(jour, 1)); });
    $('jDate').addEventListener('change', function () { va(this.value || App.jour()); });
    $('jCherche').addEventListener('input', propositions);
    $('jPropos').addEventListener('click', function (e) { var b = e.target.closest('[data-fav]'); if (b) App.choisir(b.dataset.fav); });
    $('jListe').addEventListener('click', function (e) { if (!e.target.closest('[data-sup]')) return; var id = e.target.closest('.elt').dataset.id; App.d.repas[jour] = duJour(jour).filter(function (r) { return r.id !== id; }); if (!App.d.repas[jour].length) delete App.d.repas[jour]; App.sauver(); });
    $('jListe').addEventListener('change', function (e) { var id = e.target.closest('.elt').dataset.id, q = App.num(e.target.value); if (q === null) App.toast('Quantité non comprise'); else duJour(jour).find(function (r) { return r.id === id; }).q = q; App.sauver(); });
    $('jHier').addEventListener('click', function () { App.d.repas[jour] = duJour(jour).concat(duJour(App.decale(jour, -1)).map(function (r) { return Object.assign({}, r, { id: App.id() }); })); App.sauver(); App.toast('Veille copiée'); });
    $('pForm').addEventListener('submit', function (e) {
      e.preventDefault(); var v = App.num($('pVal').value), j = $('pDate').value;
      if (!v || v < 30 || v > 300) { App.toast('Entre un poids entre 30 et 300 kg'); return; }
      if (!j || j > App.jour()) { App.toast('Choisis une date passée'); return; }
      App.d.poids[j] = v; $('pVal').value = ''; $('pVal').blur(); App.sauver(); App.toast('Poids noté');
    });
    $('pBilan').addEventListener('click', function (e) { var b = e.target.closest('[data-poids]'); if (b && confirm('Supprimer cette pesée ?')) { delete App.d.poids[b.dataset.poids]; App.sauver(); } });
    $('fBilan').addEventListener('click', function (e) {
      var b = e.target.closest('[data-f]'), s = e.target.closest('[data-fsup]'), f = App.d.jeune, m = new Date().toISOString();
      if (s) f.histo = f.histo.filter(function (x) { return x.debut !== s.dataset.fsup; });
      else if (!b) return;
      else if (b.dataset.f === 'fini') f.debut = m;
      else { f.histo.push({ debut: f.debut, fin: m, repas: f.repas }); f.debut = null; f.repas = m; }
      App.sauver();
    });
    $('fBilan').addEventListener('change', function (e) { if (e.target.id !== 'fDebut' || !e.target.value) return; var d = new Date(e.target.value); if (d > new Date()) App.toast('Cette heure est dans le futur'); else App.d.jeune.debut = d.toISOString(); App.sauver(); });
    $('eBilan').addEventListener('click', function (e) { var b = e.target.closest('[data-eau]'); if (!b) return; App.d.eau[jour] = Math.max(0, (App.d.eau[jour] || 0) + +b.dataset.eau); App.sauver(); });
    $('accueil').addEventListener('click', function (e) { if (e.target.closest('[data-importer]')) $('svFichier').click(); if (e.target.closest('[data-exporter]')) App.telecharger(); });
    setInterval(function () { if ($('fTemps') && App.d.jeune.debut) $('fTemps').textContent = duree(Date.now() - new Date(App.d.jeune.debut)); }, 2e4);
    // L'app reste souvent ouverte en arrière-plan : au retour, on repasse au jour actuel.
    var vu = App.jour();
    document.addEventListener('visibilitychange', function () { if (document.hidden || vu === App.jour()) return; vu = App.jour(); $('jDate').max = $('pDate').max = $('pDate').value = vu; jour = vu; tout(); });
  };
})();
