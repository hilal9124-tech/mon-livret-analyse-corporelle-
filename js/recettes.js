/* Fiches recettes, créateur de recettes, base d'aliments modifiable. */
'use strict';
(function () {
  var $ = App.$, fmt = App.fmt, esc = App.esc, brouillon = { nom: '', parts: 1, lignes: [] }, edite = null;
  var eur = function (x) { return x.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }); };
  var LIB = { p: 'Protéines', g: 'Glucides', l: 'Lipides', f: 'Fibres', s: 'Sucres', sat: 'Saturés' };

  /* ---- Fiches ---- */
  function fiches() {
    var ouvertes = [].map.call(document.querySelectorAll('.fiche[open]'), function (f) { return f.dataset.id; });
    $('fiches').innerHTML = App.toutesRecettes().map(function (r) {
      var perso = App.d.recettes.indexOf(r) > -1;
      return '<details class="fiche" data-id="' + esc(r.id) + '"' + (ouvertes.indexOf(r.id) > -1 ? ' open' : '') + '><summary><span>' + esc((r.emoji || '📒') + ' ' + r.nom) + '</span><small>' + fmt(r.total.kcal / r.parts) + ' kcal' + (r.parts > 1 ? ' / part' : '') + '</small></summary>'
        + '<ul class="petit" style="padding-left:18px">' + r.ingredients.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>'
        + (r.etapes.length ? '<ol class="petit" style="padding-left:18px">' + r.etapes.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ol>' : '')
        + '<div class="fc"><label class="fc-top"><span>Nombre de parts :</span><input data-parts type="text" inputmode="decimal" value="' + r.parts + '"></label><div class="fc-grid" data-res></div><div class="fc-note" data-note></div></div>'
        + (r.note ? '<p class="petit">' + esc(r.note) + '</p>' : '') + '<label>Mes notes (cuisson, variantes)<textarea class="champ" rows="2" data-memo>' + esc(App.d.notes[r.id]) + '</textarea></label>'
        + '<div class="ligne" style="margin:10px 0"><button class="btn plein" style="flex:1" data-noter>Ajouter au journal</button>' + (perso ? '<button class="btn danger" data-supr>Supprimer</button>' : '') + '</div></details>';
    }).join('');
    document.querySelectorAll('.fiche').forEach(calcul);
  }
  function calcul(f) {
    var r = App.toutesRecettes().find(function (x) { return x.id === f.dataset.id; }), n = App.num(f.querySelector('[data-parts]').value) || 1, t = r.total, v = function (k, d) { return t[k] === null ? '?' : fmt(t[k] / n, d); };
    f.querySelector('[data-res]').innerHTML = [['kcal', 'kcal', 0], ['p', 'prot. g', 1], ['g', 'gluc. g', 1], ['l', 'lip. g', 1]].map(function (x) { return '<div><b>' + v(x[0], x[2]) + '</b><span>' + x[1] + '</span></div>'; }).join('');
    f.querySelector('[data-note]').textContent = 'Par part. ' + (t.s === null ? '' : 'Sucres : ' + v('s') + ' g. ') + (t.f === null ? '' : 'Fibres : ' + v('f', 1) + ' g. ') + (r.cout ? 'Coût : ~' + eur(r.cout / n) + '. ' : '') + 'Recette entière : ' + fmt(t.kcal) + ' kcal' + (r.cout ? ', ~' + eur(r.cout) : '') + '.';
  }

  /* ---- Créateur ---- */
  function totaux() {
    var rs = brouillon.lignes.map(function (l) { var m = App.mangeable(l.ref); return { q: l.q, n: m.n, prix: m.prix }; }), t = App.somme(rs), c = 0, tous = rs.length > 0;
    rs.forEach(function (r) { if (r.prix) c += r.prix * r.q; else if (r.n.kcal !== 0) tous = false; }); t.cout = c; t.coutComplet = tous; return t;
  }
  function createur() {
    brouillon.lignes = brouillon.lignes.filter(function (l) { return App.mangeable(l.ref); });
    var t = totaux(), n = App.num(brouillon.parts) || 1;
    $('createur').innerHTML = '<form><div class="grille2"><label class="tout">Nom<input class="champ" id="cNom" value="' + esc(brouillon.nom) + '" autocomplete="off"></label><label>Aliment<select class="champ" id="cAli">' + App.tousAliments().map(function (a) { return '<option value="a:' + esc(a.id) + '">' + esc(a.nom) + '</option>'; }).join('') + '</select></label><label>Quantité<input class="champ" id="cQ" inputmode="decimal" type="text" placeholder="g, ml ou pièces" autocomplete="off"></label><button class="btn tout" type="button" id="cPlus">+ Ajouter cet aliment</button></div>'
      + brouillon.lignes.map(function (l, i) { var m = App.mangeable(l.ref); return '<div class="elt"><div class="nom">' + esc(m.nom) + '<small>' + fmt(m.n.kcal * l.q) + ' kcal</small></div>' + fmt(l.q, 1) + ' ' + esc(App.unite(m.unite, l.q)) + '<button type="button" class="btn lien" data-ligne="' + i + '" aria-label="Retirer">✕</button></div>'; }).join('')
      + (brouillon.lignes.length ? '<label style="margin-top:10px">Nombre de parts<input class="champ" id="cParts" type="text" inputmode="decimal" value="' + esc(brouillon.parts) + '"></label><div class="alert alert-green" style="margin-top:10px" id="cTot">Par part : ~' + fmt(t.kcal / n) + ' kcal, ' + (t.manque.p ? 'au moins ' : '') + fmt(t.p / n, 1) + ' g de protéines, ' + fmt(t.g / n, 1) + ' g de glucides, ' + fmt(t.l / n, 1) + ' g de lipides' + (t.cout ? ', ' + (t.coutComplet ? '~' : 'au moins ') + eur(t.cout / n) : '') + '.</div><button class="btn plein large" type="submit">Enregistrer la recette</button>' : '')
      + '</form><p class="discret" style="margin-top:8px">Si un aliment manque, crée-le d\'abord dans Aliments. Le fromage blanc 0 % remplace le skyr si tu l\'égouttes 30 à 60 min ; il apporte environ 3 g de protéines de moins pour 100 g.</p>';
  }
  function garde() { brouillon.nom = $('cNom').value; if ($('cParts')) brouillon.parts = $('cParts').value; }

  /* ---- Base d'aliments ---- */
  function base() {
    var q = $('bCherche') ? $('bCherche').value : '';
    if (!$('bCherche')) $('base').innerHTML = '<p class="petit">Calories et coût pour ta portion. Touche un aliment pour le modifier.</p><button class="btn plein large" id="bNouveau">+ Nouvel aliment</button><div id="bForm"></div><input class="champ" id="bCherche" type="search" placeholder="Chercher" aria-label="Chercher dans ma base" style="margin-top:10px"><div id="bListe"></div><button class="btn large" id="bRetour" hidden>Remettre les aliments de départ supprimés</button>';
    q = App.sansAccent(q);
    $('bListe').innerHTML = App.tousAliments().filter(function (a) { return App.sansAccent(a.nom).indexOf(q) > -1; }).map(function (a) {
      var ref = 'a:' + a.id, m = App.mangeable(ref), fav = App.d.favoris.indexOf(ref) > -1;
      return '<div class="elt"><button class="nom" data-edit="' + esc(a.id) + '">' + esc(m.emoji + ' ' + a.nom) + '<small>' + fmt(m.n.kcal * m.portion) + ' kcal pour ' + esc(m.portionNom ? m.portionNom + ' (' + fmt(m.portion, 1) + ' ' + m.unite + ')' : fmt(m.portion, 1) + ' ' + m.unite) + (m.prix ? ' · ~' + eur(m.prix * m.portion) : '') + '</small></button><button class="btn lien" data-etoile="' + esc(ref) + '" aria-pressed="' + fav + '" aria-label="Favori">' + (fav ? '★' : '☆') + '</button></div>';
    }).join('') || '<p class="petit">Aucun aliment.</p>';
    $('bRetour').hidden = !App.d.masques.length;
  }
  function formulaire(a) {
    edite = a; var c = a || { ref: '100 g', portion: 100 }, champ = function (n, l, v, t) { return '<label>' + l + '<input class="champ" name="' + n + '" ' + (t || 'type="text" inputmode="decimal"') + ' value="' + esc(typeof v === 'number' ? String(v).replace('.', ',') : v) + '" autocomplete="off"></label>'; };
    $('bForm').innerHTML = '<form class="saisie"><h4>' + (a ? 'Modifier' : 'Nouvel aliment') + '</h4><div class="grille2"><label class="tout">Nom<input class="champ" name="nom" required value="' + esc(c.nom) + '" autocomplete="off"></label><label>Valeurs pour<select class="champ" name="ref">' + ['100 g', '100 ml', 'pièce', 'portion'].map(function (r) { return '<option' + (r === c.ref ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></label>' + champ('portion', 'Ma portion (g, ml, pièces)', c.portion)
      + App.NUTRI.map(function (k) { var x = champ(k, k === 'kcal' ? 'Calories (kcal)' : LIB[k] + ' (g)', c[k]); return k === 'kcal' ? x.replace('<label>', '<label class="tout">') : x; }).join('') + champ('euros', 'Prix (€)', c.prix && c.prix.euros) + champ('quantite', 'pour (g, ml, pièces)', c.prix && c.prix.quantite) + '<label class="tout">Source<input class="champ" name="source" value="' + esc(c.source) + '" placeholder="Étiquette, Yazio..."></label><label class="tout">Fiabilité<select class="champ" name="fiabilite">' + ['bonne', 'moyenne', 'faible'].map(function (f) { return '<option' + (f === c.fiabilite ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></label></div><label class="coche"><input type="checkbox" name="plaisir"' + (c.cat === 'plaisir' ? ' checked' : '') + '> C\'est un plaisir (80/20)</label><p class="discret">Laisse vide ce que tu ne connais pas.' + (c.date ? ' Modifié le ' + App.lisible(c.date) + '.' : '') + '</p><div class="ligne" style="margin-top:8px"><button class="btn" type="button" data-annule>Annuler</button>' + (a ? '<button class="btn danger" type="button" data-supprime>Supprimer</button>' : '') + '<button class="btn plein" style="flex:1" type="submit">Enregistrer</button></div></form>';
    $('bForm').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  App.demarrerRecettes = function () {
    App.ecoute.push(function () { fiches(); if ($('cNom')) garde(); createur(); base(); });
    $('fiches').addEventListener('input', function (e) { var f = e.target.closest('.fiche'); if (e.target.matches('[data-parts]')) calcul(f); });
    $('fiches').addEventListener('change', function (e) { if (e.target.matches('[data-memo]')) { App.d.notes[e.target.closest('.fiche').dataset.id] = e.target.value; App.sauver(); App.toast('Note gardée'); } });
    $('fiches').addEventListener('click', function (e) {
      var f = e.target.closest('.fiche'); if (!f) return; var id = f.dataset.id;
      if (e.target.closest('[data-noter]')) {
        var r = App.toutesRecettes().find(function (x) { return x.id === id; }), n = App.num(f.querySelector('[data-parts]').value) || 1;
        App.onglet('journal'); App.choisir('r:' + id); if (n !== r.parts) { $('jQ').value = String(Math.round(r.parts / n * 100) / 100).replace('.', ','); $('jQ').dispatchEvent(new Event('input')); }
      }
      if (e.target.closest('[data-supr]') && confirm('Supprimer cette recette ? Tes repas déjà notés ne changent pas.')) { App.d.recettes = App.d.recettes.filter(function (x) { return x.id !== id; }); App.sauver(); }
    });
    $('createur').addEventListener('click', function (e) {
      if (e.target.closest('#cPlus')) { var q = App.num($('cQ').value); if (!q) { App.toast('Entre une quantité'); return; } garde(); brouillon.lignes.push({ ref: $('cAli').value, q: q }); createur(); }
      var l = e.target.closest('[data-ligne]'); if (l) { garde(); brouillon.lignes.splice(+l.dataset.ligne, 1); createur(); }
    });
    $('createur').addEventListener('change', function (e) { if (e.target.id === 'cParts') { garde(); createur(); } });
    $('createur').addEventListener('submit', function (e) {
      e.preventDefault(); garde(); if (!brouillon.nom.trim()) { App.toast('Donne un nom à la recette'); return; } if (!brouillon.lignes.length) return;
      var t = totaux(), n = App.nutri(t); App.NUTRI.forEach(function (k) { if (t.manque[k]) n[k] = null; });
      App.d.recettes.push({ id: App.id(), nom: brouillon.nom.trim(), emoji: '📒', parts: App.num(brouillon.parts) || 1, ingredients: brouillon.lignes.map(function (l) { var m = App.mangeable(l.ref); return fmt(l.q, 1) + ' ' + App.unite(m.unite, l.q) + ' · ' + m.nom; }), etapes: [], total: n, cout: t.coutComplet ? t.cout : null, note: null });
      brouillon = { nom: '', parts: 1, lignes: [] }; $('cNom').value = ''; if ($('cParts')) $('cParts').value = '1'; App.sauver(); App.toast('Recette enregistrée');
    });
    $('base').addEventListener('input', function (e) { if (e.target.id === 'bCherche') base(); });
    $('base').addEventListener('click', function (e) {
      var ed = e.target.closest('[data-edit]'), et = e.target.closest('[data-etoile]');
      if (e.target.id === 'bNouveau') formulaire(null);
      if (ed) formulaire(App.tousAliments().find(function (a) { return a.id === ed.dataset.edit; }));
      if (et) { var i = App.d.favoris.indexOf(et.dataset.etoile); if (i > -1) App.d.favoris.splice(i, 1); else App.d.favoris.push(et.dataset.etoile); App.sauver(); }
      if (e.target.closest('[data-annule]')) $('bForm').innerHTML = '';
      if (e.target.id === 'bRetour') { App.d.masques = []; App.sauver(); }
      if (e.target.closest('[data-supprime]') && confirm('Supprimer « ' + edite.nom + ' » ? Tes repas déjà notés ne changent pas.')) {
        App.d.aliments = App.d.aliments.filter(function (a) { return a.id !== edite.id; });
        if (App.aliments.some(function (a) { return a.id === edite.id; })) App.d.masques.push(edite.id);
        $('bForm').innerHTML = ''; App.sauver();
      }
    });
    $('base').addEventListener('submit', function (e) {
      e.preventDefault(); var x = {}; new FormData(e.target).forEach(function (v, k) { x[k] = v; });
      if (App.num(x.kcal) === null) { App.toast('Indique au moins les calories'); return; }
      var a = Object.assign({}, edite || { id: App.id(), emoji: '🍽️' }, { nom: x.nom.trim(), ref: x.ref, portion: App.num(x.portion) || 1, source: x.source.trim() || 'Saisie manuelle', fiabilite: x.fiabilite, cat: x.plaisir ? 'plaisir' : 'base', date: App.jour() });
      App.NUTRI.forEach(function (k) { a[k] = App.num(x[k]); });
      a.prix = App.num(x.euros) && App.num(x.quantite) ? { euros: App.num(x.euros), quantite: App.num(x.quantite) } : null;
      if (edite && (edite.portion !== a.portion || edite.ref !== a.ref)) { a.portionNom = null; delete App.d.quantites['a:' + a.id]; }
      App.d.aliments = App.d.aliments.filter(function (y) { return y.id !== a.id; }).concat(a);
      $('bForm').innerHTML = ''; App.sauver(); App.toast('Aliment enregistré');
    });
  };
})();
