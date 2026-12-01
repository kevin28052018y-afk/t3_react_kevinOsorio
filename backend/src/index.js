import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import "dotenv/config";
import { pool } from "./db.js";
import { auth, soloRol, firmarToken } from "./auth.js";
import capitanRouter from "./rutas/capitan.js";
import adminRouter from "./rutas/admin.js";
import publicoRouter from "./rutas/publico.js";

const app = express();
app.use(express.json());
app.use(cors({ origin: process.env.FRONTEND_URL }));

const validarPassword = (p) => /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(p);

app.get("/", (req, res) => res.json({ status: "ok" }));

// REGISTRO PÚBLICO: siempre crea capitanes
app.post("/api/register", async (req, res) => {
  try {
    const { nombreEquipo, nombreCapitan, email, password } = req.body;

    if (!nombreEquipo || !nombreCapitan || !email || !password) {
      return res.status(400).json({ error: "Faltan datos obligatorios." });
    }
    if (!validarPassword(password)) {
      return res.status(400).json({ error: "La contraseña debe tener mínimo 8 caracteres, con letras y números." });
    }

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO usuarios (rol, nombre_equipo, nombre_capitan, email, password_hash)
       VALUES ('capitan', $1, $2, $3, $4)
       RETURNING id, rol, nombre_equipo, nombre_capitan, email`,
      [nombreEquipo, nombreCapitan, email.toLowerCase().trim(), hash]
    );

    res.status(201).json({ usuario: rows[0], token: firmarToken(rows[0]) });
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "Ese correo ya está registrado." });
    console.error(err);
    res.status(500).json({ error: "Error del servidor." });
  }
});

// CREAR ADMIN: solo un administrador autenticado
app.post("/api/admin/administradores", auth, soloRol("administrador"), async (req, res) => {
  try {
    const { nombre, email, password } = req.body;
    if (!nombre || !email || !password) {
      return res.status(400).json({ error: "Faltan datos obligatorios." });
    }
    if (!validarPassword(password)) {
      return res.status(400).json({ error: "La contraseña debe tener mínimo 8 caracteres, con letras y números." });
    }

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO usuarios (rol, nombre_equipo, nombre_capitan, email, password_hash)
       VALUES ('administrador', NULL, $1, $2, $3)
       RETURNING id, rol, nombre_capitan, email`,
      [nombre, email.toLowerCase().trim(), hash]
    );
    res.status(201).json({ usuario: rows[0] }); // sin token: no cambia tu sesión
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "Ese correo ya está registrado." });
    console.error(err);
    res.status(500).json({ error: "Error del servidor." });
  }
});

// LOGIN (igual que antes, usando firmarToken importado)
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Ingresa correo y contraseña." });

    const { rows } = await pool.query("SELECT * FROM usuarios WHERE email = $1", [
      email.toLowerCase().trim(),
    ]);
    const u = rows[0];
    const ok = u && (await bcrypt.compare(password, u.password_hash));
    if (!ok) return res.status(401).json({ error: "Correo o contraseña incorrectos." });
    if (!u.activo) return res.status(403).json({ error: "Tu cuenta está desactivada. Contacta al administrador." });

    const { password_hash, ...usuario } = u;
    res.json({ usuario, token: firmarToken(u) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error del servidor." });
  }
});

// Panel del capitán (jugadores) y panel del administrador
// Datos públicos de la página de inicio (equipos y partidos)
app.use("/api", publicoRouter);
app.use("/api/capitan", capitanRouter);
app.use("/api/admin", adminRouter);

app.listen(process.env.PORT || 4000, () =>
  console.log(`API en http://localhost:${process.env.PORT || 4000}`)
);