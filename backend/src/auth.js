import jwt from "jsonwebtoken";
import "dotenv/config";
import { pool } from "./db.js";

export const firmarToken = (u) =>
  jwt.sign({ id: u.id, rol: u.rol }, process.env.JWT_SECRET, { expiresIn: "8h" });

// Verifica el token Y que la cuenta siga existiendo y activa en la base de datos.
// Así, si un admin desactiva a un capitán, su sesión deja de servir de inmediato.
// El rol se toma de la BASE DE DATOS, no del token.
export async function auth(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: "No autenticado." });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Sesión inválida o expirada." });
  }

  try {
    const { rows } = await pool.query(
      "SELECT id, rol, activo FROM usuarios WHERE id = $1",
      [payload.id]
    );
    const u = rows[0];
    if (!u) return res.status(401).json({ error: "Sesión inválida." });
    if (!u.activo) return res.status(403).json({ error: "Tu cuenta está desactivada." });
    req.user = { id: u.id, rol: u.rol };
    next();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error del servidor." });
  }
}

export const soloRol = (...roles) => (req, res, next) =>
  roles.includes(req.user.rol)
    ? next()
    : res.status(403).json({ error: "No tienes permiso para esta acción." });
