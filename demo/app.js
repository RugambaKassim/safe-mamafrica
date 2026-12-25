// Runs in the same module as buildQueue in the generated demo.
const el = id => document.getElementById(id);
const hour = 3600000;
const start = Date.UTC(2026, 0, 5, 10);
const checks = [7, 10, 11, 8, 12].map((h, i) => ({
  id: 'SMS-0' + (i + 1), sentAt: start - 5 * hour, replyBy: start + (h - 10) * hour
}));
const labels = {waiting:'Waiting', overdue:'No reply', review:'Needs review', reviewed:'Reviewed'};
let now, log, filter;
function record(type, checkInId, at, replyId) {
  const event = {id:'event-' + log.length, checkInId, type, at};
  if (type === 'review') event.replyId = replyId;
  log.push(event);
}
function resetDemo() {
  now = start;
  filter = 'all';
  log = [];
  record('reply', 'SMS-02', start - hour);
  record('reply', 'SMS-04', start - 3 * hour);
  record('review', 'SMS-04', start - hour, 'event-1');
  draw('Try a late reply on SMS-01 or advance the clock to see SMS-03 become overdue.');
}
function clock(t) {
  return 'Day ' + (1 + Math.floor((t - start + 10 * hour) / (24 * hour))) +
    ' · ' + new Date(t).toISOString().slice(11,16);
}
function act(row, type) {
  const target = type === 'review' ? row.pendingIds[0] : undefined;
  record(type, row.id, now, target);
  const notes = {
    reply:'New simulated reply awaiting review.',
    outreach:'Contact attempt recorded. This check-in stays open.',
    review:'One reply marked as reviewed.'
  };
  draw(row.id + ' · ' + notes[type]);
  const next = el(row.id)?.querySelector('button') || el(filter);
  next.focus({preventScroll:true});
}
function draw(note) {
  const rows = buildQueue(checks, log, now);
  el('time').textContent = clock(now);
  const groups = {
    all:rows, action:rows.filter(r => r.actionSince !== null),
    done:rows.filter(r => r.status === 'reviewed')
  };
  const titles = {all:'All', action:'Needs attention', done:'Reviewed'};
  for (const key of Object.keys(groups)) {
    el(key).textContent = titles[key] + ' (' + groups[key].length + ')';
    el(key).setAttribute('aria-pressed', String(key === filter));
  }
  el('rows').replaceChildren();
  if (!groups[filter].length) el('rows').innerHTML = '<p class="empty">No check-ins in this view.</p>';
  for (const row of groups[filter]) {
    const article = document.createElement('article');
    article.id = row.id;
    article.innerHTML = '<div><strong></strong><small></small></div><div><span></span><small></small></div>' +
      '<div>Reply deadline<small></small></div><div class="actions"></div>';
    article.querySelector('strong').textContent = row.id;
    const [attempts, detail, deadline] = article.querySelectorAll('small');
    attempts.textContent = row.attempts + (row.attempts === 1 ? ' attempt' : ' attempts');
    const pill = article.querySelector('span');
    pill.className = 'pill ' + row.status;
    pill.textContent = labels[row.status];
    detail.textContent = row.status === 'review' ? row.pendingIds.length + ' pending' :
      row.status === 'overdue' ? 'Deadline passed' :
      row.status === 'waiting' ? 'Within window' : 'All replies seen';
    deadline.textContent = clock(row.replyBy);
    function button(type, label, primary) {
      const btn = document.createElement('button');
      btn.textContent = label;
      btn.setAttribute('aria-label', label + ' for ' + row.id);
      if (primary) btn.className = 'primary';
      btn.onclick = () => act(row, type);
      article.querySelector('.actions').append(btn);
    }
    if (row.status === 'review') button('review', 'Mark reviewed', true);
    if (row.status === 'overdue') button('outreach', 'Log attempt', true);
    button('reply', 'Simulate reply', false);
    el('rows').append(article);
  }
  el('message').textContent = note;
}
for (const key of ['all', 'action', 'done']) el(key).onclick = () => {
  filter = key;
  draw('Showing ' + el(key).textContent.toLowerCase() + '.');
};
el('advance').onclick = () => {
  now += hour;
  draw('Demo clock advanced by one hour.');
};
el('reset').onclick = resetDemo;
resetDemo();
