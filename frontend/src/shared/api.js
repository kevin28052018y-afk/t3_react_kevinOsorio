// Cliente de la API + manejo de sesión.
// En frontend/.env  =>  VITE_API_URL=http://localhost:4000
const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export const getSesion = () => {
  try {
    return JSON.parse(localStorage.getItem('sesion') || 'null');
  } catch {
    return null;
  }
};

export const guardarSesion = ({ token, usuario }) =>
  localStorage.setItem(
    'sesion',
    JSON.stringify({
      token,
      id: usuario.id,
      rol: usuario.rol, // 'administrador' | 'capitan' (lo decide el servidor)
      correo: usuario.email,
      nombre: usuario.nombre_capitan,
      equipo: usuario.nombre_equipo ?? null,
    })
  );

export const cerrarSesion = () => localStorage.removeItem('sesion');

// Lanza Error(mensaje del servidor) si la respuesta no es 2xx.
export async function apiFetch(ruta, { metodo = 'GET', cuerpo, conToken = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (conToken) {
    const s = getSesion();
    if (s?.token) headers.Authorization = `Bearer ${s.token}`;
  }

  let res;
  try {
    res = await fetch(`${API}${ruta}`, {
      method: metodo,
      headers,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Token vencido o inválido: limpiar sesión
    if (res.status === 401 && conToken) cerrarSesion();
    const err = new Error(data.error || 'Error del servidor.');
    err.status = res.status;
    throw err;
  }
  return data;
}
