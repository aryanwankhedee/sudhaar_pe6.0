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

It opens empty. Enter any application number and any officer's remark. Use made-up details, not a real person's.

**One full round, with the four sections in the blue bar:**

1. **Applicant.** Type a number and a vague remark, such as "Income proof is of old financial year.", and press *Check the remark*. Then *Ask what to correct*, *Send question* and *Yes, send it*.
2. **Tehsil office.** The question is waiting. Pick *A different or extra document*, type its name and send the reply. If you type a vague reply instead, the form warns that the applicant will not know what to do.
3. **Applicant.** Open the application, attach a photo or PDF, tick both checks, then confirm and resubmit.
4. **Tehsil office.** Return it again, or accept it at each desk until the certificate is issued.

| Try this remark | What happens |
|---|---|
| Page is cut off. Send the full page. | The words are explained, and a current rule must support the correction |
| C01: Unreadable scan | The fixed instruction for that code appears. AI is not used |
| Talathi report pending | The question asks who has to arrange the report |
| नाव जुळत नाही. | The question asks where the name does not match |

| Section | What it covers |
|---|---|
| Applicant | Remark, question, correction, dates, history, and a help page with documents, fee, time limit and appeals |
| Seva Kendra | An operator helps on a shared computer: permission, reading aloud, SMS choice, clearing the screen |
| Tehsil office | Questions and corrected applications, with the nearest needed-by date first |
| Review team | Reports of wrong advice, failed checks, rules and rule tests. English only |

### Example applications

*Load example applications*, at the foot of every page, adds seven made-up cases. They are the only way to see wrong advice reach an applicant.

| Application | What it shows |
|---|---|
| IC-103 | An unclear remark |
| IC-101 | A known code |
| IC-102 | A clear remark |
| IC-104 | Advice withheld because the rule has expired |
| IC-105 | Wrong advice. Press *This looks wrong*, then open **Review team** and work through the steps |
| IC-206, IC-207 | The same routes at a Seva Kendra. IC-207 receives wrong advice |

In IC-105 and IC-207 one safety check is switched off on purpose. *Clear everything* returns to the empty start. So does reloading the page.

## What works and what is simulated

| Works | Simulated |
|---|---|
| Rule checks on service, document, version, dates, approval and source | The AI. It is a fixed set of readings and questions, not a live model |
| The check that blocks unsupported costs, documents, dates and approvals | Delivery between people. All four sections share one browser tab |
| Any typed remark, the question, the office's reply and the clarity warning | The SMS, sign-in and staff roles |
| Choosing a real photo or PDF, previewed on the device and never uploaded | The rules and their sources, receipts, and the certificate being issued |
| Editing, confirming, reporting, disabling, correcting, retesting and approving | The example applications |

The process, desks, documents, fee, time limit and appeal steps come from [published sources](docs/research.md). [Implementation guide](docs/implementation.md) lists what a department would need to connect, decide and test before real use.

## How it is built

```
prototype/   The built prototype, ready to open
app/         Source code (React, TypeScript, Vite)
  src/engine/    Rules, simulated AI, checks, and the 60 rule tests
  src/screens/   Applicant, Seva Kendra, tehsil office, help and review screens
  src/store.tsx  Application state and workflow
  src/service.ts Published facts, with their sources
  tests/         Automated tests
docs/        Research, implementation guide, test report, requirements, screenshots, deck and brief
```

There are two separate layers. The **AI layer** (`assist.ts`) reads the redacted remark and proposes an explanation or a question. The **checking layer** (`validate.ts`) uses fixed program rules to decide whether anything may be shown. The AI cannot approve its own answer. A real model could replace the simulated one behind the same interface.

### Run it from source

You need Node.js 22.12 or later.

```bash
cd app
npm ci
npm run dev        # open the address it prints
npm run build      # writes one file, app/dist/index.html
npm test           # 148 engine and workflow tests
```

`npm run test:regressions` and `npm run test:ui` click through the built page and need Google Chrome.

## Known limitations

- The AI is simulated. The tests check routing and safety rules, not the accuracy of a real model.
- The cost and document check uses word lists, so it cannot catch every possible phrasing. The instruction itself always comes from the rule, not from the AI.
- Redaction removes numbers, references and names written with a title such as Shri or Smt. It does not remove names without a title.
- An officer's own words are not translated. The reading that explains them is in the applicant's language.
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
