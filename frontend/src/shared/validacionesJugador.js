import { validarNombre } from './validaciones';

// Cada función devuelve '' si es válido, o el mensaje de error.
export const POSICIONES = [
  { valor: 'portero', etiqueta: 'Portero' },
  { valor: 'defensa', etiqueta: 'Defensa' },
  { valor: 'mediocampista', etiqueta: 'Mediocampista' },
  { valor: 'delantero', etiqueta: 'Delantero' },
];

export const validarNombreJugador = (v) => validarNombre(v, 'nombre del jugador');

export const validarDocumento = (v) => {
  const t = String(v).trim();
  if (!t) return 'Escribe el documento.';
  if (!/^\d{5,15}$/.test(t)) return 'Solo números, de 5 a 15 dígitos.';
  return '';
};

export const validarDorsal = (v) => {
  if (v === '' || v === null || v === undefined) return 'Escribe el dorsal.';
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 99) return 'Debe ser un número entre 1 y 99.';
  return '';
};

export const validarPosicion = (v) =>
  POSICIONES.some((p) => p.valor === v) ? '' : 'Elige una posición.';

// Opcional
export const validarTelefono = (v) => {
  const t = String(v).trim();
  if (!t) return '';
  return /^\+?\d{7,15}$/.test(t) ? '' : 'Teléfono inválido (7 a 15 dígitos).';
};

// Opcional
export const validarFechaNacimiento = (v) => {
  if (!v) return '';
  const d = new Date(v);
  if (Number.isNaN(d.getTime()) || d > new Date()) return 'Fecha inválida.';
  return '';
};

export const calcularEdad = (fecha) => {
  if (!fecha) return null;
  const [y, m, d] = fecha.split('-').map(Number);
  const hoy = new Date();
  let edad = hoy.getFullYear() - y;
  if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) edad--;
  return edad;
};
