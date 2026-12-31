// À lancer après chaque modification, avant de publier : node outils/version.mjs
// Met à jour la liste des fichiers hors connexion et le numéro de version dans sw.js.
// Avec --verifie : signale seulement si c'est à refaire.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const racine = new URL('../', import.meta.url);
const lire = (f) => readFileSync(new URL(f, racine));
const liste = (d) => readdirSync(new URL(d, racine)).sort().map((f) => d + f);
const fichiers = ['index.html', 'styles.css', 'manifest.webmanifest', ...liste('js/'), ...liste('data/'), ...liste('icones/').filter((f) => !f.includes('demarrage'))];
const avant = lire('sw.js').toString();
const logique = avant.replace(/^const VERSION.*$/m, '').replace(/^const FICHIERS.*$/m, '');
const h = createHash('sha256').update(logique);
for (const f of fichiers) h.update(f).update(lire(f));
const version = h.digest('hex').slice(0, 8);
const apres = avant.replace(/^const VERSION.*$/m, `const VERSION = '${version}';`)
  .replace(/^const FICHIERS.*$/m, `const FICHIERS = ${JSON.stringify(['./', ...fichiers.slice(1)])};`);
if (process.argv.includes('--verifie')) {
  if (apres !== avant) { console.error('sw.js pas à jour : lance « node outils/version.mjs »'); process.exit(1); }
  console.log('Version à jour :', version);
} else { writeFileSync(new URL('sw.js', racine), apres); console.log('Version', version); }
