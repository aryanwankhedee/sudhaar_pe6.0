# Sudhaar सुधार

Sudhaar is a proposed addition to Maharashtra's Aaple Sarkar portal. It helps people correct income certificate applications that come back with a remark they cannot act on, inside the returned application itself.

- If the fix is clear and an approved rule supports it, Sudhaar shows it.
- If the remark is unclear, it helps the applicant ask the officer.
- If the rule cannot be verified, it gives no advice.

The applicant always makes the final choice, and only the Revenue Department decides eligibility and approval.

> **Working prototype.** It shows how Sudhaar would work inside Aaple Sarkar. It is a team's proposal, not the official portal, and it is not connected to it. The portal around Sudhaar is our own plain design: it uses no emblem, logo or sign-in form. The correction rules have not been issued by the department. Everything typed stays in the browser tab.

![A returned application with Sudhaar open on the flagged document](docs/screenshots/portal/05-returned-file.jpg)

## Two versions

| File | What it shows |
|---|---|
| [`prototype/Sudhaar-in-Aaple-Sarkar.html`](prototype/Sudhaar-in-Aaple-Sarkar.html) | **The current one (5.5).** The Aaple Sarkar portal in our own design: search, services, apply, track, my applications. Sudhaar opens inside a returned application, on the document the officer flagged |
| [`prototype/Sudhaar-prototype.html`](prototype/Sudhaar-prototype.html) | The earlier version (4.3), kept as it was. It opens on the list of applications |

Download either file and double-click it. Each is one file, works offline in a current browser, and needs no installation or account.

## What to try in the portal

Three made-up applications are waiting when it opens. No number or remark has to be typed. Use made-up details, not a real person's. *Viewing as*, at the top left, switches between the citizen, Seva Kendra, tehsil office and Revenue review team, and shows the citizen and the office side by side.

**IC-104, the remark leaves the next step out**
1. Press *View correction*. The file opens with the officer's words on the income proof and Sudhaar under them.
2. Say how your copy looks, if you want to. The question changes to match. Press *Send question*.
3. As the tehsil office, pick *The same document, showing the full page* and send it.
4. Back in the file, press *Correct this document*, choose the example page, check it, confirm and resubmit. The receipt says it is not an approval.

**IC-105, wrong advice on purpose**
1. Compare the suggestion with the officer's words and press *This looks wrong*.
2. In *Revenue review team*, *Reports*: start the review, disable the advice, then reply to the applicant.
3. Open IC-105 again. The wrong suggestion is withdrawn and the correct next step is there. Correct it and resubmit.

**IC-106, a standard code:** the approved instruction appears at once. No AI is used.

**The whole route:** *Services*, *Income certificate*, *Apply*, *Fill with made-up details*. The tehsil office can accept the application or return it with a remark on any part of it.

## What to try in the earlier version

**One full round, on one screen:** press *Side by side*. The applicant's phone is on the left and the staff screen on the right.

1. On the phone, open **IC-103**. The officer's remark is already on the application, and Sudhaar opens under it.
2. Sudhaar writes one short question and lists three things that may be true of the document. Tick one, and the question is rewritten around it. Send it.
3. The question arrives on the staff screen. Type a rough reply such as `old proof` and see the warning. Then pick *A different or extra document* and name it. The AI words the message from that choice, and the officer can change it. Send it. The answer appears on the phone.
4. Attach a photo and answer the five questions about it, then confirm and resubmit. The office can return it again, or accept it at each desk until the certificate is issued.

**A repeated answer becomes a rule:** when officers give the same answer to one remark at least six times, *Revenue review team* can draft a rule from it. To see this, add and answer six applications with the remark `not clear view.` Draft a rule from it, run the tests, name the order it rests on and approve it. The next applicant with that remark sees the instruction without asking.

**Any other remark:** press *Add an application* under the list. The rest of a common remark shows faintly as you type, and Tab or a tap accepts it. The answer opens beside it.

| Try this remark | What happens |
|---|---|
| Page is cut off. Send the full page. | The words are explained, and a current rule must support the correction |
| C01: Unreadable scan | The fixed instruction for that code appears. AI is not used |
| Talathi report pending | The question asks who has to arrange the report |
| Bottom of 7/12 cut and not signed by talathi | Two problems, so one short question for each |
| नाव जुळत नाही. | The question asks where the name does not match |

**Reading in the other language:** every application has a small *English | मराठी* switch. It changes the remark, question and replies for the person reading, in the office, the Revenue review team, the Seva Kendra and on the applicant's side. The original wording stays underneath.

*How it decides* shows each step for any remark, including what the AI took it to be about.

| Section | What it covers |
|---|---|
| Applicant | A remark box that completes common remarks, an answer that opens beside it, checks before asking, question, correction, photo check, dates, history, one-page slip, and help with documents, fee, time limit and appeals |
| Seva Kendra | An operator helps on a shared computer: permission, reading aloud, SMS choice, slip, clearing the screen |
| Tehsil office | Work queue with search and filters, help with wording a reply, a view of what the applicant will see, and undo |
| Revenue review team | Which remarks cause the most questions, rules drafted from repeated answers, reports of wrong advice, failed checks and tests. English only |
| Side by side | The applicant's phone and a staff screen together |

*Text size*, at the top right, also has a stronger contrast setting. *Listen* reads a remark aloud on devices that have a voice for that language.

### Example applications in the earlier version

Three made-up cases. *Remove the examples*, at the foot of every page, takes them out.

| Application | What it shows |
|---|---|
| IC-103 | An unclear remark |
| IC-118 | A Marathi remark and question waiting at the tehsil office, for the language switch and the reply form |
| IC-105 | Wrong advice. Press *This looks wrong*, then open **Revenue review team**, *Reports*, and work through the steps |

In IC-105 one safety check is switched off on purpose. The same examples open at a Seva Kendra. For an expired rule, type `C07: Attachment needs correction`. *Clear what I entered* returns to the start. So does reloading the page.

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
prototype/   The built prototype, ready to open
app/         Source code (React, TypeScript, Vite)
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
npm run dev        # open the address it prints
npm run build      # writes one file, app/dist/index.html
npm test           # 216 engine, reader, translation and workflow tests
```

`npm run test:regressions` and `npm run test:ui` click through the built page and need Google Chrome.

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
