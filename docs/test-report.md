# Product and safety test report

The two [demos](../README.md#two-demos) are named v1 (Sudhaar on its own, build 4.3) and v2 (Sudhaar in Aaple Sarkar, builds 5.0 onwards). The version numbers in this report are build numbers.

Build 4.3.0 was tested on 27 December 2026.

## Version 5.5, the portal

Run on 28 December 2026 (India time).

| Check | Result |
|---|---|
| Unit tests | 252 of 252 pass, 30 of them new in 5.5 |
| Walk through the portal at 1366, 390 and 360 pixels wide | Passes: no script error, network request, sideways scroll or text below the contrast limit |
| IC-104, IC-105 and IC-106 from the file to the receipt | All three finish. No number or remark is typed |
| A new application: apply, returned, asked, answered, corrected, issued | Finishes, with Sudhaar on the part the officer picked |
| Pressing *Send question* twice | Sends once |
| Reply to a reported case before the wrong advice is switched off | Refused |
| axe-core on the portal pages, English and Marathi, desktop and phone | No violations. The open "Viewing as" menu was left out: on a phone it covers the links behind it, which the tool reports |
| Search by everyday words in English, Marathi and Marathi typed in English letters; by application number; Enter opens the first result | Passes |
| Links, Back and reload open the same service or application; every page has its own title | Passes |
| Empty form: a message beside every missing part, the first one in focus | Passes |
| Earlier version's own walk and 25 regression checks on the shared code | Pass |

### Faults found in review and fixed in 5.5

| Input or step | Before | Now |
|---|---|---|
| IC-105, reviewer asks for the same document, applicant picks a different one | A receipt was issued | Refused on the page and again at submission. The right copy gets one receipt |
| The scan is not blurred. Do not replace it. | "The copy cannot be read" | "We can't tell what needs changing", with a neutral question |
| स्कॅन अस्पष्ट नाही. पुन्हा अपलोड करू नका. | Same fault | Same neutral question |
| Income proof is clear. Please do not upload it again. | "Cannot be read" and "not attached" | Same neutral question |
| Income proof is valid. Address proof is unreadable. | Asked what is wrong with the income proof | Says the remark is about the proof of address |
| Income proof insufficient. | Neutral question | Unchanged |
| Bottom edge cut off. Send the full page. | Full page of the same document | Unchanged |
| C01: Unreadable scan | Fixed rule, AI not used | Unchanged |
| Priya Example, income proof insufficient. | The name reached the reader | Removed. Some names can still be missed, so the page says "no obvious personal details found" |
| Side by side while IC-104 is open | The phone went back to Home | Both sides stay on IC-104 |

These checks use word patterns. They cover the wordings listed in `app/tests/revisions.test.ts`, not every way an officer could write them.

Not tested: real applicants, a screen reader used by a person, a fluent Marathi review, slow or lost connections. There is no alert yet for a question an officer leaves unanswered.

## Summary of version 4.3

| Check | Result |
|---|---|
| Engine, reader, translation and workflow tests (`npm test`) | 216 of 216 passed, including all 60 rule tests |
| Interface regression tests (`npm run test:regressions`) | 25 of 25 passed |
| Click-through of every journey at 1366 × 768, 390 × 844 and 360 × 740 (`npm run test:ui`) | Passed, with no page errors, network requests or sideways scrolling |
| Text contrast of at least 4.5 to 1 (3 to 1 for large text) at each step of those journeys | Passed |
| Automated accessibility check (axe-core, WCAG 2.2 A and AA and best practice) of 14 pages and states, desktop and phone, in English and Marathi | No problems found |
| Main screens at the largest text size, on 390 and 360 pixel phones, in both languages | Passed, nothing cut off |
| **Recovery from incorrect advice** | **Confirmed**, online and at a Seva Kendra |
| **No automatic submission** | **Confirmed**. Sending a question and resubmitting an application each need the applicant's own confirmation |

## The two text models

Both are small text classifiers (logistic regression over words, word pairs and letter groups). The reader sorts a remark into one of 16 kinds. The question model picks which of 35 details still have to be asked. The scores below come from the last training run and are shown in the prototype under *Revenue review team*, *Tests*.

| Test | Result |
|---|---|
| 52 published remarks, not used in training | 51 sorted correctly (98%) |
| 1,192 variations of 58 phrases kept back from training | 857 sorted correctly (72%) |
| Question model, 1,032 variations of 90 phrases kept back | 766 times (74%) the detail it was surest about was one the remark left open |

How to read these:

- The two scores differ because the kept-back phrases were removed whole, so the reader had never seen those wordings. 72% is the more cautious figure for unfamiliar wording.
- The correct kind for each published remark was decided before the first training run. The person who wrote the training phrases had already read the list, so the 98% is not a blind result.
- The one it got wrong is "Income certificate not of 2023". It read a figure that does not match, not a date.
- The published remarks are about admissions and scholarships. No result exists for real income certificate remarks.
- The details each phrase leaves open were marked by us, so the 74% measures agreement with our own marking.
- A wrong kind leads to a less useful question and checklist. It cannot lead to an unapproved correction, because the reader never decides what may be shown.

## Functional and safety checks

| Check | Result |
|---|---|
| A known code shows fixed guidance without AI | Passed |
| The rule and source version are visible | Passed |
| A clear remark is quoted exactly | Passed |
| The AI explanation looks different from the officer's remark | Passed |
| An unclear remark leads to a question, not a guess | Passed |
| The question can be edited, and the edited text is what is sent | Passed |
| Sending adds an event to the history | Passed |
| The officer's reply appears in the right case | Passed |
| An expired rule hides the advice | Passed |
| A failed source check keeps the usual route open | Passed |
| Wrong advice can be reported and gets a reference number | Passed |
| Reporting does not change or promise a deadline | Passed |
| The report appears in the review section | Passed |
| A rule can be disabled, corrected, retested and approved | Passed |
| Nothing is sent or uploaded automatically | Passed |
| Unsupported costs, documents and dates in an AI answer are withheld | Passed for every tested wording |
| The SMS has no name, income, document or remark | Passed |
| A Seva Kendra session can be ended and cleared | Passed |
| It opens with three examples, and nothing entered is left after a reload | Passed |
| Any typed remark leads to a question or to a rule that fits. Odd input gives no advice | Passed for every tested remark, in all six parts of the form |
| A drafted question names a document only if the officer did | Passed |
| A vague office reply is flagged before it is sent | Passed |
| Each problem in a remark gets one short question, at most three | Passed |
| Help with wording a reply only restates the officer's words and choice, and can be changed | Passed |
| An exact office answer leads to that document, entry or visit without AI | Passed |
| The office cannot accept an application before a correction or a visit | Passed |
| A second return keeps earlier questions and replies, and drops the old file | Passed |
| A chosen file stays on the device | Passed. The page made no network request |
| A shared computer never lists earlier applicants | Passed |
| Typed text is shown as text, never run as code | Passed |
| The pages work on a narrow screen | Passed, including Marathi at 360 px |
| Every text in the 120 test applications has a hand-written translation in both directions | Passed |
| A remark with unknown words is left as written and marked, and a “not” is never lost in translation | Passed |
| Every question, check and how-to step exists in both languages and names no document, cost or deadline | Passed for all 16 kinds |
| What the applicant ticks reshapes the question, and an edited question keeps the applicant's words | Passed |
| A photo the applicant marks as cut or unreadable cannot be confirmed until they look again or replace it | Passed |
| A repeated answer changes nothing until its rule is tested, sourced and approved | Passed |
| A remark that officers answer differently cannot be drafted as a rule | Passed |
| An office reply can be undone, until the applicant acts on it | Passed |
| The training applications hold no name, phone number, Aadhaar number, amount or file, and are not shown | Passed |

## Recovery from incorrect advice

The prototype includes one deliberate failure. A sample rule is out of date, but its record looks current. The cost and document check would normally block it, so that check is switched off for this case only. It exists only in the example applications, and the page says so.

1. The applicant sees the officer's words, "Income proof insufficient.", beside the AI suggestion, "Buy an affidavit on stamp paper."
2. One tap on "This looks wrong" records a report and gives a reference. The usual route stays open.
3. Dev team disable the advice. It disappears from the applicant's screen at once.
4. Revenue review team correct the rule. If they only update its date and keep the wording, the retest fails and approval is not offered.
5. After a real correction, the retest passes and Revenue approves the new version. The applicant then sees a question for the officer, not the affidavit.

Reported advice cannot be used to resubmit an application.

## No automatic submission

- A chosen photo or PDF is previewed on the device. The page makes no network requests.
- A question is sent only after "Send question" and then "Yes, send it".
- "Confirm and resubmit" stays disabled until the applicant attaches a file or writes the corrected entry, and ticks the required checks.
- If staff withdraw a rule while the applicant is confirming, the resubmission is blocked.

## Failures found and fixed

Two independent review rounds tested the prototype. The first refused sign-off and listed 17 faults. The second approved the main journeys and found further faults. The main ones, now fixed:

| Fault | Fix |
|---|---|
| A second request inside one remark could be missed | Every word of a remark must be understood, or Sudhaar asks the officer |
| A rule version that had not been retested could be approved | Only the version that passed can be approved |
| After reporting advice, the applicant could not follow the officer's reply | Only the reported rule version is blocked |
| Switching language could send the AI draft in place of the applicant's edit | The edited text is kept, shown before sending, and sent |
| Common ways of naming a fee, date or document were not blocked | The check covers more wording and blocks any number |
| An incomplete AI answer caused an error | The advice is withheld |
| Reported advice could still be used to resubmit | Resubmission is blocked |
| A second question opened with an empty confirmation box | Each question starts clean, and earlier exchanges stay visible |
| Keyboard focus was lost after some buttons | Focus moves to the result |
| At a Seva Kendra, withheld replies gave no reason | The reason is shown and logged for staff |

After the second review, the faults above were retested with new automated tests. The reviewers did not run a third round. Version 2 came later. It added the empty start, any remark, the tehsil office, file attachment and the help page. Version 3 added the trained remark reader, the step-by-step checks, the test applications, rules from repeated answers and the side-by-side view, and redesigned every screen. Version 4 replaced the look of version 3, put the answer beside the remark on the first page, and added small animations, which are switched off for people who ask their device for less motion. The automated tests were extended each time and all were repeated, but no independent reviewer has tested versions 2 to 4.

## Remaining limitations

- The word lists cannot cover every cost, document or date, so do not claim that Sudhaar blocks all unsafe wording.
- The remark reader will put some real remarks in the wrong kind. Its accuracy on income certificate remarks is unknown.
- The prototype treats some clear remarks as unclear. This is safe, but it adds a question for the officer.
- Names written without a title are not removed before the AI step.
- The clarity warning in the office uses the same word lists. It will flag some replies that a person would understand.
- A fluent speaker has not reviewed the Marathi.
- No screen reader, physical phone or real applicant was involved in testing.
- Reviewers cannot dismiss a mistaken report.
- The outage timer lasts only for the open session.
