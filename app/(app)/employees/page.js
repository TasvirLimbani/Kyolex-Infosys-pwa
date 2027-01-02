'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/client';
import { ROLES, labelOf, initialsOf } from '@/lib/constants';
import { recall, remember } from '@/lib/store';
import { useUser } from '@/components/UserContext';
import CountUp from '@/components/CountUp';
import EmployeeForm from '@/components/EmployeeForm';
import Hero from '@/components/Hero';
import Modal from '@/components/Modal';
import Icon from '@/components/Icon';
import Skeleton from '@/components/Skeleton';
import Toast from '@/components/Toast';
import { EmpStatusBadge } from '@/components/Badges';
import useAllTasks from '@/components/useAllTasks';

export default function EmployeesPage() {
  const user = useUser();
  const [list, setList] = useState(null);
  const [modal, setModal] = useState(null); // { employee?: {...} }
  const [toast, setToast] = useState(null);
  const [error, setError] = useState('');
  const hideToast = useCallback(() => setToast(null), []);

  const load = useCallback(() => {
    api('/api/employees').then((d) => setList(d.employees)).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { if (user.role === 'admin') load(); }, [load, user.role]);

  // The employee list of the API has no task count, so the pending tasks are counted from all the tasks.
  // The counts of the last visit are on screen until the new ones are in.
  const [saved, setSaved] = useState(null);
  useEffect(() => setSaved(recall(`pending-${user.id}`)), [user.id]);
  const { tasks, done, error: countError, loadMore } = useAllTasks(`oldest-${user.id}`);
  useEffect(() => { if (user.role === 'admin' && !done && !countError) loadMore(6); }, [user.role, tasks, done, countError, loadMore]);
  // One short request gives most or all of the pending tasks at once; the months above then add what it left out.
  const [first, setFirst] = useState(null);
  useEffect(() => {
    if (user.role === 'admin') api('/api/tasks?status=pending').then((d) => setFirst(d.tasks)).catch(() => {});
  }, [user.role]);
  const pending = useMemo(() => {
    const counts = {};
    const byId = new Map([...(done ? [] : first || []), ...(tasks || [])].map((t) => [t.id, t]));
    byId.forEach((t) => {
      const code = t.assigneeId.toLowerCase();
      if (t.status === 'pending') counts[code] = (counts[code] || 0) + 1;
    });
    return counts;
  }, [tasks, first, done]);
  useEffect(() => { if (done) remember(`pending-${user.id}`, pending); }, [done, pending, user.id]);
  const counts = done ? pending : saved || (first ? pending : null);

  if (user.role !== 'admin') return <p className="empty">Only admins can manage employees.</p>;

  async function remove(emp) {
    if (!confirm(`Delete ${emp.name} (${emp.employeeId})?`)) return;
    try {
      await api(`/api/employees/${emp.id}`, { method: 'DELETE' });
      setToast({ text: 'Employee deleted' });
      load();
    } catch (e) {
      alert(e.message);
    }
  }

  function onSaved() {
    setToast({ text: modal.employee ? 'Changes saved' : 'Employee added' });
    setModal(null);
    load();
  }

  return (
    <div className="page">
      <Hero className="hero-row">
        <div className="figure">
          <p className="hero-value"><CountUp value={list ? list.filter((e) => e.status === 'active').length : 0} /></p>
          <p className="hero-label">{list ? `active of ${list.length} employees` : 'Loading employees'}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({})}><Icon name="plus" size={18} /> Add employee</button>
      </Hero>

      {error && <p className="form-error">{error}</p>}
      {list && countError && (
        <p className="form-error load-error">Pending tasks were not counted. {countError} <button className="link-btn" onClick={() => loadMore(6)}>Try again</button></p>
      )}
      {!list ? (
        !error && <Skeleton label="Loading employees" />
      ) : (
        <div className="emp-list">
          {list.map((e, i) => (
            <article key={e.id} className={`emp-card ${e.status === 'active' ? '' : 'emp-off'}`} style={{ '--i': Math.min(i, 8) }}>
              <span className="avatar avatar-dark">{initialsOf(e.name)}</span>
              <div className="emp-main">
                <h3>{e.name}{e.id === user.id && <span className="muted"> (you)</span>}</h3>
                <p className="task-meta">{e.employeeId}, {labelOf(ROLES, e.role)}</p>
                <p className="emp-email">{e.email}</p>
              </div>
              <div className="emp-foot">
                <EmpStatusBadge status={e.status} />
                <span className={`emp-count ${counts && !done && !countError ? 'updating' : ''}`}>
                  {counts ? (
                    <><b><CountUp value={counts[e.employeeId.toLowerCase()] || 0} /></b> pending</>
                  ) : countError ? 'Not counted' : <i className="shimmer" role="status" aria-label="Counting tasks" />}
                </span>
                <button className="icon-btn" onClick={() => setModal({ employee: e })} aria-label={`Edit ${e.name}`}><Icon name="edit" size={18} /></button>
                {e.id !== user.id && (
                  <button className="icon-btn danger" onClick={() => remove(e)} aria-label={`Delete ${e.name}`}><Icon name="trash" size={18} /></button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {modal && (
        <Modal title={modal.employee ? `Edit ${modal.employee.name}` : 'Add employee'} onClose={() => setModal(null)}>
          <EmployeeForm employee={modal.employee} onSaved={onSaved} />
        </Modal>
      )}
      <Toast toast={toast} onDone={hideToast} />
    </div>
  );
}
