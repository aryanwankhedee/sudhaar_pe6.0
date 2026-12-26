// Walks every journey in the built file at desktop and phone size, and saves a screenshot of each step.
// Usage: npm run build && npm run test:ui -- [output folder]     Set CHROME to your Chrome path if it is not found.
import { mkdirSync } from 'node:fs'
import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--no-sandbox', '--allow-file-access-from-files'] })
const out = process.argv[2] ?? 'screenshots'; mkdirSync(out, { recursive: true })
const page = new URL('../dist/index.html', import.meta.url).href
const p = await b.newPage(); const errs = []
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) errs.push('network ' + r.url()) })
const click = async sel => { await p.waitForSelector(sel, { timeout: 4000 }); await p.$eval(sel, e => e.click()); await new Promise(r => setTimeout(r, 120)) }
const text = async t => { const ok = await p.evaluate(t => { const e = [...document.querySelectorAll('main button, footer button')].find(x => x.textContent.includes(t)); e?.click(); return !!e }, t); if (!ok) throw Error('no button ' + t); await new Promise(r => setTimeout(r, 120)) }
const pick = v => p.select('#scenario', v).then(() => new Promise(r => setTimeout(r, 120)))
for (const [w, h, tag] of [[1366, 768, 'd'], [390, 844, 'm']]) {
  await p.setViewport({ width: w, height: h, isMobile: tag === 'm', hasTouch: tag === 'm' })
  await p.goto('about:blank'); await p.goto(page); await p.waitForSelector('.home'); await p.evaluate(() => document.fonts.ready)
  const shot = async (n, full = true) => { const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) errs.push(`${tag} ${n} overflow ${over}`); await p.screenshot({ path: `${out}/${tag}-${n}.jpg`, type: 'jpeg', quality: 70, fullPage: full }) }
  await shot('01home')
  await p.type('#lookup', 'ic-103'); await click('#lookup-go'); await shot('02app'); await click('#understand'); await shot('03unclear'); await text('Ask what to'); await shot('04ask'); await click('#send-question'); await click('#confirm-send'); await shot('05wait'); await click('#demo-reply'); await shot('06reply')
  await text('Open the flagged'); await click('#pick-full'); await click('#same-unclear'); await click('#match-unclear'); await shot('07correct'); await click('#resubmit'); await shot('08receipt')
  await pick('code'); await click('#understand'); await shot('09code'); await pick('clear'); await click('#understand'); await shot('10clear'); await pick('expired'); await click('#understand'); await shot('11expired')
  await pick('seeded'); await click('#understand'); await shot('12seeded', false); await text('This looks wrong'); await shot('13report')
  await p.evaluate(() => { location.hash = 'console' }); await new Promise(r => setTimeout(r, 200)); await shot('14console'); await click('#i-review'); await click('#i-disable'); await click('#i-alert'); await click('#fix-keep'); await click('#i-correct'); await click('#i-retest'); await shot('15retestfail'); await click('#fix-ask'); await click('#i-correct'); await click('#i-retest'); await click('#i-approve'); await shot('16closed'); await click('#i-see'); await shot('17recovered')
  await p.evaluate(() => { location.hash = 'console' }); await new Promise(r => setTimeout(r, 200)); await click('#tab-rules'); await shot('18rules'); await click('#tab-checks'); await shot('19checks'); await click('#tab-tests'); await shot('20tests', false)
  await p.evaluate(() => { location.hash = 'assisted' }); await new Promise(r => setTimeout(r, 200)); await p.evaluate(() => [...document.querySelectorAll('.top .seg button')][1].click()); await shot('22start'); await click('#open-assist'); await shot('23consent'); await click('#consent-yes'); await shot('24read'); await click('#send-question'); await click('#confirm-send'); await click('#to-alert'); await click('#sms-yes'); await shot('25sms'); await click('#clear-session'); await click('#demo-reply-assist'); await shot('26away'); await click('#returns'); await click('#consent-yes'); await shot('27reply')
  await text('शेरा असलेले कागदपत्र'); await shot('28entry'); await click('#entry-ok'); await click('#pick-full'); await click('#same-assist'); await click('#match-assist'); await click('#resubmit'); await shot('29receipt'); await click('#handed'); await click('#clear-session'); await shot('30cleared')
  await p.evaluate(() => { location.hash = 'home' }); await new Promise(r => setTimeout(r, 200)); await shot('31homemr'); await pick('unclear'); await shot('32appmr')
}
console.log(errs.length ? errs : 'no errors, no network requests, no overflow'); await b.close(); process.exit(errs.length ? 1 : 0)
