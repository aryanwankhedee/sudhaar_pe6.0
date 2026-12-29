# v1: Sudhaar

The first demo shows Sudhaar on its own. It opens on a list of returned applications, and Sudhaar appears under the officer's remark. It is kept as it was (build 4.3). The current demo is [v2, Sudhaar in Aaple Sarkar](../v2-aaple-sarkar/README.md).

**[Open the live demo](https://claude.ai/artifact/QBukw9DSUUrdfjRRxoewF6)**, or download [`Sudhaar-v1.html`](Sudhaar-v1.html) and double-click it.

> A team's proposal, not the official portal, and not connected to it. Use made-up details. Everything typed stays in the browser tab.

![Side by side: the applicant's phone and the tehsil office](../../docs/screenshots/v1/19-side-by-side.jpg)

## What to try

**One full round, on one screen:** press *Side by side*. The applicant's phone is on the left and the staff screen on the right.

1. On the phone, open **IC-103**. The officer's remark is already on the application, and Sudhaar opens under it.
2. Sudhaar writes one short question and lists three things that may be true of the document. Tick one, and the question is rewritten around it. Send it.
3. The question arrives on the staff screen. Type a rough reply such as `old proof` and see the warning. Then pick *A different or extra document* and name it. The AI words the message from that choice, and the officer can change it. Send it. The answer appears on the phone.
4. Attach a photo and answer the five questions about it, then confirm and resubmit. The office can return it again, or accept it at each desk until the certificate is issued.

**A repeated answer becomes a rule:** when officers give the same answer to one remark at least six times, *Review team* can draft a rule from it. To see this, add and answer six applications with the remark `not clear view.` Draft a rule from it, run the tests, name the order it rests on and approve it. The next applicant with that remark sees the instruction without asking.

**Any other remark:** press *Add an application* under the list. The rest of a common remark shows faintly as you type, and Tab or a tap accepts it. The answer opens beside it.

| Try this remark | What happens |
|---|---|
| Page is cut off. Send the full page. | The words are explained, and a current rule must support the correction |
| C01: Unreadable scan | The fixed instruction for that code appears. AI is not used |
| Talathi report pending | The question asks who has to arrange the report |
| Bottom of 7/12 cut and not signed by talathi | Two problems, so one short question for each |
| नाव जुळत नाही. | The question asks where the name does not match |

**Reading in the other language:** every application has a small *English | मराठी* switch. It changes the remark, question and replies for the person reading, in the office, the review team, the Seva Kendra and on the applicant's side. The original wording stays underneath.

*How it decides* shows each step for any remark, including what the AI took it to be about.

| Section | What it covers |
|---|---|
| Applicant | A remark box that completes common remarks, an answer that opens beside it, checks before asking, question, correction, photo check, dates, history, one-page slip, and help with documents, fee, time limit and appeals |
| Seva Kendra | An operator helps on a shared computer: permission, reading aloud, SMS choice, slip, clearing the screen |
| Tehsil office | Work queue with search and filters, help with wording a reply, a view of what the applicant will see, and undo |
| Review team | Which remarks cause the most questions, rules drafted from repeated answers, reports of wrong advice, failed checks and tests. English only |
| Side by side | The applicant's phone and a staff screen together |

*Text size*, at the top right, also has a stronger contrast setting. *Listen* reads a remark aloud on devices that have a voice for that language.

### Example applications

Three made-up cases. *Remove the examples*, at the foot of every page, takes them out.

| Application | What it shows |
|---|---|
| IC-103 | An unclear remark |
| IC-118 | A Marathi remark and question waiting at the tehsil office, for the language switch and the reply form |
| IC-105 | Wrong advice. Press *This looks wrong*, then open **Review team**, *Reports*, and work through the steps |

In IC-105 one safety check is switched off on purpose. The same examples open at a Seva Kendra. For an expired rule, type `C07: Attachment needs correction`. *Clear what I entered* returns to the start. So does reloading the page.

[All v1 screenshots](../../docs/screenshots/v1) · [Back to the main page](../../README.md)
