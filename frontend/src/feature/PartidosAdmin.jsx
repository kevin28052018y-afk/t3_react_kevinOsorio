import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box, Paper, Typography, Button, Alert, AlertTitle, Chip, Stack, CircularProgress, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions, FormControlLabel, Switch, TextField,
} from '@mui/material';
import SportsSoccerIcon from '@mui/icons-material/SportsSoccer';
import { apiFetch } from '../shared/api';

const formatoFecha = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
};

export default function PartidosAdmin({ aviso, alError }) {
  const [partidos, setPartidos] = useState(null);
  const [dialogo, setDialogo] = useState(false);
  const [idaYVuelta, setIdaYVuelta] = useState(false);
  const [fechaInicio, setFechaInicio] = useState('');
  const [error, setError] = useState('');
  const [trabajando, setTrabajando] = useState(false);
  const [advertencias, setAdvertencias] = useState(null); // { lista, minimo }

  const cargar = useCallback(async () => {
    try {
      setPartidos((await apiFetch('/api/admin/partidos', { conToken: true })).partidos);
    } catch (err) {
      alError(err);
      setPartidos([]);
    }
  }, [alError]);

  useEffect(() => { cargar(); }, [cargar]);

  const jornadas = useMemo(() => {
    const m = new Map();
    for (const p of partidos ?? []) m.set(p.jornada, [...(m.get(p.jornada) ?? []), p]);
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [partidos]);

  // Equipos que aparecen en el calendario (para indicar quién descansa en cada jornada)
  const equiposCalendario = useMemo(
    () => [...new Set((partidos ?? []).flatMap((p) => [p.local, p.visitante]))].sort(),
    [partidos]
  );

  const hayCalendario = (partidos?.length ?? 0) > 0;
  const hayJugados = (partidos ?? []).some((p) => p.estado === 'jugado');

  const abrir = () => { setError(''); setDialogo(true); };

  const generar = async () => {
    setError('');
    if (fechaInicio && Number.isNaN(new Date(fechaInicio).getTime())) return setError('Fecha de inicio inválida.');
    setTrabajando(true);
    try {
      const r = await apiFetch('/api/admin/partidos/generar', {
        metodo: 'POST',
        conToken: true,
        cuerpo: { idaYVuelta, fechaInicio: fechaInicio || undefined, reemplazar: hayCalendario },
      });
      setDialogo(false);
      setAdvertencias(r.advertencias.length ? { lista: r.advertencias, minimo: r.minimoJugadores } : null);
      aviso(`Calendario generado: ${r.partidos} partidos en ${r.jornadas} jornadas (${r.equipos} equipos).`);
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setTrabajando(false);
    }
  };

  const borrar = async () => {
    if (!window.confirm('¿Borrar todo el calendario de partidos?')) return;
    try {
      await apiFetch('/api/admin/partidos', { metodo: 'DELETE', conToken: true });
      setAdvertencias(null);
      aviso('Calendario borrado.');
      await cargar();
    } catch (err) {
      aviso(err.message, 'error');
    }
  };

  if (!partidos) return <Box sx={{ textAlign: 'center', py: 6 }}><CircularProgress /></Box>;

  return (
    <Box sx={{ mt: 2 }}>
      <Paper sx={{ p: 2.5, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Calendario de partidos</Typography>
          <Typography variant="body2" sx={{ opacity: 0.75 }}>
            Se sortea con los equipos activos: todos contra todos.
          </Typography>
          {hayCalendario && (
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Chip size="small" label={`${partidos.length} partidos`} />
              <Chip size="small" label={`${jornadas.length} jornadas`} />
            </Stack>
          )}
        </Box>
        <Stack direction="row" spacing={1}>
          {hayCalendario && !hayJugados && (
            <Button color="error" onClick={borrar}>Borrar calendario</Button>
          )}
          <Button variant="contained" startIcon={<SportsSoccerIcon />} onClick={abrir} disabled={hayJugados}
            sx={{ bgcolor: '#0F2E1D', '&:hover': { bgcolor: '#1B5E3A' } }}>
            {hayCalendario ? 'Volver a generar' : 'Generar partidos'}
          </Button>
        </Stack>
      </Paper>

      {hayJugados && (
        <Alert severity="info" sx={{ mt: 2 }}>
          Ya hay partidos jugados, por eso el calendario no se puede regenerar ni borrar.
        </Alert>
      )}

      {advertencias && (
        <Alert severity="warning" sx={{ mt: 2 }} onClose={() => setAdvertencias(null)}>
          <AlertTitle>Equipos con menos de {advertencias.minimo} jugadores activos</AlertTitle>
          {advertencias.lista.map((a) => `${a.equipo} (${a.activos})`).join(' · ')}
        </Alert>
      )}

      {!hayCalendario ? (
        <Paper sx={{ p: 5, mt: 2, textAlign: 'center', opacity: 0.8 }}>
          Todavía no hay partidos. Pulsa "Generar partidos" para crear el calendario con los equipos registrados.
        </Paper>
      ) : (
        <Box sx={{ display: 'grid', gap: 2, mt: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' } }}>
          {jornadas.map(([jornada, lista]) => {
            const juegan = new Set(lista.flatMap((p) => [p.local, p.visitante]));
            const descansan = equiposCalendario.filter((e) => !juegan.has(e));
            return (
              <Paper key={jornada} sx={{ p: 2 }}>
                <Typography sx={{ fontWeight: 800 }}>Jornada {jornada}</Typography>
                {lista[0].fecha && (
                  <Typography variant="body2" sx={{ opacity: 0.7, textTransform: 'capitalize' }}>
                    {formatoFecha(lista[0].fecha)}
                  </Typography>
                )}
                <Divider sx={{ my: 1 }} />
                {lista.map((p) => (
                  <Box key={p.id} sx={{ py: 0.75, display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                    <Typography>{p.local} <span style={{ opacity: 0.5 }}>vs</span> {p.visitante}</Typography>
                    {p.estado === 'jugado' && <b>{p.goles_local} - {p.goles_visitante}</b>}
                  </Box>
                ))}
                {descansan.length > 0 && (
                  <Typography variant="caption" sx={{ opacity: 0.7 }}>Descansa: {descansan.join(', ')}</Typography>
                )}
              </Paper>
            );
          })}
        </Box>
      )}

      <Dialog open={dialogo} onClose={trabajando ? undefined : () => setDialogo(false)} fullWidth maxWidth="xs">
        <DialogTitle>{hayCalendario ? 'Volver a generar partidos' : 'Generar partidos'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {hayCalendario && (
              <Alert severity="warning">
                Ya existe un calendario. Al continuar se <b>reemplaza</b> por uno nuevo sorteado.
              </Alert>
            )}
            {error && <Alert severity="error">{error}</Alert>}
            <Typography variant="body2">
              Se usarán los equipos con la cuenta activa. Cada equipo juega una vez contra todos los demás.
            </Typography>
            <FormControlLabel
              control={<Switch checked={idaYVuelta} onChange={(e) => setIdaYVuelta(e.target.checked)} />}
              label="Ida y vuelta (juegan dos veces entre sí)"
            />
            <TextField
              label="Fecha de la primera jornada (opcional)"
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              InputLabelProps={{ shrink: true }}
              helperText="Las demás jornadas se programan cada 7 días."
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogo(false)} disabled={trabajando}>Cancelar</Button>
          <Button variant="contained" onClick={generar} disabled={trabajando}>
            {trabajando ? 'Generando...' : hayCalendario ? 'Reemplazar calendario' : 'Generar'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
