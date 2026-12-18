import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const KEY = 'discipline-app-v1';
const COLORS = ['#B7E332', '#CDBFF2', '#F2C14E', '#9AD1C8', '#F4A9B8', '#A8C3F0', '#F6F1E7'];
const ICONS = ['◎', '▦', '✎', '⚑', '♥', '⬢', '✦', '☰'];
const ROLES = ['Student', 'Founder', 'Freelancer', 'Job Seeker', 'Employee'];
const AREAS = ['Study', 'Business', 'Personal', 'Work', 'Client Hunting', 'Health'];
const TYPES = ['Assignment', 'Submission', 'Quiz or Exam', 'Meeting', 'Client Work', 'Personal', 'Custom'];
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const dstr = (d) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const today = () => dstr(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return dstr(d); };
const fmtDate = (s) => new Date(s + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

function defaultState() {
  return {
    onboarded: false, name: '', roles: [], areas: [], subjects: [], focusStart: '20:00', focusEnd: '23:00', reward: '',
    categories: [], tasks: [], blocks: [], log: [], urges: [], reports: {}, notifications: [],
    settings: { intensity: 'Strict', quietStart: '23:30', quietEnd: '07:00' },
    points: 0, snoozes: {},
  };
}
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return { ...defaultState(), ...JSON.parse(raw) }; } catch (e) { /* ignore */ }
  return defaultState();
}

// ---------- recurrence ----------
function occursOn(task, date) {
  if (task.paused || task.ended) return false;
  const start = task.startDate || task.deadline;
  if (!start || date < start) return false;
  if (task.endDate && date > task.endDate) return false;
  const dow = new Date(date + 'T12:00:00').getDay();
  switch (task.repeat) {
    case 'Daily': return true;
    case 'Weekdays': return dow >= 1 && dow <= 5;
    case 'Specific days': return (task.days || []).includes(dow);
    case 'Until date': return true;
    default: return date === (task.deadline || start);
  }
}
function occStatus(task, date) {
  const o = (task.occurrences || {})[date];
  if (o) return o.status;
  if (date < today() && occursOn(task, date)) return 'missed';
  return 'pending';
}
function nextDue(task) {
  for (let i = 0; i < 370; i++) { const d = addDays(today(), i); if (occursOn(task, d) && occStatus(task, d) === 'pending') return d; }
  return null;
}
function isOverdue(task) {
  if (task.repeat === 'One time') return task.deadline && task.deadline < today() && occStatus(task, task.deadline) !== 'done';
  const start = task.startDate || task.deadline;
  if (!start) return false;
  for (let d = start; d < today(); d = addDays(d, 1)) if (occursOn(task, d) && occStatus(task, d) === 'missed') return true;
  return false;
}
const prioPts = (t) => ({ Urgent: 60, High: 45, Medium: 30, Low: 15 }[t.priority] || 30) + Math.min(30, Math.round((t.effort || 30) / 3));

// ---------- native / browser notifications ----------
async function notifyNative(title, body) {
  try {
    if (window.AndroidBridge) { window.AndroidBridge.notify(title, body); return; }
    if (Capacitor.isNativePlatform()) {
      const perm = await LocalNotifications.requestPermissions();
      if (perm.display === 'granted') {
        await LocalNotifications.schedule({ notifications: [{ id: Math.floor(Math.random() * 2000000000), title, body, schedule: { at: new Date(Date.now() + 1000) } }] });
      }
      return;
    }
  } catch (e) { /* fall through */ }
  try {
    if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body, icon: 'icons/icon.svg' });
  } catch (e) { /* ignore */ }
}
async function scheduleNativeReminder(task) {
  try {
    if (!task.reminderTime) return;
    if (!window.AndroidBridge && !Capacitor.isNativePlatform()) return;
    if (!window.AndroidBridge) {
      const perm = await LocalNotifications.requestPermissions();
      if (perm.display !== 'granted') return;
    }
    const lead = { 'At time': 0, '15 minutes before': 15, '1 hour before': 60, 'Morning of': 0 }[task.reminderLead] || 0;
    const notes = [];
    for (let i = 0; i < 14; i++) {
      const d = addDays(today(), i);
      if (!occursOn(task, d)) continue;
      const at = new Date(d + 'T' + (task.reminderLead === 'Morning of' ? '08:00' : task.reminderTime) + ':00');
      at.setMinutes(at.getMinutes() - lead);
      if (at > new Date()) notes.push({ id: Math.floor(Math.random() * 2000000000), title: task.title, body: 'Due ' + fmtDate(d) + (task.priority === 'High' || task.priority === 'Urgent' ? '. High priority. No excuses.' : ''), schedule: { at } });
    }
    if (notes.length && window.AndroidBridge) notes.forEach((n) => window.AndroidBridge.schedule(n.id, n.title, n.body, n.schedule.at.getTime()));
    else if (notes.length) await LocalNotifications.schedule({ notifications: notes });
  } catch (e) { /* ignore */ }
}

export default function App() {
  const [s, setS] = useState(load);
  const [view, setView] = useState('today');
  const [sheet, setSheet] = useState(null); // add | task | block | habit | category | catdetail | notifs | settings | rewards | records
  const [editTask, setEditTask] = useState(null);
  const [editCat, setEditCat] = useState(null);
  const [catId, setCatId] = useState(null);
  const [lock, setLock] = useState(null); // {kind:'block'|'task', id, date}
  const first = useRef(true);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage unavailable, keep running */ } }, [s]);
  const up = (fn) => setS((p) => { const n = structuredClone(p); fn(n); return n; });

  // generate today's blocks once onboarded
  useEffect(() => {
    if (!s.onboarded) return;
    const t = today();
    if (s.blocks.some((b) => b.date === t)) return;
    up((n) => {
      const cats = n.categories;
      const mk = (title, catName, mins, type, pts) => ({ id: uid(), date: t, title, categoryId: (cats.find((c) => c.name === catName) || cats[0] || {}).id, minutes: mins, type, points: pts, status: 'pending' });
      const weak = n.subjects.find((x) => x.weak) || n.subjects[0];
      const list = [];
      list.push(mk('Plan and Phone Parking', n.areas[0], 10, 'focus', 10));
      if (n.areas.includes('Study')) list.push(mk('Study: ' + (weak ? weak.name : 'weakest subject'), 'Study', 50, 'focus', 50));
      n.areas.filter((a) => a !== 'Study').slice(0, 2).forEach((a) => list.push(mk(a + ' block', a, 50, 'focus', 50)));
      list.push(mk('Social slot', 'Personal', 15, 'social', 10));
      list.push(mk('Night report', 'Personal', 10, 'report', 20));
      n.blocks.push(...list);
    });
  }, [s.onboarded]);

  // notification engine
  useEffect(() => {
    if (!s.onboarded) return;
    const t = today();
    const hour = new Date().getHours();
    const fresh = [];
    const push = (key, title, body, taskId) => { if (!s.notifications.some((x) => x.key === key)) fresh.push({ id: uid(), key, title, body, taskId: taskId || null, read: false, at: Date.now() }); };
    s.tasks.forEach((task) => {
      if (occursOn(task, t) && occStatus(task, t) === 'pending') push('due-' + task.id + t, 'Due today: ' + task.title, (task.priority || 'Medium') + ' priority. Lock in and clear it.', task.id);
      const tm = addDays(t, 1);
      if (occursOn(task, tm) && occStatus(task, tm) === 'pending') push('tmr-' + task.id + t, 'Due tomorrow: ' + task.title, 'Start today and tomorrow gets easy.', task.id);
      if (isOverdue(task)) push('over-' + task.id + t, 'Overdue: ' + task.title, 'This is still open. Start it now or snooze with a reason.', task.id);
    });
    const todays = s.blocks.filter((b) => b.date === t);
    const focusDone = todays.filter((b) => b.type === 'focus').every((b) => b.status === 'done');
    if (todays.some((b) => b.type === 'social') && focusDone && todays.find((b) => b.type === 'social').status === 'pending') push('social-' + t, 'Social slot unlocked', 'You earned it. 15 minutes, timer on.');
    if (hour >= 20 && todays.some((b) => b.status === 'pending')) push('streak-' + t, 'Streak at risk', 'Blocks are still open tonight. Minimum day: one block plus night report.');
    if (hour >= 21 && !s.reports[t]) push('report-' + t, 'Night report pending', 'What did you do today, and why? Two minutes.');
    if (fresh.length) {
      up((n) => { n.notifications = [...fresh, ...n.notifications].slice(0, 80); });
      const inQuiet = () => { const now = new Date().toTimeString().slice(0, 5); const { quietStart, quietEnd } = s.settings; return quietStart > quietEnd ? (now >= quietStart || now < quietEnd) : (now >= quietStart && now < quietEnd); };
      if (!inQuiet()) fresh.slice(0, 3).forEach((f) => notifyNative(f.title, f.body));
    }
  }, [s.onboarded, s.tasks.length]);

  const t = today();
  const todaysBlocks = s.blocks.filter((b) => b.date === t);
  const todaysTasks = s.tasks.filter((task) => occursOn(task, t));
  const catOf = (id) => s.categories.find((c) => c.id === id) || { name: 'General', color: '#B7E332', icon: '◎' };
  const focusBlocks = todaysBlocks.filter((b) => b.type === 'focus');
  const socialUnlocked = focusBlocks.length > 0 && focusBlocks.every((b) => b.status === 'done');
  const doneCount = todaysBlocks.filter((b) => b.status === 'done').length + todaysTasks.filter((x) => occStatus(x, t) === 'done').length;
  const totalCount = todaysBlocks.length + todaysTasks.length;
  const streak = useMemo(() => {
    let n = 0;
    for (let i = 0; i < 365; i++) {
      const d = addDays(t, -i);
      const active = s.log.some((l) => l.date === d) || !!s.reports[d];
      if (active) n++; else if (i > 0) break;
    }
    return n;
  }, [s.log, s.reports]);
  const score = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
  const unread = s.notifications.filter((x) => !x.read).length;
  const escalated = s.tasks.filter((task) => (task.priority === 'High' || task.priority === 'Urgent') && (isOverdue(task) || (occursOn(task, t) && occStatus(task, t) === 'pending')) && !(s.snoozes[task.id] > Date.now()));

  const completeTask = (task, date) => up((n) => {
    const x = n.tasks.find((y) => y.id === task.id); if (!x) return;
    x.occurrences = x.occurrences || {};
    if (x.occurrences[date] && x.occurrences[date].status === 'done') return;
    x.occurrences[date] = { status: 'done', at: Date.now() };
    const pts = prioPts(x); n.points += pts;
    n.log.push({ id: uid(), date: t, text: 'Completed ' + x.title, points: pts });
  });
  const snoozeTask = (task) => {
    const reason = window.prompt('Snooze "' + task.title + '" for 2 hours. Why?');
    if (!reason) return;
    up((n) => { n.snoozes[task.id] = Date.now() + 2 * 3600 * 1000; n.log.push({ id: uid(), date: t, text: 'Snoozed ' + task.title + ': ' + reason, points: 0 }); });
  };

  if (!s.onboarded) return <Onboarding onDone={(data) => up((n) => { Object.assign(n, data); n.onboarded = true; })} />;

  const nextBlock = todaysBlocks.find((b) => b.status === 'pending' && (b.type !== 'social' || socialUnlocked)) || todaysBlocks.find((b) => b.status === 'pending');
  const nextTask = todaysTasks.find((x) => occStatus(x, t) === 'pending');

  return (
    <div className="app">
      {view === 'today' && (
        <>
          <div className="toprow">
            <div>
              <p className="sub">{fmtDate(t)}</p>
              <h1>{s.name ? 'Lock in, ' + s.name.split(' ')[0] : 'Lock in'}</h1>
            </div>
            <div className="flex">
              <button className="iconbtn" aria-label="Notifications" onClick={() => setSheet('notifs')}>🔔{unread > 0 && <span className="badge">{unread}</span>}</button>
              <div className="avatar">{(s.name || 'D')[0].toUpperCase()}</div>
            </div>
          </div>

          {escalated.length > 0 && (
            <div className="banner">
              <b>{escalated[0].priority} priority{isOverdue(escalated[0]) ? ' and overdue' : ''}: {escalated[0].title}</b>
              <div className="sub">This banner stays until you start, complete, or snooze with a reason.</div>
              <div className="acts">
                <button className="smallbtn" onClick={() => setLock({ kind: 'task', id: escalated[0].id, date: t })}>Start</button>
                <button className="smallbtn alt" onClick={() => completeTask(escalated[0], t)}>Complete</button>
                <button className="smallbtn alt" onClick={() => snoozeTask(escalated[0])}>Snooze with reason</button>
              </div>
            </div>
          )}

          <div className="hero">
            <Contours />
            <div className="inner">
              <div className="eyebrow">Next up</div>
              {nextBlock ? (<>
                <h2>{nextBlock.title}</h2>
                <div className="meta">{nextBlock.minutes} min · {nextBlock.points} pts{nextBlock.type === 'social' && !socialUnlocked ? ' · Locked until focus blocks are done' : ''}</div>
                <button className="primary" disabled={nextBlock.type === 'social' && !socialUnlocked} onClick={() => setLock({ kind: 'block', id: nextBlock.id, date: t })}>
                  {nextBlock.type === 'social' && !socialUnlocked ? 'Locked' : 'Lock In'}
                </button>
              </>) : nextTask ? (<>
                <h2>{nextTask.title}</h2>
                <div className="meta">Due today · {prioPts(nextTask)} pts</div>
                <button className="primary" onClick={() => setLock({ kind: 'task', id: nextTask.id, date: t })}>Lock In</button>
              </>) : (<>
                <h2>Day cleared</h2>
                <div className="meta">Everything is done. Night report, then rest.</div>
              </>)}
            </div>
          </div>

          <button className="progresspill" onClick={() => setSheet('rewards')}>
            <span><b>{doneCount}/{totalCount}</b> quests · {streak} day streak · {s.points} pts</span><span>›</span>
          </button>
          <div className="bar"><div style={{ width: score + '%' }} /></div>

          <h2>Today's quest path</h2>
          {todaysBlocks.filter((b) => !nextBlock || b.id !== nextBlock.id).map((b) => (
            <div key={b.id} className={'quest' + (b.status === 'done' ? ' done' : '') + (b.type === 'social' && !socialUnlocked ? ' locked' : '')} style={{ '--cat': catOf(b.categoryId).color }}>
              <h3>{b.title}</h3>
              <div className="meta">{b.minutes} min · {b.points} pts{b.type === 'social' && !socialUnlocked ? ' · Locked' : ''}{b.status === 'failed' ? ' · Failed, retry' : ''}</div>
              {b.status !== 'done' && <button className="notch" aria-label="Start" disabled={b.type === 'social' && !socialUnlocked} onClick={() => setLock({ kind: 'block', id: b.id, date: t })}>→</button>}
            </div>
          ))}
          {todaysTasks.map((task) => (
            <div key={task.id} className={'quest' + (occStatus(task, t) === 'done' ? ' done' : '')} style={{ '--cat': catOf(task.categoryId).color }}>
              <h3>{task.title}</h3>
              <div className="meta">{task.deadlineTime || ''} {prioPts(task)} pts{task.repeat !== 'One time' ? ' · ' + task.repeat : ''}</div>
              {(task.priority === 'High' || task.priority === 'Urgent') && <span className="tag hot">{task.priority}</span>}
              {occStatus(task, t) !== 'done' && <button className="notch" aria-label="Start" onClick={() => setLock({ kind: 'task', id: task.id, date: t })}>→</button>}
            </div>
          ))}
          {totalCount === 0 && <div className="empty">No quests yet. Tap + to add your first task.</div>}

          <Deadlines s={s} catOf={catOf} onOpen={(task) => { setEditTask(task); setSheet('task'); }} />
          <CountsHabits s={s} up={up} />
          <NightReport s={s} up={up} />
          <button className="rowline" onClick={() => {
            const urge = window.prompt('Urge logged. What pulled you?');
            if (urge !== null) up((n) => { n.urges.push({ id: uid(), date: t, text: urge || 'Unspecified', at: Date.now() }); n.points += 5; n.log.push({ id: uid(), date: t, text: 'Resisted urge: ' + (urge || ''), points: 5 }); });
          }}><span>Urge button · resist and earn 5 pts</span><span>+</span></button>
        </>
      )}

      {view === 'tasks' && <TasksView s={s} up={up} catOf={catOf} setSheet={setSheet} setEditTask={setEditTask} setEditCat={setEditCat} setCatId={setCatId} completeTask={completeTask} setLock={setLock} />}
      {view === 'week' && <WeekView s={s} catOf={catOf} />}
      {view === 'more' && (
        <>
          <h1>More</h1>
          <button className="rowline" onClick={() => setSheet('notifs')}><span>Notifications {unread ? '(' + unread + ' unread)' : ''}</span><span>›</span></button>
          <button className="rowline" onClick={() => setSheet('rewards')}><span>Rewards, points and badges</span><span>›</span></button>
          <button className="rowline" onClick={() => setSheet('records')}><span>Records</span><span>›</span></button>
          <button className="rowline" onClick={() => setSheet('settings')}><span>Settings</span><span>›</span></button>
        </>
      )}

      <nav className="nav">
        <button className={view === 'today' ? 'active' : ''} onClick={() => setView('today')}><span className="nic">◎</span>Today</button>
        <button className={view === 'tasks' ? 'active' : ''} onClick={() => setView('tasks')}><span className="nic">▦</span>Tasks</button>
        <button className="plus" aria-label="Add" onClick={() => setSheet('add')}>+</button>
        <button className={view === 'week' ? 'active' : ''} onClick={() => setView('week')}><span className="nic">☰</span>Week</button>
        <button className={view === 'more' ? 'active' : ''} onClick={() => setView('more')}><span className="nic">•••</span>More</button>
      </nav>

      {sheet === 'add' && (
        <Sheet close={() => setSheet(null)} title="Add">
          <button className="addopt" onClick={() => { setEditTask(null); setSheet('task'); }}><span className="aic">⚑</span><span><b>Task</b><span>Deadline work, one time or repeating</span></span></button>
          <button className="addopt" onClick={() => setSheet('block')}><span className="aic">◎</span><span><b>Focus Block</b><span>A timed lock-in session today</span></span></button>
          <button className="addopt" onClick={() => setSheet('habit')}><span className="aic">♥</span><span><b>Habit</b><span>A daily count you keep</span></span></button>
        </Sheet>
      )}
      {sheet === 'task' && <TaskForm s={s} up={up} task={editTask} close={() => setSheet(null)} />}
      {sheet === 'block' && <BlockForm s={s} up={up} close={() => setSheet(null)} />}
      {sheet === 'habit' && <HabitForm s={s} up={up} close={() => setSheet(null)} />}
      {sheet === 'category' && <CategoryForm s={s} up={up} cat={editCat} close={() => setSheet(null)} />}
      {sheet === 'catdetail' && <CategoryDetail s={s} up={up} catId={catId} close={() => setSheet(null)} setEditTask={setEditTask} setSheet={setSheet} completeTask={completeTask} setLock={setLock} />}
      {sheet === 'notifs' && <Notifs s={s} up={up} close={() => setSheet(null)} completeTask={completeTask} snoozeTask={snoozeTask} setLock={setLock} />}
      {sheet === 'rewards' && <Rewards s={s} streak={streak} score={score} close={() => setSheet(null)} />}
      {sheet === 'records' && <Records s={s} close={() => setSheet(null)} />}
      {sheet === 'settings' && <Settings s={s} up={up} close={() => setSheet(null)} />}
      {lock && <LockIn s={s} up={up} lock={lock} close={() => setLock(null)} completeTask={completeTask} catOf={catOf} />}
    </div>
  );
}

function Contours() {
  return (
    <svg className="contours" viewBox="0 0 520 260" preserveAspectRatio="none" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={'M-20 ' + (60 + i * 38) + ' C 110 ' + (10 + i * 38) + ', 200 ' + (120 + i * 38) + ', 330 ' + (55 + i * 38) + ' C 430 ' + (5 + i * 38) + ', 490 ' + (80 + i * 38) + ', 545 ' + (45 + i * 38)} fill="none" stroke="#2E6B4F" strokeWidth="1.6" />
      ))}
      <circle cx="452" cy="52" r="66" fill="none" stroke="#2E6B4F" strokeWidth="1.6" />
      <circle cx="452" cy="52" r="42" fill="none" stroke="#2E6B4F" strokeWidth="1.6" />
      <circle cx="452" cy="52" r="18" fill="none" stroke="#B7E332" strokeWidth="1.6" opacity=".7" />
    </svg>
  );
}
function Sheet({ title, close, children }) {
  return (
    <div className="sheetwrap" onClick={close}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="toprow"><h2>{title}</h2><button className="iconbtn" onClick={close} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}

function Onboarding({ onDone }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [roles, setRoles] = useState([]);
  const [customRole, setCustomRole] = useState('');
  const [areas, setAreas] = useState(['Study', 'Personal']);
  const [subjects, setSubjects] = useState([]);
  const [subj, setSubj] = useState(''); const [quiz, setQuiz] = useState('');
  const [start, setStart] = useState('20:00'); const [end, setEnd] = useState('23:00');
  const [reward, setReward] = useState('');
  const toggle = (list, set, v) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const finish = () => {
    const cats = areas.map((a, i) => ({ id: uid(), name: a, color: COLORS[i % COLORS.length], icon: ICONS[i % ICONS.length], weeklyTarget: 5 }));
    onDone({ name, roles: customRole ? [...roles, customRole] : roles, areas, subjects, focusStart: start, focusEnd: end, reward, categories: cats });
  };
  return (
    <div className="onb">
      <div className="eyebrow" style={{ color: '#4C7A3F' }}>Questbound</div>
      <h1>Build your system</h1>
      <p className="sub">Bound to your quest. Locked into your day.</p>
      <div className="steps">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className={i <= step ? 'on' : ''} />)}</div>
      {step === 0 && (<>
        <h2>Who are you?</h2><p className="sub">Pick every role that fits. You can be all of them at once.</p>
        <div className="field" style={{ marginTop: 16 }}><label>Your name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" /></div>
        <div className="chips">{ROLES.map((r) => <button key={r} className={'chip' + (roles.includes(r) ? ' on' : '')} onClick={() => toggle(roles, setRoles, r)}>{r}</button>)}</div>
        <div className="field" style={{ marginTop: 14 }}><label>Custom role</label><input value={customRole} onChange={(e) => setCustomRole(e.target.value)} placeholder="For example: Content Creator" /></div>
      </>)}
      {step === 1 && (<>
        <h2>Focus areas</h2><p className="sub">These become your categories.</p>
        <div className="chips" style={{ marginTop: 16 }}>{AREAS.map((a) => <button key={a} className={'chip' + (areas.includes(a) ? ' on' : '')} onClick={() => toggle(areas, setAreas, a)}>{a}</button>)}</div>
      </>)}
      {step === 2 && (<>
        <h2>Subjects</h2><p className="sub">Mark weak subjects. Add quiz or exam dates.</p>
        {subjects.map((x, i) => (
          <div key={i} className="rowline"><span>{x.name}{x.weak ? ' · weak' : ''}{x.quiz ? ' · ' + fmtDate(x.quiz) : ''}</span>
            <span className="flex"><button className="smallbtn alt" onClick={() => setSubjects(subjects.map((y, j) => j === i ? { ...y, weak: !y.weak } : y))}>{x.weak ? 'Weak' : 'Mark weak'}</button>
            <button className="smallbtn alt" onClick={() => setSubjects(subjects.filter((_, j) => j !== i))}>✕</button></span></div>
        ))}
        <div className="field"><label>Subject</label><input value={subj} onChange={(e) => setSubj(e.target.value)} placeholder="For example: Data Structures" /></div>
        <div className="field"><label>Quiz or exam date (optional)</label><input type="date" value={quiz} onChange={(e) => setQuiz(e.target.value)} /></div>
        <button className="smallbtn" onClick={() => { if (subj.trim()) { setSubjects([...subjects, { name: subj.trim(), weak: false, quiz }]); setSubj(''); setQuiz(''); } }}>Add subject</button>
      </>)}
      {step === 3 && (<>
        <h2>Focus window</h2><p className="sub">When do you do your deep work?</p>
        <div className="field" style={{ marginTop: 16 }}><label>Starts</label><input type="time" value={start} onChange={(e) => setStart(e.target.value)} /></div>
        <div className="field"><label>Ends</label><input type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
      </>)}
      {step === 4 && (<>
        <h2>Weekly reward</h2><p className="sub">What do you earn when the week is cleared?</p>
        <div className="field" style={{ marginTop: 16 }}><label>Reward</label><input value={reward} onChange={(e) => setReward(e.target.value)} placeholder="For example: Movie night, no guilt" /></div>
      </>)}
      {step === 5 && (<>
        <h2>Ready</h2>
        <p className="sub">{roles.join(', ') || 'One person, many roles'}. Areas: {areas.join(', ')}. Focus {start} to {end}. The app will ask what you did and why, keep the record, and reward the streak.</p>
      </>)}
      <div className="flex" style={{ marginTop: 26 }}>
        {step > 0 && <button className="smallbtn alt" onClick={() => setStep(step - 1)}>Back</button>}
        <button className="primary grow" style={{ marginTop: 0 }} onClick={() => step < 5 ? setStep(step + 1) : finish()}>{step < 5 ? 'Continue' : 'Start Day 1'}</button>
      </div>
    </div>
  );
}

function Deadlines({ s, catOf, onOpen }) {
  const t = today();
  const items = s.tasks.map((task) => ({ task, due: nextDue(task) })).filter((x) => x.due && x.due <= addDays(t, 7)).sort((a, b) => a.due < b.due ? -1 : 1).slice(0, 4);
  if (!items.length) return null;
  return (<>
    <h2>Deadlines first</h2>
    {items.map(({ task, due }) => (
      <button key={task.id} className="rowline" onClick={() => onOpen(task)}>
        <span><span style={{ color: catOf(task.categoryId).color }}>●</span> {task.title}</span>
        <b className={due <= t ? 'danger' : ''}>{due === t ? 'Today' : fmtDate(due)}</b>
      </button>
    ))}
  </>);
}

function CountsHabits({ s, up }) {
  const [open, setOpen] = useState(false);
  const t = today();
  const habits = s.tasks.filter((x) => x.type === 'Habit');
  if (!habits.length) return null;
  return (<>
    <button className="rowline" onClick={() => setOpen(!open)}><span>Today's counts · {habits.filter((h) => occStatus(h, t) === 'done').length}/{habits.length} habits</span><span>{open ? '−' : '+'}</span></button>
    {open && habits.map((h) => (
      <div key={h.id} className="rowline"><span>{h.title} · {(h.counts || {})[t] || 0}/{h.target || 1}</span>
        <button className="smallbtn" onClick={() => up((n) => { const x = n.tasks.find((y) => y.id === h.id); x.counts = x.counts || {}; x.counts[t] = (x.counts[t] || 0) + 1; if (x.counts[t] >= (x.target || 1) && occStatus(x, t) !== 'done') { x.occurrences = x.occurrences || {}; x.occurrences[t] = { status: 'done', at: Date.now() }; n.points += 15; n.log.push({ id: uid(), date: t, text: 'Habit done: ' + x.title, points: 15 }); } })}>+1</button></div>
    ))}
  </>);
}

function NightReport({ s, up }) {
  const [open, setOpen] = useState(false);
  const t = today(); const r = s.reports[t] || {};
  const [did, setDid] = useState(r.did || ''); const [why, setWhy] = useState(r.why || ''); const [screen, setScreen] = useState(r.screen || ''); const [tomorrow, setTomorrow] = useState(r.tomorrow || '');
  return (<>
    <button className="rowline" onClick={() => setOpen(!open)}><span>Night report {s.reports[t] ? '· done' : '· pending'}</span><span>{open ? '−' : '+'}</span></button>
    {open && (
      <div className="quest" style={{ '--cat': '#123524' }}>
        <div className="field"><label>What did you do today?</label><textarea rows="2" value={did} onChange={(e) => setDid(e.target.value)} /></div>
        <div className="field"><label>Why? What mattered?</label><textarea rows="2" value={why} onChange={(e) => setWhy(e.target.value)} /></div>
        <div className="field"><label>Screen time today</label><input value={screen} onChange={(e) => setScreen(e.target.value)} placeholder="For example: 3h 20m" /></div>
        <div className="field"><label>Tomorrow's most important task</label><input value={tomorrow} onChange={(e) => setTomorrow(e.target.value)} /></div>
        <button className="primary" onClick={() => up((n) => { const firstTime = !n.reports[t]; n.reports[t] = { did, why, screen, tomorrow }; if (firstTime) { n.points += 20; n.log.push({ id: uid(), date: t, text: 'Night report filed', points: 20 }); const b = n.blocks.find((x) => x.date === t && x.type === 'report'); if (b) b.status = 'done'; } })}>Save report · 20 pts</button>
      </div>
    )}
  </>);
}

function TasksView({ s, up, catOf, setSheet, setEditTask, setEditCat, setCatId, completeTask, setLock }) {
  const t = today();
  const remaining = (cat) => s.tasks.filter((x) => x.categoryId === cat.id && nextDue(x)).length;
  const weekDone = (cat) => s.log.filter((l) => l.date >= addDays(t, -6)).length; // simple activity proxy
  const groups = [['Overdue', (x) => isOverdue(x)], ['Today', (x) => occursOn(x, t) && occStatus(x, t) === 'pending'], ['Tomorrow', (x) => nextDue(x) === addDays(t, 1)], ['This week', (x) => { const d = nextDue(x); return d && d > addDays(t, 1) && d <= addDays(t, 7); }], ['Later', (x) => { const d = nextDue(x); return d && d > addDays(t, 7); }]];
  return (<>
    <h1>Categories</h1><p className="sub">Your life, in colour. Tap one to open it.</p>
    <div className="catgrid" style={{ marginTop: 16 }}>
      {s.categories.map((cat) => (
        <button key={cat.id} className="cat" style={{ background: cat.color }} onClick={() => { setCatId(cat.id); setSheet('catdetail'); }}>
          <span className="cicon">{cat.icon}</span><span className="notch" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>→</span>
          <h3>{cat.name}</h3><div className="count">{remaining(cat)} remaining</div>
          <div className="bar" style={{ background: 'rgba(23,33,27,.15)' }}><div style={{ width: Math.min(100, (weekDone(cat) / Math.max(1, cat.weeklyTarget || 5)) * 100) + '%', background: '#17211B' }} /></div>
        </button>
      ))}
      <button className="cat add" onClick={() => { setEditCat(null); setSheet('category'); }}>+<span>Add category</span></button>
    </div>
    {groups.map(([label, fn]) => {
      const items = s.tasks.filter((x) => x.type !== 'Habit' && fn(x));
      if (!items.length) return null;
      return (<div key={label}><h2>{label}</h2>{items.map((task) => (
        <div key={task.id} className="quest" style={{ '--cat': catOf(task.categoryId).color }}>
          <h3>{task.title}</h3>
          <div className="meta">{catOf(task.categoryId).name} · {nextDue(task) ? fmtDate(nextDue(task)) : ''} · {prioPts(task)} pts{task.repeat !== 'One time' ? ' · ' + task.repeat : ''}{task.paused ? ' · Paused' : ''}</div>
          <div className="flex" style={{ marginTop: 10, marginLeft: 8 }}>
            <button className="smallbtn" onClick={() => setLock({ kind: 'task', id: task.id, date: t })}>Lock In</button>
            <button className="smallbtn alt" onClick={() => completeTask(task, occursOn(task, t) ? t : nextDue(task))}>Complete</button>
            <button className="smallbtn alt" onClick={() => { setEditTask(task); setSheet('task'); }}>Edit</button>
          </div>
        </div>
      ))}</div>);
    })}
    {s.tasks.length === 0 && <div className="empty">No tasks yet. Tap + and add the first one.</div>}
  </>);
}

function CategoryDetail({ s, up, catId, close, setEditTask, setSheet, completeTask, setLock }) {
  const cat = s.categories.find((c) => c.id === catId);
  const t = today();
  if (!cat) return null;
  const tasks = s.tasks.filter((x) => x.categoryId === cat.id);
  const blocks = s.blocks.filter((b) => b.date === t && b.categoryId === cat.id);
  return (
    <Sheet title={cat.name} close={close}>
      <div className="cat" style={{ background: cat.color, minHeight: 90 }}><span className="cicon">{cat.icon}</span><h3>{cat.name}</h3><div className="count">{tasks.filter((x) => nextDue(x)).length} remaining · weekly target {cat.weeklyTarget || 5}</div></div>
      <h2>Tasks</h2>
      {tasks.length === 0 && <div className="empty">Nothing here yet.</div>}
      {tasks.map((task) => (
        <div key={task.id} className="quest" style={{ '--cat': cat.color }}>
          <h3>{task.title}</h3><div className="meta">{nextDue(task) ? 'Next: ' + fmtDate(nextDue(task)) : 'Done'} · {prioPts(task)} pts</div>
          <div className="flex" style={{ marginTop: 10, marginLeft: 8 }}>
            <button className="smallbtn" onClick={() => { close(); setLock({ kind: 'task', id: task.id, date: t }); }}>Lock In</button>
            <button className="smallbtn alt" onClick={() => { setEditTask(task); setSheet('task'); }}>Edit</button>
          </div>
        </div>
      ))}
      {blocks.length > 0 && (<><h2>Today's blocks</h2>{blocks.map((b) => <div key={b.id} className="rowline"><span>{b.title}</span><b>{b.status}</b></div>)}</>)}
      <div className="flex" style={{ marginTop: 18 }}>
        <button className="smallbtn alt" onClick={() => setSheet('category')}>Edit category</button>
        <button className="smallbtn alt danger" onClick={() => { if (window.confirm('Delete category ' + cat.name + '? Tasks stay, uncategorised.')) { up((n) => { n.categories = n.categories.filter((c) => c.id !== cat.id); }); close(); } }}>Delete</button>
      </div>
    </Sheet>
  );
}

function CategoryForm({ s, up, cat, close }) {
  const existing = cat || s.categories.find((c) => c.id === (window.__catEdit || ''));
  const [name, setName] = useState(existing ? existing.name : '');
  const [color, setColor] = useState(existing ? existing.color : COLORS[0]);
  const [icon, setIcon] = useState(existing ? existing.icon : ICONS[0]);
  const [target, setTarget] = useState(existing ? existing.weeklyTarget || 5 : 5);
  return (
    <Sheet title={existing ? 'Edit category' : 'New category'} close={close}>
      <div className="field"><label>Name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="For example: Business" /></div>
      <div className="field"><label>Colour</label><div className="swatches">{COLORS.map((c) => <button key={c} className={'swatch' + (color === c ? ' on' : '')} style={{ background: c }} onClick={() => setColor(c)} aria-label={c} />)}</div></div>
      <div className="field"><label>Icon</label><div className="chips">{ICONS.map((i) => <button key={i} className={'chip' + (icon === i ? ' on' : '')} onClick={() => setIcon(i)}>{i}</button>)}</div></div>
      <div className="field"><label>Weekly target (completions)</label><input type="number" min="1" value={target} onChange={(e) => setTarget(Number(e.target.value))} /></div>
      <button className="primary" disabled={!name.trim()} onClick={() => {
        up((n) => {
          if (existing) { const c = n.categories.find((x) => x.id === existing.id); Object.assign(c, { name: name.trim(), color, icon, weeklyTarget: target }); }
          else n.categories.push({ id: uid(), name: name.trim(), color, icon, weeklyTarget: target });
        }); close();
      }}>Save category</button>
    </Sheet>
  );
}

function TaskForm({ s, up, task, close }) {
  const t = today();
  const [f, setF] = useState(task ? { ...task } : {
    title: '', type: 'Assignment', deadline: t, deadlineTime: '', priority: 'Medium', effort: 45,
    categoryId: (s.categories[0] || {}).id || '', subject: '', notes: '', who: '', where: '',
    repeat: 'One time', startDate: t, endDate: '', days: [], reminderTime: '19:45', reminderLead: '15 minutes before',
  });
  const set = (k, v) => setF({ ...f, [k]: v });
  const save = () => {
    const data = { ...f, effort: Number(f.effort) || 30, startDate: f.repeat === 'One time' ? f.deadline : (f.startDate || t), endDate: f.repeat === 'Until date' ? f.endDate : (f.endDate || '') };
    up((n) => {
      if (task) { const x = n.tasks.find((y) => y.id === task.id); Object.assign(x, data); }
      else n.tasks.push({ id: uid(), occurrences: {}, counts: {}, paused: false, ended: false, ...data });
    });
    scheduleNativeReminder({ ...data, occurrences: {} });
    close();
  };
  return (
    <Sheet title={task ? 'Edit task' : 'New task'} close={close}>
      <div className="field"><label>Title</label><input value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="What exactly?" /></div>
      <div className="field"><label>Type</label><div className="chips">{TYPES.map((x) => <button key={x} className={'chip' + (f.type === x ? ' on' : '')} onClick={() => set('type', x)}>{x}</button>)}</div></div>
      <div className="flex">
        <div className="field grow"><label>Deadline</label><input type="date" value={f.deadline} onChange={(e) => set('deadline', e.target.value)} /></div>
        <div className="field grow"><label>Time (optional)</label><input type="time" value={f.deadlineTime || ''} onChange={(e) => set('deadlineTime', e.target.value)} /></div>
      </div>
      <div className="field"><label>Repeat</label><div className="chips">{['One time', 'Daily', 'Weekdays', 'Specific days', 'Until date'].map((x) => <button key={x} className={'chip' + (f.repeat === x ? ' on' : '')} onClick={() => set('repeat', x)}>{x}</button>)}</div></div>
      {f.repeat !== 'One time' && <div className="field"><label>Starts</label><input type="date" value={f.startDate} onChange={(e) => set('startDate', e.target.value)} /></div>}
      {f.repeat === 'Until date' && <div className="field"><label>Repeat daily until</label><input type="date" value={f.endDate} onChange={(e) => set('endDate', e.target.value)} /></div>}
      {f.repeat === 'Specific days' && <div className="field"><label>Days</label><div className="chips">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => <button key={d} className={'chip' + ((f.days || []).includes(i) ? ' on' : '')} onClick={() => set('days', (f.days || []).includes(i) ? f.days.filter((x) => x !== i) : [...(f.days || []), i])}>{d}</button>)}</div></div>}
      <div className="flex">
        <div className="field grow"><label>Reminder time</label><input type="time" value={f.reminderTime} onChange={(e) => set('reminderTime', e.target.value)} /></div>
        <div className="field grow"><label>Remind me</label><select value={f.reminderLead} onChange={(e) => set('reminderLead', e.target.value)}>{['At time', '15 minutes before', '1 hour before', 'Morning of'].map((x) => <option key={x}>{x}</option>)}</select></div>
      </div>
      <div className="field"><label>Priority</label><div className="chips">{['Low', 'Medium', 'High', 'Urgent'].map((x) => <button key={x} className={'chip' + (f.priority === x ? ' on' : '')} onClick={() => set('priority', x)}>{x}</button>)}</div></div>
      <div className="flex">
        <div className="field grow"><label>Effort (minutes)</label><input type="number" min="5" step="5" value={f.effort} onChange={(e) => set('effort', e.target.value)} /></div>
        <div className="field grow"><label>Category</label><select value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)}>{s.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      </div>
      {s.subjects.length > 0 && <div className="field"><label>Subject (optional)</label><select value={f.subject || ''} onChange={(e) => set('subject', e.target.value)}><option value="">None</option>{s.subjects.map((x) => <option key={x.name}>{x.name}</option>)}</select></div>}
      {f.type === 'Meeting' && <div className="flex"><div className="field grow"><label>Who</label><input value={f.who || ''} onChange={(e) => set('who', e.target.value)} /></div><div className="field grow"><label>Where</label><input value={f.where || ''} onChange={(e) => set('where', e.target.value)} /></div></div>}
      <div className="field"><label>Notes</label><textarea rows="2" value={f.notes || ''} onChange={(e) => set('notes', e.target.value)} /></div>
      <button className="primary" disabled={!f.title.trim()} onClick={save}>{task ? 'Save changes' : 'Add task'}</button>
      {task && task.repeat !== 'One time' && (
        <div className="flex" style={{ marginTop: 12 }}>
          <button className="smallbtn alt" onClick={() => { up((n) => { const x = n.tasks.find((y) => y.id === task.id); x.paused = !x.paused; }); close(); }}>{task.paused ? 'Resume series' : 'Pause series'}</button>
          <button className="smallbtn alt danger" onClick={() => { up((n) => { const x = n.tasks.find((y) => y.id === task.id); x.ended = true; }); close(); }}>End series</button>
        </div>
      )}
      {task && <button className="ghost danger" onClick={() => { if (window.confirm('Delete this task?')) { up((n) => { n.tasks = n.tasks.filter((y) => y.id !== task.id); }); close(); } }}>Delete task</button>}
    </Sheet>
  );
}

function BlockForm({ s, up, close }) {
  const [title, setTitle] = useState(''); const [mins, setMins] = useState(50); const [cat, setCat] = useState((s.categories[0] || {}).id || '');
  return (
    <Sheet title="Focus block" close={close}>
      <div className="field"><label>Title</label><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="One thing, clearly" /></div>
      <div className="flex">
        <div className="field grow"><label>Minutes</label><input type="number" min="5" step="5" value={mins} onChange={(e) => setMins(Number(e.target.value))} /></div>
        <div className="field grow"><label>Category</label><select value={cat} onChange={(e) => setCat(e.target.value)}>{s.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      </div>
      <button className="primary" disabled={!title.trim()} onClick={() => { up((n) => n.blocks.push({ id: uid(), date: today(), title: title.trim(), categoryId: cat, minutes: mins, type: 'focus', points: Math.round(mins), status: 'pending' })); close(); }}>Add to today's path</button>
    </Sheet>
  );
}
function HabitForm({ s, up, close }) {
  const [title, setTitle] = useState(''); const [target, setTarget] = useState(1); const [cat, setCat] = useState((s.categories[0] || {}).id || '');
  return (
    <Sheet title="Habit" close={close}>
      <div className="field"><label>Habit</label><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="For example: Glasses of water" /></div>
      <div className="flex">
        <div className="field grow"><label>Daily target</label><input type="number" min="1" value={target} onChange={(e) => setTarget(Number(e.target.value))} /></div>
        <div className="field grow"><label>Category</label><select value={cat} onChange={(e) => setCat(e.target.value)}>{s.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      </div>
      <button className="primary" disabled={!title.trim()} onClick={() => { up((n) => n.tasks.push({ id: uid(), title: title.trim(), type: 'Habit', target, categoryId: cat, priority: 'Medium', effort: 10, repeat: 'Daily', startDate: today(), deadline: today(), reminderTime: '20:00', reminderLead: 'At time', occurrences: {}, counts: {} })); close(); }}>Add habit</button>
    </Sheet>
  );
}

function WeekView({ s, catOf }) {
  const t = today();
  const [sel, setSel] = useState(t);
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - new Date(t + 'T12:00:00').getDay()));
  const blocks = s.blocks.filter((b) => b.date === sel);
  const tasks = s.tasks.filter((x) => occursOn(x, sel));
  return (<>
    <h1>Week</h1>
    <div className="weekstrip" style={{ marginTop: 14 }}>
      {days.map((d) => (
        <button key={d} className={'daycard' + (d === sel ? ' today' : '')} onClick={() => setSel(d)}>
          <small>{new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' })}</small>{Number(d.slice(8))}
          <small>{s.blocks.filter((b) => b.date === d && b.status === 'done').length} done</small>
        </button>
      ))}
    </div>
    <h2>{fmtDate(sel)}</h2>
    <div className="tl">
      {blocks.map((b) => <div key={b.id} className="tlpill" style={{ background: catOf(b.categoryId).color }}>{b.title} · {b.minutes} min · {b.status}</div>)}
      {tasks.map((x) => <div key={x.id} className="tlpill" style={{ background: catOf(x.categoryId).color }}>{x.title} · {occStatus(x, sel)}</div>)}
      {blocks.length + tasks.length === 0 && <div className="empty">Nothing scheduled. Rest is also a plan.</div>}
    </div>
  </>);
}

function Notifs({ s, up, close, completeTask, snoozeTask, setLock }) {
  const t = today();
  return (
    <Sheet title="Notifications" close={close}>
      <div className="flex" style={{ marginBottom: 14 }}>
        <button className="smallbtn alt" onClick={() => up((n) => n.notifications.forEach((x) => { x.read = true; }))}>Mark all read</button>
        <button className="smallbtn alt" onClick={() => up((n) => { n.notifications = n.notifications.filter((x) => !x.read); })}>Clear read</button>
        <span className="sub">Intensity: {s.settings.intensity}</span>
      </div>
      {s.notifications.length === 0 && <div className="empty">All quiet. For now.</div>}
      {s.notifications.map((x) => {
        const task = x.taskId ? s.tasks.find((y) => y.id === x.taskId) : null;
        return (
          <div key={x.id} className={'notif' + (x.read ? '' : ' unread')}>
            <div className="grow"><b>{x.title}</b><div className="sub">{x.body}</div>
              {task && <div className="flex" style={{ marginTop: 8 }}>
                <button className="smallbtn" onClick={() => { close(); setLock({ kind: 'task', id: task.id, date: t }); }}>Start</button>
                <button className="smallbtn alt" onClick={() => completeTask(task, t)}>Complete</button>
                <button className="smallbtn alt" onClick={() => snoozeTask(task)}>Snooze</button>
              </div>}
            </div>
            {!x.read && <button className="ghost" onClick={() => up((n) => { const y = n.notifications.find((z) => z.id === x.id); if (y) y.read = true; })}>✓</button>}
          </div>
        );
      })}
    </Sheet>
  );
}

function Rewards({ s, streak, score, close }) {
  const level = Math.floor(s.points / 500) + 1;
  const badges = [
    ['First quest', s.log.length >= 1], ['100 points', s.points >= 100], ['500 points', s.points >= 500],
    ['3 day streak', streak >= 3], ['7 day streak', streak >= 7], ['Night reporter', Object.keys(s.reports).length >= 3],
    ['Urge resister', s.urges.length >= 3], ['Level 3', level >= 3],
  ];
  return (
    <Sheet title="Rewards" close={close}>
      <div className="ring" style={{ background: 'conic-gradient(#B7E332 ' + score * 3.6 + 'deg, #E9E2D2 0deg)' }}><span style={{ background: '#F6F1E7', width: 92, height: 92, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{score}%</span></div>
      <div className="statgrid">
        <div className="stat"><b>{streak}</b>day streak</div>
        <div className="stat"><b>{s.points}</b>total points</div>
        <div className="stat"><b>Lv {level}</b>{500 - (s.points % 500)} pts to next</div>
        <div className="stat"><b>{s.urges.length}</b>urges resisted</div>
      </div>
      {s.reward && <div className="rowline" style={{ marginTop: 14 }}><span>Weekly reward: {s.reward}</span><b>{score >= 70 ? 'Earned pace' : 'Keep going'}</b></div>}
      <h2>Badges</h2>
      <div className="chips">{badges.map(([name, got]) => <span key={name} className={'chip' + (got ? ' on' : '')} style={got ? {} : { opacity: .45 }}>{got ? '★ ' : ''}{name}</span>)}</div>
    </Sheet>
  );
}

function Records({ s, close }) {
  const byDate = {};
  s.log.forEach((l) => { byDate[l.date] = byDate[l.date] || []; byDate[l.date].push(l); });
  const dates = Object.keys(byDate).sort().reverse();
  return (
    <Sheet title="Records" close={close}>
      {dates.length === 0 && <div className="empty">No record yet. Day 1 starts with one block.</div>}
      {dates.map((d) => (<div key={d}><h2>{fmtDate(d)}</h2>
        {byDate[d].map((l) => <div key={l.id} className="rowline"><span>{l.text}</span><b>{l.points ? '+' + l.points : ''}</b></div>)}
        {s.reports[d] && <div className="rowline"><span>Report: {s.reports[d].did || 'filed'}</span></div>}
      </div>))}
    </Sheet>
  );
}

function Settings({ s, up, close }) {
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
  return (
    <Sheet title="Settings" close={close}>
      <div className="field"><label>Reminder intensity</label>
        <div className="chips">{['Gentle', 'Strict', 'Relentless'].map((x) => <button key={x} className={'chip' + (s.settings.intensity === x ? ' on' : '')} onClick={() => up((n) => { n.settings.intensity = x; })}>{x}</button>)}</div>
        <p className="sub" style={{ marginTop: 8 }}>High and urgent work escalates with repeated nudges and a persistent banner. Relentless shortens the gaps.</p>
      </div>
      <div className="flex">
        <div className="field grow"><label>Quiet from</label><input type="time" value={s.settings.quietStart} onChange={(e) => up((n) => { n.settings.quietStart = e.target.value; })} /></div>
        <div className="field grow"><label>Quiet until</label><input type="time" value={s.settings.quietEnd} onChange={(e) => up((n) => { n.settings.quietEnd = e.target.value; })} /></div>
      </div>
      <div className="field"><label>Notifications</label>
        <p className="sub">In the installed Android app, reminders are scheduled on the phone and fire even when the app is closed. In the browser version they fire when permission is granted.</p>
        <button className="smallbtn" style={{ marginTop: 10 }} onClick={async () => {
          if (window.AndroidBridge) { window.AndroidBridge.requestPermission(); setPerm('requested'); }
          else if (Capacitor.isNativePlatform()) { const p = await LocalNotifications.requestPermissions(); setPerm(p.display); }
          else if ('Notification' in window) setPerm(await Notification.requestPermission());
        }}>Enable notifications ({perm})</button>
      </div>
      <div className="field"><label>Profile</label>
        <p className="sub">{s.name || 'No name'} · {(s.roles || []).join(', ')} · Focus {s.focusStart} to {s.focusEnd}</p>
      </div>
      <button className="ghost danger" onClick={() => { if (window.confirm('Reset everything? This deletes all local data.')) { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); } }}>Reset app data</button>
    </Sheet>
  );
}

function LockIn({ s, up, lock, close, completeTask, catOf }) {
  const item = lock.kind === 'block' ? s.blocks.find((b) => b.id === lock.id) : s.tasks.find((x) => x.id === lock.id);
  const totalMins = lock.kind === 'block' ? (item ? item.minutes : 25) : Math.min(90, Math.max(10, item ? item.effort || 25 : 25));
  const [phase, setPhase] = useState('setup'); // setup | run | done | fail
  const [checks, setChecks] = useState([false, false, false]);
  const [what, setWhat] = useState(''); const [why, setWhy] = useState('');
  const [left, setLeft] = useState(totalMins * 60);
  const [reason, setReason] = useState(''); const [reflect, setReflect] = useState('');
  useEffect(() => {
    if (phase !== 'run') return;
    const iv = setInterval(() => setLeft((v) => { if (v <= 1) { clearInterval(iv); setPhase('done'); return 0; } return v - 1; }), 1000);
    return () => clearInterval(iv);
  }, [phase]);
  if (!item) return null;
  const mm = String(Math.floor(left / 60)).padStart(2, '0'); const ss = String(left % 60).padStart(2, '0');
  const finish = (ok) => {
    if (lock.kind === 'block') {
      up((n) => {
        const b = n.blocks.find((x) => x.id === lock.id); if (!b) return;
        b.status = ok ? 'done' : 'failed';
        if (ok) { n.points += b.points; n.log.push({ id: uid(), date: today(), text: 'Block done: ' + b.title + (reflect ? ' · ' + reflect : ''), points: b.points }); }
        else n.log.push({ id: uid(), date: today(), text: 'Block failed: ' + b.title + ' · ' + reason, points: 0 });
      });
    } else if (ok) completeTask(item, lock.date);
    else up((n) => n.log.push({ id: uid(), date: today(), text: 'Session failed: ' + item.title + ' · ' + reason, points: 0 }));
    close();
  };
  return (
    <div className="lockin">
      <svg className="contours" viewBox="0 0 520 260" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: 320, opacity: .4 }}>
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={'M-20 ' + (60 + i * 44) + ' C 110 ' + (10 + i * 44) + ', 200 ' + (130 + i * 44) + ', 330 ' + (60 + i * 44) + ' C 430 ' + (10 + i * 44) + ', 490 ' + (90 + i * 44) + ', 545 ' + (50 + i * 44)} fill="none" stroke="#2E6B4F" strokeWidth="1.6" />)}
      </svg>
      <div className="wrap">
        <div className="eyebrow">Lock in · {catOf(item.categoryId).name}</div>
        <h1 style={{ color: '#fff' }}>{item.title}</h1>
        {phase === 'setup' && (<>
          <p style={{ color: '#CFE3D4' }}>Park the phone first. Then tell the app what and why.</p>
          {['Phone on silent', 'Phone face down, out of reach', 'Social apps closed'].map((label, i) => (
            <label key={label} className="check"><input type="checkbox" checked={checks[i]} onChange={() => setChecks(checks.map((c, j) => j === i ? !c : c))} />{label}</label>
          ))}
          <input type="text" placeholder="What exactly will you do?" value={what} onChange={(e) => setWhat(e.target.value)} />
          <input type="text" placeholder="Why does it matter?" value={why} onChange={(e) => setWhy(e.target.value)} />
          <button className="primary" disabled={!checks.every(Boolean) || !what.trim() || !why.trim()} onClick={() => setPhase('run')}>Start {totalMins} minute lock-in</button>
          <button className="ghost" style={{ color: '#CFE3D4' }} onClick={close}>Not now</button>
        </>)}
        {phase === 'run' && (<>
          <div className="timer">{mm}:{ss}</div>
          <p style={{ textAlign: 'center', color: '#CFE3D4' }}>{what} · {why}</p>
          <button className="primary" onClick={() => setPhase('done')}>I finished early</button>
          <button className="ghost" style={{ color: '#F4A9B8', display: 'block', margin: '8px auto' }} onClick={() => setPhase('fail')}>I am quitting this block</button>
        </>)}
        {phase === 'done' && (<>
          <div className="timer">Done</div>
          <textarea rows="2" placeholder="What did you complete? How was focus?" value={reflect} onChange={(e) => setReflect(e.target.value)} />
          <button className="primary" onClick={() => finish(true)}>Claim points</button>
        </>)}
        {phase === 'fail' && (<>
          <h2 style={{ color: '#fff' }}>Failed exit needs a reason</h2>
          <p style={{ color: '#CFE3D4' }}>Honest, no guilt. It goes in the record, and the social slot stays locked.</p>
          <textarea rows="3" placeholder="Why are you stopping?" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="primary" disabled={!reason.trim()} onClick={() => finish(false)}>Log failure and exit</button>
          <button className="ghost" style={{ color: '#CFE3D4' }} onClick={() => setPhase('run')}>Back to the block</button>
        </>)}
      </div>
    </div>
  );
}
