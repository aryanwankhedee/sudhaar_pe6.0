# Implementation guide

This guide is for a department or delivery team that wants to turn the prototype into a working service. The prototype is not ready for real applications. It shows the screens, the rules and the safety checks, and it has clear places to connect real systems.

## How it would fit the portal

Three ways were weighed. Sudhaar built into the portal's own correction page is the aim, and what version 5.0 shows. A panel supplied separately and placed in that page could serve a pilot, if the portal team allows secure access to the open application. A separate website is ruled out for citizens, because they would have to find it and type in what the portal already knows.

In the code, `src/portal/` is the portal around Sudhaar and `src/flows.tsx` is Sudhaar itself. `npm run build` makes the earlier version, `npm run build:portal` makes the portal.

## What can be reused

| Part | File | Reuse |
|---|---|---|
| Safety checks | `app/src/engine/validate.ts` | Moves to a server. It has no interface code and no outside dependencies |
| Decision flow | `app/src/engine/pipeline.ts` | `decide()` is the single entry point for every screen and test |
| Rule format | `app/src/engine/types.ts` | Service, field, version, dates, source, approval and status for each rule |
| Published facts | `app/src/service.ts` | Checklist, sources and helpline in one place, with the date each was read |
| Repeated answers | `app/src/engine/learn.ts` | Finds remarks that officers keep answering the same way, and says which can become a rule |
| Remark reader | `app/src/reader/`, `app/model/` | Retrain on the department's own redacted remarks before use |
| Rule tests | `app/src/engine/releaseTests.ts` | Starting set. Add real, redacted remarks reviewed by Revenue staff |
| Screens | `app/src/screens/`, `app/src/flows.tsx` | Applicant, Seva Kendra, tehsil office and help screens in English and Marathi, and the review screens in English |

## What has to be connected

| System | Today | Needed |
|---|---|---|
| Aaple Sarkar applications | Typed in by the applicant or operator | Read the returned application and remark. Send the correction through the portal's own resubmission step |
| Officer's queue | The tehsil office section, in the same browser tab | Deliver questions to the desk that returned the application. Return the reply, and record which officer sent it |
| Documents | Held in the browser tab | Upload through the portal's own storage, with its size and file type limits |
| Rule registry | A starting list in `rules.ts`, plus rules approved in the open tab | A database with version history, and edit rights for Revenue staff only |
| AI model | A small classifier in `reader/`, trained on phrases written for this project | The same classifier retrained and tested on approved data, or another approved model behind the `AssistLayer` interface. It receives only the redacted remark |
| SMS | Shown on screen | The portal's existing message service, with the same neutral wording |
| Sign-in and roles | None | The portal's sign-in for citizens and operators, and separate staff roles for reviewing, disabling and approving |
| Records | Kept in memory until the page closes | A log of advice shown, checks failed, reports and approvals, with agreed deletion dates |

## Safety rules to keep

1. Run the checks on the server. A browser check alone can be bypassed.
2. Take the instruction from an approved rule, never from the AI's own words.
3. If a rule, its source or the AI answer cannot be verified, show no advice and keep the usual route open.
4. Send a question or a correction only after the applicant confirms it.
5. Let one person correct a rule and a different person approve it.
6. Never turn a repeated answer into a rule automatically. It needs passed tests, a named order or circular, and Revenue approval.
7. Do not train on what applicants enter.
8. Do not reactivate a disabled rule until the new version passes every test and Revenue approves it.

In the prototype, one example switches off one safety check to show recovery from wrong advice. Remove `skipGuard`, `seededAssist`, and the examples in `cases.ts` before any real use.

## Decisions for the department

- Who owns the rule registry, and who approves changes.
- Which income proofs are accepted. The published checklist names none, and a list would prevent many returns.
- How the 15 days are counted when an application is returned.
- How soon officers should answer questions, and what happens if they do not.
- Whether asking a question affects the applicant's deadline.
- Which personal data provisions apply at launch, how consent is recorded, and how long logs are kept.
- Where the model runs, and who can see what is sent to it.

## Before the first real application

- Revenue staff review every rule and its source.
- A fluent reader reviews all Marathi text.
- Reviewers test the remark reader, or the model chosen in its place, on redacted real remarks in both languages.
- Independent teams check security, privacy and accessibility, including screen readers and basic phones.
- Applicants and Seva Kendra operators try it.
- A small pilot compares it with a simple checklist, as set out in the Round 1 deck.
