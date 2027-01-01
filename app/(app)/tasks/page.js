'use client';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/client';
import { STATUSES, PRIORITIES, labelOf, money, prettyMonth, prettyDate, shortDate, todayStr } from '@/lib/constants';
import { useUser, canManage } from '@/components/UserContext';
import TaskRow from '@/components/TaskRow';
import TaskForm from '@/components/TaskForm';
import useAllTasks from '@/components/useAllTasks';
import Modal from '@/components/Modal';
import Icon from '@/components/Icon';
import Hero from '@/components/Hero';
import MonthPicker from '@/components/MonthPicker';
import Select from '@/components/Select';
import Skeleton from '@/components/Skeleton';
import Toast from '@/components/Toast';
import { PriorityBadge } from '@/components/Badges';

const STEPS = STATUSES.filter((s) => s.value !== 'cancelled'); // pending, in progress, completed

function StatusUpdate({ task, onSaved }) {
  const [status, setStatus] = useState(task.status);
  const [employeeNote, setEmployeeNote] = useState(task.employeeNote || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setError('');
    try {
      const d = await api(`/api/tasks/${task.id}`, { method: 'PUT', body: { status, employeeNote } });
      onSaved(d.task);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const at = STEPS.findIndex((s) => s.value === status); // -1: cancelled
  const dirty = status !== task.status || employeeNote !== (task.employeeNote || '');

  return (
    <div className="task-view">
      {task.partyNumber && (
        <a className="tv-call" href={`tel:${task.partyNumber.replace(/[^\d+]/g, '')}`}>
          <span><Icon name="phone" size={19} /></span> Call {task.partyNumber}
        </a>
      )}

      {task.notes?.trim() && <div className="task-note"><Icon name="note" size={18} /><p>{task.notes.trim()}</p></div>}

      <dl className="tv-facts">
        <div><dt>Date</dt><dd>{prettyDate(task.date)}</dd></div>
        <div><dt>Due</dt><dd>{prettyDate(task.dueDate)}</dd></div>
        <div><dt>Priority</dt><dd><PriorityBadge priority={task.priority} />{labelOf(PRIORITIES, task.priority)}</dd></div>
      </dl>

      <div className={`steps tc-${status}`} role="radiogroup" aria-label="Update status">
        {STEPS.map((s, i) => (
          <button key={s.value} type="button" role="radio" aria-checked={status === s.value}
            className={`${i <= at ? 'full' : ''} ${i === at ? 'here' : ''}`} style={{ '--i': i }} onClick={() => setStatus(s.value)}>
            <i><Icon name="tick" size={22} /></i>{s.label}
          </button>
        ))}
        <button type="button" role="radio" aria-checked={status === 'cancelled'} className={`step-cancel ${status === 'cancelled' ? 'on' : ''}`}
          onClick={() => setStatus('cancelled')}>
          {status === 'cancelled' ? 'Cancelled' : 'Mark as cancelled'}
        </button>
      </div>

      <label className="field">
        <span>Employee note (optional)</span>
        <textarea rows="2" value={employeeNote} onChange={(e) => setEmployeeNote(e.target.value)} />
      </label>

      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-primary btn-block" onClick={save} disabled={saving || !dirty}>
        {saving ? 'Saving…' : 'Save changes'}
      </button>
    </div>
  );
}

const total = (list) => list.filter((t) => t.status !== 'cancelled').reduce((s, t) => s + t.amount, 0);

// Same search as the server does for one month.
const matches = (t, status, q) =>
  (!status || t.status === status) &&
  (!q || [String(t.id), t.invoiceNo, t.partyName, t.partyNumber, t.assigneeName].some((v) => String(v).toLowerCase().includes(q)));

// Shown under the list: asks for older months whenever it comes near the screen.
function LoadMore({ all, count }) {
  const ref = useRef(null);
  const { tasks, done, error, loadMore } = all;
  useEffect(() => {
    if (done || error) return;
    const seen = new IntersectionObserver(([e]) => e.isIntersecting && loadMore(), { rootMargin: '600px' });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, [tasks, done, error, loadMore]); // after each load look again: the end of the list may still be on screen

  if (error) return <p className="form-error load-error">{error} <button className="link-btn" onClick={loadMore}>Try again</button></p>;
  if (done) return count > 0 ? <p className="list-end">That is all: {count} {count === 1 ? 'task' : 'tasks'}</p> : null;
  return <div ref={ref}><Skeleton rows={count ? 2 : 4} label="Loading tasks" /></div>;
}

function TasksInner() {
  const user = useUser();
  const manager = canManage(user);
  const router = useRouter();
  const params = useSearchParams();
  const [month, setMonth] = useState(''); // '' = all months
  const [day, setDay] = useState(manager ? '' : todayStr()); // employees start on today's tasks
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [monthTasks, setMonthTasks] = useState(null); // of the picked month or day
  const all = useAllTasks();
  const everything = !day && !month;
  const request = useRef(0);
  const [modal, setModal] = useState(null); // { mode: 'add' } | { mode: 'edit', task }
  const [toast, setToast] = useState(null);
  const [opening, setOpening] = useState(null); // id of the task being fetched
  const [error, setError] = useState('');
  const hideToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    const mine = ++request.current;
    if (everything) return; // LoadMore fetches those
    const sp = new URLSearchParams();
    if (day) sp.set('date', day);
    else sp.set('month', month);
    if (status) sp.set('status', status);
    if (q.trim()) sp.set('q', q.trim());
    try {
      const d = await api(`/api/tasks?${sp}`);
      if (mine !== request.current) return; // the filters changed meanwhile
      setMonthTasks(d.tasks);
      setError('');
    } catch (e) {
      if (mine === request.current) setError(e.message);
    }
  }, [everything, month, day, status, q]);

  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  // open a task from ?task=ID (notification / dashboard link)
  const openId = params.get('task');
  useEffect(() => {
    if (!openId) return;
    api(`/api/tasks/${openId}`)
      .then((d) => setModal({ mode: 'edit', task: d.task }))
      .catch((e) => setError(e.message));
  }, [openId]);

  // the + button of the bottom menu opens /tasks?add=1
  const adding = manager && params.get('add');
  useEffect(() => {
    if (adding) setModal({ mode: 'add' });
  }, [adding]);

  // The month list can leave fields out (e.g. the employee note), so open a row with the full task.
  async function openTask(t) {
    setOpening(t.id);
    try {
      const d = await api(`/api/tasks/${t.id}`);
      setModal({ mode: 'edit', task: d.task });
    } catch {
      setModal({ mode: 'edit', task: t });
    } finally {
      setOpening(null);
    }
  }

  function closeModal() {
    setModal(null);
    if (openId || adding) router.replace('/tasks');
  }

  function onSaved(saved) {
    setToast({ text: modal.mode === 'add' ? 'Task added' : saved?.status === 'completed' && saved.status !== modal.task.status ? 'Task completed' : 'Changes saved' });
    closeModal();
    load();
    all.refresh(saved, modal.task);
  }

  async function onDelete() {
    const t = modal.task;
    if (!confirm(`Delete task #${t.id} (${t.invoiceNo})? This cannot be undone.`)) return;
    try {
      await api(`/api/tasks/${t.id}`, { method: 'DELETE' });
      setToast({ text: 'Task deleted' });
      closeModal();
      load();
      all.refresh(t);
    } catch (e) {
      alert(e.message);
    }
  }

  const tasks = useMemo(
    () => (everything ? all.tasks?.filter((t) => matches(t, status, q.trim().toLowerCase())) : monthTasks),
    [everything, all.tasks, monthTasks, status, q]
  );

  // group by month (list is already newest ID first)
  const groups = useMemo(() => {
    const map = new Map();
    (tasks || []).forEach((t) => {
      const m = t.date.slice(0, 7);
      if (!map.has(m)) map.set(m, []);
      map.get(m).push(t);
    });
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [tasks]);

  const today = day === todayStr();

  const statusFilter = (
    <Select className="select-chip" label="Status" value={status} onChange={(e) => setStatus(e.target.value)}
      options={[{ value: '', label: 'All statuses' }, ...STATUSES]} />
  );

  return (
    <div className="page">
      <Hero lines={false}>
        <div className="hero-tools">
          <div className="search">
            <Icon name="search" size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ID, invoice, party, phone" aria-label="Search tasks" />
          </div>
          {manager ? (
            <div className="filters">
              <button className={`chip ${month ? '' : 'chip-on'}`} aria-pressed={!month} onClick={() => setMonth('')}>All months</button>
              <MonthPicker value={month} onChange={setMonth} allowAll />
              {statusFilter}
            </div>
          ) : (
            <div className="filters">
              <button className={`chip ${today ? 'chip-on' : ''}`} aria-pressed={today} onClick={() => setDay(todayStr())}>Today</button>
              <button className={`chip ${day || month ? '' : 'chip-on'}`} aria-pressed={!day && !month} onClick={() => { setDay(''); setMonth(''); }}>All</button>
              {day ? (
                <label className={`chip date-chip ${today ? '' : 'chip-on'}`}>
                  {today ? 'Date' : shortDate(day)} <Icon name="down" size={16} />
                  <input type="date" value={day} onChange={(e) => setDay(e.target.value)} onClick={(e) => { try { e.currentTarget.showPicker(); } catch {} }} aria-label="Date" />
                </label>
              ) : <MonthPicker value={month} onChange={setMonth} allowAll />}
              {statusFilter}
            </div>
          )}
          {manager && (
            <button className="btn btn-primary add-btn" onClick={() => setModal({ mode: 'add' })}>
              <Icon name="plus" size={18} /> Add task
            </button>
          )}
        </div>
      </Hero>

      {error && <p className="form-error">{error}</p>}
      {everything && !tasks?.length && !all.done ? null : !tasks ? (
        !error && <Skeleton label="Loading tasks" />
      ) : tasks.length === 0 ? (
        <div className="empty-block">
          <p>No tasks match these filters.</p>
          {manager && <button className="btn btn-primary" onClick={() => setModal({ mode: 'add' })}>Add a task</button>}
        </div>
      ) : (
        groups.map(([m, list]) => (
          <section key={m} className="month-group">
            <div className="month-head">
              <h3>{prettyMonth(m)}</h3>
              <span className="muted">
                {list.length} {list.length === 1 ? 'task' : 'tasks'}{total(list) > 0 && `, ${money(total(list))}`}
              </span>
            </div>
            <div className="task-list">
              {list.map((t, i) => <TaskRow key={t.id} task={t} index={i} busy={opening === t.id} onClick={() => openTask(t)} />)}
            </div>
          </section>
        ))
      )}

      {everything && <LoadMore all={all} count={tasks?.length || 0} />}

      {modal && (
        <Modal
          title={modal.mode === 'add' ? 'Add task' : manager ? `Task #${modal.task.id}` : modal.task.partyName}
          kicker={modal.mode === 'edit' && !manager ? modal.task.invoiceNo : ''}
          onClose={closeModal}
          wide
        >
          {modal.mode === 'add' ? (
            <TaskForm onSaved={onSaved} />
          ) : manager ? (
            <TaskForm key={modal.task.id} task={modal.task} onSaved={onSaved} onDelete={onDelete} />
          ) : (
            <StatusUpdate task={modal.task} onSaved={onSaved} />
          )}
        </Modal>
      )}
      <Toast toast={toast} onDone={hideToast} />
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<Skeleton label="Loading tasks" />}>
      <TasksInner />
    </Suspense>
  );
}
