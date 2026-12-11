import { PRIORITY_BADGE_CLASS } from '../utils/constants';

const PriorityBadge = ({ priority }) => (
  <span
    className={`badge ${PRIORITY_BADGE_CLASS[priority] || 'badge-neutral'}`}
  >
    {priority}
  </span>
);

export default PriorityBadge;
