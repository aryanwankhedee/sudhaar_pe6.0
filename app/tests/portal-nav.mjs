// Search, addresses, Back, reload, page titles and form messages. Usage: node tests/portal-nav.mjs [width]
import puppeteer from 'puppeteer-core'
const b = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] }), p = await b.newPage()
const U = new URL('../dist-portal/portal.html', import.meta.url).href, bad = [], wait = ms => new Promise(r => setTimeout(r, ms))
p.on('pageerror', e => bad.push(e.message))
await p.setViewport({ width: Number(process.argv[2] ?? 1366), height: 768 }); await p.goto(U); await wait(400)
const at = () => p.evaluate(() => `${location.hash} ${document.querySelector('h1').textContent} / ${document.title}`)
const must = async (what, want) => { await wait(250); const got = await at(); if (!want.every(w => got.includes(w))) bad.push(`${what}: ${got}`) }
const find = async q => { await p.evaluate(() => { location.hash = 'home' }); await wait(250); await p.$eval('#search', e => e.focus()); await p.keyboard.down('Control'); await p.keyboard.press('a'); await p.keyboard.up('Control'); await p.keyboard.type(q); await wait(120) }
for (const [q, id] of [['utpanna', 'income'], ['salary', 'income'], ['शिष्यवृत्ती', 'income'], ['jati', 'caste'], ['satbara', 'rights'], ['७/१२', 'rights'], ['adhivas', 'domicile']]) { await find(q); if (!(await p.$(`.results [data-service=${id}]`))) bad.push(`search "${q}" does not find ${id}`) }
await find('caste'); await p.keyboard.press('Enter'); await must('Enter opens the service', ['#service/caste', 'Caste Certificate', 'Caste Certificate |'])
await p.reload(); await must('reload keeps the service', ['#service/caste', 'Caste Certificate'])
await find('ic-105'); await p.keyboard.press('Enter'); await must('search by number', ['#application/IC-105', 'IC-105 |'])
await p.reload(); await must('reload keeps the application', ['#application/IC-105', 'IC-105 |'])
await p.evaluate(() => { location.hash = 'application/ic-106' }); await must('another address', ['IC-106 |'])
await p.goBack(); await must('Back', ['#application/IC-105', 'IC-105 |'])
await p.evaluate(() => { location.hash = '%E0%A4%A' }); await must('a damaged address', ['Which service'])
await p.evaluate(() => { location.hash = 'application/IC-104' }); await wait(300)
if (await p.$eval('.file-parts section', e => !e.classList.contains('sent-back'))) bad.push('the returned part is not first')
await p.click('#send-question'); await wait(300); if (!(await p.evaluate(() => document.body.innerText.includes('No reply? Call')))) bad.push('nothing says what to do if no reply comes')
if (!(await p.$('#reset'))) bad.push('no way to start over after using an example')
await p.click('#reset'); await wait(300); await p.evaluate(() => { location.hash = 'application/IC-104' }); await wait(300); if (!(await p.$('#send-question'))) bad.push('start over did not bring the example back')
// Side by side keeps the application, and a wrong document is refused after the review team's reply.
const press = async (sel, ms = 250) => { await p.waitForSelector(sel, { timeout: 4000 }); await p.$eval(sel, e => { const d = e.closest('details'); if (d) d.open = true; e.click() }); await wait(ms) }
await p.evaluate(() => { location.hash = 'application/IC-104' }); await wait(300); await press('#send-question'); await press('[data-section=together]', 500)
const pair = await p.evaluate(() => [document.querySelector('#pane-phone')?.innerText ?? '', document.querySelector('#pane-staff')?.innerText ?? ''])
if (!pair[0].includes('IC-104') || !pair[0].includes('Q-104') || !pair[1].includes('IC-104')) bad.push('side by side lost the application')
await press('[data-section=home]', 400); await must('back to the citizen', ['#application/IC-104'])
await p.evaluate(() => { location.hash = 'application/IC-105' }); await wait(300); await press('.unsafe .btn'); await press('[data-section=console]', 400)
if (process.argv[4]) await p.screenshot({ path: process.argv[4], fullPage: true })
await p.evaluate(() => { location.hash = 'apply' }); await wait(300); await p.click('#apply-send'); await wait(200)
const form = await p.evaluate(() => ({ marked: [...document.querySelectorAll('.apply [aria-invalid=true]')].map(e => !!document.getElementById(e.getAttribute('aria-describedby'))?.textContent), focus: document.activeElement.id }))
if (form.marked.length !== 8 || form.marked.includes(false) || form.focus !== 'f-name') bad.push(`form messages: ${JSON.stringify(form)}`)
await p.type('#f-name', 'Asha'); if (await p.$('#f-name-no')) bad.push('a message stays after the part is filled')
if (process.argv[3]) await p.screenshot({ path: process.argv[3], fullPage: true })
await b.close(); console.log(bad.length ? bad.join('\n') : 'portal navigation passed'); process.exit(bad.length ? 1 : 0)
