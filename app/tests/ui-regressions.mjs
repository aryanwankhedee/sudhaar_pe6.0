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
    /** Opens one of the three examples, or an application entered before. */
    open: async v => { await h.go('home'); await h.id(`[data-case=${v}]`) },
    /** Enters an application of one's own. */
    add: async (ref, remark, field = 'income_proof') => { await h.go('add'); await p.type('#add-remark', remark); await p.select('#add-field', field); await p.type('#add-ref', ref); await h.id('#add-go') },
    kendra: async v => { await h.go('home'); await h.go('assisted'); if (await h.has('#next-applicant')) await h.id('#next-applicant'); await h.id(`[data-open=${v}]`); await h.id('#consent-yes') },
    /** The tehsil office writes a clear reply, or sends one picked line. */
    reply: async (v, choice) => { await h.go('office'); await h.id(`[data-queue=${v}]`); await h.id('#r-' + (choice ?? 'own')); if (!choice) await p.type('#r-words', 'The bottom of the page is cut off. Upload a full copy of the same page.'); if (choice !== 'own') await h.id('#send-reply') },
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
const console_ = async (h, fix) => { await h.go('console'); await h.id('#tab-incidents'); for (const x of ['#i-review', '#i-disable', '#i-alert', ...fix]) await h.id(x) }

await Promise.all([
  test('First Tab reaches the skip link', async h => { await h.p.keyboard.press('Tab'); ok((await h.focus()).cls === 'skip', JSON.stringify(await h.focus())) }),
  test('Opens with three examples and no sample wording', async h => {
    ok((await h.p.$$('[data-case]')).length === 3, 'not three'); const t = await h.p.evaluate(() => document.body.innerText); ok(!/prototype|sample|demo|preview/i.test(t), t.match(/prototype|sample|demo|preview/i)?.[0])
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
    await h.kendra('seeded'); await h.btn('This looks wrong'); const f = await h.focus(); ok(f.cls.includes('report') && f.top < 500, JSON.stringify(f))
  }),
  test('Two reports: focus stays with the lower one', async h => {
    await h.open('seeded'); await h.btn('This looks wrong'); await h.add('T-30', 'Bottom edge cut off. Send the full page.'); await h.btn('This looks wrong'); await h.go('console'); await h.id('#tab-incidents')
    await h.p.evaluate(() => { const e = document.querySelectorAll('.incident')[1].querySelector('#i-review'); e.focus(); e.click() }); await wait()
    ok(await h.p.evaluate(() => document.querySelectorAll('.incident')[1].contains(document.activeElement)), JSON.stringify(await h.focus()))
  }),
  test('Seva Kendra: a withheld reply gives its reason and is logged', async h => {
    await h.kendra('unclear'); await h.ask(); await h.id('#to-alert'); await h.id('#sms-yes'); await h.id('#clear-session')
    await h.add('T-31', 'Bottom edge cut off. Send the full page.'); await h.btn('This looks wrong'); await h.go('console'); await h.id('#tab-incidents'); await h.id('#i-review'); await h.id('#i-disable')
    await h.go('office'); await h.id('[data-queue=unclear]'); await h.id('#r-own'); await h.p.type('#r-words', 'The bottom of the page is cut off. Upload a full copy of the same page.'); ok((await h.text()).includes('This instruction is on hold'), 'office not told')
    await h.id('#r-visit'); await h.reply('unclear'); await h.kendra('unclear'); ok((await h.text()).includes('Staff have switched this instruction off'), 'no reason')
    await h.btn('Contact the reviewing'); await h.p.type('.editor textarea', 'Again'); await h.ask(); ok(await h.has('#to-alert'), 'no way on to the alert')
    await h.go('console'); await h.id('#tab-checks'); ok((await h.text()).includes('IC-103'), 'not logged')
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
    await h.open('unclear'); await h.id('#to-ask'); await h.ask(); await h.reply('unclear', 'full'); await h.open('unclear'); await h.id('#to-correct'); await h.id('#pick-full'); await h.id('#resubmit'); ok((await h.text()).includes('Tick each marked box'), 'silent when a box is open'); ok(!(await h.text()).includes('RCPT'), 'receipt early')
    await h.id('[id^=same-]'); await h.id('#resubmit'); ok(!(await h.text()).includes('RCPT'), 'receipt after one tick'); await h.id('[id^=match-]'); await h.id('#resubmit'); ok((await h.text()).includes('RCPT'), 'no receipt')
  }),
  test('An own application has no example pages, and the office sees a vague reply flagged', async h => {
    await h.add('T-9', 'Page is blurred.'); await h.id('#to-correct'); ok(!(await h.has('#pick-full')), 'example page offered'); ok(await h.has('#choose-file'), 'no file button')
    await h.add('T-10', 'Not proper'); await h.id('#to-ask'); await h.ask(); await h.go('office'); await h.id('[data-queue=own-2]'); await h.id('#r-own'); await h.p.type('#r-words', 'Do the needful'); ok(await h.has('#vague'), 'not flagged')
    await h.p.$eval('#r-words', e => e.select()); await h.p.type('#r-words', 'Page is cut off. Send the full page.'); ok(await h.has('#clear') && !(await h.has('#vague')), 'clear reply flagged')
  }),
  test('An officer’s own words: part of the way says what is missing, complete words let the applicant act', async h => {
    const write = async v => { await h.p.$eval('#r-words', e => e.select()); await h.p.type('#r-words', v); await wait() }
    await h.add('T-11', 'Not proper'); await h.id('#to-ask'); await h.ask(); await h.go('office'); await h.id('[data-queue=own-1]'); await h.id('#r-own')
    await write('The salary slip'); const one = await h.text(); ok(await h.has('#almost') && !(await h.has('#vague')), 'one of three'); ok(['Changes still required', 'Say what is wrong with it', 'Say what they should do'].every(x => one.includes(x)), 'missing parts not named')
    await write('The salary slip is older than six months.'); ok((await h.text()).includes('Say what they should do') && !(await h.text()).includes('Say what is wrong with it'), 'two of three')
    await write('The salary slip is older than six months. Upload the slip for last month.'); ok(await h.has('#clear') && !(await h.has('#vague')) && !(await h.has('#almost')), 'complete words flagged')
    await h.id('#send-reply'); await h.open('own-1'); ok((await h.text()).includes('Do what the officer asked'), 'applicant told to ask again'); await h.id('#to-correct'); ok(await h.has('#choose-file'), 'cannot attach')
  }),
  test('Document dropdown: every group, Others last with a box to type in, and the applicant gets the one chosen', async h => {
    await h.add('T-12', 'Not proper'); await h.id('#to-ask'); await h.ask(); await h.go('office'); await h.id('[data-queue=own-1]'); await h.id('#r-document')
    const list = await h.p.$eval('#r-paper', e => ({ groups: e.querySelectorAll('optgroup').length, last: e.options[e.options.length - 1].text, n: e.options.length })); ok(list.groups === 5 && list.last === 'Others' && list.n > 30, JSON.stringify(list))
    ok(!(await h.has('#r-detail')), 'typing box shown early'); ok(await h.p.$eval('#send-reply', e => e.disabled), 'can send without a document')
    await h.p.select('#r-paper', 'other'); await wait(); ok(await h.has('#r-detail') && await h.p.$eval('#send-reply', e => e.disabled), 'Others needs a name'); await h.p.type('#r-detail', 'Pension book'); await wait(); ok((await h.text()).includes('Attach: Pension book'), 'typed name')
    await h.p.select('#r-paper', 'income_proof/Form 16'); await wait(); ok(!(await h.has('#r-detail')) && (await h.text()).includes('Attach: Form 16'), 'listed name')
    await h.id('#send-reply'); await h.open('own-1'); ok((await h.text()).includes('Attach this document: Form 16'), 'applicant not told')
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
    const f = await frame.contentFrame(); await f.waitForSelector('.home'); const press = async q => { await f.waitForSelector(q); await f.$eval(q, e => e.click()); await wait() }; await press('#to-add'); await f.type('#add-remark', 'Not proper'); await f.type('#add-ref', 'F-1'); await press('#add-go'); ok((await f.$eval('main', e => e.innerText)).includes('Application F-1'), 'own application in frame'); await f.$eval('[data-section=home]', e => e.click()); await wait(); await f.$eval('[data-case=seeded]', e => e.click()); await wait()
    ok((await f.$eval('main', e => e.innerText)).includes('Did the officer ask for this'), 'frame')
  }),
  test('First page: the answer follows the typing, and the part of the application is picked from the words', async h => {
    const live = () => h.p.$eval('#live', e => e.dataset.kind + ' ' + e.innerText); await h.go('add'); ok(!(await h.has('#live')), 'answer before typing')
    await h.p.type('#add-remark', 'Bottom edge cut off. Send the full page.'); await wait(650); ok(/^(rule|explain)/.test(await live()), await live())
    await h.p.$eval('#add-remark', e => e.select()); await h.p.type('#add-remark', 'Address proof not accepted'); await wait(650); ok((await live()).startsWith('ask') && (await h.p.$eval('#add-field', e => e.value)) === 'address_proof', await live())
    await h.p.select('#add-field', 'age_proof'); await h.p.$eval('#add-remark', e => e.select()); await h.p.type('#add-remark', 'income date not vailed'); await wait(650)
    ok((await live()).startsWith('ask') && (await live()).includes('date'), await live()); ok((await h.p.$eval('#add-field', e => e.value)) === 'age_proof', 'overrode the choice')
    await h.id('#add-go'); ok((await h.focus()).tag === 'INPUT' && (await h.text()).includes('Enter the number'), 'missing number not pointed out'); await h.p.type('#add-ref', 'T-20'); await h.p.keyboard.press('Enter'); await wait(); ok((await h.text()).includes('Application T-20'), 'not opened')
  }),
  test('Autocomplete: Tab accepts, Escape closes, and Tab then moves on', async h => {
    const v = () => h.p.$eval('#add-remark', e => e.value), ghost = () => h.p.$eval('.ghost-text', e => e.querySelector('b')?.firstChild.textContent ?? '')
    await h.go('add'); await h.p.focus('#add-remark'); await h.p.keyboard.type('bottom ed'); await wait(); ok((await ghost()).startsWith('ge cut off'), await ghost()); await h.p.keyboard.press('Tab'); await wait(); ok((await v()) === 'bottom edge cut off. Send the full page.', await v())
    ok((await h.focus()).tag === 'TEXTAREA', 'focus left'); await h.p.keyboard.press('Tab'); await wait(); ok((await h.focus()).tag === 'SELECT', 'Tab is trapped')
    await h.p.$eval('#add-remark', e => { e.focus(); e.select() }); await h.p.keyboard.type('नाव'); await wait(); ok((await ghost()).length > 2, 'no Marathi'); await h.p.keyboard.press('Escape'); await wait(); ok(!(await ghost()), 'not closed'); await h.p.keyboard.press('Tab'); await wait(); ok((await v()) === 'नाव', 'accepted after Escape')
    await h.p.$eval('#add-remark', e => { e.focus(); e.select() }); await h.p.keyboard.type('Talathi rep'); await wait(); await h.p.click('.ghost-text b'); await wait(); ok(/^Talathi report /.test(await v()), 'click: ' + await v())
  }),
  test('Reading language: the office and the review team can read either way, and the original stays in view', async h => {
    await h.go('office'); await h.id('[data-read=mr]'); const q = await h.p.$$eval('.queue q', es => es.map(e => e.textContent)); ok(q.every(x => /[\u0900-\u097F]/.test(x)), 'queue: ' + q.find(x => !/[\u0900-\u097F]/.test(x)))
    await h.id('[data-read=en]'); const e = await h.p.$$eval('.queue q', es => es.map(e => e.textContent)); ok(!e.some(x => /[\u0900-\u097F]/.test(x)), 'queue: ' + e.find(x => /[\u0900-\u097F]/.test(x)))
    await h.p.type('#find', 'नाव जुळत नाही'); await wait(200); ok(await h.has('.queue [data-queue]'), 'search'); await h.go('home'); await h.go('office'); ok(await h.p.$eval('[data-read=en]', x => x.ariaPressed === 'true'), 'choice lost')
    await h.go('console'); await h.id('[data-read=en]'); ok(!/[\u0900-\u097F]/.test(await h.p.$eval('.remark-detail blockquote', x => x.textContent)), 'review'); ok((await h.p.$eval('.origin-line', x => x.textContent)).includes('Original'), 'no original')
  }),
  test('Reading language: words that are not known stay as written, and say so', async h => {
    await h.add('T-23', 'zxq blorp fnord'); await h.id('[data-read=mr]'); const t = await h.text(); ok(t.includes('zxq blorp fnord') && t.includes('No translation for these words'), t.slice(0, 200))
  }),
  test('Checks before asking: ticks change the question, and an edit is kept', async h => {
    await h.add('T-21', 'date not vailed'); await h.id('#found-0'); ok((await h.p.$eval('#draft-so-far', e => e.innerText)) === 'My document was issued in an earlier year. Do you need one issued this year?', 'not rewritten'); await h.id('#to-ask'); await h.p.type('.editor textarea', 'MINE '); await h.go('application'); await h.id('#found-1'); await h.id('#to-ask')
    const v = await h.p.$eval('.editor textarea', e => e.value); ok(v.includes('MINE') && v.includes('validity'), v)
  }),
  test('First page: a tick rewrites the question and is carried into the application', async h => {
    const q = () => h.p.$eval('#live-question', e => e.innerText); await h.go('add'); await h.p.type('#add-remark', 'Sign not present'); await wait(650); ok(!(await q()).includes('no signature'), await q())
    await h.id('#live-found-0'); ok((await q()) === 'My self-declaration has no signature. Should I sign it and send it again?', await q()); await h.p.type('#add-ref', 'T-40'); await h.id('#add-go'); ok(await h.p.$eval('#found-0', e => e.checked), 'tick lost')
  }),
  test('Office: rough words are finished from the officer’s own choice, and can be changed', async h => {
    await h.reply('waiting', 'own'); await h.p.type('#r-words', 'name mismatch'); ok(await h.has('#vague'), 'not flagged'); await h.id('#r-entry'); await h.p.type('#r-detail', 'Name'); await wait()
    const d = () => h.p.$eval('#r-draft', e => e.value); ok((await d()) === 'The name on the Aadhaar card does not match your form. Correct this entry in the form: Name.', await d())
    await h.p.type('#r-draft', ' Thank you.'); await h.id('#send-reply'); await h.go('assisted'); await h.id('[data-open=waiting]'); await h.id('#consent-yes'); ok((await h.text()).includes('Thank you.'), 'edit not sent')
  }),
  test('Office: undo returns a reply sent by mistake', async h => {
    await h.go('office'); const id = await h.p.$eval('[data-queue]', e => e.dataset.queue); await h.id('#r-visit'); await h.p.type('#r-detail', 'originals'); await h.id('#send-reply'); await h.id('#undo'); ok(await h.has(`[data-queue="${id}"][aria-current]`), 'not back in the queue')
  }),
  test('Removing the examples empties the office and the review list', async h => {
    await h.id('#examples'); await h.go('office'); ok((await h.text()).includes('Nothing is waiting'), 'office'); await h.go('console'); ok((await h.text()).includes('No questions yet'), 'review')
  }),
  test('Side by side: a question typed on the phone arrives on the staff screen, and the page does not grow', async h => {
    await h.go('together'); await h.p.evaluate(() => 0); const P = s => h.id('.phone-body ' + s)
    await h.id('.phone-body #to-add'); await h.p.type('.phone-body #add-remark', 'Not proper'); await h.p.type('.phone-body #add-ref', 'T-22'); for (const q of ['#add-go', '#to-ask', '#send-question', '#confirm-send']) await P(q)
    ok((await h.p.$eval('.monitor-body', e => e.innerText)).includes('T-22'), 'did not arrive'); ok(await h.p.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), 'page scrolls')
  }),
])
for (const [pass, name] of results) console.log(pass ? 'PASS' : 'FAIL', name)
await b.close(); process.exit(results.every(r => r[0]) ? 0 : 1)
