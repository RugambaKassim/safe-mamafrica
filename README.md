# Safe Mama Africa · SMS follow-up queue

**Which check-ins have gone unanswered, and which replies still need a human review?**

This standalone JavaScript module builds a work list for a staff dashboard using only event metadata. It was designed around postpartum follow-up in Rwanda, where a mother can reply by SMS from a basic phone. A new reply always brings a check-in back to the team's attention, even if an earlier reply was already reviewed.

This is an early software prototype. The demo uses fictional records. It does not send messages, handle patient data, score symptoms, determine urgency or confirm that care was delivered. The queue is chronological. No clinical use has been validated.

## Run it locally

Use Node.js 20 or later. There are no package dependencies or API keys.

```sh
git clone https://github.com/RugambaKassim/safe-mamafrica.git
cd safe-mamafrica
npm test
npm run demo
```

Open the generated **follow-up.html** in a modern browser. The demo is self-contained and makes no network requests. Reloading resets it.

1. Log an attempt on SMS-01. It stays open because the recipient has not replied.
2. Simulate two replies. Mark one reviewed. One reply remains pending.
3. Review the second reply. Select **Reviewed**, then simulate another reply. The item returns to **Needs attention**.
4. Advance the clock by one hour. SMS-03 reaches its deadline.

## Use the module

From the repository root, run this in a JavaScript module or with `node --input-type=module`.

```js
import {buildQueue} from './src/queue.js';

const sentAt = Date.parse('2026-01-05T08:00:00Z');
const replyBy = Date.parse('2026-01-05T10:00:00Z');
const checkIns = [{id: 'C1', sentAt, replyBy}, {id: 'C2', sentAt, replyBy}];
const events = [
  {id: 'R1', type: 'reply', checkInId: 'C2', at: sentAt + 60_000}
];

const rows = buildQueue(checkIns, events, replyBy);
console.log(rows.map(row => [row.id, row.status]));
// [['C2', 'review'], ['C1', 'overdue']]
```

### Input contract

Pass a complete snapshot and an explicit evaluation time. All timestamps are nonnegative integer Unix milliseconds. IDs are opaque strings of 1–80 ASCII letters, digits, underscores or hyphens. Generate IDs independently of names, phone numbers and medical record numbers.

| Record | Required fields | Meaning |
| --- | --- | --- |
| Check-in | id, sentAt, replyBy | One outgoing check-in with a deadline later than its send time |
| Reply | id, checkInId, type = reply, at | One incoming response, with no message body |
| Review | id, checkInId, type = review, at, replyId | A staff member acknowledged this specific reply |
| Outreach | id, checkInId, type = outreach, at | One additional attempt to make contact |

Check-in IDs must be unique. Each event must have a globally unique ID within the snapshot. Delivering an identical event twice is safe. Reusing its ID with changed data throws a TypeError. Reviews must point to a matching reply on the same check-in at or before review time. Out-of-order arrays are accepted.

The entire input is validated, including future records. Extra fields, missing references and invalid times throw a TypeError. Future events and future check-ins are excluded from the result. Handle validation errors explicitly in your integration. A failed computation must never be displayed as an empty queue.

### Output

Each result includes id, status, replyBy, attempts, replyCount, pendingIds and actionSince.

| Status | Condition | actionSince |
| --- | --- | --- |
| review | At least one unreviewed reply | Oldest pending reply time |
| overdue | Zero replies and the deadline has arrived | Deadline |
| waiting | Zero replies before the deadline | null |
| reviewed | Every received reply has been acknowledged | null |

Rows needing attention come first, oldest action first. Waiting rows follow, then reviewed rows. Ties use the check-in ID. Each review covers only its referenced reply. Outreach never clears an item. A reviewed reply records acknowledgement only. The library has no clinical resolution or case closure function.

## Scope and reuse

This repository contains the queue, its tests and a simulated staff interface. It is independent of the full Safe Mama Africa application. There is no messaging gateway, live database, patient registration, deployment or AI model here. All example timing windows are arbitrary demonstration values.

Use only synthetic records in this repository. See [privacy and limitations](SECURITY.md) and [contribution guide](CONTRIBUTING.md).

Maintained by Kassim Rugamba. Distributed under the [MIT License](LICENSE).
