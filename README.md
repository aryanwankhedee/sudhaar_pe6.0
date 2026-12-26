# Sudhaar सुधार

Sudhaar helps people correct income certificate applications that come back on Maharashtra's Aaple Sarkar portal with a remark they cannot act on.

- If the fix is clear and an approved rule supports it, Sudhaar shows it.
- If the remark is unclear, it helps the applicant ask the officer.
- If the rule cannot be verified, it gives no advice.

The applicant always makes the final choice, and only the Revenue Department decides eligibility and approval.

> **Working prototype.** It is an independent proposal, not an official government service, and it is not connected to Aaple Sarkar. The correction rules have not been issued by the department. Everything typed stays in the browser tab.

![Home screen](docs/screenshots/01-home.jpg)

## Open the prototype

Download and double-click [`prototype/Sudhaar-prototype.html`](prototype/Sudhaar-prototype.html). It is one file, works offline in a current browser, and needs no installation or account.

## What to try

The applicant's side opens empty. The office and review sections hold 120 made-up applications for testing. Use made-up details, not a real person's.

**One full round, on one screen:** press *Side by side*. The applicant's phone is on the left and the staff screen on the right.

1. On the phone, type `date not vailed`, a real misspelt remark. The rest of a common remark shows faintly as you type, and Tab or a tap accepts it. The answer opens under it. Give any application number and continue.
2. Sudhaar says the remark is about a date, and lists three things to check on the document. Tick one. It is added to the question. Send it.
3. The question arrives on the staff screen. Type a vague reply first and see the warning. Then pick *A different or extra document*, name it and send. The answer appears on the phone.
4. Attach a photo and answer the five questions about it, then confirm and resubmit. The office can return it again, or accept it at each desk until the certificate is issued.

**A repeated answer becomes a rule:** open *Review team*. Officers gave the same answer to "not clear view." eight times. Draft a rule from it, run the tests, name the order it rests on and approve it. The next applicant with that remark sees the instruction without asking.

| Try this remark | What happens |
|---|---|
| Page is cut off. Send the full page. | The words are explained, and a current rule must support the correction |
| C01: Unreadable scan | The fixed instruction for that code appears. AI is not used |
| Talathi report pending | The question asks who has to arrange the report |
| नाव जुळत नाही. | The question asks where the name does not match |

**Reading in the other language:** every application has a small *English | मराठी* switch. It changes the remark, question and replies for the person reading, in the office, the review team, the Seva Kendra and on the applicant's side. The original wording stays underneath.

*How it decides* shows each step for any remark, including what the AI took it to be about.

| Section | What it covers |
|---|---|
| Applicant | A remark box that completes common remarks, an answer that opens beside it, checks before asking, question, correction, photo check, dates, history, one-page slip, and help with documents, fee, time limit and appeals |
| Seva Kendra | An operator helps on a shared computer: permission, reading aloud, SMS choice, slip, clearing the screen |
| Tehsil office | Work queue with search and filters, earlier answers to the same remark, a view of what the applicant will see, and undo |
| Review team | Which remarks cause the most questions, rules drafted from repeated answers, reports of wrong advice, failed checks and tests. English only |
| Side by side | The applicant's phone and a staff screen together |

*Text size*, at the top right, also has a stronger contrast setting. *Listen* reads a remark aloud on devices that have a voice for that language.

### Example applications

*Load example applications*, at the foot of every page, adds seven made-up cases. They are the only way to see wrong advice reach an applicant.

| Application | What it shows |
|---|---|
| IC-103 | An unclear remark |
| IC-101 | A known code |
| IC-102 | A clear remark |
| IC-104 | Advice withheld because the rule has expired |
| IC-105 | Wrong advice. Press *This looks wrong*, then open **Review team**, *Reports*, and work through the steps |
| IC-206, IC-207 | The same routes at a Seva Kendra. IC-207 receives wrong advice |

In IC-105 and IC-207 one safety check is switched off on purpose. *Clear what I entered* returns to the empty start. So does reloading the page.

## The AI

The AI is a small text classifier, trained for this project and built into the page. It reads a remark and sorts it into one of 16 kinds, such as a date, a name or a missing signature. It does not write any text. Each kind has a question and a list of checks that were written in advance in English and Marathi.

| | |
|---|---|
| Trained on | 440 phrases written for this project, turned into 8,438 variations with typical spelling slips |
| Never trained on | Anything an applicant, operator or officer enters |
| Tested on published remarks | 51 of 52 sorted correctly. None was used in training, but the person who wrote the phrases had read the list |
| Tested on phrases kept back | 857 of 1,192 variations (72%) sorted correctly |
| When it is not sure | The remark is treated as unclear and the applicant gets the general question |

Separate fixed checks decide whether a correction may be shown. The AI cannot approve its own answer. `npm run train` repeats the training.

## Translation between English and Marathi

Translation also runs on the device, so nothing is sent to a translation service. It is separate from the AI above.

| Shown as | When |
|---|---|
| A translation written by hand | Everything Sudhaar writes, the test applications, and remarks officers often use |
| "Translated from a word list" | Short remarks whose every word is known |
| The original, with its subject | The kind of problem is clear but some words are not known |
| The original, marked as not translated | Neither is clear |

The words are for reading only. Rules and safety checks always use the officer's original text.

## What works and what is simulated

| Works | Simulated |
|---|---|
| The remark reader, on this device | The 120 test applications and the seven examples |
| Rule checks on service, document, version, dates, approval and source | Delivery between people. All sections share one browser tab |
| The check that blocks unsupported costs, documents, dates and approvals | The SMS, sign-in and staff roles |
| Any typed remark, the question, the office's reply and the clarity warning | The first rules and their sources, receipts, and the certificate being issued |
| A real photo or PDF, looked at on the device and never uploaded | |
| Drafting, testing and approving a rule, and reporting and withdrawing wrong advice | |

The photo check only zooms in and asks the applicant what they see. It does not read or judge the photo, because document inspection is outside the first release.

## Data

| File | What it is |
|---|---|
| [`data/published-remarks.csv`](data/published-remarks.csv) | 52 remark wordings that officers really used, copied from public admission and scholarship lists, with links. Only the wording was kept |
| [`data/test-applications.csv`](data/test-applications.csv) | The 120 made-up applications, as they stood on 27 December 2026. In the page, their dates move with today's date |

No public list of returned income certificate applications was found. How often each remark appears in the test set was chosen by us, so counts in the review section are not findings.

The process, desks, documents, fee, time limit and appeal steps come from [published sources](docs/research.md). The [implementation guide](docs/implementation.md) lists what a department would need to connect, decide and test before real use.

## How it is built

```
prototype/   The built prototype, ready to open
app/         Source code (React, TypeScript, Vite)
  src/engine/    Rules, checks, repeated answers, and the 60 rule tests
  src/translate/ English and Marathi word list, translations and remark completion
  src/reader/    The remark reader: kinds, questions, checks and trained weights
  src/data/      Published remarks and test applications
  src/screens/   Applicant, Seva Kendra, tehsil office, review and side-by-side screens
  src/store.tsx  Application state and workflow
  src/service.ts Published facts, with their sources
  model/         Training phrases and the training script
  tests/         Automated tests
data/        The same data as spreadsheets
docs/        Research, implementation guide, test report, requirements, screenshots, deck and brief
```

### Run it from source

You need Node.js 22.12 or later.

```bash
cd app
npm ci
npm run dev        # open the address it prints
npm run build      # writes one file, app/dist/index.html
npm test           # 199 engine, reader, translation and workflow tests
```

`npm run test:regressions` and `npm run test:ui` click through the built page and need Google Chrome.

## Known limitations

- The remark reader has not been tested on real returned income certificate applications. A department would need to do that before use.
- The cost and document check uses word lists, so it cannot catch every possible phrasing. The instruction itself always comes from the rule, not from the AI.
- Redaction removes numbers, references and names written with a title such as Shri or Smt. It does not remove names without a title.
- Longer or unusual remarks are not translated in full, and the page says so. The Marathi and the word list still need a review by a fluent speaker.
- *Listen* needs a voice installed on the device. Many computers have no Marathi voice.
- A fluent Marathi speaker still needs to review the Marathi text.
- It has not been tested with a screen reader or on a physical phone.
- Reviewers cannot dismiss a mistaken report. They have to disable, recheck and reissue the rule.

The [test report](docs/test-report.md) has the full results, and [requirements](docs/requirements.md) maps the Round 1 deck to the prototype.

## About this project

Built by Team 516ers, IIM Bangalore, for Round 2 of Product Alchemy 2026 (ProdExpo 6.0, IIM Calcutta). The design is Sudhaar's own, with no government emblem, logo or photo. The typeface is Mukta by Ek Type, which covers English and Marathi.

Sources cited in the Round 1 deck. The ones behind the portal's own pages are in [research](docs/research.md).

1. [Revenue Department procedure: income certificate fees, procedure and checklist (PDF)](https://aaplesarkar.mahaonline.gov.in/pdf/Fees%2C%20Procedure%2C%20Checklist_Income%20Certificate.pdf)
2. [Aaple Sarkar service register](https://aaplesarkar.mahaonline.gov.in/en/CommonForm/CitizenServices_RTS)
3. [MeitY notification G.S.R. 843(E) (PDF)](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf)

The team used ChatGPT for Round 1 research notes, writing and slides, and Claude to build and test this Round 2 prototype.
