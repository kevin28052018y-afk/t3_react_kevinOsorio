import { Router } from "express";
import { pool } from "../db.js";

// Sin autenticación: lo que ve cualquier visitante de la página de inicio.
// Solo se exponen datos públicos del torneo (nunca correos ni datos del capitán).
const router = Router();

router.get("/equipos", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT u.id, u.nombre_equipo AS nombre,
             COUNT(j.id) FILTER (WHERE j.activo)::int AS jugadores
        FROM usuarios u
        LEFT JOIN jugadores j ON j.capitan_id = u.id
       WHERE u.rol = 'capitan' AND u.activo
       GROUP BY u.id
       ORDER BY u.nombre_equipo
    `);
    res.json({ equipos: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error del servidor." });
  }
});

router.get("/partidos", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT p.id, p.jornada, to_char(p.fecha, 'YYYY-MM-DD') AS fecha, p.estado,
             p.goles_local, p.goles_visitante,
             l.nombre_equipo AS local, v.nombre_equipo AS visitante
        FROM partidos p
        JOIN usuarios l ON l.id = p.local_id
        JOIN usuarios v ON v.id = p.visitante_id
       ORDER BY p.jornada, p.id
    `);
    res.json({ partidos: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error del servidor." });
  }
});

export default router;
