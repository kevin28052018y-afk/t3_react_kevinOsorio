import { Box, Typography } from '@mui/material';

export default function StatCard({ titulo, valor, detalle, color = '#0F2E1D' }) {
  return (
    <Box sx={{ bgcolor: '#fff', borderRadius: 1, p: 2.5, borderLeft: `6px solid ${color}` }}>
      <Typography variant="body2" sx={{ opacity: 0.7 }}>{titulo}</Typography>
      <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.2 }}>{valor}</Typography>
      {detalle && <Typography variant="caption" sx={{ opacity: 0.7 }}>{detalle}</Typography>}
    </Box>
  );
}

export const rejillaStats = {
  display: 'grid',
  gap: 2,
  gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
  my: 3,
};
