/* Réglages : profil, cibles, sauvegarde, mise à jour. */
'use strict';
(function () {
  var $ = App.$, esc = App.esc;
  var PROFIL = [['nom', 'Prénom', 1], ['but', 'Mon but, en quelques mots', 1], ['age', 'Âge'], ['taille', 'Taille (cm)'], ['depart', 'Poids de départ (kg)'], ['objectif', 'Poids visé (kg)'], ['mb', 'Métabolisme de base (kcal)']];
  var CIBLES = [['kcal', 'Calories (kcal)'], ['kcalMin', 'Plage : minimum'], ['kcalMax', 'Plage : maximum'], ['p', 'Protéines (g)'], ['g', 'Glucides (g)'], ['l', 'Lipides (g)'], ['f', 'Fibres (g)'], ['s', 'Sucres, plafond (g)'], ['sat', 'Graisses saturées, plafond (g)'], ['eau', 'Eau (ml)']];
  function champ(id, lab, v, texte, aide) { return '<label class="' + (texte || aide ? 'tout' : '') + '">' + lab + '<input class="champ" name="' + id + '" type="text" ' + (texte ? '' : 'inputmode="decimal"') + ' value="' + esc(typeof v === 'number' ? String(v).replace('.', ',') : v) + '" autocomplete="off">' + (aide ? '<span class="discret">' + esc(aide) + '</span>' : '') + '</label>'; }
  function rendre() {
    $('rProfil').innerHTML = '<div class="grille2">' + PROFIL.map(function (c) { return champ(c[0], c[1], App.d.profil[c[0]], c[2]); }).join('') + '</div><button class="btn plein large" type="submit">Enregistrer</button>';
    $('rCibles').innerHTML = '<div class="grille2">' + CIBLES.map(function (c) { return champ(c[0], c[1], App.cible(c[0]), 0, App.pourquoi[c[0]]); }).join('') + '</div><button class="btn plein large" type="submit">Enregistrer</button><button class="btn large" type="button" id="rDefaut">Revenir aux cibles de départ</button>';
    $('svDate').textContent = App.d.sauvegarde ? 'Dernière sauvegarde : ' + App.lisible(App.jour(new Date(App.d.sauvegarde)), { day: 'numeric', month: 'long', year: 'numeric' }) + '.' : 'Aucune sauvegarde pour le moment.';
  }
  App.telecharger = function () {
    var nom = 'mon-livret-' + App.jour() + '.json', avant = App.d.sauvegarde; App.d.sauvegarde = new Date().toISOString();
    var f = new File([App.exporter()], nom, { type: 'application/json' });
    function fait() { App.sauver(); App.toast('Sauvegarde faite'); }
    // Sur iPhone, la feuille de partage permet « Enregistrer dans Fichiers ».
    if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).then(fait, function (e) { App.d.sauvegarde = avant; if (e.name !== 'AbortError') App.toast('Le partage a échoué, réessaie'); }); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); fait();
  };
  App.demarrerReglages = function () {
    App.ecoute.push(rendre);
    $('rProfil').addEventListener('submit', function (e) { e.preventDefault(); PROFIL.forEach(function (c) { var v = e.target.elements[c[0]].value.trim(); App.d.profil[c[0]] = c[2] ? v : App.num(v); }); App.sauver(); App.toast('Profil enregistré'); });
    $('rCibles').addEventListener('submit', function (e) { e.preventDefault(); CIBLES.forEach(function (c) { var v = App.num(e.target.elements[c[0]].value); if (v && v !== App.cibles[c[0]]) App.d.cibles[c[0]] = v; else delete App.d.cibles[c[0]]; }); App.sauver(); App.toast('Cibles enregistrées'); });
    $('rCibles').addEventListener('click', function (e) { if (e.target.id === 'rDefaut') { App.d.cibles = {}; App.sauver(); } });
    $('svExport').addEventListener('click', App.telecharger);
    $('svImport').addEventListener('click', function () { $('svFichier').click(); });
    $('svFichier').addEventListener('change', function () {
      var f = this.files[0], champ = this; if (!f) return;
      f.text().then(function (t) {
        var x = App.lireFichier(t);
        if (x.type !== 'profil' && !confirm("Remplacer tout ce qui est dans l'app par cette sauvegarde ?")) return;
        App.importer(x); App.toast(x.type === 'profil' ? 'Profil importé' : 'Données importées');
      }).catch(function (e) { App.toast(e.message === 'version' ? "Ce fichier vient d'une version plus récente : mets l'app à jour" : "Ce fichier n'est pas une sauvegarde de Mon Livret", 4000); }).then(function () { champ.value = ''; });
    });
    $('rEfface').addEventListener('click', function () { if (confirm('Effacer tout : poids, repas, recettes, profil ? Impossible à annuler sans sauvegarde.')) { App.effacer(); App.toast('Tout est effacé'); } });
  };
})();
