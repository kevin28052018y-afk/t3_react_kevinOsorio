import { useState } from 'react';
import { Box, Typography, Alert, Stack, TextField, Button } from '@mui/material';
import { validarCorreo, validarNombre, validarPasswordNueva, validarConfirmacion } from '../shared/validaciones';
import { apiFetch } from '../shared/api';

// Solo se muestra dentro del panel del administrador. El servidor vuelve a
// verificar el token y el rol en POST /api/admin/administradores.
export default function CrearAdmin({ onCreado }) {
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [cargando, setCargando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setOk('');
    const nuevos = {
      nombre: validarNombre(nombre, 'nombre del administrador'),
      correo: validarCorreo(correo),
      password: validarPasswordNueva(password),
      confirmacion: validarConfirmacion(password, confirmacion),
    };
    setErrores(nuevos);
    if (Object.values(nuevos).some(Boolean)) return;

    setCargando(true);
    try {
      const data = await apiFetch('/api/admin/administradores', {
        metodo: 'POST',
        conToken: true,
        cuerpo: { nombre: nombre.trim(), email: correo.trim(), password },
      });
      setOk(`Administrador creado: ${data.usuario.email}`);
      setNombre('');
      setCorreo('');
      setPassword('');
      setConfirmacion('');
      onCreado?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <Box sx={{ p: 3, bgcolor: '#fff', borderRadius: 1 }}>
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
        Registrar nuevo administrador
      </Typography>
      <Stack component="form" noValidate onSubmit={enviar} spacing={2}>
        {error && <Alert severity="error">{error}</Alert>}
        {ok && <Alert severity="success">{ok}</Alert>}
        <TextField label="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)}
          error={!!errores.nombre} helperText={errores.nombre} />
        <TextField label="Correo electrónico" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)}
          error={!!errores.correo} helperText={errores.correo} />
        <TextField label="Contraseña" type="password" autoComplete="new-password" value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={!!errores.password} helperText={errores.password || 'Mínimo 8 caracteres, con letras y números'} />
        <TextField label="Confirmar contraseña" type="password" autoComplete="new-password" value={confirmacion}
          onChange={(e) => setConfirmacion(e.target.value)}
          error={!!errores.confirmacion} helperText={errores.confirmacion} />
        <Button type="submit" variant="contained" disabled={cargando}>
          {cargando ? 'Creando...' : 'Crear administrador'}
        </Button>
      </Stack>
    </Box>
  );
}
