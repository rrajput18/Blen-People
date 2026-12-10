import { getStatusBadgeStyle } from '../../utils/statusStyles';

const StatusBadge = ({ status }) => {
  const label = status || 'Unknown';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getStatusBadgeStyle(
        label
      )}`}
    >
      {label}
    </span>
  );
};

export default StatusBadge;
