import test from 'node:test';
import assert from 'node:assert/strict';
import {buildQueue} from '../src/queue.js';

const a = {id:'A', sentAt:10, replyBy:30};
const b = {...a, id:'B'};
const reply = {id:'r1', checkInId:'A', at:20, type:'reply'};
const review = {id:'v1', checkInId:'A', at:25, type:'review', replyId:'r1'};
const attempt = {id:'o1', checkInId:'A', at:31, type:'outreach'};
const row = (events, time = 40) => buildQueue([a], events, time)[0];

test('empty snapshot and future check-ins are absent', () => {
  assert.deepEqual(buildQueue([], [], 0), []);
  assert.deepEqual(buildQueue([a], [reply], 9), []);
});
test('waiting becomes overdue exactly at the deadline', () => {
  assert.equal(row([], 29).status, 'waiting');
  assert.deepEqual(row([], 30), {id:'A', status:'overdue', replyBy:30, attempts:0,
    replyCount:0, pendingIds:[], actionSince:30});
});
test('unanswered outreach stays visible and retries count once', () => {
  assert.equal(row([attempt, {...attempt}]).attempts, 1);
  assert.equal(row([attempt]).status, 'overdue');
});
test('a late reply enters review even after outreach', () => {
  assert.equal(row([attempt, {...reply, at:37}]).actionSince, 37);
  assert.equal(row([attempt, {...reply, at:37}]).status, 'review');
});
test('historical snapshots ignore future events', () => {
  const events = [review, reply, attempt];
  assert.equal(row(events, 19).status, 'waiting');
  assert.equal(row(events, 20).status, 'review');
  assert.equal(row(events, 25).status, 'reviewed');
  assert.equal(row(events, 25).attempts, 0);
});
test('an unacknowledged reply reopens the item, even with an older timestamp', () => {
  for (const at of [19, 25, 37]) {
    const result = row([reply, review, {...reply, id:'r2', at}]);
    assert.equal(result.status, 'review');
    assert.deepEqual(result.pendingIds, ['r2']);
  }
});
test('order, exact retries and duplicate acknowledgements do not affect the queue', () => {
  const events = [review, reply, {...reply, id:'r2', at:22}, attempt];
  assert.deepEqual(row(events), row([...events].reverse().concat(events, {...review,id:'v2'})));
});
test('unreviewed IDs have a reproducible order', () => {
  assert.deepEqual(row([reply, {...reply, id:'q'}, {...reply,id:'z',at:12}]).pendingIds,
    ['z','q','r1']);
});
test('actionable items are ordered by time, then waiting, then reviewed', () => {
  const checks = [b, a, {...a,id:'C',replyBy:55}, {...a,id:'D'}, {...a,id:'E'}];
  const events = [reply, review, {...reply,checkInId:'E',id:'e',at:15}];
  assert.deepEqual(buildQueue(checks,events,40).map(r => r.id), ['E','B','D','C','A']);
});
test('input is never modified and identifier names cannot shadow object keys', () => {
  const input = Object.freeze([Object.freeze({...a,id:'__proto__'})]);
  assert.equal(buildQueue(input,[],20)[0].id, '__proto__');
  assert.equal(row(Object.freeze([Object.freeze(reply)])).replyCount, 1);
});
test('refuses different events sharing the same ID', () => {
  assert.throws(() => row([reply, {...reply,at:21}]), /Conflicting/);
  assert.throws(() => row([reply, {...reply,type:'outreach'}]), /Conflicting/);
});
test('review must match an existing reply on the same check-in', () => {
  for (const events of [[review], [reply,{...review,at:19}], [reply,{...review,checkInId:'B'}],
    [attempt,{...review,at:32,replyId:'o1'}]]) {
    assert.throws(() => buildQueue([a,b],events,40), /matching reply/);
  }
});
test('rejects unexpected data without echoing it in errors', () => {
  const secret = 'PRIVATE_TEST_MARKER';
  for (const event of [{...reply,body:secret},{...reply,phone:secret},null,{},42]) {
    assert.throws(() => row([event]), e => e instanceof TypeError && !e.message.includes(secret));
  }
});
test('rejects invalid windows, wrong types, malformed IDs and duplicate rows', () => {
  for (const input of [[a,a],[{...a,sentAt:31}],[{...a,id:''}],[{...a,id:'abc def'}],
    [{...a,replyBy:Infinity}],[{...a,id:'a'.repeat(81)}],null]) {
    assert.throws(() => buildQueue(input,[],40),TypeError);
  }
  for (const time of [-1,NaN,2.5,'2026',undefined]) {
    assert.throws(() => buildQueue([a],[],time), TypeError);
  }
});
test('rejects orphan events, invalid types and events before delivery', () => {
  for (const changes of [{at:9},{type:'unknown'},{checkInId:'Z'},{id:null}])
    assert.throws(() => row([{...reply,...changes}]),TypeError);
});
