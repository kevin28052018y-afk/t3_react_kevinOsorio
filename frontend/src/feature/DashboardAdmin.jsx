import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Toolbar, Box, Container, Typography, Button, Tabs, Tab, Alert, Chip, Switch, IconButton,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Collapse, Paper,
  Snackbar, CircularProgress, InputAdornment,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
import { apiFetch, getSesion, cerrarSesion } from '../shared/api';
import { POSICIONES } from '../shared/validacionesJugador';
import StatCard, { rejillaStats } from '../shared/StatCard';
import CrearAdmin from './CrearAdmin';
import PartidosAdmin from './PartidosAdmin';

const etiquetaPosicion = (v) => POSICIONES.find((p) => p.valor === v)?.etiqueta ?? v;
const get = (ruta) => apiFetch(ruta, { conToken: true });
const patchActivo = (ruta, activo) =>
  apiFetch(ruta, { metodo: 'PATCH', conToken: true, cuerpo: { activo } });

/* ---------- Resumen ---------- */
function Resumen({ alError }) {
  const [r, setR] = useState(null);
  useEffect(() => {
    get('/api/admin/resumen').then(setR).catch(alError);
  }, [alError]);

  if (!r) return <Box sx={{ textAlign: 'center', py: 6 }}><CircularProgress /></Box>;
  return (
    <Box sx={rejillaStats}>
      <StatCard titulo="Equipos inscritos" valor={r.equipos} detalle={`${r.equipos_activos} activos`} />
      <StatCard titulo="Jugadores" valor={r.jugadores} detalle={`${r.jugadores_activos} activos`} color="#2E7D32" />
      <StatCard titulo="Promedio por equipo"
        valor={r.equipos ? (r.jugadores_activos / r.equipos).toFixed(1) : '—'}
        detalle="jugadores activos" color="#F2C94C" />
      <StatCard titulo="Administradores" valor={r.administradores} color="#1565C0" />
    </Box>
  );
}

/* ---------- Equipos ---------- */
function FilaEquipo({ eq, pendiente, onAlternar }) {
  const [abierto, setAbierto] = useState(false);
  const [jugadores, setJugadores] = useState(null);
  const [error, setError] = useState('');

  const alternarFila = async () => {
    const abrir = !abierto;
    setAbierto(abrir);
    if (abrir && jugadores === null) {
      try {
        setJugadores((await get(`/api/admin/equipos/${eq.id}/jugadores`)).jugadores);
      } catch (err) {
        setError(err.message);
        setJugadores([]);
      }
    }
  };

  return (
    <>
      <TableRow hover sx={{ opacity: eq.activo ? 1 : 0.55 }}>
        <TableCell padding="checkbox">
          <IconButton size="small" onClick={alternarFila} aria-label="Ver jugadores"
            sx={{ transform: abierto ? 'rotate(180deg)' : 'none', transition: '0.2s' }}>
            <ExpandMoreIcon />
          </IconButton>
        </TableCell>
        <TableCell sx={{ fontWeight: 700 }}>{eq.nombre_equipo}</TableCell>
        <TableCell>{eq.nombre_capitan}</TableCell>
        <TableCell>{eq.email}</TableCell>
        <TableCell align="center">{eq.jugadores_activos} / {eq.jugadores}</TableCell>
        <TableCell align="center">
          <Switch checked={eq.activo} disabled={pendiente} onChange={() => onAlternar(eq)}
            inputProps={{ 'aria-label': `Activar equipo ${eq.nombre_equipo}` }} />
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell colSpan={6} sx={{ py: 0, borderBottom: abierto ? undefined : 'none' }}>
          <Collapse in={abierto} unmountOnExit>
            <Box sx={{ py: 2 }}>
              {error && <Alert severity="error">{error}</Alert>}
              {jugadores === null ? (
                <CircularProgress size={20} />
              ) : jugadores.length === 0 && !error ? (
                <Typography variant="body2" sx={{ opacity: 0.7 }}>Este equipo aún no tiene jugadores.</Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Dorsal</TableCell><TableCell>Nombre</TableCell><TableCell>Posición</TableCell>
                      <TableCell>Documento</TableCell><TableCell>Teléfono</TableCell><TableCell>Estado</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {jugadores.map((j) => (
                      <TableRow key={j.id}>
                        <TableCell>{j.dorsal}</TableCell>
                        <TableCell>{j.nombre}</TableCell>
                        <TableCell>{etiquetaPosicion(j.posicion)}</TableCell>
                        <TableCell>{j.documento}</TableCell>
                        <TableCell>{j.telefono || '—'}</TableCell>
                        <TableCell>
                          <Chip size="small" label={j.activo ? 'Activo' : 'Inactivo'}
                            color={j.activo ? 'success' : 'default'} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}

function Equipos({ aviso, alError }) {
  const [equipos, setEquipos] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [pendientes, setPendientes] = useState(new Set());

  useEffect(() => {
    get('/api/admin/equipos').then((d) => setEquipos(d.equipos)).catch(alError);
  }, [alError]);

  const alternar = async (eq) => {
    setPendientes((p) => new Set(p).add(eq.id));
    try {
      await patchActivo(`/api/admin/equipos/${eq.id}/activo`, !eq.activo);
      setEquipos((l) => l.map((x) => (x.id === eq.id ? { ...x, activo: !eq.activo } : x)));
      aviso(`${eq.nombre_equipo} quedó ${!eq.activo ? 'activo' : 'desactivado'}.`);
    } catch (err) {
      aviso(err.message, 'error');
    } finally {
      setPendientes((p) => { const n = new Set(p); n.delete(eq.id); return n; });
    }
  };

  if (!equipos) return <Box sx={{ textAlign: 'center', py: 6 }}><CircularProgress /></Box>;

  const q = busqueda.trim().toLowerCase();
  const visibles = equipos.filter(
    (e) =>
      !q ||
      e.nombre_equipo.toLowerCase().includes(q) ||
      e.nombre_capitan.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q)
  );

  return (
    <Paper sx={{ p: 2, mt: 2 }}>
      <TextField size="small" placeholder="Buscar equipo, capitán o correo" value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)} sx={{ mb: 2, width: { xs: '100%', sm: 360 } }}
        InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} />
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox" />
              <TableCell>Equipo</TableCell><TableCell>Capitán</TableCell><TableCell>Correo</TableCell>
              <TableCell align="center">Jugadores (activos / total)</TableCell>
              <TableCell align="center">Cuenta activa</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visibles.length === 0 && (
              <TableRow><TableCell colSpan={6} align="center" sx={{ py: 5, opacity: 0.7 }}>
                {equipos.length === 0 ? 'Todavía no hay equipos inscritos.' : 'Sin resultados.'}
              </TableCell></TableRow>
            )}
            {visibles.map((eq) => (
              <FilaEquipo key={eq.id} eq={eq} pendiente={pendientes.has(eq.id)} onAlternar={alternar} />
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}

/* ---------- Administradores ---------- */
function Administradores({ aviso, alError }) {
  const [lista, setLista] = useState(null);
  const [yo, setYo] = useState(null);
  const [pendientes, setPendientes] = useState(new Set());

  const cargar = useCallback(() => {
    get('/api/admin/administradores')
      .then((d) => { setLista(d.administradores); setYo(d.yo); })
      .catch(alError);
  }, [alError]);

  useEffect(() => { cargar(); }, [cargar]);

  const alternar = async (a) => {
    setPendientes((p) => new Set(p).add(a.id));
    try {
      await patchActivo(`/api/admin/administradores/${a.id}/activo`, !a.activo);
      setLista((l) => l.map((x) => (x.id === a.id ? { ...x, activo: !a.activo } : x)));
    } catch (err) {
      aviso(err.message, 'error');
    } finally {
      setPendientes((p) => { const n = new Set(p); n.delete(a.id); return n; });
    }
  };

  return (
    <Box sx={{ display: 'grid', gap: 3, mt: 2, gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr' }, alignItems: 'start' }}>
      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Administradores</Typography>
        {!lista ? <CircularProgress size={22} /> : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow><TableCell>Nombre</TableCell><TableCell>Correo</TableCell><TableCell align="center">Activo</TableCell></TableRow>
              </TableHead>
              <TableBody>
                {lista.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>{a.nombre} {a.id === yo && <Chip size="small" label="Tú" sx={{ ml: 1 }} />}</TableCell>
                    <TableCell>{a.email}</TableCell>
                    <TableCell align="center">
                      <Switch checked={a.activo} disabled={a.id === yo || pendientes.has(a.id)}
                        onChange={() => alternar(a)} inputProps={{ 'aria-label': `Activar a ${a.nombre}` }} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
      <CrearAdmin onCreado={() => { cargar(); aviso('Administrador creado.'); }} />
    </Box>
  );
}

/* ---------- Panel ---------- */
export default function DashboardAdmin() {
  const navigate = useNavigate();
  const sesion = getSesion();
  const [tab, setTab] = useState(0);
  const [aviso, setAviso] = useState(null);

  const salir = useCallback(() => {
    cerrarSesion();
    navigate('/login', { replace: true });
  }, [navigate]);

  const mostrar = useCallback((texto, tipo = 'success') => setAviso({ texto, tipo }), []);

  // Error de carga: si la sesión ya no sirve, volver al login
  const alError = useCallback((err) => {
    if (err.status === 401 || err.status === 403) return salir();
    mostrar(err.message, 'error');
  }, [salir, mostrar]);

  return (
    <>
      <AppBar position="sticky" elevation={0} sx={{ bgcolor: '#0F2E1D' }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }}>
            Gol de Barrio · Administrador
          </Typography>
          <Typography sx={{ mr: 2, display: { xs: 'none', sm: 'block' } }}>{sesion?.correo}</Typography>
          <Button color="inherit" onClick={salir}>Salir</Button>
        </Toolbar>
      </AppBar>

      <Box sx={{ bgcolor: '#F4F7F2', minHeight: '100vh', py: 4 }}>
        <Container maxWidth="lg">
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Hola, {sesion?.nombre}</Typography>

          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mt: 2, borderBottom: 1, borderColor: 'divider' }}
            variant="scrollable" scrollButtons="auto">
            <Tab label="Resumen" />
            <Tab label="Equipos" />
            <Tab label="Partidos" />
            <Tab label="Administradores" />
          </Tabs>

          {tab === 0 && <Resumen alError={alError} />}
          {tab === 1 && <Equipos aviso={mostrar} alError={alError} />}
          {tab === 2 && <PartidosAdmin aviso={mostrar} alError={alError} />}
          {tab === 3 && <Administradores aviso={mostrar} alError={alError} />}
        </Container>
      </Box>

      <Snackbar open={!!aviso} autoHideDuration={4000} onClose={() => setAviso(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        {aviso ? <Alert severity={aviso.tipo} onClose={() => setAviso(null)}>{aviso.texto}</Alert> : undefined}
      </Snackbar>
    </>
  );
}
