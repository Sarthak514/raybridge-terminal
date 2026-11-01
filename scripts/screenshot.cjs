const { execSync } = require('child_process');
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const targetUrl = 'https://raybridge-terminal.pages.dev';
const outPath = 'C:\\Users\\tyagi\\.gemini\\antigravity\\brain\\0e4adb92-b42d-4d3b-b2b0-90ed374c2b02\\live_terminal_verified.png';

console.log('Capturing live screenshot...');
execSync(`"${chromePath}" --headless --disable-gpu --virtual-time-budget=8000 --window-size=1600,1000 --screenshot="${outPath}" "${targetUrl}"`);
console.log('Done!');
