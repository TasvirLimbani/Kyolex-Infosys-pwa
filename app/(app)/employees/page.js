'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { ROLES, labelOf, initialsOf } from '@/lib/constants';
import { useUser } from '@/components/UserContext';
import CountUp from '@/components/CountUp';
import EmployeeForm from '@/components/EmployeeForm';
import Hero from '@/components/Hero';
import Modal from '@/components/Modal';
import Icon from '@/components/Icon';
import Skeleton from '@/components/Skeleton';
import Toast from '@/components/Toast';
import { EmpStatusBadge } from '@/components/Badges';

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
                <span className="emp-count"><b>{e.taskCount}</b> {e.taskCount === 1 ? 'task' : 'tasks'}</span>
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
