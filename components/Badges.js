import { STATUSES, PRIORITIES, EMP_STATUSES, labelOf } from '@/lib/constants';

// Pending, in progress, completed as three joined dots, filled up to where the task is.
export function StatusTrace({ status }) {
  const at = ['pending', 'in_progress', 'completed'].indexOf(status); // -1: cancelled
  return (
    <span className={`trace tc-${status}`}>
      <span className="trace-dots" aria-hidden="true">
        {[0, 1, 2].map((i) => <i key={i} className={`${i <= at ? 'full' : ''} ${i === at ? 'here' : ''}`} />)}
      </span>
      {labelOf(STATUSES, status)}
    </span>
  );
}
export function PriorityBadge({ priority }) {
  const label = labelOf(PRIORITIES, priority);
  return <span className={`prio pr-${priority}`} role="img" aria-label={`Priority: ${label}`} title={`Priority: ${label}`}><i /><i /><i /><i /></span>;
}
export function EmpStatusBadge({ status }) {
  return <span className={`badge emp-${status}`}>{labelOf(EMP_STATUSES, status)}</span>;
}
