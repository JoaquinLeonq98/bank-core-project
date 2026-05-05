'use strict';

/**
 * Elimina un usuario de Better Auth (SQLite `data/auth.sqlite`) para poder
 * registrarse de nuevo con el mismo correo.
 *
 * Uso:
 *   npm run auth:delete-user -- correo@ejemplo.com
 *   BANK_CORE_ROOT=/ruta/al/repo npm run auth:delete-user -- correo@ejemplo.com
 *   npm run auth:delete-user -- --all    # borra todos los usuarios y sesiones (solo dev)
 */

const path = require('path');
const Database = require('better-sqlite3');

function resolveDbPath() {
  if (process.env.AUTH_DB_PATH?.trim()) {
    return path.resolve(process.env.AUTH_DB_PATH.trim());
  }
  const root = process.env.BANK_CORE_ROOT?.trim()
    ? path.resolve(process.env.BANK_CORE_ROOT.trim())
    : path.resolve(__dirname, '..', '..');
  return path.join(root, 'data', 'auth.sqlite');
}

const arg = process.argv[2];
const dbPath = resolveDbPath();

const db = new Database(dbPath);
db.pragma('foreign_keys = ON');

try {
  if (!arg) {
    const users = db.prepare('SELECT id, email, name FROM user').all();
    console.error('Indica el correo del usuario a borrar.');
    console.error(
      'Uso: npm run auth:delete-user -- tu-correo@dominio.com',
    );
    console.error(`Base: ${dbPath}`);
    console.error(
      'Usuarios actuales:',
      users.length ? JSON.stringify(users, null, 2) : '(ninguno)',
    );
    process.exitCode = 1;
  } else if (arg === '--all') {
    db.transaction(() => {
      db.prepare('DELETE FROM session').run();
      db.prepare('DELETE FROM account').run();
      db.prepare('DELETE FROM verification').run();
      db.prepare('DELETE FROM user').run();
    })();
    console.log(`Tablas de auth vaciadas (${dbPath}).`);
  } else {
    const raw = arg.trim();
    const row = db
      .prepare('SELECT id, email FROM user WHERE lower(email) = lower(?)')
      .get(raw);
    if (!row) {
      console.error(`No hay usuario con email: ${raw}`);
      console.error(`Base revisada: ${dbPath}`);
      process.exitCode = 1;
    } else {
      db.transaction(() => {
        db.prepare('DELETE FROM verification WHERE lower(identifier) = lower(?)').run(
          raw,
        );
        db.prepare('DELETE FROM user WHERE id = ?').run(row.id);
      })();
      console.log(`Usuario eliminado: ${row.email}`);
    }
  }
} finally {
  db.close();
}
