import {
  AppBar, Toolbar, Box, Container, Typography, Button, Stack,
  CssBaseline, ThemeProvider, createTheme,
} from '@mui/material';
import SeccionInscripcion from './InscripcionEquipo.jsx';
import SeccionTorneo from './SeccionTorneo.jsx';

// Paleta: césped, franja de corte, tiza, tarjeta amarilla, tarjeta roja
const C = {
  turf: '#1E5B3A',
  turfLight: '#236840',
  night: '#0F2E1D',
  chalk: '#F4F7F2',
  yellow: '#F6C945',
  red: '#D7263D',
};

const theme = createTheme({
  palette: {
    primary: { main: C.yellow, contrastText: C.night },
    secondary: { main: C.red },
    text: { primary: C.night },
  },
  typography: {
    fontFamily: 'Roboto, sans-serif',
    h1: { fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 0.95 },
    h2: { fontWeight: 700, letterSpacing: '-0.02em' },
  },
  shape: { borderRadius: 4 },
});

// Cancha dibujada con líneas de tiza y una jugada en amarillo
function Cancha() {
  const line = { stroke: '#F4F7F2', strokeWidth: 2, fill: 'none' };
  return (
    <svg viewBox="0 0 400 260" role="img" aria-label="Cancha de fútbol con una jugada hacia el arco" style={{ width: '100%', height: 'auto' }}>
      <rect x="10" y="10" width="380" height="240" {...line} />
      <line x1="200" y1="10" x2="200" y2="250" {...line} />
      <circle cx="200" cy="130" r="34" {...line} />
      <rect x="10" y="70" width="62" height="120" {...line} />
      <rect x="328" y="70" width="62" height="120" {...line} />
      <rect x="10" y="102" width="24" height="56" {...line} />
      <rect x="366" y="102" width="24" height="56" {...line} />
      <path d="M110 200 Q170 150 230 150 T340 128" stroke={C.yellow} strokeWidth="3" strokeDasharray="7 7" fill="none" />
      <circle cx="110" cy="200" r="7" fill={C.yellow} />
      <circle cx="230" cy="150" r="7" fill={C.yellow} />
      <circle cx="345" cy="128" r="6" fill="#fff" stroke={C.night} strokeWidth="2" />
    </svg>
  );
}

export default function LandingFutbol() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />

      <AppBar position="sticky" elevation={0} sx={{ bgcolor: C.night }}>
        <Toolbar sx={{ maxWidth: 1200, width: '100%', mx: 'auto' }}>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700, color: '#fff' }}>
            Gol de Barrio
          </Typography>
          <Button href="#equipos" sx={{ color: '#fff', display: { xs: 'none', sm: 'inline-flex' } }}>Equipos</Button>
          <Button href="#partidos" sx={{ color: '#fff', display: { xs: 'none', sm: 'inline-flex' } }}>Partidos</Button>
          <Button href="#tabla" sx={{ color: '#fff', display: { xs: 'none', sm: 'inline-flex' } }}>Tabla</Button>
          <Button href="#inscripcion" variant="contained" sx={{ ml: 1 }}>Inscribir equipo</Button>
          {/* Ajusta la ruta según tu router (antes: "login.jsx") */}
          <Button href="/login" variant="contained" sx={{ ml: 1 }}>Ingresar</Button>
        </Toolbar>
      </AppBar>

      {/* Hero: césped con franjas de corte */}
      <Box
        sx={{
          color: '#fff',
          py: { xs: 6, md: 10 },
          background: `repeating-linear-gradient(90deg, ${C.turf} 0 90px, ${C.turfLight} 90px 180px)`,
        }}
      >
        <Container maxWidth="lg" sx={{ display: 'grid', gap: 5, alignItems: 'center', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
          <Box>
            <Typography variant="h1" sx={{ fontSize: { xs: '3.2rem', md: '5.2rem' } }}>
              Tu equipo juega este fin de semana.
            </Typography>
            <Typography sx={{ mt: 3, maxWidth: 460, fontSize: '1.15rem', opacity: 0.92 }}>
              Torneo de fútbol 7 con árbitros, tabla en vivo y partidos todos los sábados y domingos.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 4 }}>
              <Button href="#inscripcion" variant="contained" size="large">Inscribir equipo</Button>
              <Button href="#partidos" size="large" sx={{ color: '#fff', border: '2px solid #fff' }}>Ver partidos</Button>
            </Stack>
          </Box>
          <Cancha />
        </Container>
      </Box>

      {/* Partidos, tabla y equipos inscritos (datos reales desde la API) */}
      <SeccionTorneo C={C} />

      {/* Inscripción / registro */}
      <SeccionInscripcion C={C} />

      <Box sx={{ bgcolor: C.night, color: '#fff', py: 4, textAlign: 'center' }}>
        <Typography variant="body2">Gol de Barrio · Torneo de fútbol 7</Typography>
      </Box>
    </ThemeProvider>
  );
}