'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { STATUSES, PRIORITIES, todayStr, prettyDate } from '@/lib/constants';
import Icon from './Icon';
import PartyInput from './PartyInput';
import Select from './Select';
import useParties, { partyKey } from './useParties';

const EMPTY = { partyName: '', partyNumber: '', dueDate: '', status: 'pending', amount: '', assigneeId: '', priority: 'medium', notes: '', employeeNote: '' };

export default function TaskForm({ task, onSaved, onDelete }) {
  const editing = Boolean(task);
  const [form, setForm] = useState(editing ? { ...EMPTY, ...task, amount: String(task.amount || 0) } : EMPTY);
  const [employees, setEmployees] = useState([]);
  const { parties, complete } = useParties({ quick: true });
  const [autoFilled, setAutoFilled] = useState(false); // the number came from an earlier task of this party
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const date = task?.date || todayStr();

  useEffect(() => {
    api('/api/employees?active=1').then((d) => setEmployees(d.employees)).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Typing an earlier party's full name fills its number too, unless another number was typed by hand.
  // Changing the name after that takes the filled number out again.
  function onPartyType(name) {
    const match = (parties || []).find((p) => partyKey(p.name) === partyKey(name));
    const mayFill = autoFilled || !form.partyNumber;
    const filled = Boolean(match?.number && mayFill);
    setForm((f) => ({ ...f, partyName: name, partyNumber: filled ? match.number : autoFilled ? '' : f.partyNumber }));
    setAutoFilled(filled);
  }
  // the name was typed before its party was loaded
  useEffect(() => {
    if (!editing && parties && form.partyName && !form.partyNumber) onPartyType(form.partyName);
  }, [parties]); // eslint-disable-line react-hooks/exhaustive-deps
  function onPartyPick(p) {
    setForm((f) => ({ ...f, partyName: p.name, partyNumber: p.number || '' }));
    setAutoFilled(Boolean(p.number));
  }
  function onPartyNumber(e) {
    set('partyNumber')(e);
    setAutoFilled(false);
  }
  const typed = form.partyName.trim().toLowerCase();
  const newParty = !editing && complete && typed.length > 2 && !parties.some((p) => p.name.toLowerCase().includes(typed));

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const body = { ...form, date, today: todayStr() };
      const d = editing
        ? await api(`/api/tasks/${task.id}`, { method: 'PUT', body })
        : await api('/api/tasks', { method: 'POST', body });
      onSaved(d.task);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Tasks are assigned by employee ID (EMP002). Keep the current (possibly inactive) assignee visible when editing.
  const assigneeOptions = [...employees];
  if (editing && task.assigneeId && !employees.some((e) => e.employeeId === task.assigneeId)) {
    assigneeOptions.push({ id: task.assigneeId, name: `${task.assigneeName || task.assigneeId} (inactive)`, employeeId: task.assigneeId });
  }

  return (
    <form onSubmit={submit} className="form-grid">
      <p className="form-note span-2">
        {editing ? `${task.invoiceNo}, added ${prettyDate(date)}` : `${prettyDate(date)}. The invoice number is assigned on save.`}
      </p>

      <div className="field span-2 field-party">
        <label htmlFor="party-name">Party name</label>
        <PartyInput value={form.partyName} parties={parties || []} onType={onPartyType} onPick={onPartyPick} />
      </div>
      <div className="field span-2">
        <label htmlFor="party-number">Phone number</label>
        <div className="auto-wrap">
          <input id="party-number" type="tel" inputMode="tel" className={autoFilled ? 'auto-filled' : ''} value={form.partyNumber}
            onChange={onPartyNumber} placeholder="98765 43210" required />
          {autoFilled && <span className="auto-tag" role="status"><Icon name="tick" size={15} /> Auto filled</span>}
        </div>
        {newParty && <p className="field-hint">New party. It is saved with this task and suggested next time.</p>}
      </div>
      {/* <label className="field">
        <span>Amount (₹)</span>
        <input type="number" inputMode="decimal" min="0" step="0.01" value={form.amount} onChange={set('amount')} required />
      </label> */}

      <label className="field">
        <span>Due date</span>
        <input type="date" min={date} value={form.dueDate} onChange={set('dueDate')} required />
      </label>
      <div className="field">
        <span>Status</span>
        <Select label="Status" value={form.status} onChange={set('status')} options={STATUSES} />
      </div>
      <div className="field span-2">
        <span>Assignee</span>
        <Select label="Assignee" value={form.assigneeId} onChange={set('assigneeId')} placeholder="Select employee" required
          options={assigneeOptions.map((e) => ({ value: e.employeeId, label: `${e.name}${e.employeeId ? ` (${e.employeeId})` : ''}` }))} />
      </div>
      <div className="field span-2">
        <span>Priority</span>
        <div className="segments" role="radiogroup" aria-label="Priority">
          {PRIORITIES.map((p) => (
            <button key={p.value} type="button" role="radio" aria-checked={form.priority === p.value}
              className={form.priority === p.value ? 'on' : ''} onClick={() => set('priority')({ target: { value: p.value } })}>{p.label}</button>
          ))}
        </div>
      </div>

      <label className="field span-2">
        <span>Notes (optional)</span>
        <textarea rows="2" placeholder="What needs to be done. The employee sees this on the task card." value={form.notes} onChange={set('notes')} />
      </label>
      <label className="field span-2">
        <span>Employee note (optional)</span>
        <textarea rows="1" value={form.employeeNote} onChange={set('employeeNote')} />
      </label>

      {error && <p className="form-error span-2" role="alert">{error}</p>}

      <div className="form-actions span-2">
        {editing && onDelete && (
          <button type="button" className="btn btn-danger-ghost" onClick={onDelete}>Delete task</button>
        )}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Add task'}
        </button>
      </div>
    </form>
  );
}
