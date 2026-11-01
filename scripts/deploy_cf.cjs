const { execSync } = require('child_process');

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
process.env.npm_config_strict_ssl = 'false';

console.log('Deploying Frontend to Cloudflare Pages...');
try {
  const out1 = execSync('npx --strict-ssl=false wrangler pages deploy frontend --project-name raybridge-terminal --commit-dirty=true', {
    cwd: 'C:/Users/tyagi/Downloads/raybridge-terminal',
    stdio: 'inherit',
    env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0', npm_config_strict_ssl: 'false', CI: '1' }
  });
  console.log('Pages deploy completed!');
} catch (e) {
  console.error('Error deploying pages:', e.message);
}

console.log('Deploying Backend Worker to Cloudflare...');
try {
  const out2 = execSync('npx --strict-ssl=false wrangler deploy -c backend/wrangler.toml', {
    cwd: 'C:/Users/tyagi/Downloads/raybridge-terminal',
    stdio: 'inherit',
    env: { ...process.env, NODE_TLS_REJECT_UNAUTHORIZED: '0', npm_config_strict_ssl: 'false', CI: '1' }
  });
  console.log('Worker deploy completed!');
} catch (e) {
  console.error('Error deploying worker:', e.message);
}
