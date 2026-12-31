/* Données : tout ce que tu saisis est gardé ici, dans le téléphone (localStorage). */
'use strict';
var App = { aliments: [], recettes: [], cibles: {}, pourquoi: {}, ecoute: [] };

(function () {
  var CLE = 'livret.donnees', SCHEMA = 1;
  var NUTRI = ['kcal', 'p', 'g', 'l', 'f', 's', 'sat'];
  App.NUTRI = NUTRI;
  App.SCHEMA = SCHEMA;

  function vide() {
    return { schema: SCHEMA, profil: {}, cibles: {}, poids: {}, repas: {}, favoris: [], quantites: {}, aliments: [], masques: [],
      recettes: [], notes: {}, jeune: { debut: null, repas: null, histo: [] }, eau: {}, tracker: {}, sauvegarde: null };
  }

  /* MIGRATIONS[n] fait passer les données du schéma n au schéma n+1.
     Pour changer la forme des données : ajoute une étape ici et augmente SCHEMA. Ne modifie jamais une étape publiée. */
  var MIGRATIONS = {
    0: function (d) { // ancien livret (une seule page) : seul le suivi 80/20 était enregistré
      try { d.tracker = JSON.parse(localStorage.getItem('tracker8020') || '{}') || {}; } catch (e) { d.tracker = {}; }
      return d;
    }
  };
  function objet(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function migrer(d) {
    var n = d.schema || 0;
    if (n > SCHEMA) throw new Error('version');
    while (n < SCHEMA) { d = MIGRATIONS[n](d); n++; d.schema = n; }
    return completer(d);
  }
  // Garantit la forme attendue, et des nombres là où il faut des nombres.
  function completer(d) {
    var base = vide();
    Object.keys(base).forEach(function (k) {
      var ok = Array.isArray(base[k]) ? Array.isArray(d[k]) : objet(base[k]) ? objet(d[k]) : d[k] !== undefined;
      if (!ok) d[k] = base[k];
    });
    if (!Array.isArray(d.jeune.histo)) d.jeune.histo = [];
    Object.keys(d.poids).forEach(function (j) { var v = App.num(d.poids[j]); if (estJour(j) && v > 0) d.poids[j] = v; else delete d.poids[j]; });
    Object.keys(d.eau).forEach(function (j) { d.eau[j] = App.num(d.eau[j]) || 0; });
    Object.keys(d.repas).forEach(function (j) {
      if (!estJour(j) || !Array.isArray(d.repas[j])) { delete d.repas[j]; return; }
      d.repas[j] = d.repas[j].filter(objet).map(function (r) { r.q = App.num(r.q) || 0; r.n = nutri(r.n); return r; });
    });
    d.aliments = d.aliments.filter(function (a) { return objet(a) && a.id && a.nom; }).map(function (a) {
      var n = nutri(a); NUTRI.forEach(function (k) { a[k] = n[k]; }); a.portion = App.num(a.portion) || 1; return a; });
    d.recettes = d.recettes.filter(function (r) { return objet(r) && r.id && r.nom; }).map(function (r) {
      r.total = nutri(r.total); r.parts = App.num(r.parts) || 1; r.ingredients = Array.isArray(r.ingredients) ? r.ingredients : [];
      r.etapes = Array.isArray(r.etapes) ? r.etapes : []; return r; });
    return d;
  }
  function estJour(j) { return /^\d{4}-\d\d-\d\d$/.test(j); }
  function nutri(o) { var r = {}; o = objet(o) ? o : {}; NUTRI.forEach(function (k) { r[k] = App.num(o[k]); }); return r; }
  App.nutri = nutri;

  App.charger = function () {
    var brut = null;
    try { brut = localStorage.getItem(CLE); } catch (e) { App.blocage = 'Le stockage est désactivé : rien ne sera gardé.'; }
    if (!brut) { App.d = migrer({ schema: 0 }); return; }
    try { App.d = migrer(JSON.parse(brut)); }
    catch (e) {
      // Jamais d'écrasement silencieux : on garde une copie de ce qui n'a pas pu être lu.
      try { localStorage.setItem(CLE + '.copie', brut); } catch (e2) {}
      App.d = vide();
      App.blocage = e.message === 'version' ? "Tes données viennent d'une version plus récente. Mets l'app à jour avant de saisir quoi que ce soit."
        : "Tes données n'ont pas pu être lues. Une copie est gardée. Importe ta dernière sauvegarde.";
      App.lectureSeule = true;
    }
  };
  App.sauver = function () {
    if (App.lectureSeule) { App.toast('Non enregistré : ' + App.blocage, 5000); }
    else {
      try { localStorage.setItem(CLE, JSON.stringify(App.d)); }
      catch (e) { App.toast("Non enregistré : la mémoire du téléphone est pleine ou bloquée.", 5000); }
    }
    App.ecoute.forEach(function (f) { f(); });
  };

  /* ---- Sauvegarde dans un fichier ---- */
  App.exporter = function () { return JSON.stringify({ app: 'mon-livret', type: 'sauvegarde', date: new Date().toISOString(), donnees: App.d }, null, 1); };
  App.lireFichier = function (texte) {
    var f = JSON.parse(texte);
    if (!objet(f) || f.app !== 'mon-livret' || !objet(f.donnees)) throw new Error('format');
    if (f.type !== 'profil' && !f.donnees.schema) throw new Error('format');
    return f;
  };
  App.importer = function (f) {
    if (f.type === 'profil') { // profil de départ : complète, sans toucher à tes saisies
      App.d.profil = Object.assign({}, App.d.profil, objet(f.donnees.profil) ? f.donnees.profil : {});
      App.d.poids = Object.assign({}, objet(f.donnees.poids) ? f.donnees.poids : {}, App.d.poids);
      App.d = completer(App.d);
    } else { App.d = migrer(f.donnees); }
    App.lectureSeule = false; App.blocage = null;
    App.sauver();
  };
  App.effacer = function () { App.d = vide(); App.lectureSeule = false; App.blocage = null; App.sauver(); };

  /* ---- Outils ---- */
  App.num = function (v) {
    if (v === null || v === undefined || v === '') return null;
    var n = typeof v === 'number' ? v : parseFloat(String(v).replace(/\s/g, '').replace(',', '.'));
    return isFinite(n) && n >= 0 ? n : null;
  };
  App.fmt = function (n, dec) { return n === null || n === undefined || !isFinite(n) ? '?' : n.toLocaleString('fr-FR', { maximumFractionDigits: dec === undefined ? 0 : dec }); };
  App.esc = function (t) { return String(t === null || t === undefined ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  App.sansAccent = function (t) { return String(t).toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  App.jour = function (d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  App.date = function (j) { var p = j.split('-'); return new Date(+p[0], p[1] - 1, +p[2], 12); };
  App.decale = function (j, n) { var d = App.date(j); d.setDate(d.getDate() + n); return App.jour(d); };
  App.ecart = function (a, b) { return Math.round((App.date(b) - App.date(a)) / 864e5); };
  App.lisible = function (j, o) { return App.date(j).toLocaleDateString('fr-FR', o || { day: 'numeric', month: 'short' }); };
  App.id = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  App.$ = function (id) { return document.getElementById(id); };
  App.toast = function (t, ms) { var e = App.$('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(App.toast.t); App.toast.t = setTimeout(function () { e.classList.remove('show'); }, ms || 1600); };

  /* ---- Lecture combinée : base de départ + ce que tu as ajouté ou modifié ---- */
  App.tousAliments = function () {
    var perso = {}; App.d.aliments.forEach(function (a) { perso[a.id] = a; });
    var base = App.aliments.filter(function (a) { return App.d.masques.indexOf(a.id) < 0; }).map(function (a) { var x = perso[a.id]; delete perso[a.id]; return x || a; });
    return base.concat(App.d.aliments.filter(function (a) { return perso[a.id]; }));
  };
  App.toutesRecettes = function () { return App.recettes.concat(App.d.recettes); };
  App.cible = function (k) { var v = App.num(App.d.cibles[k]); return v || App.cibles[k]; };
  // Un aliment ou une recette vu comme « quelque chose qu'on mange » : valeurs pour 1 g, 1 ml, 1 pièce ou 1 part.
  App.mangeable = function (ref) {
    var t = ref.split(':'), id = t.slice(1).join(':'), o, n = {};
    if (t[0] === 'r') {
      o = App.toutesRecettes().find(function (r) { return r.id === id; }); if (!o) return null;
      NUTRI.forEach(function (k) { n[k] = o.total[k] === null ? null : o.total[k] / o.parts; });
      return { ref: ref, nom: o.nom, emoji: o.emoji || '📒', unite: 'part', n: n, portion: 1, plaisir: !!o.plaisir, prix: o.cout ? o.cout / o.parts : null, note: o.note };
    }
    o = App.tousAliments().find(function (a) { return a.id === id; }); if (!o) return null;
    var cent = /^100/.test(o.ref), unite = o.ref === '100 ml' ? 'ml' : cent ? 'g' : o.ref;
    NUTRI.forEach(function (k) { n[k] = o[k] === null || o[k] === undefined ? null : o[k] / (cent ? 100 : 1); });
    return { ref: ref, nom: o.nom, emoji: o.emoji || '🍽️', unite: unite, n: n, portion: o.portion, portionNom: o.portionNom, plaisir: o.cat === 'plaisir',
      prix: o.prix && o.prix.quantite ? o.prix.euros / o.prix.quantite : null, note: o.note, source: o.source, fiabilite: o.fiabilite };
  };
  // Somme honnête : une valeur inconnue ne compte pas pour zéro en silence, elle est signalée.
  App.somme = function (repas) {
    var t = { manque: {} };
    NUTRI.forEach(function (k) { t[k] = 0; repas.forEach(function (r) { if (r.n[k] === null) { if (r.q > 0) t.manque[k] = true; } else t[k] += r.n[k] * r.q; }); });
    return t;
  };
  App.poidsTries = function () { return Object.keys(App.d.poids).sort().map(function (j) { return { j: j, v: App.d.poids[j] }; }); };
  App.unite = function (u, q) { return q > 1 && (u === 'part' || u === 'pièce' || u === 'portion') ? u + 's' : u; };
})();
