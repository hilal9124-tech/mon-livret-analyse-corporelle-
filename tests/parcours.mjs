// Test de bout en bout sur un écran d'iPhone. Données inventées. Lancer : npm test
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, cp, mkdtemp, readdir, writeFile, rm, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', webmanifest: 'application/manifest+json' };
const racine = path.resolve(import.meta.dirname, '..');
const site = await mkdtemp(path.join(tmpdir(), 'livret-'));
for (const f of await readdir(racine)) if (!['node_modules', '.git', 'tests'].includes(f)) await cp(path.join(racine, f), path.join(site, f), { recursive: true });
// Servi dans un sous-dossier, comme GitHub Pages.
const serveur = createServer(async (q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (!p.startsWith('/livret/')) { r.writeHead(404).end(); return; }
  p = p.slice(8) || 'index.html';
  try { const d = await readFile(path.join(site, p)); r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] || 'text/plain' }).end(d); } catch { r.writeHead(404).end(); }
});
await new Promise((ok) => serveur.listen(0, ok));
const url = `http://localhost:${serveur.address().port}/livret/`;
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'fr-FR', acceptDownloads: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const erreurs = [];
page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
page.on('pageerror', (e) => erreurs.push(String(e)));
page.on('dialog', (d) => d.accept());
const pret = () => page.waitForSelector('html[data-pret]');
const captures = process.env.CAPTURES;
const photo = async (n, o = {}) => { if (captures) { await mkdir(captures, { recursive: true }); await page.waitForTimeout(500); await page.screenshot({ path: `${captures}/${n}.png`, ...o }); } };
const texte = (s) => page.locator(s).innerText();
const jour = (n) => page.evaluate((n) => App.decale(App.jour(), n), n);
const etape = async (nom, f) => { await f(); console.log('ok  ' + nom); };

try {
  await page.goto(url); await pret();
  await etape('onglets sans débordement', async () => {
    await photo('0-bienvenue');
    for (const id of ['profil', 'calories', 'aliments', 'macros', 'omad', 'recettes', 'desserts', 'corps', 'regles', '8020', 'reglages', 'journal']) {
      const b = page.locator(`#bnav [data-tab="${id}"]`);
      if (await b.count()) await b.click(); else { await page.click('#bnMore'); await page.click(`.sheet-grid [data-tab="${id}"]`); }
      assert(await page.locator('#tab-' + id).isVisible(), id);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'débordement ' + id);
    }
  });
  await etape('import du profil', async () => {
    const f = path.join(site, 'p.json');
    await writeFile(f, JSON.stringify({ app: 'mon-livret', type: 'profil', donnees: { profil: { nom: 'Test <b>', taille: 180, depart: 100, objectif: 80 }, poids: { [await jour(-21)]: 92, [await jour(-14)]: 91.6, [await jour(-7)]: 91 } } }));
    await page.setInputFiles('#svFichier', f); await page.waitForFunction(() => App.d.profil.depart === 100);
    assert.match(await texte('.header .subtitle'), /Test <b> · 180 cm/);
  });
  await etape('ajouter un poids (virgule)', async () => {
    await page.fill('#pVal', '90,5'); await page.click('#pForm button');
    assert.equal(await page.evaluate(() => App.d.poids[App.jour()]), 90.5);
    assert.match(await texte('#pBilan'), /Tendance sur 4 semaines : environ -0,5 kg par semaine/);
    assert.equal(await page.locator('#courbe circle').count(), 4);
    assert.match(await texte('#pBilan'), /48 % fait/i);
  });
  await etape('ajouter un repas, valeurs exactes', async () => {
    await page.fill('#jCherche', 'oeuf'); await page.click('#jPropos [data-fav="a:oeuf"]');
    await page.fill('#jQ', '100'); await photo('1-saisie'); await page.click('#jSaisie [type=submit]');
    assert.match(await texte('#jBilan'), /155 kcal/);
    await page.fill('#jCherche', 'ferrero'); await page.click('#jPropos [data-fav="a:ferrero"]'); await page.click('#jSaisie [type=submit]');
    assert.match(await texte('#jBilan'), /228 kcal/); assert.match(await texte('#jBilan'), /au moins 13/);
    await page.locator('#jListe input').first().fill('200'); await page.locator('#jListe input').first().blur();
    assert.match(await texte('#jBilan'), /383 kcal/);
    assert.match(await texte('#sBilan'), /19 %/);
  });
  await etape('copier la veille', async () => {
    await page.click('#jPrec'); assert(await page.locator('#jHier').isHidden());
    await page.click('#jSuiv');
    await page.evaluate(() => { App.d.repas[App.decale(App.jour(), -1)] = [{ id: 'v', ref: 'a:riz', nom: 'Riz', q: 100, unite: 'g', n: App.mangeable('a:riz').n }]; App.sauver(); });
    await page.click('#jHier'); assert.match(await texte('#jBilan'), /513 kcal/);
  });
  await etape('jeûne et eau', async () => {
    await page.click('[data-f=fini]'); assert.match(await texte('#fTemps'), /0 h 00/);
    await page.evaluate(() => { App.d.jeune.debut = new Date(Date.now() - 20.5 * 36e5).toISOString(); App.sauver(); });
    assert.match(await texte('#fTemps'), /20 h 30/);
    await page.click('[data-f=manger]'); assert.match(await texte('#fBilan'), /le plus long : 20 h 30/);
    await page.click('[data-eau="500"]'); assert.match(await texte('#eBilan'), /0,5 L/);
  });
  await photo('2-journal', { fullPage: true });
  await etape("parts d'une recette", async () => {
    await page.click('#bnMore'); await page.click('.sheet-grid [data-tab=recettes]');
    const f = page.locator('.fiche[data-id=gateau-chocolat]'); await f.locator('summary').click();
    assert.match(await f.locator('[data-res]').innerText(), /209/);
    await f.locator('[data-parts]').fill('10'); assert.match(await f.locator('[data-res]').innerText(), /168/);
    await f.scrollIntoViewIfNeeded(); await photo('3-recette');
    await f.locator('[data-noter]').click(); assert.equal(await page.inputValue('#jQ'), '0,8'); assert.match(await texte('#jK'), /168/); await page.click('#jAnn');
  });
  await etape('créer une recette', async () => {
    await page.click('#bnMore'); await page.click('.sheet-grid [data-tab=recettes]');
    await page.fill('#cNom', 'Omelette test'); await page.selectOption('#cAli', 'a:oeuf'); await page.fill('#cQ', '150'); await page.click('#cPlus');
    await page.selectOption('#cAli', 'a:lait'); await page.fill('#cQ', '100'); await page.click('#cPlus');
    await page.fill('#cParts', '2'); await page.locator('#cParts').blur(); assert.match(await texte('#cTot'), /~140 kcal/);
    await page.click('#createur [type=submit]'); assert.equal(await page.evaluate(() => App.d.recettes[0].total.kcal), 279.5);
  });
  await etape('ajouter puis modifier un aliment', async () => {
    await page.click('#bnav [data-tab=aliments]'); await page.click('#bNouveau');
    await page.fill('#bForm [name=nom]', 'Yaourt test'); await page.fill('#bForm [name=kcal]', '60,5'); await photo('4-aliment'); await page.click('#bForm [type=submit]');
    assert.equal(await page.evaluate(() => App.d.aliments[0].kcal), 60.5);
    await page.fill('#bCherche', 'riz blanc'); await page.click('[data-edit=riz]'); await page.fill('#bForm [name=portion]', '180'); await page.click('#bForm [type=submit]');
    assert.equal(await page.evaluate(() => App.mangeable('a:riz').portion), 180);
    await page.click('[data-food=poulet]'); assert.match(await texte('#food-poulet'), /46,5/); assert.match(await texte('[data-food=poulet]'), /~248/);
  });
  await etape('exporter, effacer, importer', async () => {
    await page.click('#bnMore'); await page.click('.sheet-grid [data-tab=reglages]');
    const [d] = await Promise.all([page.waitForEvent('download'), page.click('#svExport')]);
    const f = path.join(site, 'sauvegarde.json'); await d.saveAs(f);
    const avant = await page.evaluate(() => JSON.stringify(App.d));
    await page.click('#rEfface'); assert.equal(await page.evaluate(() => Object.keys(App.d.poids).length), 0);
    await writeFile(path.join(site, 'mauvais.json'), '{"a":1}'); await page.setInputFiles('#svFichier', path.join(site, 'mauvais.json')); await page.waitForTimeout(200);
    await page.setInputFiles('#svFichier', f); await page.waitForFunction(() => Object.keys(App.d.poids).length === 4);
    assert.deepEqual(JSON.parse(await page.evaluate(() => JSON.stringify(App.d))), JSON.parse(avant));
    await photo('5-reglages', { fullPage: true });
  });
  await etape('données gardées après rechargement', async () => { await page.reload(); await pret(); assert.equal(await page.evaluate(() => Object.keys(App.d.poids).length), 4); });
  await etape('hors connexion', async () => {
    await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => navigator.serviceWorker.controller);
    await ctx.setOffline(true); serveur.closeAllConnections?.();
    await page.goto(url + '#profil'); await page.reload(); await pret(); assert.match(await texte('#tab-profil'), /48 %|48%/); await photo('6-profil', { fullPage: true });
    await ctx.setOffline(false);
  });
  await etape('mise à jour proposée, données intactes', async () => {
    await writeFile(path.join(site, 'styles.css'), (await readFile(path.join(site, 'styles.css'), 'utf8')) + '\n/* v2 */\n');
    execFileSync('node', [path.join(site, 'outils/version.mjs')]);
    await page.evaluate(async () => { (await navigator.serviceWorker.ready).update(); });
    await page.waitForSelector('.maj'); await photo('7-maj');
    await Promise.all([page.waitForEvent('load'), page.click('.maj button')]); await pret();
    assert.match(await page.evaluate(() => fetch('styles.css').then((r) => r.text())), /v2/);
    assert.equal(await page.evaluate(() => Object.keys(App.d.poids).length), 4);
    assert.equal((await page.evaluate(() => caches.keys())).length, 1);
  });
  await etape("reprise de l'ancien suivi 80/20", async () => {
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('tracker8020', '{"0":"good"}'); }); await page.reload(); await pret();
    assert.equal(await page.evaluate(() => App.d.tracker[0]), 'good');
  });
  await etape('données illisibles : copie gardée, rien écrasé', async () => {
    await page.evaluate(() => localStorage.setItem('livret.donnees', '{cassé')); await page.reload(); await pret();
    await page.click('#bnav [data-tab=journal]'); await page.click('[data-eau="250"]'); assert.equal(await page.evaluate(() => localStorage.getItem('livret.donnees')), '{cassé');
  });
  assert.deepEqual(erreurs, []); console.log('ok  aucune erreur dans la console');
} catch (e) { console.error(e, erreurs); process.exitCode = 1; await photo('echec'); } finally { await nav.close(); serveur.close(); serveur.closeAllConnections(); await rm(site, { recursive: true, force: true }); }
