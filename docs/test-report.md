# Product and safety test report

Prototype version 2.0.0, tested on 26 December 2026.

## Summary

| Check | Result |
|---|---|
| Engine and workflow tests (`npm test`) | 148 of 148 passed, including all 60 rule tests |
| Interface regression tests (`npm run test:regressions`) | 15 of 15 passed |
| Click-through of every journey at 1366 × 768 and 390 × 844 (`npm run test:ui`) | Passed, with no page errors, network requests or sideways scrolling |
| The same journeys at 360 × 740 | Passed, with no sideways scrolling |
| Text contrast of at least 4.5 to 1 on every screen of those journeys | Passed |
| **Recovery from incorrect advice** | **Confirmed**, online and at a Seva Kendra |
| **No automatic submission** | **Confirmed**. Sending a question and resubmitting an application each need the applicant's own confirmation |

The AI is simulated, so these results describe the prototype's rules and screens. They are not a measure of model accuracy and not a pilot result.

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
| It opens with no applications and leaves nothing behind after a reload | Passed |
| Any typed remark leads to a question or to a rule that fits. Odd input gives no advice | Passed for every tested remark, in all six parts of the form |
| A drafted question names a document only if the officer did | Passed |
| A vague office reply is flagged before it is sent | Passed |
| An exact office answer leads to that document, entry or visit without AI | Passed |
| The office cannot accept an application before a correction or a visit | Passed |
| A second return keeps earlier questions and replies, and drops the old file | Passed |
| A chosen file stays on the device | Passed. The page made no network request |
| A shared computer never lists earlier applicants | Passed |
| Typed text is shown as text, never run as code | Passed |
| The pages work on a narrow screen | Passed, including Marathi at 360 px |

## Recovery from incorrect advice

The prototype includes one deliberate failure. A sample rule is out of date, but its record looks current. The cost and document check would normally block it, so that check is switched off for this case only. It exists only in the example applications, and the page says so.

1. The applicant sees the officer's words, "Income proof insufficient.", beside the AI suggestion, "Buy an affidavit on stamp paper."
2. One tap on "This looks wrong" records a report and gives a reference. The usual route stays open.
3. Portal staff disable the advice. It disappears from the applicant's screen at once.
4. Revenue staff correct the rule. If they only update its date and keep the wording, the retest fails and approval is not offered.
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

After the second review, the faults above were retested with new automated tests. The reviewers did not run a third round. Version 2 came later. It added the empty start, any remark, the tehsil office, file attachment and the help page. The automated tests were extended for these and all were repeated, but no independent reviewer has tested version 2.

## Remaining limitations

- The word lists cannot cover every cost, document or date, so do not claim that Sudhaar blocks all unsafe wording.
- The prototype treats some clear remarks as unclear. This is safe, but it adds a question for the officer.
- Names written without a title are not removed before the simulated AI step.
- The clarity warning in the office uses the same word lists. It will flag some replies that a person would understand.
- A fluent speaker has not reviewed the Marathi.
- No screen reader, physical phone or real applicant was involved in testing.
- Reviewers cannot dismiss a mistaken report.
- The outage timer lasts only for the open session.
