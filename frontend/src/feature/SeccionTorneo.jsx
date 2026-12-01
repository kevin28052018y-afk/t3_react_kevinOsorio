import { useEffect, useMemo, useState } from 'react';
import {
  Box, Container, Typography, Button, Divider, Alert, CircularProgress,
  Table, TableBody, TableCell, TableHead, TableRow,
} from '@mui/material';
import { apiFetch } from '../shared/api';

const formatoFecha = (iso) => {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
};

// Tabla calculada con los partidos jugados: 3 pts victoria, 1 empate. Incluye a todos los equipos inscritos.
function calcularTabla(equipos, partidos) {
  const t = new Map(equipos.map((e) => [e.nombre, { equipo: e.nombre, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 }]));
  for (const p of partidos) {
    if (p.estado !== 'jugado' || p.goles_local == null || p.goles_visitante == null) continue;
    const l = t.get(p.local), v = t.get(p.visitante);
    if (!l || !v) continue;
    l.pj++; v.pj++;
    l.gf += p.goles_local; l.gc += p.goles_visitante;
    v.gf += p.goles_visitante; v.gc += p.goles_local;
    if (p.goles_local > p.goles_visitante) { l.g++; v.p++; l.pts += 3; }
    else if (p.goles_local < p.goles_visitante) { v.g++; l.p++; v.pts += 3; }
    else { l.e++; v.e++; l.pts++; v.pts++; }
  }
  return [...t.values()].sort(
    (a, b) => b.pts - a.pts || (b.gf - b.gc) - (a.gf - a.gc) || b.gf - a.gf || a.equipo.localeCompare(b.equipo)
  );
}

// Datos reales del torneo: próximos partidos, tabla y equipos inscritos.
// Se descargan una sola vez de /api/equipos y /api/partidos (rutas públicas).
export default function SeccionTorneo({ C }) {
  const [datos, setDatos] = useState({ cargando: true, equipos: [], partidos: [], error: '' });
  const [verTodo, setVerTodo] = useState(false);

  useEffect(() => {
    let vivo = true;
    Promise.all([apiFetch('/api/equipos'), apiFetch('/api/partidos')])
      .then(([e, p]) => vivo && setDatos({ cargando: false, equipos: e.equipos, partidos: p.partidos, error: '' }))
      .catch((err) => vivo && setDatos({ cargando: false, equipos: [], partidos: [], error: err.message }));
    return () => { vivo = false; };
  }, []);

  const jornadas = useMemo(() => {
    const m = new Map();
    for (const p of datos.partidos) m.set(p.jornada, [...(m.get(p.jornada) ?? []), p]);
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [datos.partidos]);

  const tabla = useMemo(() => calcularTabla(datos.equipos, datos.partidos), [datos.equipos, datos.partidos]);
  const visibles = verTodo ? jornadas : jornadas.slice(0, 2);

  const cargando = (
    <Box sx={{ py: 4, textAlign: 'center' }}><CircularProgress size={28} /></Box>
  );

  return (
    <>
      {/* Partidos y tabla */}
      <Box sx={{ bgcolor: C.chalk, py: { xs: 6, md: 9 } }}>
        <Container maxWidth="lg" sx={{ display: 'grid', gap: 7, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
          <Box id="partidos">
            <Typography variant="h2" sx={{ fontSize: '2.2rem', mb: 2 }}>Próximos partidos</Typography>
            {datos.error && <Alert severity="error">No pudimos cargar los partidos.</Alert>}
            {datos.cargando ? cargando : jornadas.length === 0 && !datos.error ? (
              <Typography sx={{ opacity: 0.75 }}>
                El calendario se publicará cuando cierren las inscripciones.
              </Typography>
            ) : (
              <>
                {visibles.map(([jornada, lista]) => (
                  <Box key={jornada} sx={{ mb: 2 }}>
                    <Typography sx={{ fontWeight: 700, color: C.turf }}>
                      Jornada {jornada}{lista[0].fecha ? ` · ${formatoFecha(lista[0].fecha)}` : ''}
                    </Typography>
                    {lista.map((p) => (
                      <Box key={p.id}>
                        <Box sx={{ py: 1.5, display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                          <Typography sx={{ fontWeight: 500, fontSize: '1.05rem' }}>
                            {p.local} vs {p.visitante}
                          </Typography>
                          {p.estado === 'jugado' && (
                            <Typography sx={{ fontWeight: 700 }}>{p.goles_local} - {p.goles_visitante}</Typography>
                          )}
                        </Box>
                        <Divider />
                      </Box>
                    ))}
                  </Box>
                ))}
                {jornadas.length > 2 && (
                  <Button onClick={() => setVerTodo(!verTodo)} sx={{ color: C.night, fontWeight: 700 }}>
                    {verTodo ? 'Ver menos' : `Ver las ${jornadas.length} jornadas`}
                  </Button>
                )}
              </>
            )}
          </Box>

          <Box id="tabla">
            <Typography variant="h2" sx={{ fontSize: '2.2rem', mb: 2 }}>Tabla de posiciones</Typography>
            {datos.cargando ? cargando : tabla.length === 0 ? (
              <Typography sx={{ opacity: 0.75 }}>Aún no hay equipos inscritos.</Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Equipo</TableCell>
                    <TableCell align="right">PJ</TableCell>
                    <TableCell align="right">G</TableCell>
                    <TableCell align="right">E</TableCell>
                    <TableCell align="right">P</TableCell>
                    <TableCell align="right">Pts</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {tabla.map((t, i) => (
                    <TableRow key={t.equipo} sx={i === 0 && t.pj > 0 ? { bgcolor: C.yellow } : undefined}>
                      <TableCell sx={{ fontWeight: i === 0 && t.pj > 0 ? 700 : 400 }}>{t.equipo}</TableCell>
                      <TableCell align="right">{t.pj}</TableCell>
                      <TableCell align="right">{t.g}</TableCell>
                      <TableCell align="right">{t.e}</TableCell>
                      <TableCell align="right">{t.p}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{t.pts}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Box>
        </Container>
      </Box>

      {/* Equipos inscritos */}
      <Box id="equipos" sx={{ bgcolor: C.night, color: '#fff', py: { xs: 6, md: 9 } }}>
        <Container maxWidth="lg">
          <Typography variant="h2" sx={{ fontSize: '2.2rem' }}>Equipos inscritos</Typography>
          <Typography sx={{ mt: 1, mb: 4, opacity: 0.85 }}>
            {datos.cargando
              ? 'Cargando equipos...'
              : datos.equipos.length === 0
              ? 'Todavía no hay equipos inscritos.'
              : `${datos.equipos.length} ${datos.equipos.length === 1 ? 'equipo' : 'equipos'} en el torneo.`}
          </Typography>

          {!datos.cargando && datos.equipos.length === 0 && !datos.error && (
            <Button href="#inscripcion" variant="contained" size="large">Sé el primero en inscribirte</Button>
          )}
          {datos.error && <Alert severity="error">No pudimos cargar los equipos.</Alert>}

          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' } }}>
            {datos.equipos.map((e, i) => (
              <Box key={e.id} sx={{ bgcolor: C.turf, borderRadius: 1, p: 2.5, borderTop: `4px solid ${C.yellow}` }}>
                <Typography variant="caption" sx={{ opacity: 0.7 }}>EQUIPO {i + 1}</Typography>
                <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2, wordBreak: 'break-word' }}>
                  {e.nombre}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1, opacity: 0.85 }}>
                  {e.jugadores} {e.jugadores === 1 ? 'jugador activo' : 'jugadores activos'}
                </Typography>
              </Box>
            ))}
          </Box>
        </Container>
      </Box>
    </>
  );
}
