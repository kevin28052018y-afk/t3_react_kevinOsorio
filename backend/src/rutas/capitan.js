import { Router } from "express";
import { pool } from "../db.js";
import { auth, soloRol } from "../auth.js";

export const MAX_JUGADORES_ACTIVOS = 12; // plantilla máxima por equipo de fútbol 7
const POSICIONES = ["portero", "defensa", "mediocampista", "delantero"];

const router = Router();
router.use(auth, soloRol("capitan"));

// Valida y limpia el cuerpo de un jugador. Devuelve { error } o { datos }.
function leerJugador(body = {}) {
  const nombre = String(body.nombre ?? "").trim();
  const documento = String(body.documento ?? "").trim();
  const dorsal = Number(body.dorsal);
  const posicion = String(body.posicion ?? "").trim().toLowerCase();
  const telefono = String(body.telefono ?? "").trim() || null;
  const fecha = String(body.fechaNacimiento ?? "").trim() || null;

  if (nombre.length < 3 || nombre.length > 40 || !/^[\p{L}\s'.-]+$/u.test(nombre))
    return { error: "Nombre inválido (3 a 40 letras)." };
  if (!/^\d{5,15}$/.test(documento))
    return { error: "Documento inválido (solo números, 5 a 15 dígitos)." };
  if (!Number.isInteger(dorsal) || dorsal < 1 || dorsal > 99)
    return { error: "El dorsal debe ser un número entre 1 y 99." };
  if (!POSICIONES.includes(posicion)) return { error: "Posición inválida." };
  if (telefono && !/^\+?\d{7,15}$/.test(telefono))
    return { error: "Teléfono inválido (7 a 15 dígitos)." };
  if (fecha) {
    const d = new Date(fecha);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(d.getTime()) || d > new Date())
      return { error: "Fecha de nacimiento inválida." };
  }
  return { datos: { nombre, documento, dorsal, posicion, telefono, fecha } };
}

// Traduce errores de Postgres a mensajes claros
function responderError(err, res) {
  if (err.code === "23505") {
    const m = err.constraint?.includes("dorsal")
      ? "Ese dorsal ya lo tiene otro jugador de tu equipo."
      : "Ya hay un jugador con ese documento en tu equipo.";
    return res.status(409).json({ error: m });
  }
  console.error(err);
  res.status(500).json({ error: "Error del servidor." });
}

// fecha_nacimiento como texto YYYY-MM-DD (evita desfases de zona horaria al serializar)
const COLUMNAS = `id, nombre, documento, dorsal, posicion, telefono,
                  to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento,
                  activo, creado_en`;

const contarActivos = async (capitanId, exceptoId = 0) => {
  const { rows } = await pool.query(
    "SELECT COUNT(*)::int AS n FROM jugadores WHERE capitan_id = $1 AND activo AND id <> $2",
    [capitanId, exceptoId]
  );
  return rows[0].n;
};

// LISTAR (solo los de MI equipo)
router.get("/jugadores", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${COLUMNAS} FROM jugadores WHERE capitan_id = $1 ORDER BY dorsal`,
      [req.user.id]
    );
    res.json({ jugadores: rows, maxActivos: MAX_JUGADORES_ACTIVOS });
  } catch (err) {
    responderError(err, res);
  }
});

// REGISTRAR
router.post("/jugadores", async (req, res) => {
  const { error, datos } = leerJugador(req.body);
  if (error) return res.status(400).json({ error });
  try {
    if ((await contarActivos(req.user.id)) >= MAX_JUGADORES_ACTIVOS)
      return res.status(409).json({
        error: `Tu equipo ya tiene ${MAX_JUGADORES_ACTIVOS} jugadores activos. Desactiva uno para registrar otro.`,
      });

    const { rows } = await pool.query(
      `INSERT INTO jugadores (capitan_id, nombre, documento, dorsal, posicion, telefono, fecha_nacimiento)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING ${COLUMNAS}`,
      [req.user.id, datos.nombre, datos.documento, datos.dorsal, datos.posicion, datos.telefono, datos.fecha]
    );
    res.status(201).json({ jugador: rows[0] });
  } catch (err) {
    responderError(err, res);
  }
});

// EDITAR (solo si el jugador es de mi equipo)
router.put("/jugadores/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Id inválido." });
  const { error, datos } = leerJugador(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const { rows } = await pool.query(
      `UPDATE jugadores
          SET nombre=$3, documento=$4, dorsal=$5, posicion=$6, telefono=$7, fecha_nacimiento=$8
        WHERE id=$1 AND capitan_id=$2
        RETURNING ${COLUMNAS}`,
      [id, req.user.id, datos.nombre, datos.documento, datos.dorsal, datos.posicion, datos.telefono, datos.fecha]
    );
    if (!rows[0]) return res.status(404).json({ error: "Jugador no encontrado." });
    res.json({ jugador: rows[0] });
  } catch (err) {
    responderError(err, res);
  }
});

// ACTIVAR / DESACTIVAR
router.patch("/jugadores/:id/activo", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Id inválido." });
  if (typeof req.body?.activo !== "boolean")
    return res.status(400).json({ error: "Indica activo: true o false." });
  const activo = req.body.activo;
  try {
    if (activo && (await contarActivos(req.user.id, id)) >= MAX_JUGADORES_ACTIVOS)
      return res.status(409).json({
        error: `Máximo ${MAX_JUGADORES_ACTIVOS} jugadores activos. Desactiva otro primero.`,
      });

    const { rows } = await pool.query(
      `UPDATE jugadores SET activo=$3 WHERE id=$1 AND capitan_id=$2 RETURNING ${COLUMNAS}`,
      [id, req.user.id, activo]
    );
    if (!rows[0]) return res.status(404).json({ error: "Jugador no encontrado." });
    res.json({ jugador: rows[0] });
  } catch (err) {
    responderError(err, res);
  }
});

export default router;
