import bcrypt from "bcryptjs";
import "dotenv/config";
import { pool } from "./db.js";

const [, , email, password, nombre = "Administrador"] = process.argv;

if (!email || !password) {
  console.log('Uso: node src/crearAdmin.js correo clave "Nombre"');
  process.exit(1);
}

const hash = await bcrypt.hash(password, 10);
await pool.query(
  `INSERT INTO usuarios (rol, nombre_capitan, email, password_hash)
   VALUES ('administrador', $1, $2, $3)
   ON CONFLICT (email) DO NOTHING`,
  [nombre, email.toLowerCase().trim(), hash]
);
console.log("Administrador listo:", email);
await pool.end();