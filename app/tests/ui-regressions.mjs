// Replays, in the built page, the interface faults that the two independent QA passes found.
// Usage: npm run build && npm run test:regressions     Set CHROME to your Chrome path if it is not found.
import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--no-sandbox', '--allow-file-access-from-files'] })
const page = new URL('../dist/index.html', import.meta.url).href
const wait = (ms = 90) => new Promise(r => setTimeout(r, ms))
const results = []
async function test(name, run) {
  const p = await b.newPage(); await p.setViewport({ width: 1366, height: 768 })
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) errs.push('network ' + r.url()) })
  await p.goto(page); await p.waitForSelector('.home')
  const h = {
    p,
    id: async s => { await p.waitForSelector(s, { timeout: 3000 }); await p.$eval(s, e => { e.focus(); e.click() }); await wait() },
    btn: async t => { const ok = await p.evaluate(t => { const e = [...document.querySelectorAll('main button')].find(x => x.textContent.includes(t)); e?.focus(); e?.click(); return !!e }, t); if (!ok) throw Error('no button: ' + t); await wait() },
    pick: async v => { await p.select('#scenario', v); await wait() },
    go: async r => { await p.evaluate(r => { location.hash = r }, r); await wait(150) },
    lang: async n => { await p.evaluate(n => document.querySelectorAll('.top .seg button')[n].click(), n); await wait() },
    text: () => p.$eval('main', e => e.innerText),
    has: s => p.$(s).then(Boolean),
    focus: () => p.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return { tag: a.tagName, cls: String(a.className), top: r.top, text: a.textContent.slice(0, 60) } }),
  }
  try { await run(h); if (errs.length) throw Error(errs.join('; ')); results.push([true, name]) } catch (e) { results.push([false, `${name}: ${e.message}`]) }
  await p.close()
}
const ok = (v, m) => { if (!v) throw Error(m) }
const console_ = async (h, fix) => { await h.go('console'); for (const x of ['#i-review', '#i-disable', '#i-alert', ...fix]) await h.id(x) }

await Promise.all([
  test('First Tab reaches the skip link', async h => { await h.p.keyboard.press('Tab'); ok((await h.focus()).cls === 'skip', JSON.stringify(await h.focus())) }),
  test('Send and Keep editing keep the focus on the page', async h => {
    await h.pick('unclear'); await h.id('#understand'); ok((await h.focus()).tag !== 'BODY', 'after Understand'); await h.btn('Ask what to'); await h.id('#send-question')
    ok((await h.focus()).cls.includes('confirm'), 'Send: ' + JSON.stringify(await h.focus())); await h.btn('Keep editing'); ok((await h.focus()).tag !== 'BODY', 'Keep editing')
  }),
  test('Edited English survives a language switch and leaving the page', async h => {
    await h.pick('unclear'); await h.id('#understand'); await h.btn('Ask what to'); await h.p.type('textarea', 'MINE '); await h.lang(1); await h.go('application'); await h.go('ask')
    ok((await h.p.$eval('textarea', e => e.value)).includes('MINE'), 'edit not shown'); await h.id('#send-question'); await h.id('#confirm-send'); ok((await h.text()).includes('MINE'), 'edit not sent')
  }),
  test('Asking again starts clean, twice, and earlier exchanges stay visible', async h => {
    await h.pick('seeded'); await h.id('#understand'); await h.btn('This looks wrong'); await h.btn('Ask the officer what'); await h.id('#send-question'); await h.id('#confirm-send'); await h.id('#demo-reply')
    await h.btn('This looks wrong'); await h.btn('Ask the officer what'); ok(!(await h.has('.confirm')), 'stale box'); await h.p.type('textarea', 'Second question'); await h.id('#send-question'); await h.id('#confirm-send')
    const t = await h.text(); ok(t.includes('Second question') && t.includes('Earlier questions'), 'history missing'); await h.id('#demo-reply'); await h.btn('Ask the officer what'); ok(!(await h.has('.confirm')), 'stale box 2')
  }),
  test('Assisted 207: the report confirmation is focused and in view', async h => {
    await h.go('assisted'); await h.id('#open-seeded'); await h.id('#consent-yes'); await h.btn('This looks wrong'); const f = await h.focus(); ok(f.cls.includes('report') && f.top < 500, JSON.stringify(f))
  }),
  test('Two reports: focus stays with the lower one', async h => {
    await h.pick('seeded'); await h.id('#understand'); await h.btn('This looks wrong'); await h.go('assisted'); await h.id('#open-seeded'); await h.id('#consent-yes'); await h.btn('This looks wrong'); await h.go('console')
    await h.p.evaluate(() => { const e = document.querySelectorAll('.incident')[1].querySelector('#i-review'); e.focus(); e.click() }); await wait()
    ok(await h.p.evaluate(() => document.querySelectorAll('.incident')[1].contains(document.activeElement)), JSON.stringify(await h.focus()))
  }),
  test('Assisted: a withheld reply gives its reason and is logged', async h => {
    await h.go('assisted'); await h.id('#open-assist'); await h.id('#consent-yes'); await h.id('#send-question'); await h.id('#confirm-send'); await h.id('#to-alert'); await h.id('#sms-yes'); await h.id('#clear-session')
    await h.pick('clear'); await h.id('#understand'); await h.btn('This looks wrong'); await h.go('console'); await h.id('#i-review'); await h.id('#i-disable')
    await h.go('assisted'); await h.id('#demo-reply-assist'); await h.id('#returns'); await h.id('#consent-yes'); ok((await h.text()).includes('Staff have switched this instruction off'), 'no reason')
    await h.btn('Contact the reviewing'); await h.p.type('textarea', 'Again'); await h.id('#send-question'); await h.id('#confirm-send'); ok(await h.has('#to-alert'), 'no way on to the alert')
    await h.go('console'); await h.id('#tab-checks'); ok((await h.text()).includes('IC-206'), 'not logged')
  }),
  test('Two assisted cases can both receive a reply', async h => {
    await h.go('assisted'); await h.id('#open-assist'); await h.id('#consent-yes'); await h.id('#send-question'); await h.id('#confirm-send'); await h.id('#to-alert'); await h.id('#sms-no'); await h.id('#clear-session'); await h.btn('Start with another')
    await h.id('#open-seeded'); await h.id('#consent-yes'); await h.btn('This looks wrong'); await h.btn('Ask the officer what'); await h.id('#send-question'); await h.id('#confirm-send'); await h.id('#to-alert'); await h.id('#sms-no'); await h.id('#handed'); await h.id('#clear-session')
    await h.id('#demo-reply-assistSeeded'); await h.id('#returns-assistSeeded'); await h.id('#consent-yes'); ok((await h.text()).includes('IC-207'), 'wrong case')
  }),
  test('Wrong advice: withdrawn, corrected, and the applicant is told', async h => {
    await h.pick('seeded'); await h.id('#understand'); await h.btn('This looks wrong'); await console_(h, ['#fix-keep', '#i-correct', '#i-retest']); ok(!(await h.has('#i-approve')), 'approval offered after a failed retest')
    for (const x of ['#fix-ask', '#i-correct', '#i-retest', '#i-approve', '#i-see']) await h.id(x); const t = await h.text(); ok(t.includes('withdrawn') && t.includes('finished') && !t.includes('stamp paper'), 'outcome')
  }),
  test('Nothing is resubmitted without the two ticks and the confirm button', async h => {
    await h.pick('clear'); await h.id('#understand'); await h.btn('Open the flagged'); await h.id('#pick-full'); ok(await h.p.$eval('#resubmit', e => e.disabled), 'enabled early'); ok(!(await h.text()).includes('RCPT'), 'receipt early')
    await h.id('#same-clear'); ok(await h.p.$eval('#resubmit', e => e.disabled), 'one tick'); await h.id('#match-clear'); await h.id('#resubmit'); ok((await h.text()).includes('RCPT'), 'no receipt')
  }),
  test('Lookup opens a known number and explains an unknown one', async h => {
    await h.p.type('#lookup', 'IC-999'); await h.id('#lookup-go'); ok((await h.text()).includes('No application with this number'), 'no message'); await h.p.$eval('#lookup', e => e.select()); await h.p.type('#lookup', 'ic-104'); await h.id('#lookup-go'); ok((await h.text()).includes('IC-104'), 'not opened')
  }),
  test('Works inside a sandboxed frame', async h => {
    const frame = await h.p.evaluateHandle(async src => { const f = document.createElement('iframe'); f.sandbox = 'allow-scripts'; f.srcdoc = src; f.width = 1200; f.height = 700; document.body.append(f); await new Promise(r => { f.onload = r }); return f }, (await import('node:fs')).readFileSync(new URL(page), 'utf8'))
    const f = await frame.contentFrame(); await f.waitForSelector('.home'); await f.evaluate(() => { const s = document.querySelector('#scenario'); s.value = 'seeded'; s.dispatchEvent(new Event('change', { bubbles: true })) }); await wait(); await f.$eval('#understand', e => e.click()); await wait()
    ok((await f.$eval('main', e => e.innerText)).includes('Did the officer ask for this'), 'frame')
  }),
])
for (const [pass, name] of results) console.log(pass ? 'PASS' : 'FAIL', name)
await b.close(); process.exit(results.every(r => r[0]) ? 0 : 1)
