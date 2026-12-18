import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const KEY = 'discipline-app-v1';
const BACKUP_KEY = 'discipline-app-v1-backup';
const SUBJECTS_KEY = 'questbound-subjects-v1';
const APP_VERSION_CODE = 11;
const APP_VERSION_NAME = '2.0';
const UPDATE_URL = 'https://raw.githubusercontent.com/sibtainucp-tech/discipline-app/main/version.json';
async function checkForUpdate() {
  try {
    const r = await fetch(UPDATE_URL + '?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return null;
    const v = await r.json();
    return v && v.versionCode > APP_VERSION_CODE ? v : null;
  } catch (e) { return null; }
}
function startUpdateDownload(v) {
  if (window.AndroidBridge && window.AndroidBridge.downloadAndInstall) { window.AndroidBridge.downloadAndInstall(v.apkUrl); return; }
  window.open(v.apkUrl, '_blank');
}
const COLORS = ['#c6e265', '#b7a6e8', '#f5c542', '#9fd8c9', '#f2b8c6', '#e3d97e', '#a7d7a0', '#c4b5fd', '#f0c8a8', '#a8c8e8'];
const ICONS = ['book', 'briefcase', 'rocket', 'target', 'users', 'heart', 'spark', 'flag', 'pencil', 'dumbbell', 'star', 'zap'];
const AREA_STYLE = {
  Study: ['#c6e265', 'book'], Work: ['#b7a6e8', 'briefcase'], Business: ['#f5c542', 'rocket'],
  'Job Search': ['#9fd8c9', 'target'], 'Client Hunting': ['#c4b5fd', 'users'], 'Client Work': ['#a7d7a0', 'briefcase'],
  Health: ['#f2b8c6', 'heart'], Personal: ['#e3d97e', 'spark'], Plan: ['#e9e4d4', 'flag'],
  Break: ['#d8e6c3', 'spark'], Social: ['#f0c8a8', 'users'], 'Night Report': ['#39442f', 'moon'],
};
const GLYPH_ICON = { '◎': 'target', '▦': 'briefcase', '✎': 'pencil', '⚑': 'flag', '♥': 'heart', '⬢': 'rocket', '✦': 'spark', '☰': 'list' };
const catIcon = (cat) => (cat && (ICONS.includes(cat.icon) || cat.icon === 'moon' || cat.icon === 'list') ? cat.icon : (AREA_STYLE[cat && cat.name] || [])[1] || GLYPH_ICON[cat && cat.icon] || 'flag');
const catColor = (cat) => {
  if (!cat) return '#c6e265';
  const old = { '#B7E332': '#c6e265', '#CDBFF2': '#b7a6e8', '#F2C14E': '#f5c542', '#9AD1C8': '#9fd8c9', '#F4A9B8': '#f2b8c6', '#A8C3F0': '#a8c8e8', '#F6F1E7': '#e9e4d4' };
  return old[cat.color] || cat.color || '#c6e265';
};

const PATHS = {
  flag: <><path d="M5 21V4" /><path d="M5 4h12l-2.5 4L17 12H5" /></>,
  list: <><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  dots: <><circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  bell: <><path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9" /><path d="M10 20a2.2 2.2 0 0 0 4 0" /></>,
  check: <path d="M4 12.5 9.5 18 20 6.5" />,
  flame: <path d="M12 3c1 3-2 4.5-2 7a2 2 0 0 0 4 0c0-1-.5-1.8-.5-1.8S17 10 17 14a5 5 0 0 1-10 0c0-5 4-7 5-11z" />,
  arrow: <path d="M7 17 17 7M9 7h8v8" />,
  arrowl: <path d="M20 12H5M11 6l-6 6 6 6" />,
  arrowr: <path d="M4 12h15M13 6l6 6-6 6" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  play: <path d="M7 4.5v15l13-7.5z" fill="currentColor" stroke="none" />,
  zap: <path d="M13 2 4 14h6l-1 8 9-12h-6z" fill="currentColor" stroke="none" />,
  alert: <><path d="M12 3 2.5 20h19z" /><path d="M12 10v4M12 17.5h.01" /></>,
  book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></>,
  briefcase: <><rect x="3" y="8" width="18" height="12" rx="2" /><path d="M9 8V6a3 3 0 0 1 3-3v0a3 3 0 0 1 3 3v2M3 13h18" /></>,
  rocket: <><path d="M12 15c5-4 7-9 7-12-3 0-8 2-12 7l-3 7 7-3z" /><circle cx="14.5" cy="9.5" r="1.8" /><path d="M5 15c-1.5.5-2.5 2-2.5 4.5C5 19.5 6.5 18.5 7 17" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" /><path d="M16 5.2a3.5 3.5 0 0 1 0 6.3M18.5 14.9c1.7.8 2.5 2.4 2.5 5.1" /></>,
  heart: <path d="M12 20.5S3.5 15.5 3.5 9.3A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 8.5 3.3c0 6.2-8.5 11.2-8.5 11.2z" />,
  spark: <path d="M12 3l1.8 5.7L19.5 10l-5.7 1.8L12 17.5l-1.8-5.7L4.5 10l5.7-1.3zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />,
  pencil: <><path d="M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4z" /><path d="M14.5 6.5l3 3" /></>,
  dumbbell: <path d="M7 8v8M17 8v8M3.5 10v4M20.5 10v4M7 12h10" />,
  star: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z" />,
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />,
  trophy: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 5H4a1 1 0 0 0-1 1c0 2.2 1.8 4 4 4M17 5h3a1 1 0 0 1 1 1c0 2.2-1.8 4-4 4" /></>,
  gift: <><rect x="3" y="8" width="18" height="4" /><path d="M5 12v9h14v-9M12 8v13M12 8a3 3 0 1 1 3-3c0 2-3 3-3 3zM12 8a3 3 0 1 0-3-3c0 2 3 3 3 3z" /></>,
  chart: <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />,
  settings: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></>,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  repeat: <><path d="M17 2.5 21 6.5l-4 4" /><path d="M3 12.5v-1a5 5 0 0 1 5-5h13M7 21.5 3 17.5l4-4" /><path d="M21 11.5v1a5 5 0 0 1-5 5H3" /></>,
  award: <><circle cx="12" cy="9" r="6" /><path d="M8.5 14 7 22l5-3 5 3-1.5-8" /></>,
  phone: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></>,
};
function Icon({ name, size = 21, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', ...style }} aria-hidden="true">
      {PATHS[name] || PATHS.flag}
    </svg>
  );
}
const ROLES = ['Student', 'Founder', 'Freelancer', 'Job Seeker', 'Employee'];
const AREAS = ['Study', 'Business', 'Personal', 'Work', 'Client Hunting', 'Health'];
const TYPES = ['Assignment', 'Submission', 'Quiz or Exam', 'Meeting', 'Client Work', 'Personal', 'Custom'];
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const dstr = (d) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const today = () => dstr(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return dstr(d); };
const fmtDate = (s) => new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' }) + ' ' + Number(s.slice(8)) + ' ' + new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { month: 'short' });
const fmtTime = (hm) => { if (!hm) return ''; const [h, m] = hm.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; return ((h + 11) % 12 + 1) + ':' + String(m).padStart(2, '0') + ' ' + ap; };
const addMins = (hm, mins) => { const [h, m] = (hm || '20:00').split(':').map(Number); const tot = (h * 60 + m + mins) % 1440; return String(Math.floor(tot / 60)).padStart(2, '0') + ':' + String(tot % 60).padStart(2, '0'); };
const rangeLabel = (start, mins) => start ? fmtTime(start) + ' to ' + fmtTime(addMins(start, mins || 0)) : '';
const nowHM = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const daysUntil = (date) => Math.round((new Date(date + 'T12:00:00') - new Date(today() + 'T12:00:00')) / 86400000);
const countdownLabel = (date) => { const d = daysUntil(date); return d < 0 ? Math.abs(d) + 'd ago' : d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : 'in ' + d + ' days'; };
const sortedSubjects = (subjects) => [...(subjects || [])].sort((a, b) => (b.weak ? 1 : 0) - (a.weak ? 1 : 0) || String(a.name).localeCompare(String(b.name)));
const quizSubjects = (subjects) => sortedSubjects(subjects).filter((x) => x.quiz && x.quiz >= today()).sort((a, b) => a.quiz < b.quiz ? -1 : 1);
const isStudyCat = (cat) => !!cat && /study/i.test(cat.name || '');

function defaultState() {
  return {
    onboarded: false, name: '', roles: [], areas: [], subjects: [], focusStart: '20:00', focusEnd: '23:00', reward: '',
    categories: [], tasks: [], blocks: [], log: [], urges: [], reports: {}, notifications: [],
    settings: { intensity: 'Strict', quietStart: '23:30', quietEnd: '07:00', theme: 'system' },
    points: 0, snoozes: {}, activeTimer: null, activeUrge: null,
  };
}
function mergeSubjects(a, b) {
  const map = {};
  [...(a || []), ...(b || [])].forEach((x) => { if (x && x.name) { const k = String(x.name).trim().toLowerCase(); const prev = map[k] || {}; map[k] = { name: String(x.name).trim(), weak: !!(prev.weak || x.weak), quiz: x.quiz || x.examDate || x.date || prev.quiz || '' }; } });
  return Object.values(map);
}
function load() {
  let main = null, backup = null, savedSubjects = [];
  try { main = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  try { backup = JSON.parse(localStorage.getItem(BACKUP_KEY) || 'null'); } catch (e) {}
  try { savedSubjects = JSON.parse(localStorage.getItem(SUBJECTS_KEY) || '[]'); } catch (e) {}
  const raw = main && main.onboarded ? main : (backup && backup.onboarded ? backup : main || backup);
  if (raw) {
    const st = { ...defaultState(), ...raw };
    st.settings = { ...defaultState().settings, ...(st.settings || {}) };
    st.subjects = mergeSubjects(mergeSubjects(raw.subjects, backup && backup.subjects), savedSubjects);
    const cursor = {};
    (st.blocks || []).forEach((b) => {
      if (!b.startTime) { b.startTime = cursor[b.date] || st.focusStart || '20:00'; }
      cursor[b.date] = addMins(b.startTime, (b.minutes || 30) + 10);
    });
    return st;
  }
  return defaultState();
}
function saveState(s) {
  try {
    const prev = localStorage.getItem(KEY);
    if (prev) { try { const old = JSON.parse(prev); if (old && old.onboarded) localStorage.setItem(BACKUP_KEY, prev); } catch (e) {} }
    const merged = { ...s, subjects: mergeSubjects(s.subjects, JSON.parse(localStorage.getItem(SUBJECTS_KEY) || '[]')) };
    // Only shrink subjects when user explicitly edits: editor sets flag via window
    if (window.__qbSubjectsEdited) { merged.subjects = s.subjects; window.__qbSubjectsEdited = false; }
    localStorage.setItem(SUBJECTS_KEY, JSON.stringify(merged.subjects || []));
    localStorage.setItem(KEY, JSON.stringify(merged));
  } catch (e) { /* keep running */ }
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
const prioPts = (t) => ({ Urgent: 40, High: 32, Medium: 24, Low: 14 }[t.priority] || 24) + Math.min(12, Math.round((t.effort || 30) / 5));
const blockPoints = (mins) => Math.max(10, Math.min(40, Math.round(10 + (mins || 25) * 0.4)));
const reminderId = (taskId, date) => { let h = 7; const str = taskId + '|' + date; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 1900000000; return h + 1000; };
const INTENSITY_GAP = { Gentle: 6 * 3600 * 1000, Strict: 2 * 3600 * 1000, Relentless: 30 * 60 * 1000 };
// Blocks the old version auto-created. Only untouched (pending) ones count as starter quests.
const STARTER_TITLES = ['Plan and Phone Parking', 'Social slot', 'Night report'];
const isStarterBlock = (b) => b.status === 'pending' && (STARTER_TITLES.includes(b.title) || b.title.startsWith('Study: ') || / block$/.test(b.title));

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
      if (at > new Date()) notes.push({ id: reminderId(task.id, d), title: task.title, body: 'Due ' + fmtDate(d) + (task.priority === 'High' || task.priority === 'Urgent' ? '. High priority. No excuses.' : ''), schedule: { at } });
    }
    if (task.priority === 'High' || task.priority === 'Urgent') {
      const gap = INTENSITY_GAP[task.intensity] || INTENSITY_GAP.Strict;
      const extra = [];
      notes.forEach((n) => { for (let k = 1; k <= 3; k++) extra.push({ ...n, id: n.id + k, body: n.body + ' Reminder ' + (k + 1) + '.', schedule: { at: new Date(n.schedule.at.getTime() + gap * k) } }); });
      notes.push(...extra);
    }
    if (notes.length && window.AndroidBridge) notes.forEach((n) => window.AndroidBridge.schedule(n.id, n.title, n.body, n.schedule.at.getTime()));
    else if (notes.length) await LocalNotifications.schedule({ notifications: notes });
  } catch (e) { /* ignore */ }
}

async function cancelNativeReminders(task) {
  try {
    const ids = [];
    for (let i = -1; i < 15; i++) { const base = reminderId(task.id, addDays(today(), i)); ids.push(base, base + 1, base + 2, base + 3); }
    if (window.AndroidBridge && window.AndroidBridge.cancel) ids.forEach((id) => window.AndroidBridge.cancel(id));
    else if (Capacitor.isNativePlatform()) await LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) });
  } catch (e) { /* ignore */ }
}

export default function App() {
  const [s, setS] = useState(load);
  const [view, setView] = useState('today');
  const [sheet, setSheet] = useState(null); // add | task | block | habit | category | catdetail | notifs | settings | rewards | records
  const [editTask, setEditTask] = useState(null);
  const [editCat, setEditCat] = useState(null);
  const [editBlock, setEditBlock] = useState(null);
  const [blockPreset, setBlockPreset] = useState(null);
  const [catId, setCatId] = useState(null);
  const [lock, setLock] = useState(null); // {kind:'block'|'task', id, date}
  const [urgeOpen, setUrgeOpen] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [updateDismissed, setUpdateDismissed] = useState(() => { try { return Number(localStorage.getItem('qb-dismissed-update') || 0); } catch (e) { return 0; } });
  useEffect(() => { checkForUpdate().then((v) => { if (v) setUpdateInfo(v); }); }, []);
  const first = useRef(true);
  useEffect(() => { if (s.activeTimer && !lock) setLock(s.activeTimer); if (s.activeUrge && !urgeOpen) setUrgeOpen(true); }, []);

  useEffect(() => { saveState(s); }, [s]);
  useEffect(() => {
    const onPop = () => { if (lock) setLock(null); else if (urgeOpen) setUrgeOpen(false); else if (sheet) setSheet(null); else if (view !== 'today') setView('today'); };
    window.addEventListener('popstate', onPop); return () => window.removeEventListener('popstate', onPop);
  }, [sheet, view, lock, urgeOpen]);
  useEffect(() => { if (sheet || lock || urgeOpen || view !== 'today') { try { history.pushState({ qb: 1 }, ''); } catch (e) {} } }, [sheet, lock, urgeOpen, view]);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => { const pref = (s.settings && s.settings.theme) || 'system'; document.documentElement.dataset.theme = pref === 'system' ? (mq.matches ? 'dark' : 'light') : pref; };
    apply(); mq.addEventListener('change', apply); return () => mq.removeEventListener('change', apply);
  }, [s.settings && s.settings.theme]);
  const up = (fn) => setS((p) => { const n = structuredClone(p); fn(n); return n; });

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
      if (isOverdue(task)) push('over-' + task.id + t + ((task.priority === 'High' || task.priority === 'Urgent') ? '-' + Math.floor(Date.now() / (INTENSITY_GAP[s.settings.intensity] || INTENSITY_GAP.Strict)) : ''), 'Overdue: ' + task.title, 'This is still open. Start it now or snooze with a reason.', task.id);
    });
    quizSubjects(s.subjects).forEach((x) => { const d = daysUntil(x.quiz); if (d <= 7) push('quiz-' + x.name + x.quiz + t, (d === 0 ? 'Quiz today: ' : 'Quiz ' + countdownLabel(x.quiz).toLowerCase() + ': ') + x.name, 'Quiz or exam on ' + fmtDate(x.quiz) + '. Add a study quest for ' + x.name + '.'); });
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
  const catOf = (id) => s.categories.find((c) => c.id === id) || { name: 'General', color: '#c6e265', icon: 'flag' };
  const focusBlocks = todaysBlocks.filter((b) => b.type === 'focus');
  const socialUnlocked = focusBlocks.every((b) => b.status === 'done');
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

  const [snoozeTarget, setSnoozeTarget] = useState(null);
  const completeTask = (task, date) => { cancelNativeReminders(task); up((n) => {
    const x = n.tasks.find((y) => y.id === task.id); if (!x) return;
    x.occurrences = x.occurrences || {};
    if (x.occurrences[date] && x.occurrences[date].status === 'done') return;
    x.occurrences[date] = { status: 'done', at: Date.now() };
    const pts = prioPts(x); n.points += pts;
    n.log.push({ id: uid(), date: t, text: 'Completed ' + x.title, points: pts });
  }); };
  const snoozeTask = (task) => setSnoozeTarget(task);
  const applySnooze = (until, label, reason) => {
    if (!snoozeTarget) return;
    up((n) => { n.snoozes[snoozeTarget.id] = until; n.log.push({ id: uid(), date: t, text: 'Snoozed ' + snoozeTarget.title + ' to ' + label + (reason ? ': ' + reason : ''), points: 0 }); });
    setSnoozeTarget(null);
  };

  const completeBlock = (b) => up((n) => { const x = n.blocks.find((y) => y.id === b.id); if (!x || x.status === 'done') return; x.status = 'done'; n.points += x.points || 0; n.log.push({ id: uid(), date: t, text: 'Completed ' + x.title, points: x.points || 0 }); });
  const skipBlock = (b) => up((n) => { const x = n.blocks.find((y) => y.id === b.id); if (x) x.status = 'skipped'; });
  const starterBlocks = s.blocks.filter(isStarterBlock);
  const deleteBlock = (b) => { if (window.confirm('Delete "' + b.title + '"?')) up((n) => { n.blocks = n.blocks.filter((x) => x.id !== b.id); }); };
  const deleteTask = (task) => { if (window.confirm('Delete "' + task.title + '"?')) { cancelNativeReminders(task); up((n) => { n.tasks = n.tasks.filter((x) => x.id !== task.id); }); } };
  const removeStarters = () => up((n) => { n.blocks = n.blocks.filter((b) => !isStarterBlock(b)); n.starterCleanupDismissed = true; });
  const startStudy = (subject) => {
    const studyCat = s.categories.find(isStudyCat) || s.categories[0];
    setEditBlock(null);
    setBlockPreset({ title: 'Study: ' + subject.name, categoryId: studyCat ? studyCat.id : '', subject: subject.name, minutes: 50 });
    setSheet('block');
  };

  if (!s.onboarded) return <Onboarding onDone={(data) => up((n) => { Object.assign(n, data); n.onboarded = true; })} />;

  const nextBlock = todaysBlocks.find((b) => b.status === 'pending' && (b.type !== 'social' || socialUnlocked)) || todaysBlocks.find((b) => b.status === 'pending');
  const nextTask = todaysTasks.find((x) => occStatus(x, t) === 'pending');

  const questTitle = doneCount === 0 ? 'Your quest is ready' : doneCount >= totalCount && totalCount > 0 ? 'Quest complete' : 'Quest in progress';
  const smallIcons = (onEdit, onDelete, dark) => (
    <span className="cardicons">
      <button aria-label="Edit" className={'iconmini' + (dark ? ' ondark' : '')} onClick={onEdit}><Icon name="pencil" size={15} /></button>
      <button aria-label="Delete" className={'iconmini danger' + (dark ? ' ondark' : '')} onClick={onDelete}><Icon name="trash" size={15} /></button>
    </span>
  );
  const blockCard = (b, i) => {
    const cat = catOf(b.categoryId);
    const isNight = b.type === 'report' && b.status !== 'done';
    const lockedSocial = b.type === 'social' && !socialUnlocked;
    const done = b.status === 'done';
    if (done || b.status === 'skipped') return (
      <div key={b.id} className="quest donecard compact cardin" style={{ animationDelay: Math.min(i, 8) * 60 + 'ms' }}>
        <div className="qtop"><h3 className="donetitle">{b.title}</h3>
          <span className="statuspill done"><Icon name="check" size={12} />{done ? 'Complete' : 'Skipped'}</span>
          {done && <button className="textact" onClick={() => up((n) => { const x = n.blocks.find((y) => y.id === b.id); if (x) x.status = 'pending'; })}>Undo</button>}{smallIcons(() => { setEditBlock(b); setSheet('block'); }, () => deleteBlock(b), false)}
        </div>
        <div className="meta"><Icon name="clock" size={14} />{rangeLabel(b.startTime, b.minutes)} · +{b.points} pts</div>
      </div>
    );
    return (
      <div key={b.id} className={'quest cardin' + (isNight ? ' darkcard' : '')}
        style={{ background: isNight ? undefined : catColor(cat), animationDelay: Math.min(i, 8) * 60 + 'ms' }}>
        <div className="qtop"><h3>{b.title}</h3>
          {lockedSocial && <span className="statuspill">Locked</span>}
          {b.status === 'failed' && <span className="statuspill">Failed</span>}
          {smallIcons(() => { setEditBlock(b); setSheet('block'); }, () => deleteBlock(b), isNight)}
        </div>
        <div className="meta"><Icon name="clock" size={14} />{rangeLabel(b.startTime, b.minutes)} · +{b.points} pts{lockedSocial ? ' · Complete focus blocks first' : ''}</div>
        <div className="acts">
          <button className={isNight ? 'limepill' : 'blackpill'} disabled={lockedSocial} style={lockedSocial ? { opacity: .45 } : {}}
            onClick={() => b.type === 'report' ? document.getElementById('nightreport')?.scrollIntoView({ behavior: 'smooth' }) : setLock({ kind: 'block', id: b.id, date: t })}>
            <Icon name={b.type === 'report' ? 'moon' : 'lock'} size={18} />{b.type === 'report' ? 'Write Night Report' : b.type === 'social' ? 'Start Social Timer' : 'Lock In'}
          </button>
          {b.type !== 'report' && !lockedSocial && <button className="textact" onClick={() => completeBlock(b)}>Without timer</button>}
          {b.type !== 'report' && <button className="textact" onClick={() => skipBlock(b)}>Skip</button>}
        </div>
      </div>
    );
  };

  return (
    <div className="app">
      {view === 'today' && (
        <div className="screen">
          {updateInfo && updateDismissed !== updateInfo.versionCode && (
            <div className="banner cardin" style={{ background: 'var(--olive, #39442f)' }}>
              <div className="beyebrow"><Icon name="arrow" size={16} />Update available · v{updateInfo.versionName}</div>
              <h3>Questbound {updateInfo.versionName} is ready</h3>
              <p>{updateInfo.notes || 'A newer version is available.'} Android will ask you to confirm the install, that one tap is required.</p>
              <div className="acts">
                <button style={{ background: 'var(--lime)', color: '#14181a' }} onClick={() => startUpdateDownload(updateInfo)}><Icon name="arrow" size={16} />Update now</button>
                <button style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }} onClick={() => { setUpdateDismissed(updateInfo.versionCode); try { localStorage.setItem('qb-dismissed-update', String(updateInfo.versionCode)); } catch (e) {} }}>Later</button>
              </div>
            </div>
          )}
          {escalated.length > 0 && (
            <div className="banner cardin">
              <div className="beyebrow"><Icon name="alert" size={16} />{escalated[0].priority} priority{isOverdue(escalated[0]) ? ' · Overdue' : ''}{escalated.length > 1 && <span style={{ background: 'rgba(255,255,255,.25)', borderRadius: 999, padding: '2px 8px', letterSpacing: 0 }}>+{escalated.length - 1} more</span>}</div>
              <h3>{escalated[0].title}</h3>
              <p>This stays until you start, complete, or snooze with a reason.</p>
              <div className="acts">
                <button style={{ background: '#14181a', color: '#f4f1e6' }} onClick={() => setLock({ kind: 'task', id: escalated[0].id, date: t })}><Icon name="play" size={16} />Start Now</button>
                <button style={{ background: '#fff', color: '#14181a' }} onClick={() => completeTask(escalated[0], t)}><Icon name="check" size={16} />Complete</button>
                <button style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }} onClick={() => snoozeTask(escalated[0])}>Snooze With Reason</button>
              </div>
            </div>
          )}
          <div className="todayhead">
            <div className="avatar">{(s.name || 'Q')[0].toUpperCase()}</div>
            <div className="grow">
              <div className="date">{new Date(t + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long' }) + ', ' + Number(t.slice(8)) + ' ' + new Date(t + 'T12:00:00').toLocaleDateString('en-GB', { month: 'short' })}</div>
              <h1>{questTitle}</h1>
            </div>
            <button className="iconbtn" aria-label="Notifications" onClick={() => setSheet('notifs')}><Icon name="bell" size={21} />{unread > 0 && <span className="badge">{unread > 9 ? '9+' : unread}</span>}</button>
          </div>

          {starterBlocks.length > 0 && !s.starterCleanupDismissed && (
            <div className="card cardin" style={{ marginTop: 16 }}>
              <h2>Starter quests found</h2>
              <p className="sub" style={{ marginTop: 6 }}>{starterBlocks.length} pre-added quest{starterBlocks.length > 1 ? 's were' : ' was'} added by the old version. Remove {starterBlocks.length > 1 ? 'them' : 'it'}? Your own tasks, points and streak stay untouched.</p>
              <div className="acts">
                <button className="blackpill" onClick={removeStarters}><Icon name="trash" size={16} />Remove starter quests</button>
                <button className="ghostbtn" onClick={() => up((n) => { n.starterCleanupDismissed = true; })}>Keep them</button>
              </div>
            </div>
          )}

          <div className="hero topo cardin">
            <div className="inner">
              <div className="eyebrow">Next up · {fmtTime(nextBlock && nextBlock.startTime ? nextBlock.startTime : nowHM())}</div>
              {nextBlock ? (<>
                <h2>{nextBlock.title}</h2>
                <div className="meta">{nextBlock.minutes} min · +{nextBlock.points} pts{nextBlock.type === 'social' && !socialUnlocked ? ' · Locked until focus blocks are done' : ''}</div>
                {(nextBlock.startTime && nextBlock.startTime <= nowHM()) || nextBlock.type === 'report' ? (<>
                  <button className="primary" disabled={nextBlock.type === 'social' && !socialUnlocked}
                    onClick={() => nextBlock.type === 'report' ? document.getElementById('nightreport')?.scrollIntoView({ behavior: 'smooth' }) : completeBlock(nextBlock)}>
                    <Icon name="play" size={20} />{nextBlock.type === 'report' ? 'Write Night Report' : 'Mark Complete'}
                  </button>
                  {nextBlock.type !== 'report' && <div className="quietrow"><button className="quiet" onClick={() => setLock({ kind: 'block', id: nextBlock.id, date: t })}>Lock In instead</button><button className="quiet" onClick={() => completeBlock(nextBlock)}>Without timer</button><button className="quiet" onClick={() => skipBlock(nextBlock)}>Skip</button></div>}
                </>) : (<>
                  <button className="primary" disabled={nextBlock.type === 'social' && !socialUnlocked}
                    onClick={() => setLock({ kind: 'block', id: nextBlock.id, date: t })}>
                    <Icon name="play" size={20} />{nextBlock.type === 'social' && !socialUnlocked ? 'Locked' : nextBlock.type === 'social' ? 'Start Social Timer' : 'Lock In'}
                  </button>
                  <div className="quietrow"><button className="quiet" onClick={() => skipBlock(nextBlock)}>Skip</button></div>
                </>)}
                <div className="heroicons">{smallIcons(() => { setEditBlock(nextBlock); setSheet('block'); }, () => deleteBlock(nextBlock), true)}</div>
              </>) : nextTask ? (<>
                <h2>{nextTask.title}</h2>
                <div className="meta">Due today · +{prioPts(nextTask)} pts</div>
                <button className="primary" onClick={() => setLock({ kind: 'task', id: nextTask.id, date: t })}><Icon name="play" size={20} />Lock In</button>
              </>) : totalCount === 0 ? (<>
                <h2>No quests yet</h2>
                <div className="meta">Your path starts empty. Add only what you choose.</div>
                <button className="primary" onClick={() => setSheet('add')}><Icon name="plus" size={20} />Add your first quest</button>
              </>) : (<>
                <h2>Day cleared</h2>
                <div className="meta">Everything is done. Night report, then rest.</div>
              </>)}
            </div>
          </div>

          <button className="progresspill" onClick={() => setSheet('rewards')}>
            <span className="prow">
              <Icon name="check" size={15} style={{ color: 'var(--accent)' }} /><b>{doneCount}/{totalCount} blocks</b>
              <span style={{ color: 'var(--dim)' }}>·</span>
              <Icon name="flame" size={15} style={{ color: 'var(--coral)' }} /><b>{streak} day streak</b>
              <span className="rewards">Rewards<Icon name="arrowr" size={13} /></span>
            </span>
            <span className="bar thin" style={{ display: 'block' }}><div style={{ width: score + '%' }} /></span>
          </button>

          <div className="sectionhead"><h2>Today's Quest Path</h2><button className="minpill" onClick={() => window.alert('Minimum day: one focus block plus the night report keeps your streak alive.')}>Minimum Day</button></div>
          {todaysBlocks.filter((b) => (!nextBlock || b.id !== nextBlock.id) && b.status !== 'done' && b.status !== 'skipped').map(blockCard)}
          {todaysTasks.map((task, i) => {
            const cat = catOf(task.categoryId); const done = occStatus(task, t) === 'done';
            return (
              <div key={task.id} className={'quest cardin' + (done ? ' donecard compact' : '')} style={{ background: done ? undefined : catColor(cat), animationDelay: Math.min(i, 8) * 60 + 'ms' }}>
                <div className="qtop"><h3 className={done ? 'donetitle' : ''}>{task.title}</h3>
                  {done ? <span className="statuspill done"><Icon name="check" size={12} />Complete</span>
                    : (task.priority === 'High' || task.priority === 'Urgent') && <span className="statuspill" style={{ background: 'var(--coral)', color: '#fff' }}>{task.priority}</span>}
                  {smallIcons(() => { setEditTask(task); setSheet('task'); }, () => deleteTask(task), false)}
                </div>
                <div className="meta"><Icon name="clock" size={14} />{task.deadlineTime ? rangeLabel(task.deadlineTime, task.effort || 30) + ' · ' : ''}+{prioPts(task)} pts{task.repeat !== 'One time' ? ' · ' + task.repeat : ''}</div>
                {!done && <div className="acts">
                  <button className="blackpill" onClick={() => setLock({ kind: 'task', id: task.id, date: t })}><Icon name="lock" size={18} />Lock In</button>
                  <button className="textact" onClick={() => completeTask(task, t)}>Without timer</button>
                </div>}
              </div>
            );
          })}
          {todaysBlocks.filter((b) => (!nextBlock || b.id !== nextBlock.id) && (b.status === 'done' || b.status === 'skipped')).map(blockCard)}
          {totalCount === 0 && (
            <div className="empty">
              <p style={{ margin: '0 0 14px' }}>No quests yet. Nothing is added for you. Add your first task or focus block when you are ready.</p>
              <button className="blackpill" onClick={() => setSheet('add')}><Icon name="plus" size={18} />Add a quest</button>
            </div>
          )}

          {(() => { const weak = sortedSubjects(s.subjects).find((x) => x.weak); const hasStudyToday = todaysBlocks.some((b) => b.subject === (weak && weak.name) || (weak && b.title === 'Study: ' + weak.name)); return weak && !hasStudyToday ? (
            <div className="card cardin" style={{ borderRadius: 26, padding: 16 }}>
              <div className="flex"><span className="icontile" style={{ background: 'var(--amber)', width: 36, height: 36, borderRadius: 12 }}><Icon name="book" size={19} /></span>
                <span className="grow"><b>Weak subject: {weak.name}</b><div className="sub">Weak, start here{weak.quiz && weak.quiz >= t ? ' · Quiz ' + fmtDate(weak.quiz) + ' (' + countdownLabel(weak.quiz) + ')' : ''}</div></span>
                <button className="blackpill" onClick={() => startStudy(weak)}><Icon name="plus" size={16} />Study quest</button></div>
            </div>) : null; })()}
          <Deadlines s={s} catOf={catOf} setLock={setLock} onAll={() => setView('tasks')} onQuiz={startStudy} />
          <CountsHabits s={s} up={up} />
          <NightReport s={s} up={up} />
        </div>
      )}

      {view === 'tasks' && <TasksView s={s} up={up} catOf={catOf} setSheet={setSheet} setEditTask={setEditTask} setEditCat={setEditCat} setCatId={setCatId} completeTask={completeTask} setLock={setLock} />}
      {view === 'week' && <WeekView s={s} catOf={catOf} />}
      <button className="urgefab" onClick={() => setUrgeOpen(true)}><Icon name="zap" size={17} />Urge?</button>

      <div className="navwrap"><nav className="nav">
        <button className={view === 'today' ? 'active' : ''} onClick={() => setView('today')}><Icon name="flag" size={21} />Today</button>
        <button className={view === 'tasks' ? 'active' : ''} onClick={() => setView('tasks')}><Icon name="list" size={21} />Tasks</button>
        <button className="plus" aria-label="Add" onClick={() => setSheet('add')}><Icon name="plus" size={30} /></button>
        <button className={view === 'week' ? 'active' : ''} onClick={() => setView('week')}><Icon name="calendar" size={21} />Week</button>
        <button className={view === 'more' ? 'active' : ''} onClick={() => setSheet('more')}><Icon name="dots" size={21} />More</button>
      </nav></div>

      {sheet === 'more' && (
        <div className="sheetwrap" onClick={() => setSheet(null)}>
          <div className="menusheet" onClick={(e) => e.stopPropagation()}>
            <div className="menucard">
              {[
                ['bell', '#f2b8c6', 'Notifications', unread ? unread + ' unread' : 'Reminders, deadlines and nudges', 'notifs'],
                ['chart', '#b7a6e8', 'Records', 'Reports, sessions and urge log', 'records'],
                ['trophy', '#f5c542', 'Rewards', 'Score, streak, badges and weekly reward', 'rewards'],
                ['settings', '#c6e265', 'Settings', 'Reminders, quiet hours and profile', 'settings'],
              ].map(([icon, color, label, detail, target]) => (
                <button key={target} className="menurow" onClick={() => setSheet(target)}>
                  <span className="mtile" style={{ background: color }}><Icon name={icon} size={21} /></span>
                  <span className="grow"><b>{label}</b><span>{detail}</span></span>
                  <Icon name="arrowr" size={19} style={{ color: 'var(--dim)' }} />
                </button>
              ))}
            </div>
            <button className="menuclose" aria-label="Close" onClick={() => setSheet(null)}><Icon name="x" size={24} /></button>
          </div>
        </div>
      )}

      {sheet === 'add' && (
        <div className="sheetwrap" onClick={() => setSheet(null)}>
          <div className="menusheet" onClick={(e) => e.stopPropagation()}>
            <div className="menucard">
              {[
                ['flag', '#c6e265', 'Task', 'Deadline work, one time or repeating', () => { setEditTask(null); setSheet('task'); }],
                ['lock', '#b7a6e8', 'Focus Block', 'A timed lock-in session today', () => setSheet('block')],
                ['heart', '#f5c542', 'Habit', 'A daily count you keep', () => setSheet('habit')],
              ].map(([icon, color, label, detail, go]) => (
                <button key={label} className="menurow" onClick={go}>
                  <span className="mtile" style={{ background: color }}><Icon name={icon} size={21} /></span>
                  <span className="grow"><b>{label}</b><span>{detail}</span></span>
                  <Icon name="arrowr" size={19} style={{ color: 'var(--dim)' }} />
                </button>
              ))}
            </div>
            <button className="menuclose" aria-label="Close" onClick={() => setSheet(null)}><Icon name="x" size={24} /></button>
          </div>
        </div>
      )}
      {sheet === 'task' && <TaskForm s={s} up={up} task={editTask} close={() => setSheet(null)} />}
      {sheet === 'block' && <BlockForm s={s} up={up} block={editBlock} preset={blockPreset} close={() => { setSheet(null); setEditBlock(null); setBlockPreset(null); }} />}
      {sheet === 'habit' && <HabitForm s={s} up={up} close={() => setSheet(null)} />}
      {sheet === 'category' && <CategoryForm s={s} up={up} cat={editCat} close={() => setSheet(null)} />}
      {sheet === 'catdetail' && <CategoryDetail s={s} up={up} catId={catId} close={() => setSheet(null)} setEditTask={setEditTask} setEditCat={setEditCat} setSheet={setSheet} completeTask={completeTask} setLock={setLock} catOf={catOf} startStudy={startStudy} />}
      {sheet === 'notifs' && <Notifs s={s} up={up} close={() => setSheet(null)} completeTask={completeTask} snoozeTask={snoozeTask} setLock={setLock} />}
      {sheet === 'rewards' && <Rewards s={s} up={up} streak={streak} score={score} close={() => setSheet(null)} />}
      {sheet === 'records' && <Records s={s} close={() => setSheet(null)} />}
      {sheet === 'settings' && <Settings s={s} up={up} close={() => setSheet(null)} openStudy={() => { const sc = s.categories.find(isStudyCat); if (sc) { setCatId(sc.id); setSheet('catdetail'); } else { setView('tasks'); setSheet(null); } }} />}
      {snoozeTarget && <SnoozeSheet task={snoozeTarget} close={() => setSnoozeTarget(null)} apply={applySnooze} intensity={s.settings.intensity} />}
      {urgeOpen && <UrgeFlow s={s} up={up} close={() => setUrgeOpen(false)} />}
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
        <div className="handle" />
        <div className="toprow" style={{ marginBottom: 16 }}><h2>{title}</h2><button className="iconbtn" style={{ background: 'var(--surface-alt)', width: 36, height: 36 }} onClick={close} aria-label="Close"><Icon name="x" size={18} /></button></div>
        {children}
      </div>
    </div>
  );
}

function Page({ title, close, children }) {
  return (
    <div className="page">
      <div className="pageinner">
        <div className="pagehead">
          <button className="iconbtn" onClick={close} aria-label="Back"><Icon name="arrowl" size={20} /></button>
          <h1>{title}</h1>
        </div>
        {children}
      </div>
    </div>
  );
}

function UrgeFlow({ s, up, close }) {
  const savedUrge = s && s.activeUrge;
  const [urgeId] = useState(() => (savedUrge && savedUrge.id) || uid());
  const [endAt] = useState(() => (savedUrge && savedUrge.endAt) || Date.now() + 600000);
  const [left, setLeft] = useState(() => Math.max(0, Math.round((endAt - Date.now()) / 1000)));
  const [what, setWhat] = useState('');
  const [phase, setPhase] = useState('wait'); // wait | resisted | gavein
  const [reason, setReason] = useState('');
  useEffect(() => {
    // Log immediately on open, so closing never loses the record. Outcome updates later.
    up((n) => {
      if (!n.urges.some((u) => u.id === urgeId)) n.urges.push({ id: urgeId, date: today(), text: 'Unspecified', at: Date.now(), resisted: null });
      n.activeUrge = { id: urgeId, endAt };
    });
  }, []);
  useEffect(() => {
    if (phase !== 'wait') return;
    const tick = () => setLeft(Math.max(0, Math.round((endAt - Date.now()) / 1000)));
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [phase, endAt]);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const C = 2 * Math.PI * 106;
  const resist = () => {
    up((n) => {
      const u = n.urges.find((x) => x.id === urgeId);
      if (u) { u.text = what.trim() || u.text; u.resisted = true; } else n.urges.push({ id: urgeId, date: today(), text: what.trim() || 'Unspecified', at: Date.now(), resisted: true });
      n.activeUrge = null;
      n.points += 5;
      n.log.push({ id: uid(), date: today(), text: 'Resisted urge' + (what.trim() ? ': ' + what.trim() : ''), points: 5 });
    });
    setPhase('resisted');
  };
  const giveIn = () => {
    up((n) => {
      const u = n.urges.find((x) => x.id === urgeId);
      if (u) { u.text = what.trim() || u.text; u.resisted = false; u.reason = reason.trim(); } else n.urges.push({ id: urgeId, date: today(), text: what.trim() || 'Unspecified', at: Date.now(), resisted: false, reason: reason.trim() });
      n.activeUrge = null;
      n.log.push({ id: uid(), date: today(), text: 'Gave in to urge' + (reason.trim() ? ': ' + reason.trim() : ''), points: 0 });
    });
    setPhase('gavein');
  };
  return (
    <div className="lockin topo">
      <div className="wrap centre">
        <span className="catpill" style={{ background: 'var(--amber)' }}><Icon name="zap" size={18} />Urge</span>
        {phase === 'wait' && (<>
          <h2 style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.2, margin: '20px 0 0' }}>Wait it out.</h2>
          <p style={{ fontWeight: 600, color: 'rgba(255,255,255,.7)', margin: '8px 0 0' }}>Urges peak and pass. Ten minutes, phone down, breathe.</p>
          <div className="ringmini" style={{ margin: '28px 0' }}>
            <svg width="240" height="240" viewBox="0 0 240 240">
              <circle cx="120" cy="120" r="106" fill="none" stroke="rgba(255,255,255,.16)" strokeWidth="14" />
              <circle cx="120" cy="120" r="106" fill="none" stroke="var(--amber)" strokeWidth="14" strokeLinecap="round"
                strokeDasharray={C} strokeDashoffset={C * (1 - left / 600)} transform="rotate(-90 120 120)" />
            </svg>
            <span style={{ flexDirection: 'column', color: '#f4f1e6' }}>
              <span className="timer">{mm}:{ss}</span>
              <small style={{ fontWeight: 700, color: 'rgba(255,255,255,.7)', marginTop: 6 }}>{left === 0 ? 'You waited it out' : 'until the urge passes'}</small>
            </span>
          </div>
          <div style={{ width: '100%' }}>
            <input type="text" placeholder="What pulled you? (optional)" value={what} onChange={(e) => setWhat(e.target.value)} />
            <button className="primary" style={{ marginTop: 4 }} onClick={resist}><Icon name="check" size={20} />I resisted, take 5 pts</button>
            <div className="field" style={{ marginTop: 16, textAlign: 'left' }}>
              <input type="text" placeholder="Reason if you give in (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            <button className="ghostbtn" style={{ justifyContent: 'center', width: '100%', background: 'transparent', borderColor: 'rgba(255,255,255,.35)', color: 'rgba(255,255,255,.85)', padding: 12 }} onClick={giveIn}>I gave in</button>
            <button className="ghost" style={{ color: 'rgba(255,255,255,.6)', marginTop: 8 }} onClick={() => { up((n) => { n.activeUrge = null; const u = n.urges.find((x) => x.id === urgeId); if (u && what.trim()) u.text = what.trim(); }); close(); }}>Close (urge already logged)</button>
          </div>
        </>)}
        {phase === 'resisted' && (<>
          <div style={{ background: 'var(--lime)', color: '#14181a', borderRadius: 999, padding: '12px 20px', fontSize: 18, fontWeight: 900, margin: '28px 0 16px', animation: 'popin .25s ease' }}>Resisted. +5 pts</div>
          <p style={{ fontWeight: 600, color: 'rgba(255,255,255,.75)', margin: 0 }}>Logged in your records. Back to the quest.</p>
          <button className="primary" style={{ marginTop: 24 }} onClick={close}>Done</button>
        </>)}
        {phase === 'gavein' && (<>
          <h2 style={{ fontSize: 26, fontWeight: 900, margin: '28px 0 8px' }}>Logged, no guilt.</h2>
          <p style={{ fontWeight: 600, color: 'rgba(255,255,255,.75)', margin: 0 }}>It is in the record. One slip does not cancel the day. Next block, lock in.</p>
          <button className="primary" style={{ marginTop: 24 }} onClick={close}>Done</button>
        </>)}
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
    const cats = areas.map((a, i) => ({ id: uid(), name: a, color: (AREA_STYLE[a] || [])[0] || COLORS[i % COLORS.length], icon: (AREA_STYLE[a] || [])[1] || ICONS[i % ICONS.length], weeklyTarget: 5 }));
    onDone({ name, roles: customRole ? [...roles, customRole] : roles, areas, subjects, focusStart: start, focusEnd: end, reward, categories: cats });
  };
  return (
    <div className="onb screen">
      <div className="onbhero topo">
        <span className="herochip"><Icon name="flag" size={17} />Build your discipline quest</span>
        <h1>A plan built from your life, not someone else's.</h1>
        <p>Questbound. Bound to your quest. Locked into your day.</p>
      </div>
      <div className="steps">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className={i <= step ? 'on' : ''} />)}</div>
      <div className="stepcap">Step {step + 1} of 6: {['Who are you', 'Your focus areas', 'Your subjects', 'Your schedule', 'Your weekly reward', 'Ready'][step]}</div>
      <div className="card" style={{ marginTop: 0, padding: 20 }}>
      {step === 0 && (<>
        <h2>Who are you?</h2><p className="sub">Pick every role that fits. You can be all of them at once.</p>
        <div className="field" style={{ marginTop: 16 }}><label>Your name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" /></div>
        <div className="rolegrid" style={{ marginTop: 16 }}>{ROLES.map((r, i) => {
          const meta = { Student: ['book', '#c6e265', 'Classes, quizzes, exams'], Founder: ['rocket', '#f5c542', 'Building your own thing'], Freelancer: ['briefcase', '#b7a6e8', 'Clients and projects'], 'Job Seeker': ['target', '#9fd8c9', 'Applications and interviews'], Employee: ['users', '#f2b8c6', 'Work and deadlines'] }[r];
          const on = roles.includes(r);
          return (
            <div key={r} style={{ position: 'relative' }}>
            <button className={'roletile notch-card-sm' + (on ? ' on' : '')} style={{ background: meta[1] }} onClick={() => toggle(roles, setRoles, r)}>
              <Icon name={meta[0]} size={26} />
              <b>{r}</b><span>{meta[2]}</span>
            </button>
            <span className={'notcharrow' + (on ? ' on' : '')}><Icon name={on ? 'check' : 'arrow'} size={17} /></span>
            </div>
          );
        })}</div>
        <div className="field" style={{ marginTop: 14 }}><label>Custom role</label><input value={customRole} onChange={(e) => setCustomRole(e.target.value)} placeholder="For example: Content Creator" /></div>
      </>)}
      {step === 1 && (<>
        <h2>Focus areas</h2><p className="sub">These become your categories.</p>
        <div className="chips" style={{ marginTop: 16 }}>{AREAS.map((a) => <button key={a} className="chip" style={areas.includes(a) ? { background: (AREA_STYLE[a] || [])[0] || '#c6e265', color: '#14181a' } : {}} onClick={() => toggle(areas, setAreas, a)}>{a}</button>)}</div>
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
      </div>
      <div className="flex" style={{ marginTop: 20 }}>
        {step > 0 && <button className="ghostbtn grow" style={{ justifyContent: 'center', padding: 14 }} onClick={() => setStep(step - 1)}>Back</button>}
        <button className="primary black" style={{ marginTop: 0, flex: 2 }} onClick={() => step < 5 ? setStep(step + 1) : finish()}><Icon name={step < 5 ? 'play' : 'flag'} size={19} />{step < 5 ? 'Continue' : 'Build My Quest'}</button>
      </div>
    </div>
  );
}

function Deadlines({ s, catOf, setLock, onAll, onQuiz }) {
  const t = today();
  const items = s.tasks.filter((task) => task.type !== 'Habit' && !task.paused && !task.ended).map((task) => {
    const doneToday = occursOn(task, t) && occStatus(task, t) === 'done';
    let due = nextDue(task);
    if (isOverdue(task)) { const start = task.startDate || task.deadline; for (let d = start; d < t; d = addDays(d, 1)) if (occursOn(task, d) && occStatus(task, d) === 'missed') { due = d; break; } }
    return { task, due, doneToday };
  }).filter((x) => x.due && x.due <= addDays(t, 7));
  // Pending and overdue first. Recurring tasks already done today sink to the bottom.
  items.sort((a, b) => (a.doneToday - b.doneToday) || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
  const pending = items.filter((x) => !x.doneToday);
  const quizzes = quizSubjects(s.subjects).filter((x) => x.quiz <= addDays(t, 14)).map((x) => ({ quiz: x, due: x.quiz }));
  const shown = [...pending.map((x) => ({ ...x })), ...quizzes].sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0).slice(0, 4);
  if (!shown.length) return null;
  const overdueCount = pending.filter((x) => x.due < t).length;
  return (
    <div className="card">
      <div className="toprow"><h2>Deadlines First</h2><button className="minpill" style={{ background: 'var(--surface-alt)' }} onClick={onAll}>All tasks</button></div>
      {overdueCount > 0 && <p style={{ color: 'var(--coral)', fontSize: 14, fontWeight: 600, margin: '8px 0 0' }}>{overdueCount} overdue. Clear one now and the day gets lighter.</p>}
      {shown.map(({ task, quiz, due }) => quiz ? (
        <div key={'quiz-' + quiz.name + due} className="dlrow">
          <span className="cbar" style={{ background: 'var(--amber)' }} />
          <span className="grow"><div className="t">{quiz.name} quiz</div>
            <div className={'c' + (due <= addDays(t, 1) ? ' hot' : '')}>{fmtDate(due)} · {countdownLabel(due)}{quiz.weak ? ' · Weak subject' : ''}</div></span>
          <button className="workpill" onClick={() => onQuiz && onQuiz(quiz)}><Icon name="book" size={15} />Study</button>
        </div>
      ) : (
        <div key={task.id} className="dlrow">
          <span className="cbar" style={{ background: catColor(catOf(task.categoryId)) }} />
          <span className="grow"><div className="t">{task.title}</div>
            <div className={'c' + (due <= t ? ' hot' : '')}>{due < t ? 'Overdue · ' + fmtDate(due) : due === t ? 'Due today' : due === addDays(t, 1) ? 'Due tomorrow · ' + fmtDate(due) : 'Due ' + fmtDate(due)}</div></span>
          <button className="workpill" onClick={() => setLock({ kind: 'task', id: task.id, date: due < t ? t : due })}><Icon name="lock" size={15} />Work</button>
        </div>
      ))}
      {pending.length + quizzes.length > 4 && <button className="ghost" style={{ color: 'var(--dim)', fontWeight: 800 }} onClick={onAll}>+{pending.length + quizzes.length - 4} more due soon</button>}
    </div>
  );
}

function SnoozeSheet({ task, close, apply, intensity }) {
  const [reason, setReason] = useState('');
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowMorning = new Date(tomorrow); tomorrowMorning.setHours(8, 0, 0, 0);
  const gapH = (INTENSITY_GAP[intensity] || INTENSITY_GAP.Strict) / 3600000;
  return (
    <Sheet title={'Snooze: ' + task.title} close={close}>
      <p className="sub" style={{ marginTop: 0 }}>It comes back when the snooze ends. A reason is optional.</p>
      <div className="field" style={{ marginTop: 14 }}><label>Why? (optional)</label><input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Honest reason" /></div>
      <div style={{ display: 'grid', gap: 10 }}>
        <button className="primary black" style={{ marginTop: 0 }} onClick={() => apply(tomorrowMorning.getTime(), 'tomorrow morning', reason.trim())}>Snooze to tomorrow morning</button>
        <button className="ghostbtn" style={{ justifyContent: 'center', padding: 13 }} onClick={() => apply(tomorrow.getTime(), 'tomorrow, same time', reason.trim())}>Tomorrow, same time</button>
        <button className="ghostbtn" style={{ justifyContent: 'center', padding: 13 }} onClick={() => apply(Date.now() + (INTENSITY_GAP[intensity] || INTENSITY_GAP.Strict), 'in ' + gapH + ' hours', reason.trim())}>Just {gapH} hours ({intensity})</button>
      </div>
    </Sheet>
  );
}

function CountsHabits({ s, up }) {
  const [open, setOpen] = useState(false);
  const t = today();
  const habits = s.tasks.filter((x) => x.type === 'Habit');
  if (!habits.length) return null;
  return (
    <div className="collapse">
      <button onClick={() => setOpen(!open)}>
        <span className="grow"><span className="ct" style={{ fontSize: 17 }}>Today's counts</span>
          <div className="cs">{habits.filter((h) => occStatus(h, t) === 'done').length}/{habits.length} habits done</div></span>
        <span className="arrow" style={{ transform: open ? 'rotate(-45deg)' : 'rotate(45deg)' }}><Icon name="arrow" size={18} /></span>
      </button>
      {open && <div className="body">{habits.map((h) => (
        <div key={h.id} className="dlrow" style={{ marginTop: 8 }}>
          <span className="grow"><div className="t">{h.title}</div><div className="c">{(h.counts || {})[t] || 0}/{h.target || 1}{h.unit ? ' ' + h.unit : ''} today</div></span>
          <button className="workpill" onClick={() => up((n) => { const x = n.tasks.find((y) => y.id === h.id); x.counts = x.counts || {}; x.counts[t] = (x.counts[t] || 0) + 1; if (x.counts[t] >= (x.target || 1) && occStatus(x, t) !== 'done') { x.occurrences = x.occurrences || {}; x.occurrences[t] = { status: 'done', at: Date.now() }; n.points += 15; n.log.push({ id: uid(), date: t, text: 'Habit done: ' + x.title, points: 15 }); } })}>+1</button>
        </div>
      ))}</div>}
    </div>
  );
}

function NightReport({ s, up }) {
  const [open, setOpen] = useState(false);
  const t = today(); const r = s.reports[t] || {};
  const [did, setDid] = useState(r.did || ''); const [why, setWhy] = useState(r.why || ''); const [screen, setScreen] = useState(r.screen || ''); const [tomorrow, setTomorrow] = useState(r.tomorrow || '');
  return (
    <div className="collapse" id="nightreport">
      <button onClick={() => setOpen(!open)}>
        <span className="moon"><Icon name="moon" size={22} /></span>
        <span className="grow"><span className="ct">Night report</span>
          <div className="cs">{s.reports[t] ? 'Saved for today' : 'What did you do today, and why?'}</div></span>
        {s.reports[t] && <span className="tag" style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}>Complete</span>}
        <span className="arrow" style={{ transform: open ? 'rotate(-45deg)' : 'rotate(45deg)' }}><Icon name="arrow" size={18} /></span>
      </button>
      {open && (
        <div className="body">
          <div className="field"><label>What did you do today?</label><textarea rows="2" value={did} onChange={(e) => setDid(e.target.value)} /></div>
          <div className="field"><label>Why? What mattered?</label><textarea rows="2" value={why} onChange={(e) => setWhy(e.target.value)} /></div>
          <div className="field"><label>Screen time today</label><input value={screen} onChange={(e) => setScreen(e.target.value)} placeholder="For example: 3h 20m" /></div>
          <div className="field"><label>Tomorrow's most important task</label><input value={tomorrow} onChange={(e) => setTomorrow(e.target.value)} /></div>
          <button className="primary black" onClick={() => up((n) => { const firstTime = !n.reports[t]; n.reports[t] = { did, why, screen, tomorrow }; if (firstTime) { n.points += 15; n.log.push({ id: uid(), date: t, text: 'Night report filed', points: 15 }); const b = n.blocks.find((x) => x.date === t && x.type === 'report'); if (b) b.status = 'done'; } })}><Icon name="moon" size={20} />{s.reports[t] ? 'Update Report' : 'Save Report, +15 Points'}</button>
        </div>
      )}
    </div>
  );
}

function TaskCard({ task, s, up, catOf, setSheet, setEditTask, completeTask, setLock }) {
  const t = today();
  const cat = catOf(task.categoryId);
  const due = nextDue(task);
  const doneToday = occStatus(task, t) === 'done';
  const pct = doneToday ? 100 : 0;
  const overdue = isOverdue(task);
  return (
    <div className={'taskcard cardin' + (overdue ? ' overdue' : '')} style={doneToday ? { opacity: .45 } : {}}>
      <div className="flex" style={{ alignItems: 'flex-start' }}>
        <div className="grow">
          <div className="eyebrowrow">
            <span className="icontile" style={{ background: catColor(cat) }}><Icon name={catIcon(cat)} size={15} /></span>
            <span>{due ? fmtDate(due) : 'Done'}{task.deadlineTime ? ' · ' + fmtTime(task.deadlineTime) : ''}</span>
          </div>
          <h3>{task.title}</h3>
          <div className="meta">{task.type} · {cat.name}{task.subject ? ' · ' + task.subject : ''}{task.repeat !== 'One time' ? ' · ' + task.repeat : ''}</div>
        </div>
        <div className="ringmini">
          <svg width="52" height="52" viewBox="0 0 52 52">
            <circle cx="26" cy="26" r="21" fill="none" stroke="var(--surface-alt)" strokeWidth="5" />
            <circle cx="26" cy="26" r="21" fill="none" stroke={catColor(cat)} strokeWidth="5" strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 21} strokeDashoffset={2 * Math.PI * 21 * (1 - pct / 100)} transform="rotate(-90 26 26)" />
          </svg>
          <span>{pct}%</span>
        </div>
      </div>
      <div className="chiprow">
        {overdue ? <span className="tag hot">Overdue</span> : due === t ? <span className="tag amber">Due today</span> : due ? <span className="tag">{fmtDate(due)}</span> : <span className="tag">Completed</span>}
        {task.priority === 'Urgent' ? <span className="tag hot">Urgent</span> : task.priority === 'High' ? <span className="tag amber">High</span> : <span className="tag">{task.priority || 'Medium'}</span>}
        <span className="tag"><Icon name="clock" size={13} />{task.effort || 30} min</span>
        {due && !doneToday && <span className="tag">{due < t ? Math.round((new Date(t) - new Date(due)) / 86400000) + 'd overdue' : due === t ? 'Ends today' : Math.round((new Date(due) - new Date(t)) / 86400000) + 'd left'}</span>}
        <span className="tag" style={{ background: 'rgba(183,166,232,.5)' }}><Icon name="spark" size={13} />+{prioPts(task)} pts</span>
        {task.paused && <span className="tag">Paused</span>}
      </div>
      {task.type === 'Meeting' && (task.who || task.where) && <div className="meta" style={{ marginTop: 10, color: 'var(--text)' }}>{task.who ? 'With ' + task.who : ''}{task.where ? ' · ' + task.where : ''}</div>}
      {task.notes && <p className="sub" style={{ marginTop: 8 }}>{task.notes}</p>}
      <div className="flex" style={{ marginTop: 16, flexWrap: 'wrap' }}>
        <button className="blackpill" onClick={() => setLock({ kind: 'task', id: task.id, date: t })}><Icon name="lock" size={18} />Work On It</button>
        {!doneToday && <button className="ghostbtn" onClick={() => completeTask(task, occursOn(task, t) ? t : due)}><Icon name="check" size={18} />Complete</button>}
        <button className="iconmini" aria-label="Edit" onClick={() => { setEditTask(task); setSheet('task'); }}><Icon name="pencil" size={15} /></button>
        <button className="iconmini danger" aria-label="Delete" onClick={() => { if (window.confirm('Delete "' + task.title + '"?')) { cancelNativeReminders(task); up((n) => { n.tasks = n.tasks.filter((y) => y.id !== task.id); }); } }}><Icon name="trash" size={15} /></button>
      </div>
    </div>
  );
}

function TasksView({ s, up, catOf, setSheet, setEditTask, setEditCat, setCatId, completeTask, setLock }) {
  const t = today();
  const remaining = (cat) => s.tasks.filter((x) => x.categoryId === cat.id && nextDue(x)).length;
  const weekDone = (cat) => s.blocks.filter((b) => b.categoryId === cat.id && b.date >= addDays(t, -6) && b.status === 'done').length
    + s.tasks.filter((x) => x.categoryId === cat.id && Object.entries(x.occurrences || {}).some(([d, o]) => d >= addDays(t, -6) && o.status === 'done')).length;
  const groups = [['Overdue', (x) => isOverdue(x)], ['Today', (x) => occursOn(x, t) && occStatus(x, t) === 'pending'], ['Tomorrow', (x) => nextDue(x) === addDays(t, 1)], ['This Week', (x) => { const d = nextDue(x); return d && d > addDays(t, 1) && d <= addDays(t, 7); }], ['Later', (x) => { const d = nextDue(x); return d && d > addDays(t, 7); }], ['Paused Series', (x) => x.paused], ['Completed', (x) => !nextDue(x) && !x.paused]];
  const overdueN = s.tasks.filter((x) => x.type !== 'Habit' && isOverdue(x)).length;
  const [typeFilter, setTypeFilter] = useState('All');
  return (
    <div className="screen">
      <h1 className="big">Tasks</h1>
      <p className="sub" style={{ fontSize: 16 }}>Categories first. Deadlines where you can see them.</p>
      {overdueN > 0 && <div style={{ background: 'rgba(232,93,12,.15)', borderRadius: 26, padding: '16px 20px', marginTop: 12, color: 'var(--coral)', fontWeight: 700, display: 'flex', gap: 12, alignItems: 'center' }}><Icon name="alert" size={22} />{overdueN} overdue task{overdueN > 1 ? 's' : ''}. Start with the oldest one.</div>}
      <div className="catgrid" style={{ marginTop: 16 }}>
        {s.categories.map((cat, i) => (
          <div key={cat.id} style={{ position: 'relative' }} className="cardin">
          <button className="cat notch-card-sm" style={{ background: catColor(cat), animationDelay: Math.min(i, 8) * 60 + 'ms' }} onClick={() => { setCatId(cat.id); setSheet('catdetail'); }}>
            <Icon name={catIcon(cat)} size={27} />
            <h3>{cat.name}</h3><div className="count">{remaining(cat)} remaining</div>
            <div className="weekrow"><span>Week</span><span>{weekDone(cat)}/{cat.weeklyTarget || 5}</span></div>
            <div className="bar"><div style={{ width: Math.min(100, (weekDone(cat) / Math.max(1, cat.weeklyTarget || 5)) * 100) + '%' }} /></div>
          </button>
          <span className="notcharrow"><Icon name="arrow" size={17} /></span>
          </div>
        ))}
        <button className="cat add" onClick={() => { setEditCat(null); setSheet('category'); }}>
          <span className="plusc"><Icon name="plus" size={24} /></span><span>Add category</span>
        </button>
      </div>
      <button className="primary black" style={{ marginTop: 16 }} onClick={() => { setEditTask(null); setSheet('task'); }}><Icon name="plus" size={20} />Quick Add Task</button>
      <div className="chips" style={{ marginTop: 14 }}>{['All', ...TYPES].map((x) => <button key={x} className={'chip' + (typeFilter === x ? ' on' : '')} onClick={() => setTypeFilter(x)}>{x}</button>)}</div>
      {groups.map(([label, fn]) => {
        const items = s.tasks.filter((x) => x.type !== 'Habit' && (typeFilter === 'All' || x.type === typeFilter) && fn(x));
        if (!items.length) return null;
        return (<div key={label}><div className="sectionhead"><h2>{label} <span style={{ color: 'var(--dim)', fontSize: 16 }}>{items.length}</span></h2></div>
          {items.map((task) => <TaskCard key={task.id} task={task} s={s} up={up} catOf={catOf} setSheet={setSheet} setEditTask={setEditTask} completeTask={completeTask} setLock={setLock} />)}
        </div>);
      })}
      {s.tasks.length === 0 && <div className="empty">No tasks yet. Tap Quick Add Task and add the first one.</div>}
    </div>
  );
}

function CategoryDetail({ s, up, catId, close, setEditTask, setEditCat, setSheet, completeTask, setLock, catOf, startStudy }) {
  const cat = s.categories.find((c) => c.id === catId);
  const t = today();
  if (!cat) return null;
  const tasks = s.tasks.filter((x) => x.categoryId === cat.id);
  const blocks = s.blocks.filter((b) => b.date === t && b.categoryId === cat.id);
  const weekDone = s.blocks.filter((b) => b.categoryId === cat.id && b.date >= addDays(t, -6) && b.status === 'done').length;
  const pts = s.blocks.filter((b) => b.categoryId === cat.id && b.date >= addDays(t, -6) && b.status === 'done').reduce((a, b) => a + (b.points || 0), 0);
  return (
    <Page title={cat.name} close={close}>
      <div style={{ position: 'relative' }}>
        <div className="notch-card" style={{ background: catColor(cat), borderRadius: 30, padding: '20px 64px 20px 20px', color: '#14181a' }}>
          <Icon name={catIcon(cat)} size={30} />
          <h2 style={{ fontSize: 30, margin: '12px 0 0' }}>{cat.name}</h2>
          <div style={{ fontWeight: 700, color: 'rgba(20,24,26,.7)' }}>{tasks.filter((x) => nextDue(x)).length} remaining · {tasks.filter((x) => !nextDue(x)).length} completed</div>
          <div className="flex" style={{ justifyContent: 'space-between', fontSize: 14, fontWeight: 900, marginTop: 16 }}><span>Weekly target</span><span>{weekDone}/{cat.weeklyTarget || 5}</span></div>
          <div className="bar" style={{ height: 10, background: 'rgba(20,24,26,.15)', marginTop: 6 }}><div style={{ width: Math.min(100, (weekDone / Math.max(1, cat.weeklyTarget || 5)) * 100) + '%', background: '#14181a' }} /></div>
          <div className="chiprow" style={{ marginTop: 16 }}>
            <span className="tag" style={{ background: '#14181a', color: 'var(--lime)', borderRadius: 999, padding: '6px 14px', fontSize: 14 }}><Icon name="star" size={15} />{pts} pts this week</span>
            <span className="tag" style={{ background: 'rgba(255,255,255,.5)', borderRadius: 999, padding: '6px 14px', fontSize: 14 }}>{tasks.length} tasks</span>
          </div>
        </div>
        <span className="notcharrow big"><Icon name="arrow" size={20} /></span>
      </div>
      <button className="primary black" onClick={() => { setEditTask(null); setSheet('task'); }}><Icon name="plus" size={20} />Add Task in {cat.name}</button>
      {isStudyCat(cat) && <SubjectsManager s={s} up={up} cat={cat} startStudy={startStudy} />}
      {blocks.length > 0 && (
        <div className="card" style={{ borderRadius: 30, padding: 20 }}>
          <h2>Today's Blocks</h2>
          {blocks.map((b) => (
            <div key={b.id} className="tlrow">
              <span className="tltime">{b.startTime ? fmtTime(b.startTime) : b.minutes + ' min'}</span>
              <span className="tlpill" style={{ background: b.status === 'done' ? '#c6e265' : catColor(cat) }}>
                <span className="grow"><div className="tt">{b.title}</div><div className="tm">+{b.points} pts · {b.status}</div></span>
                <span className="trange">{b.status}</span>
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="sectionhead"><h2>Tasks and Deadlines</h2></div>
      {tasks.length === 0 && <div className="empty">Nothing here yet.</div>}
      {tasks.map((task) => <TaskCard key={task.id} task={task} s={s} up={up} catOf={catOf} setSheet={setSheet} setEditTask={setEditTask} completeTask={completeTask} setLock={(l) => { close(); setLock(l); }} />)}
      <div className="flex" style={{ marginTop: 18, flexWrap: 'wrap' }}>
        <button className="ghostbtn" onClick={() => { setEditCat(cat); setSheet('category'); }}><Icon name="pencil" size={18} />Edit category</button>
        <button className="ghostbtn danger" onClick={() => { if (window.confirm('Delete category ' + cat.name + '? Tasks stay, uncategorised.')) { up((n) => { n.categories = n.categories.filter((c) => c.id !== cat.id); }); close(); } }}><Icon name="trash" size={18} />Delete</button>
      </div>
    </Page>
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
      <div className="field"><label>Icon</label><div className="chips">{ICONS.map((i) => <button key={i} className={'chip' + (icon === i ? ' on' : '')} style={{ display: 'inline-flex', padding: 12 }} aria-label={i} onClick={() => setIcon(i)}><Icon name={i} size={20} /></button>)}</div></div>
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
    if (task) cancelNativeReminders(task);
    scheduleNativeReminder({ ...data, id: task ? task.id : 'new', intensity: s.settings.intensity, occurrences: {} });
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
      {s.subjects.length > 0 && (isStudyCat(s.categories.find((c) => c.id === f.categoryId)) || f.type === 'Quiz or Exam' || f.type === 'Assignment') && <div className="field"><label>Subject</label><div className="chips">{sortedSubjects(s.subjects).map((x) => <button key={x.name} className={'chip' + (f.subject === x.name ? ' on' : '')} onClick={() => setF({ ...f, subject: f.subject === x.name ? '' : x.name, title: f.title.trim() ? f.title : (f.type === 'Quiz or Exam' ? x.name + ' quiz' : 'Study: ' + x.name), deadline: f.type === 'Quiz or Exam' && x.quiz ? x.quiz : f.deadline })}>{x.name}{x.weak ? ' · weak' : ''}</button>)}</div></div>}
      {f.type === 'Meeting' && <div className="flex"><div className="field grow"><label>Who</label><input value={f.who || ''} onChange={(e) => set('who', e.target.value)} /></div><div className="field grow"><label>Where</label><input value={f.where || ''} onChange={(e) => set('where', e.target.value)} /></div></div>}
      <div className="field"><label>Notes</label><textarea rows="2" value={f.notes || ''} onChange={(e) => set('notes', e.target.value)} /></div>
      <button className="primary" disabled={!f.title.trim()} onClick={save}>{task ? 'Save changes' : 'Add task'}</button>
      {task && task.repeat !== 'One time' && (
        <div className="flex" style={{ marginTop: 12 }}>
          <button className="smallbtn alt" onClick={() => { if (!task.paused) cancelNativeReminders(task); up((n) => { const x = n.tasks.find((y) => y.id === task.id); x.paused = !x.paused; }); close(); }}>{task.paused ? 'Resume series' : 'Pause series'}</button>
          <button className="smallbtn alt danger" onClick={() => { cancelNativeReminders(task); up((n) => { const x = n.tasks.find((y) => y.id === task.id); x.ended = true; }); close(); }}>End series</button>
        </div>
      )}
      {task && <button className="ghost danger" onClick={() => { if (window.confirm('Delete this task?')) { cancelNativeReminders(task); up((n) => { n.tasks = n.tasks.filter((y) => y.id !== task.id); }); close(); } }}>Delete task</button>}
    </Sheet>
  );
}

function BlockForm({ s, up, block, preset, close }) {
  const [title, setTitle] = useState(block ? block.title : preset ? preset.title : ''); const [mins, setMins] = useState(block ? block.minutes : preset && preset.minutes ? preset.minutes : 50); const [cat, setCat] = useState(block ? block.categoryId : preset && preset.categoryId ? preset.categoryId : (s.categories[0] || {}).id || ''); const [start, setStart] = useState(block && block.startTime ? block.startTime : nowHM()); const [subject, setSubject] = useState(block && block.subject ? block.subject : preset && preset.subject ? preset.subject : '');
  return (
    <Sheet title={block ? 'Edit focus block' : 'Focus block'} close={close}>
      <div className="field"><label>Title</label><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="One thing, clearly" /></div>
      {s.subjects.length > 0 && (isStudyCat(s.categories.find((c) => c.id === cat)) || subject) && <div className="field"><label>Subject</label><div className="chips">{sortedSubjects(s.subjects).map((x) => <button key={x.name} className={'chip' + (subject === x.name ? ' on' : '')} onClick={() => { setSubject(subject === x.name ? '' : x.name); if (!title.trim() || title.startsWith('Study: ')) setTitle('Study: ' + x.name); }}>{x.name}{x.weak ? ' · weak' : ''}</button>)}</div></div>}
      <div className="field"><label>Duration</label><div className="chips">{[25, 45, 50, 60, 90].map((m) => <button key={m} className={'chip' + (mins === m ? ' on' : '')} onClick={() => setMins(m)}>{m} min</button>)}</div></div>
      <div className="flex">
        <div className="field grow"><label>Minutes</label><input type="number" min="5" step="5" value={mins} onChange={(e) => setMins(Number(e.target.value))} /></div>
        <div className="field grow"><label>Category</label><select value={cat} onChange={(e) => setCat(e.target.value)}>{s.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="field grow"><label>Start time</label><input type="time" value={start} onChange={(e) => setStart(e.target.value)} /></div>
      </div>
      <button className="primary" disabled={!title.trim()} onClick={() => { up((n) => { if (block) { const b = n.blocks.find((x) => x.id === block.id); if (b) Object.assign(b, { title: title.trim(), categoryId: cat, minutes: mins, points: blockPoints(mins), startTime: start, subject }); } else n.blocks.push({ id: uid(), date: today(), title: title.trim(), categoryId: cat, minutes: mins, type: 'focus', points: blockPoints(mins), status: 'pending', startTime: start, subject }); }); close(); }}>{block ? 'Save changes' : "Add to today's path"}</button>
      {block && <button className="ghost danger" onClick={() => { if (window.confirm('Delete "' + block.title + '"?')) { up((n) => { n.blocks = n.blocks.filter((x) => x.id !== block.id); }); close(); } }}>Delete this quest</button>}
    </Sheet>
  );
}
function HabitForm({ s, up, close }) {
  const [title, setTitle] = useState(''); const [target, setTarget] = useState(1); const [unit, setUnit] = useState(''); const [cat, setCat] = useState((s.categories[0] || {}).id || '');
  return (
    <Sheet title="Habit" close={close}>
      <div className="field"><label>Habit</label><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="For example: Glasses of water" /></div>
      <div className="flex">
        <div className="field grow"><label>Daily target</label><input type="number" min="1" value={target} onChange={(e) => setTarget(Number(e.target.value))} /></div>
        <div className="field grow"><label>Unit (optional)</label><input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="pages, glasses, reps" /></div>
        <div className="field grow"><label>Category</label><select value={cat} onChange={(e) => setCat(e.target.value)}>{s.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      </div>
      <button className="primary" disabled={!title.trim()} onClick={() => { up((n) => n.tasks.push({ id: uid(), title: title.trim(), type: 'Habit', target, unit: unit.trim(), categoryId: cat, priority: 'Medium', effort: 10, repeat: 'Daily', startDate: today(), deadline: today(), reminderTime: '20:00', reminderLead: 'At time', occurrences: {}, counts: {} })); close(); }}>Add habit</button>
    </Sheet>
  );
}

function WeekView({ s, catOf }) {
  const t = today();
  useEffect(() => { document.querySelector('.daycard.sel')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, []);
  const [sel, setSel] = useState(t);
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - new Date(t + 'T12:00:00').getDay()));
  const blocks = s.blocks.filter((b) => b.date === sel);
  const tasks = s.tasks.filter((x) => occursOn(x, sel));
  const weekBlocks = s.blocks.filter((b) => days.includes(b.date));
  const weekDone = weekBlocks.filter((b) => b.status === 'done').length;
  const weekPts = s.log.filter((l) => days.includes(l.date)).reduce((a, l) => a + (l.points || 0), 0);
  const upcoming = [...s.tasks.map((task) => ({ task, due: nextDue(task) })).filter((x) => x.due && x.due >= t), ...quizSubjects(s.subjects).map((x) => ({ quiz: x, due: x.quiz }))].sort((a, b) => a.due < b.due ? -1 : 1).slice(0, 5);
  const dayScore = (d) => {
    const bs = s.blocks.filter((b) => b.date === d);
    if (!bs.length) return null;
    return Math.round((bs.filter((b) => b.status === 'done').length / bs.length) * 100);
  };
  return (
    <div className="screen">
      <div className="weekhero topo cardin">
        <div className="toprow">
          <div><h1>Task schedule</h1>
            <p style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,.75)', margin: '4px 0 0' }}>{weekPts} pts this week{s.reward ? ' · Reward: ' + s.reward : ''}</p></div>
          <span style={{ background: 'rgba(255,255,255,.12)', borderRadius: 999, padding: '10px 16px', fontWeight: 800, display: 'inline-flex', gap: 8, alignItems: 'center' }}><Icon name="calendar" size={18} />Calendar</span>
        </div>
        <div className="bar" style={{ height: 10, background: 'rgba(255,255,255,.2)', marginTop: 16 }}>
          <div style={{ width: (weekBlocks.length ? (weekDone / weekBlocks.length) * 100 : 0) + '%', background: 'var(--lime)' }} />
        </div>
        <div className="weekstrip">
          {days.map((d) => {
            const bs = s.blocks.filter((b) => b.date === d);
            const dn = bs.filter((b) => b.status === 'done').length;
            return (
              <button key={d} className={'daycard' + (d === sel ? ' sel' : '')} onClick={() => setSel(d)}>
                <div className="wd">{new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' })}</div>
                <div className="dn">{Number(d.slice(8))}</div>
                {bs.length > 0 && <span className={'dbadge' + (dn === bs.length ? ' alldone' : '')}>{dn}/{bs.length}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ borderRadius: 30, padding: 20 }}>
        <div className="toprow"><h2>{fmtDate(sel)}</h2>
          <span className="minpill" style={{ background: 'var(--surface-alt)' }}>{sel === t ? 'Today' : sel < t ? (dayScore(sel) === null ? 'No record' : 'Score ' + dayScore(sel)) : 'Coming up'}</span></div>
        <p className="sub" style={{ marginTop: 4 }}>{blocks.filter((b) => b.status === 'done').length}/{blocks.length} blocks done{sel === t ? ' so far' : ''}</p>
        {blocks.map((b) => (
          <div key={b.id} className="tlrow">
            <span className="tltime">{b.startTime ? fmtTime(b.startTime) : b.minutes + ' min'}</span>
            <span className="tlpill" style={{ background: catColor(catOf(b.categoryId)), opacity: b.status === 'done' || b.status === 'skipped' ? .45 : 1 }}>
              <span className="grow"><div className="tt">{b.title}</div><div className="tm">+{b.points} pts · {b.status}</div></span>
              <span className="trange">{rangeLabel(b.startTime, b.minutes) || b.minutes + ' min'}</span>
            </span>
          </div>
        ))}
        {tasks.map((x) => (
          <div key={x.id} className="tlrow">
            <span className="tltime">{x.deadlineTime ? fmtTime(x.deadlineTime) : 'Task'}</span>
            <span className="tlpill" style={{ background: catColor(catOf(x.categoryId)), opacity: occStatus(x, sel) === 'done' ? .45 : 1 }}>
              <span className="grow"><div className="tt">{x.title}</div><div className="tm">+{prioPts(x)} pts · {occStatus(x, sel)}</div></span>
              <span className="trange">{x.priority || 'Medium'}</span>
            </span>
          </div>
        ))}
        {quizSubjects(s.subjects).filter((x) => x.quiz === sel).map((x) => (
          <div key={'selquiz-' + x.name} className="tlrow">
            <span className="tltime">Quiz</span>
            <span className="tlpill" style={{ background: 'var(--amber)' }}>
              <span className="grow"><div className="tt">{x.name} quiz</div><div className="tm">{countdownLabel(x.quiz)}{x.weak ? ' · Weak subject' : ''}</div></span>
              <span className="trange">{fmtDate(x.quiz)}</span>
            </span>
          </div>
        ))}
        {blocks.length + tasks.length === 0 && !quizSubjects(s.subjects).some((x) => x.quiz === sel) && <div className="empty">Nothing scheduled. Rest is also a plan.</div>}
      </div>

      <div className="card" style={{ borderRadius: 30, padding: 20 }}>
        <h2>Progress by Area</h2>
        {s.categories.map((cat) => {
          const done = s.blocks.filter((b) => b.categoryId === cat.id && b.date >= addDays(t, -6) && b.status === 'done').length;
          return (
            <div key={cat.id} style={{ marginTop: 14 }}>
              <div className="flex">
                <span className="icontile" style={{ background: catColor(cat), width: 32, height: 32, borderRadius: 12 }}><Icon name={catIcon(cat)} size={17} /></span>
                <b className="grow">{cat.name}</b><span className="sub">{done}/{cat.weeklyTarget || 5}</span>
              </div>
              <div className="bar" style={{ marginTop: 8 }}><div style={{ width: Math.min(100, (done / Math.max(1, cat.weeklyTarget || 5)) * 100) + '%', background: catColor(cat) }} /></div>
            </div>
          );
        })}
        {s.subjects.length > 0 && <div className="chiprow" style={{ marginTop: 16 }}>{s.subjects.map((x) => <span key={x.name} className="tag" style={x.weak ? { background: 'var(--amber)' } : {}}>{x.name}{x.weak ? ' · weak' : ''}{x.quiz ? ' · ' + fmtDate(x.quiz) : ''}</span>)}</div>}
      </div>

      {upcoming.length > 0 && (
        <div className="card" style={{ borderRadius: 30, padding: 20 }}>
          <h2>Upcoming Deadlines</h2>
          {upcoming.map(({ task, quiz, due }) => quiz ? (
            <div key={'quiz-' + quiz.name + due} className="dlrow">
              <span className="cbar" style={{ background: 'var(--amber)' }} />
              <span className="grow"><div className="t">{quiz.name} quiz</div><div className="c">{fmtDate(due)} · {countdownLabel(due)}{quiz.weak ? ' · Weak subject' : ''}</div></span>
              <span className={'tag' + (due <= addDays(t, 1) ? ' amber' : '')}>{countdownLabel(due)}</span>
            </div>
          ) : (
            <div key={task.id} className="dlrow">
              <span className="cbar" style={{ background: catColor(catOf(task.categoryId)) }} />
              <span className="grow"><div className="t">{task.title}</div><div className="c">{fmtDate(due)}</div></span>
              <span className={'tag' + (due === t ? ' amber' : '')}>{due === t ? 'Today' : fmtDate(due)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="card" style={{ borderRadius: 30, padding: 20 }}>
        <h2>Score History</h2>
        <div className="scorebars">
          {days.map((d) => {
            const sc = dayScore(d);
            return (
              <div key={d} className="sb">
                <div className="sv">{sc === null ? '' : sc}</div>
                <div className="sbar" style={{ height: Math.max(6, ((sc || 0) / 100) * 110) + 'px', background: sc !== null && sc < 40 ? 'var(--coral)' : '#a8cc4a', opacity: sc === null ? .25 : 1 }} />
                <div className="sd">{new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'narrow' })}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Notifs({ s, up, close, completeTask, snoozeTask, setLock }) {
  const t = today();
  const unread = s.notifications.filter((x) => !x.read).length;
  return (
    <Page title="Notifications" close={close}>
      <div className="flex" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
        <span className="tag" style={{ borderRadius: 999, padding: '6px 14px', fontSize: 14 }}>{unread} unread</span>
        <span className="tag" style={{ borderRadius: 999, padding: '6px 14px', fontSize: 14 }}>{s.settings.intensity}</span>
        <span className="grow" />
        <button className="smallbtn alt" onClick={() => up((n) => n.notifications.forEach((x) => { x.read = true; }))}>Mark all read</button>
        <button className="smallbtn alt" onClick={() => up((n) => { n.notifications = n.notifications.filter((x) => !x.read); })}>Clear read</button>
      </div>
      {s.notifications.length === 0 && <div className="sandbox" style={{ fontWeight: 600, color: 'var(--dim)' }}>All quiet. For now.</div>}
      {s.notifications.map((x) => {
        const task = x.taskId ? s.tasks.find((y) => y.id === x.taskId) : null;
        const high = task && (task.priority === 'High' || task.priority === 'Urgent');
        return (
          <div key={x.id} className={'notif' + (x.read ? '' : ' unread') + (!x.read && high ? ' high' : '')}
            onClick={() => up((n) => { const y = n.notifications.find((z) => z.id === x.id); if (y) y.read = true; })}>
            <span className="ntile"><Icon name={high ? 'zap' : 'clock'} size={19} /></span>
            <div className="grow">
              <div className="flex"><b className="grow">{x.title}</b>{!x.read && <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--coral)', flex: 'none' }} />}</div>
              <div className="sub">{x.body}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--dim)', marginTop: 4 }}>{new Date(x.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</div>
              {task && <div className="flex" style={{ marginTop: 12, flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                <button className="smallbtn" onClick={() => { close(); setLock({ kind: 'task', id: task.id, date: t }); }}>Start</button>
                <button className="smallbtn alt" onClick={() => completeTask(task, t)}>Complete</button>
                <button className="smallbtn alt" onClick={() => snoozeTask(task)}>Snooze</button>
              </div>}
            </div>
          </div>
        );
      })}
    </Page>
  );
}

function Rewards({ s, up, streak, score, close }) {
  const level = Math.floor(s.points / 500) + 1;
  const levelNames = ['Starter', 'Locked In', 'Quest Runner', 'Streak Keeper', 'Discipline Pro', 'Questbound'];
  const badges = [
    ['First quest', 'Clear your first block or task', s.log.length >= 1], ['100 points', 'Earn 100 total points', s.points >= 100],
    ['500 points', 'Earn 500 total points', s.points >= 500], ['3 day streak', 'Show up 3 days in a row', streak >= 3],
    ['7 day streak', 'Show up 7 days in a row', streak >= 7], ['Night reporter', 'File 3 night reports', Object.keys(s.reports).length >= 3],
    ['Urge resister', 'Resist 3 urges', s.urges.filter((u) => u.resisted !== false).length >= 3], ['Level 3', 'Reach level 3', level >= 3],
  ];
  const C = 2 * Math.PI * 41;
  return (
    <Page title="Rewards" close={close}>
      <div className="topo" style={{ borderRadius: 30, padding: 20, color: '#fff' }}>
        <div className="flex" style={{ alignItems: 'center' }}>
          <div className="ringmini">
            <svg width="92" height="92" viewBox="0 0 92 92">
              <circle cx="46" cy="46" r="41" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="10" />
              <circle cx="46" cy="46" r="41" fill="none" stroke="#c6e265" strokeWidth="10" strokeLinecap="round"
                strokeDasharray={C} strokeDashoffset={C * (1 - score / 100)} transform="rotate(-90 46 46)" />
            </svg>
            <span style={{ flexDirection: 'column', color: '#fff' }}><b style={{ fontSize: 24, fontWeight: 900 }}>{score}</b><small style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,.7)' }}>/100 score</small></span>
          </div>
          <div className="grow">
            <div className="eyebrow">Today's score</div>
            <h2 style={{ color: '#fff', fontSize: 24, margin: '4px 0' }}>Level {level}: {levelNames[Math.min(level - 1, levelNames.length - 1)]}</h2>
            <p style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,.75)', margin: 0 }}>{500 - (s.points % 500)} pts to the next level</p>
          </div>
        </div>
        <div className="statgrid">
          <div className="stat"><b><Icon name="flame" size={17} style={{ color: '#ffb59d' }} />{streak}</b><span>day streak</span></div>
          <div className="stat"><b><Icon name="star" size={17} style={{ color: '#f5c542' }} />{s.points}</b><span>total points</span></div>
          <div className="stat"><b><Icon name="award" size={17} style={{ color: 'var(--lime)' }} />Lv {level}</b><span>{s.urges.filter((u) => u.resisted !== false).length} urges resisted</span></div>
        </div>
        <div className="bar" style={{ height: 12, background: 'rgba(255,255,255,.2)', marginTop: 12 }}>
          <div style={{ width: ((s.points % 500) / 500) * 100 + '%', background: 'var(--lime)' }} />
        </div>
      </div>
      {s.reward && (
        <div style={{ position: 'relative', marginTop: 16 }}>
          <div className="notch-card" style={{ background: 'var(--amber)', borderRadius: 30, padding: '20px 64px 20px 20px', color: '#14181a' }}>
            <Icon name="gift" size={34} />
            <h2 style={{ margin: '8px 0 0' }}>Weekly reward</h2>
            <p style={{ fontWeight: 700, opacity: .8, margin: '4px 0 0' }}>{s.reward}</p>
            <div className="bar" style={{ height: 12, background: 'rgba(20,24,26,.2)', marginTop: 12 }}><div style={{ width: score + '%', background: '#16211a' }} /></div>
            <button className="blackpill" style={{ marginTop: 14 }} disabled={score < 70 || s.rewardClaimedWeek === today().slice(0, 8)} onClick={() => up((n) => { n.rewardClaimedWeek = today().slice(0, 8); n.log.push({ id: uid(), date: today(), text: 'Claimed weekly reward: ' + n.reward, points: 0 }); })}><Icon name={score >= 70 ? 'gift' : 'lock'} size={18} />{s.rewardClaimedWeek === today().slice(0, 8) ? 'Reward claimed' : score >= 70 ? 'Claim reward' : 'Keep going, ' + score + '% there'}</button>
          </div>
          <span className="notcharrow big"><Icon name="arrow" size={20} /></span>
        </div>
      )}
      <div className="sectionhead"><h2>Badges</h2></div>
      <div className="badgegrid">
        {badges.map(([name, detail, got]) => (
          <div key={name} className={'badgecard' + (got ? ' got' : '')}>
            <span className="bic"><Icon name={got ? 'trophy' : 'lock'} size={24} /></span>
            <div style={{ fontWeight: 900, marginTop: 8 }}>{name}</div>
            <div className="sub" style={got ? { color: 'rgba(20,24,26,.7)' } : {}}>{detail}</div>
            <div style={{ marginTop: 10, fontWeight: 800, fontSize: 14 }}>{got ? 'Unlocked' : 'Locked'}</div>
          </div>
        ))}
      </div>
      <div className="card" style={{ padding: 20 }}>
        <h2>Game Rules</h2>
        {[['flag', 'var(--accent)', 'Finish blocks and tasks to earn points and raise today\'s score.'],
          ['lock', 'var(--lavender)', 'The social slot only unlocks after every focus block is genuinely done.'],
          ['flame', 'var(--coral)', 'One block plus the night report keeps the streak alive on a minimum day.'],
          ['zap', 'var(--amber)', 'Log an urge instead of scrolling and earn 5 points.']].map(([icon, color, text]) => (
          <div key={text} className="flex" style={{ marginTop: 10, alignItems: 'flex-start' }}>
            <Icon name={icon} size={20} style={{ color }} /><span style={{ fontWeight: 600 }}>{text}</span>
          </div>
        ))}
      </div>
    </Page>
  );
}

function Records({ s, close }) {
  const [filter, setFilter] = useState('All');
  const byDate = {};
  s.log.forEach((l) => { byDate[l.date] = byDate[l.date] || []; byDate[l.date].push(l); });
  const dates = Object.keys(byDate).sort().reverse();
  const reportDates = Object.keys(s.reports).sort().reverse();
  return (
    <Page title="Records" close={close}>
      <div className="chips" style={{ marginBottom: 16 }}>
        {['All', 'Night Reports', 'Sessions', 'Urge Log', 'Task History'].map((f) => (
          <button key={f} className={'chip' + (filter === f ? ' on' : '')} style={filter === f ? {} : { background: 'var(--surface)', border: '1px solid var(--border)' }} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>
      {(filter === 'All' || filter === 'Night Reports') && reportDates.map((d) => (
        <div key={d} className="card" style={{ marginTop: 0, marginBottom: 12, padding: 20 }}>
          <div className="flex"><Icon name="moon" size={20} style={{ color: 'var(--amber)' }} /><b style={{ fontSize: 18, fontWeight: 900 }}>{fmtDate(d)}</b>
            <span className="tag" style={{ marginLeft: 'auto' }}>Night report</span></div>
          <dl style={{ margin: '12px 0 0', display: 'grid', gap: 8, fontWeight: 600 }}>
            {s.reports[d].did && <div><dt className="sub" style={{ fontWeight: 900 }}>What I did</dt><dd style={{ margin: 0 }}>{s.reports[d].did}</dd></div>}
            {s.reports[d].why && <div><dt className="sub" style={{ fontWeight: 900 }}>Why</dt><dd style={{ margin: 0 }}>{s.reports[d].why}</dd></div>}
            {s.reports[d].screen && <div><dt className="sub" style={{ fontWeight: 900 }}>Screen time</dt><dd style={{ margin: 0 }}>{s.reports[d].screen}</dd></div>}
            {s.reports[d].tomorrow && <div><dt className="sub" style={{ fontWeight: 900 }}>Tomorrow</dt><dd style={{ margin: 0 }}>{s.reports[d].tomorrow}</dd></div>}
          </dl>
        </div>
      ))}
      {(filter === 'All' || filter === 'Sessions' || filter === 'Task History') && dates.map((d) => (
        <div key={d}><div className="sectionhead"><h2>{fmtDate(d)}</h2></div>
          {byDate[d].map((l) => (
            <div key={l.id} className="dlrow" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
              <span className="grow"><div className="t" style={{ whiteSpace: 'normal' }}>{l.text}</div></span>
              {l.points ? <span className="tag" style={{ background: 'var(--accent)', color: 'var(--on-accent)' }}>+{l.points}</span> : null}
            </div>
          ))}
        </div>
      ))}
      {(filter === 'All' || filter === 'Urge Log') && s.urges.length > 0 && (
        <div className="card" style={{ padding: 20 }}>
          <h2>Urge Log</h2>
          {[...s.urges].reverse().map((u) => (
            <div key={u.id} className="dlrow">
              <span className="grow"><div className="t">{u.text}</div><div className="c">{fmtDate(u.date)}</div></span>
              <span className="tag" style={{ background: u.resisted === false ? 'var(--coral)' : 'var(--accent)', color: '#fff' }}>{u.resisted === false ? 'Gave in' : 'Resisted'}</span>
            </div>
          ))}
        </div>
      )}
      {dates.length === 0 && reportDates.length === 0 && <div className="empty">No record yet. Day 1 starts with one block.</div>}
    </Page>
  );
}

function Settings({ s, up, close, openStudy }) {
  const native = typeof window !== 'undefined' && !!window.AndroidBridge;
  const [perm, setPerm] = useState(() => {
    if (native) {
      try { return window.AndroidBridge.permissionStatus(); } catch (e) { return 'granted'; }
    }
    return typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
  });
  const [testSent, setTestSent] = useState(false);
  const [updateMsg, setUpdateMsg] = useState('');
  const [settingsUpdate, setSettingsUpdate] = useState(null);
  return (
    <Page title="Settings" close={close}>
      <div className="field"><label>Appearance</label>
        <div className="chips">{[['light', 'Light'], ['dark', 'Dark'], ['system', 'System']].map(([v, label]) => <button key={v} className={'chip' + (((s.settings && s.settings.theme) || 'system') === v ? ' on' : '')} onClick={() => up((n) => { n.settings.theme = v; })}>{label}</button>)}</div>
        <p className="sub" style={{ marginTop: 8 }}>System follows your phone dark mode.</p>
      </div>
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
        {native ? (<>
          <p className="sub" style={{ marginTop: 8 }}>{perm === 'granted' ? 'Phone reminders are on. They fire even when the app is closed.' : 'Phone reminders need permission to reach you.'}</p>
          <div className="flex" style={{ marginTop: 10, flexWrap: 'wrap' }}>
            {perm !== 'granted' && <button className="smallbtn" onClick={() => { window.AndroidBridge.requestPermission(); setTimeout(() => { try { setPerm(window.AndroidBridge.permissionStatus()); } catch (e) {} }, 600); }}>Allow phone reminders</button>}
            <button className="smallbtn alt" onClick={() => { window.AndroidBridge.notify('Questbound test', 'Reminders are working. Bound to your quest.'); setTestSent(true); }}>Send test reminder</button>
          </div>
          {testSent && <p className="sub" style={{ marginTop: 8 }}>Test sent. Check your notifications.</p>}
        </>) : (
          <button className="smallbtn" style={{ marginTop: 10 }} onClick={async () => {
            if (Capacitor.isNativePlatform()) { const p = await LocalNotifications.requestPermissions(); setPerm(p.display); }
            else if ('Notification' in window) setPerm(await Notification.requestPermission());
          }}>Enable notifications ({perm})</button>
        )}
      </div>
      <div className="field"><label>Subjects</label>
        <p className="sub">Subjects live in your Study category. Add, edit, mark weak and set quiz dates there.</p>
        <button className="smallbtn" style={{ marginTop: 10 }} onClick={openStudy}><Icon name="book" size={16} />Manage subjects in Study</button>
      </div>
      <div className="field"><label>Roles</label>
        <div className="chips">{ROLES.map((r) => <button key={r} className={'chip' + ((s.roles || []).includes(r) ? ' on' : '')} onClick={() => up((n) => { n.roles = (n.roles || []).includes(r) ? n.roles.filter((x) => x !== r) : [...(n.roles || []), r]; })}>{r}</button>)}</div>
      </div>
      <div className="field"><label>Focus areas</label>
        <div className="chips">{AREAS.map((a) => <button key={a} className={'chip' + ((s.areas || []).includes(a) ? ' on' : '')} onClick={() => up((n) => { const on = (n.areas || []).includes(a); n.areas = on ? n.areas.filter((x) => x !== a) : [...(n.areas || []), a]; if (!on && !n.categories.some((c) => c.name === a)) n.categories.push({ id: uid(), name: a, color: (AREA_STYLE[a] || [])[0] || COLORS[0], icon: (AREA_STYLE[a] || [])[1] || 'flag', weeklyTarget: 5 }); })}>{a}</button>)}</div>
        <p className="sub" style={{ marginTop: 8 }}>Adding an area creates its category. Removing an area keeps the category and its tasks.</p>
      </div>
      <div className="field"><label>Profile</label>
        <p className="sub">{s.name || 'No name'} · {(s.roles || []).join(', ')} · Focus {fmtTime(s.focusStart)} to {fmtTime(s.focusEnd)}</p>
      </div>
      <div className="field"><label>App updates</label>
        <p className="sub"><strong>Installed version: Questbound v{APP_VERSION_NAME} (build {APP_VERSION_CODE})</strong><br/> Updates download inside the app, Android then asks for one tap to confirm the install. Silent install is not allowed for apps outside the Play Store.</p>
        <div className="flex" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          <button className="smallbtn" onClick={async () => { setUpdateMsg('Checking...'); const v = await checkForUpdate(); if (v) { setSettingsUpdate(v); setUpdateMsg('Update available: v' + v.versionName + '. ' + (v.notes || '')); } else setUpdateMsg('You are on the latest version.'); }}>Check for updates</button>
          {settingsUpdate && <button className="smallbtn alt" onClick={() => startUpdateDownload(settingsUpdate)}>Download and install v{settingsUpdate.versionName}</button>}
        </div>
        {updateMsg && <p className="sub" style={{ marginTop: 8 }}>{updateMsg}</p>}
      </div>
      <div className="field"><label>Starter quests</label>
        <p className="sub">Remove pre-added quests from the old version. Your own tasks, points and streak stay untouched.</p>
        <button className="smallbtn" style={{ marginTop: 10 }} onClick={() => up((n) => { n.blocks = n.blocks.filter((b) => !isStarterBlock(b)); n.starterCleanupDismissed = true; })}>Remove starter quests</button>
      </div>
      <button className="ghost danger" onClick={() => { if (window.confirm('Reset everything? This deletes all local data.')) { try { localStorage.removeItem(KEY); localStorage.removeItem(BACKUP_KEY); localStorage.removeItem(SUBJECTS_KEY); } catch (e) {} location.reload(); } }}>Reset app data</button>
    </Page>
  );
}

function SubjectsManager({ s, up, cat, startStudy }) {
  const t = today();
  const [name, setName] = useState(''); const [quiz, setQuiz] = useState(''); const [weak, setWeak] = useState(false);
  const [adding, setAdding] = useState(false); const [editKey, setEditKey] = useState(null);
  const list = sortedSubjects(s.subjects);
  const patch = (key, data) => { window.__qbSubjectsEdited = true; if (data.name !== undefined) setEditKey(data.name); up((n) => { n.subjects = (n.subjects || []).map((x) => x.name === key ? { ...x, ...data } : x); }); };
  const remove = (x) => { if (window.confirm('Delete subject ' + x.name + '?')) { window.__qbSubjectsEdited = true; up((n) => { n.subjects = (n.subjects || []).filter((y) => y.name !== x.name); }); setEditKey(null); } };
  const add = () => { if (!name.trim()) return; window.__qbSubjectsEdited = true; up((n) => { n.subjects = [...(n.subjects || []), { name: name.trim(), weak, quiz }]; }); setName(''); setQuiz(''); setWeak(false); setAdding(false); };
  return (
    <div className="card" style={{ borderRadius: 30, padding: 20 }}>
      <div className="flex" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Your Subjects</h2>
        <button className="smallbtn" onClick={() => setAdding(!adding)}><Icon name="plus" size={15} />Add subject</button>
      </div>
      <p className="sub" style={{ marginTop: 4 }}>Tap a subject to add a study quest. Use the pencil to edit, mark weak, set a quiz date or delete.</p>
      {list.length === 0 && !adding && <div className="empty">No subjects yet. Tap Add subject and add your first one.</div>}
      {list.map((x, i) => (
        <div key={x.name + i}>
          <div className="subjectrow">
            <button className="subjectmain" onClick={() => startStudy(x)}>
              <span className="icontile" style={{ background: x.weak ? 'var(--amber)' : catColor(cat), width: 38, height: 38, borderRadius: 13 }}><Icon name="book" size={19} /></span>
              <span className="grow"><span className="t">{x.name}</span>
                <span className="c">{x.weak ? 'Weak, start here' : 'Study quest'}{x.quiz && x.quiz >= t ? ' \u00b7 Quiz ' + fmtDate(x.quiz) + ' (' + countdownLabel(x.quiz) + ')' : x.quiz ? ' \u00b7 Quiz was ' + fmtDate(x.quiz) : ''}</span></span>
              {x.weak && <span className="tag amber">Weak</span>}
              <span className="workpill"><Icon name="plus" size={15} />Study</span>
            </button>
            <button className="iconmini" aria-label={'Edit ' + x.name} onClick={() => setEditKey(editKey === x.name ? null : x.name)}><Icon name="pencil" size={15} /></button>
          </div>
          {editKey === x.name && (
            <div className="subjectedit">
              <input value={x.name} aria-label="Subject name" onChange={(e) => patch(x.name, { name: e.target.value })} />
              <div className="flex" style={{ marginTop: 8, flexWrap: 'wrap' }}>
                <button className={'chip' + (x.weak ? ' on' : '')} onClick={() => patch(x.name, { weak: !x.weak })}>{x.weak ? 'Weak' : 'Mark weak'}</button>
                <input type="date" aria-label="Quiz or exam date" value={x.quiz || ''} style={{ flex: 1, minWidth: 150 }} onChange={(e) => patch(x.name, { quiz: e.target.value })} />
                <button className="iconmini danger" aria-label={'Delete ' + x.name} onClick={() => remove(x)}><Icon name="trash" size={15} /></button>
              </div>
              {x.quiz && x.quiz >= t && <div className="sub" style={{ marginTop: 6 }}>Quiz {fmtDate(x.quiz)} \u00b7 {countdownLabel(x.quiz)}</div>}
              <button className="smallbtn" style={{ marginTop: 10 }} onClick={() => setEditKey(null)}>Done</button>
            </div>
          )}
        </div>
      ))}
      {adding && (
        <div className="subjectedit">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Subject name, for example OOP" aria-label="New subject name" />
          <div className="flex" style={{ marginTop: 8, flexWrap: 'wrap' }}>
            <button className={'chip' + (weak ? ' on' : '')} onClick={() => setWeak(!weak)}>Weak</button>
            <input type="date" aria-label="New subject quiz date" value={quiz} onChange={(e) => setQuiz(e.target.value)} style={{ flex: 1, minWidth: 150 }} />
          </div>
          <div className="flex" style={{ marginTop: 10 }}>
            <button className="smallbtn" disabled={!name.trim()} onClick={add}>Add subject</button>
            <button className="smallbtn alt" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

function LockIn({ s, up, lock, close, completeTask, catOf }) {
  const item = lock.kind === 'block' ? s.blocks.find((b) => b.id === lock.id) : s.tasks.find((x) => x.id === lock.id);
  const totalMins = lock.kind === 'block' ? (item ? item.minutes : 25) : Math.min(90, Math.max(10, item ? item.effort || 25 : 25));
  const resumed = lock.endAt ? lock : null;
  const [phase, setPhase] = useState(resumed ? (resumed.endAt > Date.now() ? 'run' : 'done') : 'setup');
  const [checks, setChecks] = useState([false, false, false, false]);
  const [what, setWhat] = useState(resumed && resumed.what ? resumed.what : item ? item.title : ''); const [why, setWhy] = useState(resumed && resumed.why ? resumed.why : '');
  const [mins, setMins] = useState(resumed && resumed.mins ? resumed.mins : totalMins);
  const [endAt, setEndAt] = useState(resumed ? resumed.endAt : null);
  const [left, setLeft] = useState(resumed ? Math.max(0, Math.round((resumed.endAt - Date.now()) / 1000)) : totalMins * 60);
  const [reason, setReason] = useState(''); const [reflect, setReflect] = useState('');
  useEffect(() => {
    if (phase !== 'run' || !endAt) return;
    const tick = () => { const v = Math.max(0, Math.round((endAt - Date.now()) / 1000)); setLeft(v); if (v <= 0) setPhase('done'); };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [phase, endAt]);
  const startTimer = () => {
    const end = Date.now() + mins * 60000;
    setEndAt(end); setLeft(mins * 60);
    up((n) => { n.activeTimer = { kind: lock.kind, id: lock.id, date: lock.date, what, why, mins, endAt: end }; });
    setPhase('run');
  };
  if (!item) return null;
  const cat = catOf(item.categoryId);
  const mm = String(Math.floor(left / 60)).padStart(2, '0'); const ss = String(left % 60).padStart(2, '0');
  const frac = mins ? left / (mins * 60) : 0;
  const C = 2 * Math.PI * 106;
  const finish = (ok) => {
    up((n) => { n.activeTimer = null; });
    if (lock.kind === 'block') {
      up((n) => {
        const b = n.blocks.find((x) => x.id === lock.id); if (!b) return;
        b.status = ok ? 'done' : 'failed';
        if (ok) { n.points += b.points; n.log.push({ id: uid(), date: today(), text: 'Block done: ' + b.title + (reflect ? ' · ' + reflect : ''), points: b.points }); }
        else n.log.push({ id: uid(), date: today(), text: 'Block failed: ' + b.title + (reason ? ' · ' + reason : ''), points: 0 });
      });
    } else if (ok) completeTask(item, lock.date);
    else up((n) => n.log.push({ id: uid(), date: today(), text: 'Session failed: ' + item.title + (reason ? ' · ' + reason : ''), points: 0 }));
    close();
  };
  if (phase === 'setup') {
    return (
      <Sheet title={item.title + ': Lock In'} close={close}>
        <div className="sandbox" style={{ fontWeight: 600, color: 'var(--dim)' }}>One tap starts the timer. The fields below are optional, fill them only if they help.</div>
        <div style={{ marginTop: 16 }}>
          <div className="field"><label>What will you do? (optional)</label><input value={what} onChange={(e) => setWhat(e.target.value)} placeholder="One clear task" /></div>
          <div className="field"><label>Why does it matter? (optional)</label><input value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Your reason" /></div>
          <div className="field"><label>Duration</label>
            <div className="flex">
              {[25, totalMins, 45].filter((v, i, a) => a.indexOf(v) === i).map((m) => (
                <button key={m} className="chip grow" style={mins === m ? { background: 'var(--accent)', color: 'var(--on-accent)' } : {}}
                  onClick={() => { setMins(m); setLeft(m * 60); }}>{m === 25 ? '25 min (minimum)' : m + ' min'}</button>
              ))}
            </div>
          </div>
          <div className="field"><label>Phone parking (optional)</label>
            {['Phone on silent', 'Phone away, on charge', 'Water nearby', 'One task only'].map((label, i) => (
              <label key={label} className="check"><input type="checkbox" checked={checks[i]} onChange={() => setChecks(checks.map((c, j) => j === i ? !c : c))} />{label}</label>
            ))}
          </div>
          <button className="primary black" onClick={startTimer}>
            <Icon name="lock" size={20} />Lock In, Start the Timer
          </button>
          <p className="sub" style={{ textAlign: 'center', marginTop: 12 }}>{mins} minutes. Phone away, only this task.</p>
        </div>
      </Sheet>
    );
  }
  return (
    <div className="lockin topo">
      <div className="wrap centre">
        <span className="catpill" style={{ background: catColor(cat) }}><Icon name={catIcon(cat)} size={18} />{item.title}</span>
        <h2 style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.2, margin: '20px 0 0' }}>{what || item.title}</h2>
        {why && <p style={{ fontWeight: 600, color: 'rgba(255,255,255,.7)', margin: '8px 0 0' }}>{why}</p>}
        {phase === 'run' && (<>
          <div className="ringmini" style={{ margin: '32px 0' }}>
            <svg width="240" height="240" viewBox="0 0 240 240">
              <circle cx="120" cy="120" r="106" fill="none" stroke="rgba(255,255,255,.16)" strokeWidth="14" />
              <circle cx="120" cy="120" r="106" fill="none" stroke={catColor(cat)} strokeWidth="14" strokeLinecap="round"
                strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 120 120)" />
            </svg>
            <span style={{ flexDirection: 'column', color: '#f4f1e6' }}>
              <span className="timer">{mm}:{ss}</span>
              <small style={{ fontWeight: 700, color: 'rgba(255,255,255,.7)', marginTop: 6 }}>Phone away, only this task</small>
            </span>
          </div>
          <div style={{ width: '100%', display: 'grid', gap: 12 }}>
            <button className="primary" style={{ marginTop: 0 }} onClick={() => setPhase('done')}><Icon name="check" size={22} />Task Complete</button>
            <button className="ghostbtn" style={{ justifyContent: 'center', background: 'transparent', borderColor: 'rgba(255,255,255,.35)', color: 'rgba(255,255,255,.85)', padding: 12 }} onClick={() => setPhase('fail')}>I Am Quitting Midway</button>
            <button className="ghost" style={{ color: 'rgba(255,255,255,.6)' }} onClick={close}>Keep timer running</button>
          </div>
        </>)}
        {phase === 'done' && (<>
          <div style={{ background: 'var(--lime)', color: '#14181a', borderRadius: 999, padding: '12px 20px', fontSize: 18, fontWeight: 900, margin: '28px 0 20px', animation: 'popin .25s ease' }}>Time is up. Block cleared.</div>
          <div style={{ width: '100%' }}>
            <textarea rows="2" placeholder="What did you complete? How was focus?" value={reflect} onChange={(e) => setReflect(e.target.value)} />
            <button className="primary" style={{ marginTop: 4, animation: 'pulsering 1.6s infinite' }} onClick={() => finish(true)}><Icon name="trophy" size={20} />Take the Points</button>
          </div>
        </>)}
        {phase === 'fail' && (<>
          <h2 style={{ fontSize: 24, fontWeight: 900, margin: '28px 0 8px' }}>Stopping here?</h2>
          <p style={{ color: 'rgba(255,255,255,.7)', fontWeight: 600, margin: '0 0 16px' }}>Honest, no guilt. A reason is optional. It goes in the record, and the social slot stays locked.</p>
          <div style={{ width: '100%' }}>
            <textarea rows="3" placeholder="Why are you stopping? (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
            <button className="primary coral" style={{ marginTop: 4 }} onClick={() => finish(false)}>Mark as Failed</button>
            <button className="ghost" style={{ color: 'rgba(255,255,255,.75)', marginTop: 8 }} onClick={() => setPhase('run')}>Back to the block</button>
          </div>
        </>)}
      </div>
    </div>
  );
}
