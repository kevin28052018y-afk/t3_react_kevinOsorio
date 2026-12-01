import { Router } from "express";
import { pool } from "../db.js";
import { auth, soloRol } from "../auth.js";
import { generarCalendario, fechaValida } from "../fixture.js";

const router = Router();
router.use(auth, soloRol("administrador"));

const fallo = (res, err) => {
  console.error(err);
  res.status(500).json({ error: "Error del servidor." });
};

// RESUMEN (tarjetas del panel)
router.get("/resumen", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM usuarios WHERE rol='capitan')                  AS equipos,
        (SELECT COUNT(*)::int FROM usuarios WHERE rol='capitan' AND activo)       AS equipos_activos,
        (SELECT COUNT(*)::int FROM jugadores)                                     AS jugadores,
        (SELECT COUNT(*)::int FROM jugadores WHERE activo)                        AS jugadores_activos,
        (SELECT COUNT(*)::int FROM usuarios WHERE rol='administrador')            AS administradores
    `);
    res.json(rows[0]);
  } catch (err) {
    fallo(res, err);
  }
});

// EQUIPOS (cada capitán con su conteo de jugadores)
router.get("/equipos", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT u.id, u.nombre_equipo, u.nombre_capitan, u.email, u.activo,
             COUNT(j.id)::int                          AS jugadores,
             COUNT(j.id) FILTER (WHERE j.activo)::int  AS jugadores_activos
        FROM usuarios u
        LEFT JOIN jugadores j ON j.capitan_id = u.id
       WHERE u.rol = 'capitan'
       GROUP BY u.id
       ORDER BY u.nombre_equipo
    `);
    res.json({ equipos: rows });
  } catch (err) {
    fallo(res, err);
  }
});

// JUGADORES DE UN EQUIPO (solo lectura para el admin)
router.get("/equipos/:id/jugadores", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Id inválido." });
  try {
    const { rows } = await pool.query(
      `SELECT id, nombre, documento, dorsal, posicion, telefono, activo
         FROM jugadores WHERE capitan_id = $1 ORDER BY dorsal`,
      [id]
    );
    res.json({ jugadores: rows });
  } catch (err) {
    fallo(res, err);
  }
});

// ACTIVAR / DESACTIVAR la cuenta de un equipo (capitán)
router.patch("/equipos/:id/activo", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Id inválido." });
  if (typeof req.body?.activo !== "boolean")
    return res.status(400).json({ error: "Indica activo: true o false." });
  try {
    const { rowCount } = await pool.query(
      "UPDATE usuarios SET activo=$2 WHERE id=$1 AND rol='capitan'",
      [id, req.body.activo]
    );
    if (!rowCount) return res.status(404).json({ error: "Equipo no encontrado." });
    res.json({ ok: true });
  } catch (err) {
    fallo(res, err);
  }
});

// LISTAR ADMINISTRADORES
router.get("/administradores", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, nombre_capitan AS nombre, email, activo
         FROM usuarios WHERE rol='administrador' ORDER BY id`
    );
    res.json({ administradores: rows, yo: req.user.id });
  } catch (err) {
    fallo(res, err);
  }
});

// ACTIVAR / DESACTIVAR un administrador (nunca a uno mismo, para no quedarse sin acceso)
router.patch("/administradores/:id/activo", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Id inválido." });
  if (typeof req.body?.activo !== "boolean")
    return res.status(400).json({ error: "Indica activo: true o false." });
  if (id === req.user.id)
    return res.status(400).json({ error: "No puedes desactivar tu propia cuenta." });
  try {
    const { rowCount } = await pool.query(
      "UPDATE usuarios SET activo=$2 WHERE id=$1 AND rol='administrador'",
      [id, req.body.activo]
    );
    if (!rowCount) return res.status(404).json({ error: "Administrador no encontrado." });
    res.json({ ok: true });
  } catch (err) {
    fallo(res, err);
  }
});

// ---------------- PARTIDOS ----------------
const SQL_PARTIDOS = `
  SELECT p.id, p.jornada, to_char(p.fecha, 'YYYY-MM-DD') AS fecha, p.estado,
         p.goles_local, p.goles_visitante,
         l.nombre_equipo AS local, v.nombre_equipo AS visitante
    FROM partidos p
    JOIN usuarios l ON l.id = p.local_id
    JOIN usuarios v ON v.id = p.visitante_id
   ORDER BY p.jornada, p.id`;

const MIN_JUGADORES_EQUIPO = 7; // fútbol 7

router.get("/partidos", async (req, res) => {
  try {
    const { rows } = await pool.query(SQL_PARTIDOS);
    res.json({ partidos: rows });
  } catch (err) {
    fallo(res, err);
  }
});

// GENERAR el calendario con los equipos activos (todos contra todos, sorteado)
router.post("/partidos/generar", async (req, res) => {
  const idaYVuelta = req.body?.idaYVuelta === true;
  const reemplazar = req.body?.reemplazar === true;
  const fechaInicio = req.body?.fechaInicio ? String(req.body.fechaInicio) : null;
  if (fechaInicio && !fechaValida(fechaInicio))
    return res.status(400).json({ error: "Fecha de inicio inválida." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(4242)"); // un solo "generar" a la vez

    const { rows: equipos } = await client.query(
      "SELECT id FROM usuarios WHERE rol='capitan' AND activo ORDER BY id"
    );
    if (equipos.length < 2)
      throw { status: 400, cuerpo: { error: "Se necesitan al menos 2 equipos activos para generar partidos." } };

    const { rows: [est] } = await client.query(
      "SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE estado='jugado')::int AS jugados FROM partidos"
    );
    if (est.jugados > 0)
      throw { status: 409, cuerpo: { error: "Ya hay partidos jugados: no se puede regenerar el calendario." } };
    if (est.total > 0 && !reemplazar)
      throw { status: 409, cuerpo: { error: "Ya existe un calendario. Confirma para reemplazarlo.", codigo: "YA_EXISTE" } };

    const calendario = generarCalendario(equipos.map((e) => e.id), { idaYVuelta, fechaInicio });

    await client.query("DELETE FROM partidos");
    await client.query(
      `INSERT INTO partidos (jornada, local_id, visitante_id, fecha)
       SELECT * FROM unnest(::int[], ::int[], ::int[], ::date[])`,
      [
        calendario.map((p) => p.jornada),
        calendario.map((p) => p.local),
        calendario.map((p) => p.visitante),
        calendario.map((p) => p.fecha),
      ]
    );

    // Equipos con menos jugadores activos de los necesarios (solo aviso, no bloquea)
    const { rows: advertencias } = await client.query(
      `SELECT u.nombre_equipo AS equipo, COUNT(j.id) FILTER (WHERE j.activo)::int AS activos
         FROM usuarios u LEFT JOIN jugadores j ON j.capitan_id = u.id
        WHERE u.rol='capitan' AND u.activo
        GROUP BY u.id
       HAVING COUNT(j.id) FILTER (WHERE j.activo) < 
        ORDER BY u.nombre_equipo`,
      [MIN_JUGADORES_EQUIPO]
    );

    await client.query("COMMIT");
    res.status(201).json({
      equipos: equipos.length,
      partidos: calendario.length,
      jornadas: calendario.reduce((m, p) => Math.max(m, p.jornada), 0),
      advertencias,
      minimoJugadores: MIN_JUGADORES_EQUIPO,
    });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    if (err?.status) return res.status(err.status).json(err.cuerpo);
    fallo(res, err);
  } finally {
    client.release();
  }
});

// BORRAR el calendario (solo si no hay partidos jugados)
router.delete("/partidos", async (req, res) => {
  try {
    const { rows: [est] } = await pool.query(
      "SELECT COUNT(*) FILTER (WHERE estado='jugado')::int AS jugados FROM partidos"
    );
    if (est.jugados > 0)
      return res.status(409).json({ error: "Hay partidos jugados: no se puede borrar el calendario." });
    await pool.query("DELETE FROM partidos");
    res.json({ ok: true });
  } catch (err) {
    fallo(res, err);
  }
});

export default router;
