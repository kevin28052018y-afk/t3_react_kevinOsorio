import { useEffect, useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Stack, TextField, MenuItem, Button, Alert,
} from '@mui/material';
import { apiFetch } from '../shared/api';
import {
  POSICIONES, validarNombreJugador, validarDocumento, validarDorsal,
  validarPosicion, validarTelefono, validarFechaNacimiento,
} from '../shared/validacionesJugador';

const VACIO = { nombre: '', documento: '', dorsal: '', posicion: '', telefono: '', fechaNacimiento: '' };

// jugador = null -> registrar nuevo; jugador = {...} -> editar
export default function JugadorDialog({ abierto, jugador, onCerrar, onGuardado }) {
  const [f, setF] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const edicion = !!jugador;

  useEffect(() => {
    if (!abierto) return;
    setErrores({});
    setError('');
    setF(
      jugador
        ? {
            nombre: jugador.nombre,
            documento: jugador.documento,
            dorsal: String(jugador.dorsal),
            posicion: jugador.posicion,
            telefono: jugador.telefono || '',
            fechaNacimiento: jugador.fecha_nacimiento || '',
          }
        : VACIO
    );
  }, [abierto, jugador]);

  const cambiar = (campo) => (e) => setF((p) => ({ ...p, [campo]: e.target.value }));

  const guardar = async (e) => {
    e.preventDefault();
    setError('');
    const nuevos = {
      nombre: validarNombreJugador(f.nombre),
      documento: validarDocumento(f.documento),
      dorsal: validarDorsal(f.dorsal),
      posicion: validarPosicion(f.posicion),
      telefono: validarTelefono(f.telefono),
      fechaNacimiento: validarFechaNacimiento(f.fechaNacimiento),
    };
    setErrores(nuevos);
    if (Object.values(nuevos).some(Boolean)) return;

    setCargando(true);
    try {
      const cuerpo = {
        nombre: f.nombre.trim(),
        documento: f.documento.trim(),
        dorsal: Number(f.dorsal),
        posicion: f.posicion,
        telefono: f.telefono.trim(),
        fechaNacimiento: f.fechaNacimiento,
      };
      const data = await apiFetch(
        edicion ? `/api/capitan/jugadores/${jugador.id}` : '/api/capitan/jugadores',
        { metodo: edicion ? 'PUT' : 'POST', conToken: true, cuerpo }
      );
      onGuardado(data.jugador, edicion);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <Dialog open={abierto} onClose={cargando ? undefined : onCerrar} fullWidth maxWidth="sm">
      <form onSubmit={guardar} noValidate>
        <DialogTitle>{edicion ? 'Editar jugador' : 'Registrar jugador'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Nombre completo" value={f.nombre} onChange={cambiar('nombre')}
              error={!!errores.nombre} helperText={errores.nombre} autoFocus />
            <TextField label="Documento de identidad" value={f.documento} onChange={cambiar('documento')}
              error={!!errores.documento} helperText={errores.documento || 'Solo números'}
              inputProps={{ inputMode: 'numeric' }} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="Dorsal" type="number" value={f.dorsal} onChange={cambiar('dorsal')}
                error={!!errores.dorsal} helperText={errores.dorsal} inputProps={{ min: 1, max: 99 }}
                sx={{ flex: 1 }} />
              <TextField select label="Posición" value={f.posicion} onChange={cambiar('posicion')}
                error={!!errores.posicion} helperText={errores.posicion} sx={{ flex: 2 }}>
                {POSICIONES.map((p) => (
                  <MenuItem key={p.valor} value={p.valor}>{p.etiqueta}</MenuItem>
                ))}
              </TextField>
            </Stack>
            <TextField label="Teléfono (opcional)" value={f.telefono} onChange={cambiar('telefono')}
              error={!!errores.telefono} helperText={errores.telefono} inputProps={{ inputMode: 'tel' }} />
            <TextField label="Fecha de nacimiento (opcional)" type="date" value={f.fechaNacimiento}
              onChange={cambiar('fechaNacimiento')} error={!!errores.fechaNacimiento}
              helperText={errores.fechaNacimiento}
              InputLabelProps={{ shrink: true }}
              inputProps={{ max: new Date().toISOString().slice(0, 10) }} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onCerrar} disabled={cargando}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={cargando}>
            {cargando ? 'Guardando...' : edicion ? 'Guardar cambios' : 'Registrar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
