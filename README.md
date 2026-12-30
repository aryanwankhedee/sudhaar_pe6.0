# Sudhaar सुधार

Sudhaar is a proposed addition to Maharashtra's Aaple Sarkar portal. It helps people correct income certificate applications that come back with a remark they cannot act on, inside the returned application itself.

- If the fix is clear and an approved rule supports it, Sudhaar shows it.
- If the remark is unclear, it helps the applicant ask the officer.
- If the rule cannot be verified, it gives no advice.

The applicant always makes the final choice, and only the Revenue Department decides eligibility and approval.

> **Working prototype.** It shows how Sudhaar would work inside Aaple Sarkar. It is a team's proposal, not the official portal, and it is not connected to it. The portal around Sudhaar is our own plain design: it uses no emblem, logo or sign-in form. The correction rules have not been issued by the department. Everything typed stays in the browser tab.

## Two demos

| | v1: Sudhaar | v2: Sudhaar in Aaple Sarkar |
|---|---|---|
| | [![v1 home: a list of returned applications](docs/screenshots/v1/01-home.jpg)](https://claude.ai/artifact/QBukw9DSUUrdfjRRxoewF6) | [![v2 home: the full portal with search, services and returned applications](docs/screenshots/v2/00-cover.jpg)](https://claude.ai/artifact/J3cQUkPCgLdmcFVxfrvaKR) |
| **Open it** | [**Live demo**](https://claude.ai/artifact/QBukw9DSUUrdfjRRxoewF6) | [**Live demo**](https://claude.ai/artifact/J3cQUkPCgLdmcFVxfrvaKR) |
| **What it is** | The first demo: Sudhaar on its own | The current demo: Sudhaar as a feature inside a full Aaple Sarkar portal |
| **Opens on** | A list of returned applications | The portal's home page: search, services, apply, track, my applications |
| **Where Sudhaar appears** | Under the officer's remark | Inside the returned application, on the document the officer flagged |
| **Best for seeing** | Any remark you type, and rules drafted from repeated answers | The whole route, from applying to resubmitting |
| **What to try** | [v1 guide](demos/v1-sudhaar/README.md) | [v2 guide](demos/v2-aaple-sarkar/README.md) |
| **Offline file** | [`Sudhaar-v1.html`](demos/v1-sudhaar/Sudhaar-v1.html) | [`Sudhaar-v2-in-Aaple-Sarkar.html`](demos/v2-aaple-sarkar/Sudhaar-v2-in-Aaple-Sarkar.html) |
| **Status** | Kept as it was (build 4.3) | Current (build 5.7) |

New here? Start with v2. To use a demo offline, download its file and double-click it. Each is one file, works in a current browser, and needs no installation or account.

## The AI

The AI is two small text models, trained for this project and built into the page.

1. **What is the remark about?** The first sorts it into one of 16 kinds, such as a date, a name or a missing signature. A remark with several problems is split, and each part is read on its own.
2. **What still has to be asked?** The second picks from 35 details an answer may have to settle, such as the year, the signer or the exact document.

The question is then one short sentence for each problem, written in advance in English and Marathi. The paper, year or person the officer named is put into it. When the applicant ticks something they found, the question is rewritten around that.

At the office, the officer picks what the applicant has to do and the AI words the message from that choice and the officer's own words. It never suggests which correction to pick.

| | |
|---|---|
| Reader trained on | 440 phrases written for this project, turned into 8,438 variations with typical spelling slips |
| Question model trained on | 6,830 variations of 552 phrases, and officers' answers in 90 made-up exchanges. An answer shows what should have been asked |
| Never trained on | Anything an applicant, operator or officer enters |
| Tested on published remarks | 51 of 52 sorted correctly. None was used in training, but the person who wrote the phrases had read the list |
| Reader, on phrases kept back | 857 of 1,192 variations (72%) sorted correctly |
| Question model, on phrases kept back | 766 of 1,032 times (74%), the detail it was surest about was one the remark left open |
| When it is not sure | The remark is treated as unclear and the applicant gets a general question |

Separate fixed checks decide whether a correction may be shown. The AI cannot approve its own answer. `npm run train` repeats the training.

## Translation between English and Marathi

Translation also runs on the device, so nothing is sent to a translation service. It is separate from the AI above.

| Shown as | When |
|---|---|
| A translation written by hand | Everything Sudhaar writes, the examples, and remarks officers often use |
| "Translated from a word list" | Short remarks whose every word is known |
| The original, with its subject | The kind of problem is clear but some words are not known |
| The original, marked as not translated | Neither is clear |

The words are for reading only. Rules and safety checks always use the officer's original text.

## What works and what is simulated

| Works | Simulated |
|---|---|
| The two text models, on this device | The three examples |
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
| [`data/test-applications.csv`](data/test-applications.csv) | 120 made-up applications, built on the same remarks and officers' answers the question model learned from. The tests run on them. They are not shown in the prototype |

No public list of returned income certificate applications was found. How often each remark appears in this set was chosen by us, so the counts are not findings.

The process, desks, documents, fee, time limit and appeal steps come from [published sources](docs/research.md). The [implementation guide](docs/implementation.md) lists what a department would need to connect, decide and test before real use.

## How it is built

```
demos/       The two built demos, each with its own guide
  v1-sudhaar/       Sudhaar on its own
  v2-aaple-sarkar/  Sudhaar inside the Aaple Sarkar portal
site/        The page for choosing a demo, and the script that prepares the hosted site
app/         Source code (React, TypeScript, Vite)
  src/portal/    The v2 portal around Sudhaar
  src/engine/    Rules, checks, repeated answers, and the 60 rule tests
  src/translate/ English and Marathi word list, translations and remark completion
  src/reader/    The two models: kinds, details to ask, questions, wording help and trained weights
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
npm run dev           # v1 at the address it prints, v2 at /portal.html
npm run build         # v1 screens: app/dist/index.html
npm run build:portal  # v2: app/dist-portal/portal.html
npm test              # 266 engine, reader, translation, portal and workflow tests
```

Both demos share the code in `app/`, which has moved on since v1 was finished. Building v1 today gives its screens with the newer shared code, so the file in `demos/v1-sudhaar/` is the original.

`npm run test:regressions` and `npm run test:ui` click through the v1 build, and `npm run test:portal` through the v2 build. They need Google Chrome.

### Host it

`netlify.toml` sets up [Netlify](https://www.netlify.com): import this repository there and deploy, with no settings to change. The site has a page to choose a demo at `/`, v1 at `/v1` and v2 at `/v2`, and it updates whenever `main` changes. To see it on your own computer, run `sh site/build.sh`, then `npx serve site`.

## Known limitations

- The remark reader has not been tested on real returned income certificate applications. A department would need to do that before use.
- The cost and document check uses word lists, so it cannot catch every possible phrasing. The instruction itself always comes from the rule, not from the AI.
- Redaction removes numbers, references and names written with a title such as Shri or Smt. It does not remove names without a title.
- Longer or unusual remarks are not translated in full, and the page says so. The Marathi and the word list still need a review by a fluent speaker.
- *Listen* needs a voice installed on the device. Many computers have no Marathi voice.
- A fluent Marathi speaker still needs to review the Marathi text.
- An automated accessibility check found no problems, but it has not been tested with a screen reader or on a physical phone.
- Reviewers cannot dismiss a mistaken report. They have to disable, recheck and reissue the rule.

The [test report](docs/test-report.md) has the full results, and [requirements](docs/requirements.md) maps the Round 1 deck to the prototype.

## About this project

Built by Team 516ers, IIM Bangalore, for Round 2 of Product Alchemy 2026 (ProdExpo 6.0, IIM Calcutta). The design is Sudhaar's own, with no government emblem, logo or photo. The typeface is Mukta by Ek Type, which covers English and Marathi. The [सुधार logo](docs/logo/sudhaar-logo.svg) is drawn from Baloo 2 by Ek Type (SIL Open Font License) and marks every place where Sudhaar is at work.

Sources cited in the Round 1 deck. The ones behind the portal's own pages are in [research](docs/research.md).

1. [Revenue Department procedure: income certificate fees, procedure and checklist (PDF)](https://aaplesarkar.mahaonline.gov.in/pdf/Fees%2C%20Procedure%2C%20Checklist_Income%20Certificate.pdf)
2. [Aaple Sarkar service register](https://aaplesarkar.mahaonline.gov.in/en/CommonForm/CitizenServices_RTS)
3. [MeitY notification G.S.R. 843(E) (PDF)](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf)

The team used ChatGPT for Round 1 research notes, writing and slides, and Claude to build and test this Round 2 prototype.
