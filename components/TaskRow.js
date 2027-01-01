import { StatusTrace, PriorityBadge } from './Badges';
import Icon from './Icon';
import { money, shortDate, todayStr } from '@/lib/constants';

export default function TaskRow({ task, onClick, index = 0, busy = false }) {
  const overdue = (task.status === 'pending' || task.status === 'in_progress') && task.dueDate && task.dueDate < todayStr();
  const note = task.notes?.trim();
  const about = [task.invoiceNo, task.assigneeName.split(' ')[0]].filter(Boolean).join(', ');
  return (
    <article className={`task-card ${busy ? 'busy' : ''}`} style={{ '--i': Math.min(index, 8) }}>
      {/* covers the whole card; the call link sits above it */}
      <button type="button" className="task-open" onClick={onClick} aria-label={`Open ${task.partyName}`} />
      <div className="task-main">
        <h4>{task.partyName} <PriorityBadge priority={task.priority} /></h4>
        <p className="task-meta">
          {about}{task.dueDate && <>, <span className={overdue ? 'overdue' : ''}>due {shortDate(task.dueDate)}</span></>}
        </p>
        <StatusTrace status={task.status} />
      </div>
      <div className="task-side">
        {task.amount > 0 && <b>{money(task.amount)}</b>}
        {task.partyNumber && (
          <a className="call-round" href={`tel:${task.partyNumber.replace(/[^\d+]/g, '')}`} aria-label={`Call ${task.partyName}`} title={`Call ${task.partyNumber}`}>
            <Icon name="phone" size={18} />
          </a>
        )}
      </div>
      {/* shown in full, so nobody has to open the task to read what to do */}
      {note && <div className="task-note"><Icon name="note" size={18} /><p>{note}</p></div>}
    </article>
  );
}
