import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Alert,
  Stack,
  TextField,
  Button,
  IconButton,
  InputAdornment,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import {
  validarCorreo,
  validarNombre,
  validarEquipo,
  validarPasswordNueva,
  validarConfirmacion,
} from '../shared/validaciones';
import { apiFetch, guardarSesion } from '../shared/api';

const ERRORES_VACIOS = { equipo: '', nombre: '', correo: '', password: '', confirmacion: '' };

export default function InscripcionEquipo({ C }) {
  const navigate = useNavigate();

  // Estados del formulario (el registro público es SOLO de capitanes)
  const [nombre, setNombre] = useState('');
  const [equipo, setEquipo] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');

  // Estados de control de interfaz
  const [errores, setErrores] = useState(ERRORES_VACIOS);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  const campo = (nombreCampo, mensaje) =>
    setErrores((prev) => ({ ...prev, [nombreCampo]: mensaje }));

  const validarTodo = () => {
    const nuevos = {
      equipo: validarEquipo(equipo),
      nombre: validarNombre(nombre, 'nombre del capitán'),
      correo: validarCorreo(correo),
      password: validarPasswordNueva(password),
      confirmacion: validarConfirmacion(password, confirmacion),
    };
    setErrores(nuevos);
    return Object.values(nuevos).every((m) => !m);
  };

  const inscribir = async (e) => {
    e.preventDefault();
    setErrorGeneral('');
    if (!validarTodo()) return;

    setCargando(true);
    try {
      // El rol NO se envía: el servidor siempre crea 'capitan'
      const data = await apiFetch('/api/register', {
        metodo: 'POST',
        cuerpo: {
          nombreEquipo: equipo.trim(),
          nombreCapitan: nombre.trim(),
          email: correo.trim(),
          password,
        },
      });
      guardarSesion(data);
      setEnviado(true);
      setTimeout(() => navigate('/capitan', { replace: true }), 1500);
    } catch (err) {
      setErrorGeneral(err.message || 'No pudimos completar el registro. Inténtalo de nuevo.');
    } finally {
      setCargando(false);
    }
  };

  const botonVer = (
    <InputAdornment position="end">
      <IconButton
        aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        onClick={() => setMostrarPassword(!mostrarPassword)}
        edge="end"
      >
        {mostrarPassword ? <VisibilityOff /> : <Visibility />}
      </IconButton>
    </InputAdornment>
  );

  return (
    <Box id="inscripcion" sx={{ bgcolor: C.yellow, py: { xs: 6, md: 9 } }}>
      <Container maxWidth="sm">
        <Typography variant="h2" sx={{ fontSize: '2.4rem' }}>
          Inscribe a tu equipo
        </Typography>

        <Typography sx={{ mt: 1, mb: 3 }}>
          Cupos limitados a 8 equipos por categoría.
        </Typography>

        {enviado ? (
          <Alert severity="success" sx={{ fontSize: '1rem' }}>
            `Listo, ${equipo.trim()} quedó inscrito. Entrando a tu panel...`
          </Alert>
        ) : (
          <Stack component="form" noValidate onSubmit={inscribir} spacing={2}>
            <Alert severity="info">
              Registro exclusivo para <strong>Capitanes</strong>. Los jugadores no tienen acceso de registro.
            </Alert>

            {errorGeneral && <Alert severity="error">{errorGeneral}</Alert>}

            <TextField
                label="Nombre del equipo"
                value={equipo}
                onChange={(e) => setEquipo(e.target.value)}
                onBlur={() => campo('equipo', validarEquipo(equipo))}
                error={!!errores.equipo}
                helperText={errores.equipo}
                sx={{ bgcolor: '#fff' }}
              />

            <TextField
              label="Nombre del capitán"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              onBlur={() =>
                campo('nombre', validarNombre(nombre, 'nombre del capitán'))
              }
              error={!!errores.nombre}
              helperText={errores.nombre}
              sx={{ bgcolor: '#fff' }}
            />

            <TextField
              label="Correo electrónico"
              type="email"
              autoComplete="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              onBlur={() => campo('correo', validarCorreo(correo))}
              error={!!errores.correo}
              helperText={errores.correo}
              sx={{ bgcolor: '#fff' }}
            />

            <TextField
              label="Contraseña"
              type={mostrarPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => campo('password', validarPasswordNueva(password))}
              error={!!errores.password}
              helperText={errores.password || 'Mínimo 8 caracteres, con letras y números'}
              sx={{ bgcolor: '#fff' }}
              InputProps={{ endAdornment: botonVer }}
            />

            <TextField
              label="Confirmar contraseña"
              type={mostrarPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)}
              onBlur={() => campo('confirmacion', validarConfirmacion(password, confirmacion))}
              error={!!errores.confirmacion}
              helperText={errores.confirmacion}
              sx={{ bgcolor: '#fff' }}
            />

            <Button
              type="submit"
              size="large"
              variant="contained"
              disabled={cargando}
              sx={{ bgcolor: C.night, color: '#fff', '&:hover': { bgcolor: C.turf } }}
            >
              {cargando ? 'Enviando...' : 'Inscribir equipo'}
            </Button>
          </Stack>
        )}
      </Container>
    </Box>
  );
}