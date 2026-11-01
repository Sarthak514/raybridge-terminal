const fs = require('fs');
const path = require('path');

const ROOT = 'C:/Users/tyagi/Downloads/raybridge-terminal';

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      if (!file.includes('node_modules') && !file.includes('.git') && !file.includes('.wrangler') && !file.includes('dist')) {
        results = results.concat(walk(fullPath));
      }
    } else {
      if (file.endsWith('.js') || file.endsWith('.html') || file.endsWith('.cjs') || file.endsWith('.mjs')) {
        results.push(fullPath);
      }
    }
  });
  return results;
}

const files = walk(ROOT);
console.log(`Auditing ${files.length} code files...`);

const patterns = [
  { name: 'MOCK/DUMMY/FAKE/SYNTHETIC', regex: /\b(mock|dummy|fake|synthetic|simulate|placeholder)\b/gi },
  { name: 'HARDCODED_ARRAYS_OR_OBJECTS', regex: /(const|let|var)\s+([A-Z0-9_]+_OVERRIDES|[A-Z0-9_]+_MOCK|[A-Z0-9_]+_STATIC|[A-Z0-9_]+_SAMPLE|[A-Z0-9_]+_DATA|[A-Z0-9_]+_DB)\s*=\s*\{/g },
  { name: 'RANDOM_GENERATORS', regex: /Math\.random\(\)|hashtext/gi },
];

const findings = {};

files.forEach(file => {
  const rel = path.relative(ROOT, file);
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n');

  patterns.forEach(pat => {
    let match;
    const re = new RegExp(pat.regex);
    let count = 0;
    const matchedLines = [];
    lines.forEach((line, idx) => {
      if (re.test(line)) {
        count++;
        if (matchedLines.length < 5) {
          matchedLines.push({ lineNum: idx + 1, text: line.trim() });
        }
      }
    });
    if (count > 0) {
      if (!findings[rel]) findings[rel] = [];
      findings[rel].push({ pattern: pat.name, count, samples: matchedLines });
    }
  });
});

console.log(JSON.stringify(findings, null, 2));
