const { chromium } = await import(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 390, height: 900 } });
await p.goto(process.env.FONTSIZE_URL || 'http://127.0.0.1:8799/'); await p.waitForTimeout(1200);
await p.click('[data-mode="check"]'); await p.waitForTimeout(500);
// Standard UI font proportions (Segoe UI: x=0.5, H=0.7)
await p.evaluate(() => { for (const [id,v] of [['input-x-ratio','0.5'],['input-cap-ratio','0.7']]) { const e=document.getElementById(id); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); } });
const rank = { 'zu klein': 0, 'Minimum ✓': 1, 'Komfort ✓': 2, 'erfüllt ✓': 2 };
const tierRank = (op, fill) => fill.includes('fail') ? 0 : fill.includes('warn') ? 1 : op < 0.3 ? 2 : op < 0.6 ? 3 : 4;
let prev = null, viol = [], n = 0;
for (let v = 10.0; v <= 30.0001; v += 0.1) {
  const val = v.toFixed(1);
  await p.fill('#input-check-value', val); await p.dispatchEvent('#input-check-value', 'input');
  await p.waitForTimeout(120);
  const st = await p.evaluate(() => {
    const svg = document.getElementById('svg-spectrum');
    const texts = [...svg.querySelectorAll('text')].map(t => t.textContent.trim());
    const rows = texts.filter(t => /^(zu klein|Minimum ✓|Komfort ✓|erfüllt ✓)$/.test(t));
    const line = [...svg.querySelectorAll('line')].find(l => l.getAttribute('stroke') === 'var(--signal)');
    const xc = +line.getAttribute('x1');
    const strip = [...svg.querySelectorAll('rect')].filter(r => r.getAttribute('y') === '30');
    const z = strip.find(r => +r.getAttribute('x') <= xc + 0.01 && xc < +r.getAttribute('x') + +r.getAttribute('width') + 0.01) || strip[strip.length-1];
    const cards = Object.fromEntries([...document.querySelectorAll('#audit-grid .audit-item')].map(c => [c.querySelector('.audit-name').textContent.trim(), c.querySelector('.badge').className]));
    return { rows, zfill: z.getAttribute('fill'), zop: +z.getAttribute('opacity'), cards };
  });
  n++;
  const R = st.rows.map(t => rank[t]);
  const T = tierRank(st.zop, st.zfill);
  const pass = (k) => (Object.entries(st.cards).find(([name]) => name.startsWith(k)) || [,''])[1].includes('pass');
  // I1 chart rows vs cards
  const want = [pass('DIN 1450 · Lese') ? 2 : 0,
    pass('ISO 9241-303 · Empf') ? 2 : pass('ISO 9241-303 · Min') ? 1 : 0,
    pass('ANSI/HFES 100 · Komf') ? 2 : pass('ANSI/HFES 100 · Min') ? 1 : 0,
    pass('Legge & Bigelow · Komf') ? 2 : pass('Legge & Bigelow · Krit') ? 1 : 0];
  if (R.join() !== want.join()) viol.push(`I1 ${val}pt chart=${R} cards=${want}`);
  // I3 strip red <=> all rows red
  if ((T === 0) !== R.every(r => r === 0)) viol.push(`I3 ${val}pt tier=${T} rows=${R}`);
  // I2 tier>=recommended => ISO & HFES comfort
  // I6 strip >= legible <=> every row meets its minimum
  if ((T >= 2) !== R.every(r => r >= 1)) viol.push(`I6 ${val}pt tier=${T} rows=${R}`);
  if (T >= 3 && !(R[1] === 2 && R[2] === 2)) viol.push(`I2 ${val}pt tier=${T} rows=${R}`);
  if (prev) {
    R.forEach((r, i) => { if (r < prev.R[i]) viol.push(`I4 ${prev.val}->${val}pt row${i} ${prev.R[i]}->${r}`); });
    if (T < prev.T) viol.push(`I5 ${prev.val}->${val}pt tier ${prev.T}->${T}`);
  }
  prev = { R, T, val };
}
console.log(JSON.stringify({ checked: n, violations: viol.length, first: viol.slice(0, 12) }));
await b.close();
