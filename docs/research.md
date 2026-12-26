# How the income certificate process works

What the published sources say, and how Sudhaar uses it. All sources were read on 26 December 2026.

## Facts used in the portal

| Fact | Source | Where it is used |
|---|---|---|
| Three desks check each application in turn: tehsil clerk, Awwal Karkun, Nayab Tahsildar | 1 | Tracker on every application, and the tehsil office section |
| Each desk checks the form, attachments and payment, and can return the application with remarks | 1 | "Returned here" on the tracker, and *Return it again* in the office |
| The applicant resubmits as per the remarks, and it goes on from there | 1 | Correction and resubmission |
| A digitally signed certificate is downloaded from the portal | 1 | Last step |
| Fee ₹20, notified time 15 days, designated officer Nayab Tahsildar | 1 | Help page and dates panel |
| Lists of accepted identity, address and age proofs | 1 | Checklist shown beside a remark about that document |
| **No list of accepted income proofs** | 1 | The checklist panel says so, and Sudhaar asks the officer |
| Acknowledgement with a number and time limit. Time runs from a complete application | 2, s. 5 | Help page and dates panel |
| A rejection needs written reasons | 2, s. 5 | Help page |
| First appeal to the Tahsildar and second to the Sub-Divisional Officer | 1 | Help page |
| Appeal time limits: 30 days, then 30 days after the order or 45 days without one, then 60 days to the Commission | 2, ss. 9 and 18 | Help page, with dates worked out for the open application |
| Helpline 1800 120 8040 | 3 | Help page |

## Notified services

The *Services* page lists eight Revenue Department services with the time limit, the officer who decides and the two appeal officers. They are copied from the [notified services list on the official portal](https://aaplesarkar.mahaonline.gov.in/en/CommonForm/ViewAllServices), read on 27 December 2026. Other Revenue services are on that list too.

The portal's public pages were read on the same day to follow its structure: service search, services by department, application tracking, Sewa Kendra and helpline. The signed-in pages were not seen, so the application file, the officer's screen and the review screen are our own design.

## What this changed

- **The gap is in the remark, not only in the applicant's reading.** The department's own checklist names no income proof, so "Income proof insufficient" cannot be resolved by reading more. Someone has to ask.
- **The office needs help too.** A vague reply only repeats the problem. The reply form offers exact choices, and warns the officer when free text does not say what to do.
- **A return costs days.** The dates panel shows days since applying, the date the certificate is needed by and what to do about a delay. The office sees urgent cases first.

## Background, not quoted in the portal

- Third-party guides describe the same common problems: unclear scans, name mismatch, wrong year, and a Talathi enquiry still pending. These shaped the topics that the drafted questions cover.
- A performance audit by the Comptroller and Auditor General reported that 57% of appeals under this law were pending in November 2021.
- District practice varies. Chandrapur's Setu branch publishes a fee of ₹33.60 and also lists a Talathi report. The portal uses the department's own figures and says that a Seva Kendra may charge more.

## Remarks officers really write

52 wordings were copied from three public lists, two of them from Maharashtra: [CET Cell admissions 2022-23](https://static.collegedekho.com/media/uploads/2022/10/05/provisional-on-hold-list.pdf), [MCAER admissions 2014-15](https://agriadmission13.wordpress.com/wp-content/uploads/2014/07/provisional-rejection-list2.pdf) and [Nagaland scholarships 2023-24](https://highereducation.nagaland.gov.in/wp-content/uploads/2017/07/PMSST-REJECTED-LIST-2023-24.pdf). They are about admissions and scholarships, not income certificates. Names and numbers were not copied.

They are short and often misspelt: "date not vailed", "not clear view.", "certificate not uploded". Almost all name a problem without the correction. With the starting rules, 51 of the 52 lead to a question and one to an instruction.

The lists are kept for testing and were not used to train the remark reader. See [`data/published-remarks.csv`](../data/published-remarks.csv).

## Scale

- [Thane district](https://thane.nic.in/en/citizen-service-details/) lists 186,779 income certificate applications received, 184,428 disposed of and 2,351 pending. The page does not give the period.
- [Deccan Chronicle](https://www.deccanchronicle.com/nation/implementation-gaps-in-maharashtras-digital-governance-19-lakh-applications-pending-2013584) reported on 13 December 2026 that 19,50,905 applications of all kinds were pending on 31 March 2025, with 2,71,17,640 received in 2024-25.

These give a sense of volume. They do not say how many were returned for correction, so the portal does not quote them.

## How the screens were designed

| Finding | Source | What Sudhaar does |
|---|---|---|
| Ask only for what is needed | [GOV.UK question pages](https://design-system.service.gov.uk/patterns/question-pages/) | The remark comes first and is answered at once. Only the application number is also required. Dates are optional and folded away |
| Tell people what happens next | [GOV.UK confirmation pages](https://design-system.service.gov.uk/patterns/confirmation-pages/) | The next step is the heading of every application |
| India's own design system asks for resizable text, strong contrast and several languages | [UX4G accessibility](https://www.ux4g.gov.in/foundations/accessibility) | *Text size* menu, stronger contrast, English and Marathi throughout |
| In a Bengaluru test of mobile banking, none of 20 people with low literacy finished the task on a text screen, 13 of 18 did by voice and all 20 did with pictures | [Medhi and others, ACM Transactions on Computer-Human Interaction, 2011 (PDF)](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf) | Drawn examples of a good and a bad photo, *Listen* beside each remark, and the Seva Kendra route |

The portal pages around Sudhaar follow the published process, not the look of Aaple Sarkar. No emblem, logo, photo or sign-in form is used, and a line at the top of every page says that it is not the official portal.

## Not known

- How remarks on returned income certificates are worded, and how often each problem occurs. No public data was found. The closest are the published lists below.
- How the 15 days are counted when an application is returned. The help page tells applicants to ask the office.

## Sources

1. [Revenue Department: fees, procedure and document checklist, income certificate (PDF)](https://aaplesarkar.mahaonline.gov.in/pdf/Fees%2C%20Procedure%2C%20Checklist_Income%20Certificate.pdf)
2. [Maharashtra Right to Public Services Act, 2015 (PDF)](https://prsindia.org/files/bills_acts/acts_states/maharashtra/2015/2015MH31.pdf)
3. [Chandrapur district administration: Setu branch](https://chanda.nic.in/en/setu-branch/)
