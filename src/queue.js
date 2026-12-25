// All times are integer Unix milliseconds. No wall clock, storage or network.
function check(condition, message) {
  if (!condition) throw new TypeError(message);
}

function isTime(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000;
}

function isId(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value);
}

function fields(record, keys) {
  check(record && typeof record === 'object' && !Array.isArray(record) &&
    Object.keys(record).length === keys.length &&
    keys.every(key => Object.hasOwn(record, key)), 'Unexpected or missing fields');
}

function compareId(a, b) {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

function byTime(a, b) {
  return a.at - b.at || compareId(a, b);
}

/**
 * Rebuild a queue from a complete snapshot. See README for schemas.
 * Reviews acknowledge specific replies so late arrivals cannot be hidden.
 * @param {Array<{id:string, sentAt:number, replyBy:number}>} checkIns
 * @param {Array<{id:string, checkInId:string, type:string, at:number, replyId?:string}>} events
 * @param {number} asOf
 */
export function buildQueue(checkIns, events, asOf) {
  check(Array.isArray(checkIns) && Array.isArray(events) && isTime(asOf),
    'Expected two arrays and an asOf time in milliseconds');
  const cases = new Map();
  for (const item of checkIns) {
    fields(item, ['id', 'sentAt', 'replyBy']);
    check(isId(item.id) && !cases.has(item.id), 'Invalid or duplicate check-in ID');
    check(isTime(item.sentAt) && isTime(item.replyBy) && item.replyBy > item.sentAt,
      'Invalid check-in window');
    cases.set(item.id, {item, replies: [], reviewed: new Set(), attempts: 0});
  }

  // Validate the entire snapshot first. A retry with different data is ambiguous.
  const unique = new Map();
  for (const event of events) {
    const keys = ['id', 'checkInId', 'type', 'at'];
    if (event?.type === 'review') keys.push('replyId');
    fields(event, keys);
    check(isId(event.id) && isId(event.checkInId) &&
      ['reply', 'review', 'outreach'].includes(event.type), 'Invalid event');
    const row = cases.get(event.checkInId);
    check(row && isTime(event.at) && event.at >= row.item.sentAt,
      'Unknown check-in or invalid event time');
    const previous = unique.get(event.id);
    check(!previous || keys.every(key => previous[key] === event[key]),
      'Conflicting event ID');
    unique.set(event.id, event);
  }

  for (const event of unique.values()) {
    const row = cases.get(event.checkInId);
    if (event.type === 'review') {
      const reply = unique.get(event.replyId);
      check(isId(event.replyId) && reply?.type === 'reply' &&
        reply.checkInId === event.checkInId && reply.at <= event.at,
        'Review needs a matching reply at or before its timestamp');
      if (event.at <= asOf) row.reviewed.add(reply.id);
    } else if (event.at <= asOf) {
      if (event.type === 'reply') row.replies.push(event);
      else row.attempts++;
    }
  }

  const queue = [];
  for (const {item, replies, reviewed, attempts} of cases.values()) {
    if (item.sentAt > asOf) continue;
    const pending = replies.filter(r => !reviewed.has(r.id)).sort(byTime);
    let status = asOf >= item.replyBy ? 'overdue' : 'waiting';
    if (replies.length) status = pending.length ? 'review' : 'reviewed';
    queue.push({
      id: item.id, status, replyBy: item.replyBy, attempts,
      replyCount: replies.length, pendingIds: pending.map(r => r.id),
      actionSince: pending[0]?.at ?? (status === 'overdue' ? item.replyBy : null)
    });
  }

  // Chronological work list, with no clinical interpretation of reply content.
  return queue.sort((a, b) => {
    if (a.actionSince !== null && b.actionSince !== null)
      return a.actionSince - b.actionSince || compareId(a, b);
    if (a.actionSince !== null) return -1;
    if (b.actionSince !== null) return 1;
    return Number(a.status === 'reviewed') - Number(b.status === 'reviewed') ||
      a.replyBy - b.replyBy || compareId(a, b);
  });
}
