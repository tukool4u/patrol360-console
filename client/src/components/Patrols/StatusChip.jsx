import Chip from '@mui/material/Chip';

const statusColors = { active: 'success', trial: 'warning', suspended: 'error' };

export const StatusChip = ({ status }) => (
    <Chip
        label={status}
        color={statusColors[status] || 'default'}
        size="small"
        sx={{ textTransform: 'capitalize', fontWeight: 600 }}
    />
);
