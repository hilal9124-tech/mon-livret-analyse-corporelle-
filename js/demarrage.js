/* Démarrage de l'app et mises à jour hors connexion. */
'use strict';
(function () {
  function json(n) { return fetch('data/' + n + '.json').then(function (r) { if (!r.ok) throw new Error(n); return r.json(); }); }
  Promise.all([json('aliments'), json('recettes'), json('cibles')]).then(function (r) {
    App.aliments = r[0]; App.recettes = r[1]; App.cibles = r[2].valeurs; App.pourquoi = r[2].pourquoi;
    App.charger();
    App.demarrerLivret(); App.demarrerJournal(); App.demarrerRecettes(); App.demarrerReglages();
    App.ecoute.forEach(function (f) { f(); });
    document.documentElement.dataset.pret = '1';
  }).catch(function (e) {
    console.error(e); document.querySelector('.content').insertAdjacentHTML('afterbegin', '<div class="alert alert-red">L\'app n\'a pas pu démarrer. Vérifie ta connexion, puis recharge la page.</div>');
  });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});

  var version = App.$('rVersion'); version.textContent = 'Version : en ligne seulement pour le moment.';
  if (!('serviceWorker' in navigator)) return;
  var recharge = false, avait = !!navigator.serviceWorker.controller;
  function propose(sw) {
    if (document.querySelector('.maj')) return;
    var b = document.createElement('div'); b.className = 'maj'; b.setAttribute('role', 'status'); b.innerHTML = '<span>Nouvelle version disponible.</span><button class="btn plein">Mettre à jour</button>';
    b.querySelector('button').addEventListener('click', function () { recharge = true; sw.postMessage('installer'); }); document.body.appendChild(b);
  }
  // Une seule version à la fois : quand la nouvelle prend la main, la page se recharge.
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (recharge || avait) location.reload(); avait = true; });
  navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.version) version.textContent = 'Version ' + e.data.version + ', disponible hors connexion.'; });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
    function suit(sw) { if (!sw) return; sw.addEventListener('statechange', function () { if (sw.state === 'installed' && navigator.serviceWorker.controller) propose(sw); }); }
    if (reg.waiting && navigator.serviceWorker.controller) propose(reg.waiting);
    suit(reg.installing); reg.addEventListener('updatefound', function () { suit(reg.installing); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) reg.update().catch(function () {}); });
    App.$('rMaj').addEventListener('click', function () {
      App.toast('Recherche en cours'); reg.update().then(function () { if (!reg.installing && !reg.waiting) App.toast("Tu as déjà la dernière version"); }, function () { App.toast('Pas de connexion : réessaie plus tard'); });
    });
    return navigator.serviceWorker.ready;
  }).then(function (reg) { reg.active.postMessage('version'); }).catch(function (e) { console.warn('Mode hors connexion indisponible', e); });
})();
