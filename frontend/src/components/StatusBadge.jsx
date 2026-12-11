import { STATUS_BADGE_CLASS } from '../utils/constants';

const StatusBadge = ({ status }) => (
  <span className={`badge ${STATUS_BADGE_CLASS[status] || 'badge-neutral'}`}>
    {status}
  </span>
);

export default StatusBadge;
