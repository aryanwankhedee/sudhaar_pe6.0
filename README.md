# Sudhaar सुधार

Sudhaar helps people correct income certificate applications that come back on Maharashtra's Aaple Sarkar portal with a remark they cannot act on.

- If the fix is clear and an approved rule supports it, Sudhaar shows it.
- If the remark is unclear, it helps the applicant ask the officer.
- If the rule cannot be verified, it gives no advice.

The applicant always makes the final choice, and only the Revenue Department decides eligibility and approval.

> **Prototype with sample data.** Applications, rules, sources, officer replies and AI answers are samples. It is not an official government service and is not connected to Aaple Sarkar.

![Home screen](docs/screenshots/01-home.jpg)

## Open the prototype

Download and double-click [`prototype/Sudhaar-prototype.html`](prototype/Sudhaar-prototype.html). It is one file, works offline in a current browser, and needs no installation or account.

## What to try

Open an application from the list on Home, or search for its number.

| Application | Officer's remark | What happens |
|---|---|---|
| IC-103 | "Income proof insufficient." | Sudhaar drafts a question. The applicant edits it, sends it and follows the reply. |
| IC-101 | "C01: Unreadable scan" | The approved instruction appears. AI is not used. |
| IC-102 | "Bottom edge cut off. Send the full page." | AI explains the officer's words, and a current rule must support the correction. |
| IC-104 | "C07: Attachment needs correction" | Advice is withheld, with the reason. |
| IC-105 | "Income proof insufficient." | Wrong advice reaches the applicant, who reports it. |

**Main task (IC-103).** Understand the remark → Ask what to correct → Send question → Yes, send it → Show officer's reply → Open the flagged attachment → Same proof, full page → tick both checks → Confirm and resubmit my application.

**Recovery from wrong advice (IC-105).** Understand the remark → This looks wrong. Ask for review. Then open the staff review console (link at the foot of every page) → Mark as under review → Disable this advice → Send the neutral alert → Save as a new version → Run the retest → Approve and reactivate → See what the applicant sees now.

### Switch between views

| View | Where |
|---|---|
| Applicant, online | Home, My application, Ask the officer |
| Assisted, at a Seva Kendra | Assisted access. IC-206 is the main route, and IC-207 receives a wrong suggestion |
| Staff | Staff review console, at the foot of every page or under **Preview**: reports, failed checks, rules and rule tests |

Use **English / मराठी** to change the language of the applicant and assisted views. The staff view is in English only.

**Preview button.** It stands in for people and systems that are not connected yet. Use it to switch applications, choose which rule check fails for IC-104, or skip ahead in assisted access. The officer's reply also appears there after a question is sent.

**Reset:** press **Preview**, then **Start again**. Reloading the page also clears everything, because nothing is saved.

## What works and what is simulated

| Works in the prototype | Simulated |
|---|---|
| Rule checks on service, field, version, dates, approval and source | The AI. It is a fixed set of responses, not a live model |
| The check that blocks unsupported costs, documents, dates and approvals | Officer replies, the SMS, sign-in and staff roles |
| Editing, confirming, reporting, disabling, correcting, retesting and approving | Rules, sources, applications, receipts and references |
| 60 rule tests, run live in the console | Saved documents. The pages are drawings, and no real file is accepted |

In IC-105 and IC-207, one safety check is switched off on purpose so that wrong advice gets through and the recovery can be seen.

[Implementation guide](docs/implementation.md) lists what a department would need to connect, decide and test before real use.

## How it is built

```
prototype/   The built prototype, ready to open
app/         Source code (React, TypeScript, Vite)
  src/engine/    Rules, simulated AI, checks, and the 60 rule tests
  src/screens/   Applicant, assisted and staff screens
  src/store.tsx  Application state and staff workflow
  tests/         Automated tests
docs/        Implementation guide, test report, requirements, screenshots, deck and brief
```

There are two separate layers. The **AI layer** (`assist.ts`) reads the redacted remark and proposes an explanation or a question. The **checking layer** (`validate.ts`) uses fixed program rules to decide whether anything may be shown. The AI cannot approve its own answer. A real model could replace the simulated one behind the same interface.

### Run it from source

You need Node.js 22.12 or later.

```bash
cd app
npm ci
npm run dev        # open the address it prints
npm run build      # writes one file, app/dist/index.html
npm test           # 117 engine and workflow tests
```

`npm run test:regressions` and `npm run test:ui` click through the built page and need Google Chrome.

## Known limitations

- The AI is simulated. The tests check routing and safety rules, not the accuracy of a real model.
- The cost and document check uses word lists, so it cannot catch every possible phrasing. The instruction itself always comes from the rule, not from the AI.
- Redaction removes numbers, references and names written with a title such as Shri or Smt. It does not remove names without a title.
- A fluent Marathi speaker still needs to review the Marathi text.
- It has not been tested with a screen reader or on a physical phone.
- Reviewers cannot dismiss a mistaken report. They have to disable, recheck and reissue the rule.

The [test report](docs/test-report.md) has the full results, and [requirements](docs/requirements.md) maps the Round 1 deck to the prototype.

## About this project

Built by Team 516ers, IIM Bangalore, for Round 2 of Product Alchemy 2026 (ProdExpo 6.0, IIM Calcutta). The design is Sudhaar's own, with no government emblem, logo or photo. The typeface is Mukta by Ek Type, which covers English and Marathi.

Sources cited in the Round 1 deck:

1. [Revenue Department procedure: income certificate fees, procedure and checklist (PDF)](https://aaplesarkar.mahaonline.gov.in/pdf/Fees%2C%20Procedure%2C%20Checklist_Income%20Certificate.pdf)
2. [Aaple Sarkar service register](https://aaplesarkar.mahaonline.gov.in/en/CommonForm/CitizenServices_RTS)
3. [MeitY notification G.S.R. 843(E) (PDF)](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf)

The team used ChatGPT for Round 1 research notes, writing and slides, and Claude to build and test this Round 2 prototype.
