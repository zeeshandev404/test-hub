#!/usr/bin/env node
// Usage: node scripts/check-production.mjs https://api.yourdomain.pk https://yourdomain.pk
const [api, web] = process.argv.slice(2);
if (!api) { console.error('Usage: node scripts/check-production.mjs <api-url> [web-url]'); process.exit(1); }
const check = async (name, url, validate) => {
  try {
    const r = await fetch(url);
    const body = await r.text();
    const ok = r.ok && (!validate || validate(body));
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${r.status}) ${url}`);
    if (!ok) console.log('      ', body.slice(0, 200));
    return ok;
  } catch (e) { console.log(`FAIL  ${name}  ${url} — ${e.message}`); return false; }
};
const results = [];
results.push(await check('API health + MongoDB', `${api.replace(/\/$/, '')}/health`, b => b.includes('"database":"mongodb"')));
results.push(await check('API jobs', `${api.replace(/\/$/, '')}/api/jobs?limit=1`, b => b.includes('"success":true')));
results.push(await check('API docs', `${api.replace(/\/$/, '')}/api/docs`));
if (web) {
  const w = web.replace(/\/$/, '');
  results.push(await check('Web homepage', `${w}/`, b => b.includes('Test Hub')));
  results.push(await check('Guess paper page (Rs. 100)', `${w}/guess-paper-generator`, b => b.includes('100')));
  results.push(await check('Refund policy page', `${w}/refund-policy`, b => b.toLowerCase().includes('refund')));
  results.push(await check('Payments config API', `${api.replace(/\/$/, '')}/api/payments/config`, b => b.includes('"priceRupees":100')));
  results.push(await check('Sitemap', `${w}/sitemap.xml`, b => b.includes('<urlset')));
  results.push(await check('Robots', `${w}/robots.txt`));
  results.push(await check('ads.txt', `${w}/ads.txt`));
  results.push(await check('Job SEO page', `${w}/jobs/nccia-inspector`, b => b.includes('Inspector')));
}
console.log(results.every(Boolean) ? '\nAll checks passed. Production is live.' : '\nSome checks failed — see docs/PRODUCTION-SETUP.md troubleshooting.');
process.exit(results.every(Boolean) ? 0 : 1);
