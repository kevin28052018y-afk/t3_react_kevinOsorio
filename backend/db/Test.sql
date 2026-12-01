CREATE TABLE "usuarios" (
  "id_usuario" int PRIMARY KEY,
  "nombre_usuario" varchar,
  "correo" varchar
);

CREATE TABLE "roles" (
  "id_rol" int PRIMARY KEY,
  "rol" varchar,
  "descripcion_rol" varchar
);

CREATE TABLE "proyecto" (
  "id_proyecto" int PRIMARY KEY,
  "nombre_proyecto" varchar
);

CREATE TABLE "asignaciones" (
  "id_asignacion" int PRIMARY KEY,
  "id_usuario" int,
  "id_proyecto" int,
  "id_rol" int,
  "horas_asignadas" int
);

ALTER TABLE "asignaciones" ADD FOREIGN KEY ("id_usuario") REFERENCES "usuarios" ("id_usuario") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "asignaciones" ADD FOREIGN KEY ("id_proyecto") REFERENCES "proyecto" ("id_proyecto") DEFERRABLE INITIALLY IMMEDIATE;

ALTER TABLE "asignaciones" ADD FOREIGN KEY ("id_rol") REFERENCES "roles" ("id_rol") DEFERRABLE INITIALLY IMMEDIATE;
