import fs from 'fs';
import path from 'path';

const searchDirs = [
  'C:/Users/tyagi/Downloads/raybridge-terminal/frontend/js',
  'C:/Users/tyagi/Downloads/raybridge-terminal/backend/src'
];

const forbiddenPatterns = [
  { name: 'Math.sin (fake wave curves)', regex: /Math\.sin\s*\(/g },
  { name: 'Math.random (fake data generation)', regex: /Math\.random\s*\(/g, allow: ['market-pulse-search.js'] }, // allow user menu "pick random stock"
  { name: 'Fake quote generator', regex: /generateFakeQuote|generateSyntheticPrice/g },
  { name: 'Yahoo Finance import/require', regex: /yahoo-finance2/g }
];

function scanDir(dir) {
  const files = fs.readdirSync(dir);
  for (const f of files) {
    const full = path.join(dir, f);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      scanDir(full);
    } else if (f.endsWith('.js') || f.endsWith('.mjs')) {
      const content = fs.readFileSync(full, 'utf8');
      forbiddenPatterns.forEach(p => {
        if (p.allow && p.allow.some(a => full.includes(a))) return;
        const matches = content.match(p.regex);
        if (matches) {
          console.warn(`[AUDIT WARNING] Found ${matches.length} occurrences of ${p.name} in ${full}`);
        }
      });
    }
  }
}

console.log('Auditing codebase for mock/fake patterns...');
searchDirs.forEach(scanDir);
console.log('Audit complete.');
