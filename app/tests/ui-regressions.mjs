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
    /** Loads the example applications if needed and opens one. */
    open: async v => { await h.go('home'); if (await h.has('#load-examples')) await h.id('#load-examples'); await h.id(`[data-case=${v}]`) },
    /** Enters an application of one's own. */
    add: async (ref, remark) => { await h.go('home'); await p.type('#add-ref', ref); await p.type('#add-remark', remark); await h.id('#add-go') },
    kendra: async v => { await h.go('home'); if (await h.has('#load-examples')) await h.id('#load-examples'); await h.go('assisted'); if (await h.has('#next-applicant')) await h.id('#next-applicant'); await h.id(`[data-open=${v}]`); await h.id('#consent-yes') },
    /** The tehsil office sends the reply that is ready in the form, or one picked line. */
    reply: async (v, choice) => { await h.go('office'); await h.id(`[data-queue=${v}]`); if (choice) await h.id('#r-' + choice); await h.id('#send-reply') },
    ask: async () => { await h.id('#send-question'); await h.id('#confirm-send') },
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
  test('Opens with no applications and no sample wording', async h => {
    ok(!(await h.has('#mine')), 'list shown'); const t = await h.p.evaluate(() => document.body.innerText); ok(!/prototype|sample|demo|preview/i.test(t), t.match(/prototype|sample|demo|preview/i)?.[0])
    for (const r of ['help', 'office', 'console', 'assisted', 'application', 'ask', 'correct']) { await h.go(r); ok((await h.text()).length > 40, 'blank ' + r) }
  }),
  test('Send and Keep editing keep the focus on the page', async h => {
    await h.open('unclear'); await h.id('#to-ask'); await h.id('#send-question')
    ok((await h.focus()).cls.includes('confirm'), 'Send: ' + JSON.stringify(await h.focus())); await h.btn('Keep editing'); ok((await h.focus()).tag !== 'BODY', 'Keep editing')
  }),
  test('Edited English survives a language switch and leaving the page', async h => {
    await h.open('unclear'); await h.id('#to-ask'); await h.p.type('.editor textarea', 'MINE '); await h.lang(1); await h.go('application'); await h.go('ask')
    ok((await h.p.$eval('.editor textarea', e => e.value)).includes('MINE'), 'edit not shown'); await h.ask(); ok((await h.text()).includes('MINE'), 'edit not sent')
  }),
  test('Asking again starts clean, twice, and earlier exchanges stay visible', async h => {
    await h.open('seeded'); await h.btn('This looks wrong'); await h.btn('Ask the officer what'); await h.ask(); await h.reply('seeded')
    await h.open('seeded'); await h.btn('This looks wrong'); await h.btn('Ask the officer what'); ok(!(await h.has('.confirm')), 'stale box'); await h.p.type('.editor textarea', 'Second question'); await h.ask()
    const t = await h.text(); ok(t.includes('Second question') && t.includes('Earlier questions'), 'history missing'); await h.reply('seeded', 'full'); await h.open('seeded'); ok((await h.text()).includes('full page of the same document'), 'second reply missing')
  }),
  test('Seva Kendra: the report confirmation is focused and in view', async h => {
    await h.kendra('assistSeeded'); await h.btn('This looks wrong'); const f = await h.focus(); ok(f.cls.includes('report') && f.top < 500, JSON.stringify(f))
  }),
  test('Two reports: focus stays with the lower one', async h => {
    await h.open('seeded'); await h.btn('This looks wrong'); await h.kendra('assistSeeded'); await h.btn('This looks wrong'); await h.go('console')
    await h.p.evaluate(() => { const e = document.querySelectorAll('.incident')[1].querySelector('#i-review'); e.focus(); e.click() }); await wait()
    ok(await h.p.evaluate(() => document.querySelectorAll('.incident')[1].contains(document.activeElement)), JSON.stringify(await h.focus()))
  }),
  test('Seva Kendra: a withheld reply gives its reason and is logged', async h => {
    await h.kendra('assist'); await h.ask(); await h.id('#to-alert'); await h.id('#sms-yes'); await h.id('#clear-session')
    await h.open('clear'); await h.btn('This looks wrong'); await h.go('console'); await h.id('#i-review'); await h.id('#i-disable')
    await h.reply('assist'); await h.kendra('assist'); ok((await h.text()).includes('Staff have switched this instruction off'), 'no reason')
    await h.btn('Contact the reviewing'); await h.p.type('.editor textarea', 'Again'); await h.ask(); ok(await h.has('#to-alert'), 'no way on to the alert')
    await h.go('console'); await h.id('#tab-checks'); ok((await h.text()).includes('IC-206'), 'not logged')
  }),
  test('Seva Kendra never lists earlier applicants, and an unknown number is explained', async h => {
    await h.go('assisted'); await h.id('#kendra-new'); await h.id('#consent-yes'); await h.p.type('#add-ref', 'K-77'); await h.p.type('#add-remark', 'Page is blurred.'); await h.id('#add-go'); await h.id('#quick-exit'); await h.id('#clear-session')
    ok(!(await h.text()).includes('K-77'), 'still on screen'); await h.id('#next-applicant'); ok(!(await h.text()).includes('K-77'), 'listed'); await h.p.type('#kendra-ref', 'K-78'); await h.id('#kendra-find'); ok((await h.text()).includes('No application with this number'), 'no message')
    await h.p.$eval('#kendra-ref', e => e.select()); await h.p.type('#kendra-ref', 'k-77'); await h.id('#kendra-find'); ok((await h.text()).includes('May the operator'), 'permission not asked again')
  }),
  test('Wrong advice: withdrawn, corrected, and the applicant is told', async h => {
    await h.open('seeded'); await h.btn('This looks wrong'); await console_(h, ['#fix-keep', '#i-correct', '#i-retest']); ok(!(await h.has('#i-approve')), 'approval offered after a failed retest')
    for (const x of ['#fix-ask', '#i-correct', '#i-retest', '#i-approve', '#i-see']) await h.id(x); const t = await h.text(); ok(t.includes('withdrawn') && t.includes('finished') && !t.includes('stamp paper'), 'outcome')
  }),
  test('Nothing is resubmitted without the two ticks and the confirm button', async h => {
    await h.open('clear'); await h.id('#to-correct'); await h.id('#pick-full'); ok(await h.p.$eval('#resubmit', e => e.disabled), 'enabled early'); ok(!(await h.text()).includes('RCPT'), 'receipt early')
    await h.id('#same-clear'); ok(await h.p.$eval('#resubmit', e => e.disabled), 'one tick'); await h.id('#match-clear'); await h.id('#resubmit'); ok((await h.text()).includes('RCPT'), 'no receipt')
  }),
  test('An own application has no example pages, and the office sees a vague reply flagged', async h => {
    await h.add('T-9', 'Page is blurred.'); await h.id('#to-correct'); ok(!(await h.has('#pick-full')), 'example page offered'); ok(await h.has('#choose-file'), 'no file button')
    await h.add('T-10', 'Not proper'); await h.id('#to-ask'); await h.ask(); await h.go('office'); await h.id('#r-own'); await h.p.type('#r-words', 'Do the needful'); ok(await h.has('#vague'), 'not flagged')
    await h.p.$eval('#r-words', e => e.select()); await h.p.type('#r-words', 'Page is cut off. Send the full page.'); ok(await h.has('#clear') && !(await h.has('#vague')), 'clear reply flagged')
  }),
  test('Typed text is shown as text, never as markup', async h => {
    await h.add('<img src=x onerror=1>', '<b id="boom">x</b> not clear'); ok(!(await h.has('#boom')) && (await h.text()).includes('<b id="boom">'), 'markup')
  }),
  test('Nothing typed is stored by the browser or survives a reload', async h => {
    await h.add('T-11', 'Not proper'); const kept = await h.p.evaluate(() => { try { return localStorage.length + sessionStorage.length + document.cookie.length } catch { return 0 } }); ok(kept === 0, 'stored')
    await h.p.reload(); await h.p.waitForSelector('main h1'); ok(!(await h.p.evaluate(() => document.body.innerText)).includes('T-11'), 'survived')
  }),
  test('Works inside a sandboxed frame', async h => {
    const frame = await h.p.evaluateHandle(async src => { const f = document.createElement('iframe'); f.sandbox = 'allow-scripts'; f.srcdoc = src; f.width = 1200; f.height = 700; document.body.append(f); await new Promise(r => { f.onload = r }); return f }, (await import('node:fs')).readFileSync(new URL(page), 'utf8'))
    const f = await frame.contentFrame(); await f.waitForSelector('.home'); await f.type('#add-ref', 'F-1'); await f.type('#add-remark', 'Not proper'); await f.$eval('#add-go', e => e.click()); await wait(); ok((await f.$eval('main', e => e.innerText)).includes('Application F-1'), 'own application in frame'); await f.$eval('#load-examples', e => e.click()); await wait(); await f.$eval('[data-case=seeded]', e => e.click()); await wait()
    ok((await f.$eval('main', e => e.innerText)).includes('Did the officer ask for this'), 'frame')
  }),
])
for (const [pass, name] of results) console.log(pass ? 'PASS' : 'FAIL', name)
await b.close(); process.exit(results.every(r => r[0]) ? 0 : 1)
