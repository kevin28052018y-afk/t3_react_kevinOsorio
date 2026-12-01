// Calendario "todos contra todos" por el método del círculo (round-robin).
// - Con N equipos pares hay N-1 jornadas; con impares, N jornadas y en cada una descansa un equipo.
// - Cada pareja se enfrenta una vez (o dos, con ida y vuelta, invirtiendo la localía).
// - Se sortea el orden de los equipos para que el calendario no dependa del alfabeto.

function barajar(lista, azar = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sumarDias(fechaISO, dias) {
  const [y, m, d] = fechaISO.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().slice(0, 10);
}

export function fechaValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  const [y, m, d] = texto.split("-").map(Number);
  const f = new Date(Date.UTC(y, m - 1, d));
  return f.getUTCFullYear() === y && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
}

/**
 * @param {number[]} ids  ids de los equipos
 * @param {{idaYVuelta?: boolean, fechaInicio?: string|null, azar?: () => number}} op
 * @returns {{jornada:number, local:number, visitante:number, fecha:string|null}[]}
 */
export function generarCalendario(ids, { idaYVuelta = false, fechaInicio = null, azar = Math.random } = {}) {
  if (ids.length < 2) throw new Error("Se necesitan al menos 2 equipos.");

  const equipos = barajar(ids, azar);
  if (equipos.length % 2 === 1) equipos.push(null); // null = descanso
  const n = equipos.length;
  const rondas = n - 1;

  const primera = [];
  let rot = [...equipos];
  for (let r = 0; r < rondas; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = rot[i];
      const b = rot[n - 1 - i];
      if (a === null || b === null) continue;
      // Localía: en el círculo, quien está arriba es local. Como los equipos giran, cada uno
      // pasa mitad arriba y mitad abajo; solo el equipo fijo (posición 0) se alterna por ronda.
      const aLocal = i === 0 ? r % 2 === 0 : true;
      primera.push({ jornada: r + 1, local: aLocal ? a : b, visitante: aLocal ? b : a });
    }
    // el primero queda fijo; los demás giran
    rot = [rot[0], rot[n - 1], ...rot.slice(1, n - 1)];
  }

  const todos = [...primera];
  if (idaYVuelta) {
    for (const p of primera) {
      todos.push({ jornada: p.jornada + rondas, local: p.visitante, visitante: p.local });
    }
  }

  return todos
    .sort((x, y) => x.jornada - y.jornada)
    .map((p) => ({
      ...p,
      fecha: fechaInicio ? sumarDias(fechaInicio, 7 * (p.jornada - 1)) : null,
    }));
}
