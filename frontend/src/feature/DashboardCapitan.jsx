import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Toolbar, Box, Container, Typography, Button, Alert, Chip, Switch, IconButton, Tooltip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, ToggleButton,
  ToggleButtonGroup, Snackbar, CircularProgress, Paper, InputAdornment,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import SearchIcon from '@mui/icons-material/Search';
import { apiFetch, getSesion, cerrarSesion } from '../shared/api';
import { POSICIONES, calcularEdad } from '../shared/validacionesJugador';
import StatCard, { rejillaStats } from '../shared/StatCard';
import JugadorDialog from './JugadorDialog';

const MIN_PARA_JUGAR = 7; // fútbol 7

const etiquetaPosicion = (v) => POSICIONES.find((p) => p.valor === v)?.etiqueta ?? v;

export default function DashboardCapitan() {
  const navigate = useNavigate();
  const sesion = getSesion();

  const [jugadores, setJugadores] = useState([]);
  const [maxActivos, setMaxActivos] = useState(12);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [busqueda, setBusqueda] = useState('');
  const [dialogo, setDialogo] = useState({ abierto: false, jugador: null });
  const [pendientes, setPendientes] = useState(new Set());
  const [aviso, setAviso] = useState(null); // { texto, tipo }

  const salir = useCallback(() => {
    cerrarSesion();
    navigate('/login', { replace: true });
  }, [navigate]);

  const cargar = useCallback(async () => {
    setCargando(true);
    setErrorCarga('');
    try {
      const data = await apiFetch('/api/capitan/jugadores', { conToken: true });
      setJugadores(data.jugadores);
      setMaxActivos(data.maxActivos);
    } catch (err) {
      // 401/403: sesión vencida o cuenta desactivada -> volver al login
      if (err.status === 401 || err.status === 403) return salir();
      setErrorCarga(err.message);
    } finally {
      setCargando(false);
    }
  }, [salir]);

  useEffect(() => { cargar(); }, [cargar]);

  const activos = jugadores.filter((j) => j.activo).length;

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return jugadores.filter((j) => {
      if (filtro === 'activos' && !j.activo) return false;
      if (filtro === 'inactivos' && j.activo) return false;
      if (!q) return true;
      return (
        j.nombre.toLowerCase().includes(q) ||
        j.documento.includes(q) ||
        String(j.dorsal) === q
      );
    });
  }, [jugadores, filtro, busqueda]);

  const mostrar = (texto, tipo = 'success') => setAviso({ texto, tipo });

  const alternar = async (j) => {
    setPendientes((p) => new Set(p).add(j.id));
    try {
      const data = await apiFetch(`/api/capitan/jugadores/${j.id}/activo`, {
        metodo: 'PATCH',
        conToken: true,
        cuerpo: { activo: !j.activo },
      });
      setJugadores((l) => l.map((x) => (x.id === j.id ? data.jugador : x)));
      mostrar(`${j.nombre} quedó ${data.jugador.activo ? 'activo' : 'inactivo'}.`);
    } catch (err) {
      mostrar(err.message, 'error');
    } finally {
      setPendientes((p) => {
        const n = new Set(p);
        n.delete(j.id);
        return n;
      });
    }
  };

  const alGuardar = (jugador, edicion) => {
    setJugadores((l) =>
      (edicion ? l.map((x) => (x.id === jugador.id ? jugador : x)) : [...l, jugador]).sort(
        (a, b) => a.dorsal - b.dorsal
      )
    );
    setDialogo({ abierto: false, jugador: null });
    mostrar(edicion ? 'Jugador actualizado.' : 'Jugador registrado.');
  };

  return (
    <>
      <AppBar position="sticky" elevation={0} sx={{ bgcolor: '#0F2E1D' }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }}>
            Gol de Barrio · Capitán
          </Typography>
          <Typography sx={{ mr: 2, display: { xs: 'none', sm: 'block' } }}>{sesion?.correo}</Typography>
          <Button color="inherit" onClick={salir}>Salir</Button>
        </Toolbar>
      </AppBar>

      <Box sx={{ bgcolor: '#F4F7F2', minHeight: '100vh', py: 4 }}>
        <Container maxWidth="lg">
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            {sesion?.equipo || 'Mi equipo'}
          </Typography>
          <Typography sx={{ opacity: 0.75 }}>Capitán: {sesion?.nombre}</Typography>

          <Box sx={rejillaStats}>
            <StatCard titulo="Jugadores registrados" valor={jugadores.length} />
            <StatCard titulo="Activos" valor={`${activos} / ${maxActivos}`} detalle="Plantilla máxima" color="#2E7D32" />
            <StatCard titulo="Inactivos" valor={jugadores.length - activos} color="#9E9E9E" />
            <StatCard titulo="Cupos libres" valor={Math.max(maxActivos - activos, 0)} color="#F2C94C" />
          </Box>

          {!cargando && activos < MIN_PARA_JUGAR && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              Necesitas al menos {MIN_PARA_JUGAR} jugadores activos para completar un equipo de fútbol 7
              (te faltan {MIN_PARA_JUGAR - activos}).
            </Alert>
          )}

          <Paper sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', mb: 2 }}>
              <TextField
                size="small"
                placeholder="Buscar por nombre, documento o dorsal"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                sx={{ flex: '1 1 240px' }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>
                  ),
                }}
              />
              <ToggleButtonGroup size="small" exclusive value={filtro} onChange={(_, v) => v && setFiltro(v)}>
                <ToggleButton value="todos">Todos</ToggleButton>
                <ToggleButton value="activos">Activos</ToggleButton>
                <ToggleButton value="inactivos">Inactivos</ToggleButton>
              </ToggleButtonGroup>
              <Button variant="contained" startIcon={<AddIcon />}
                onClick={() => setDialogo({ abierto: true, jugador: null })}
                sx={{ bgcolor: '#0F2E1D', '&:hover': { bgcolor: '#1B5E3A' } }}>
                Registrar jugador
              </Button>
            </Box>

            {errorCarga && (
              <Alert severity="error" action={<Button onClick={cargar}>Reintentar</Button>} sx={{ mb: 2 }}>
                {errorCarga}
              </Alert>
            )}

            {cargando ? (
              <Box sx={{ textAlign: 'center', py: 6 }}><CircularProgress /></Box>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Dorsal</TableCell>
                      <TableCell>Nombre</TableCell>
                      <TableCell>Posición</TableCell>
                      <TableCell>Documento</TableCell>
                      <TableCell>Teléfono</TableCell>
                      <TableCell>Edad</TableCell>
                      <TableCell align="center">Estado</TableCell>
                      <TableCell align="right">Editar</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visibles.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} align="center" sx={{ py: 5, opacity: 0.7 }}>
                          {jugadores.length === 0
                            ? 'Aún no has registrado jugadores. Usa "Registrar jugador".'
                            : 'Ningún jugador coincide con la búsqueda.'}
                        </TableCell>
                      </TableRow>
                    )}
                    {visibles.map((j) => (
                      <TableRow key={j.id} hover sx={{ opacity: j.activo ? 1 : 0.55 }}>
                        <TableCell sx={{ fontWeight: 800 }}>{j.dorsal}</TableCell>
                        <TableCell>{j.nombre}</TableCell>
                        <TableCell><Chip size="small" label={etiquetaPosicion(j.posicion)} /></TableCell>
                        <TableCell>{j.documento}</TableCell>
                        <TableCell>{j.telefono || '—'}</TableCell>
                        <TableCell>{calcularEdad(j.fecha_nacimiento) ?? '—'}</TableCell>
                        <TableCell align="center">
                          <Tooltip title={j.activo ? 'Desactivar' : 'Activar'}>
                            <span>
                              <Switch
                                checked={j.activo}
                                disabled={pendientes.has(j.id)}
                                onChange={() => alternar(j)}
                                inputProps={{ 'aria-label': `Activar a ${j.nombre}` }}
                              />
                            </span>
                          </Tooltip>
                        </TableCell>
                        <TableCell align="right">
                          <IconButton aria-label={`Editar a ${j.nombre}`}
                            onClick={() => setDialogo({ abierto: true, jugador: j })}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </Container>
      </Box>

      <JugadorDialog
        abierto={dialogo.abierto}
        jugador={dialogo.jugador}
        onCerrar={() => setDialogo({ abierto: false, jugador: null })}
        onGuardado={alGuardar}
      />

      <Snackbar open={!!aviso} autoHideDuration={4000} onClose={() => setAviso(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        {aviso ? <Alert severity={aviso.tipo} onClose={() => setAviso(null)}>{aviso.texto}</Alert> : undefined}
      </Snackbar>
    </>
  );
}
