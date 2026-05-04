import { mkdirSync } from 'fs';
import { join } from 'path';
import { betterAuth, type BetterAuthOptions } from 'better-auth';
import Database from 'better-sqlite3';
import { resolveBankCoreRoot } from './config/bank-core-paths';

function authSecret(): string {
  const env = process.env.BETTER_AUTH_SECRET?.trim();
  if (env && env.length >= 32) {
    return env;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'BETTER_AUTH_SECRET debe estar definido en producción (mínimo 32 caracteres de alta entropía).',
    );
  }
  // Solo desarrollo / demos locales — nunca usar en producción.
  return 'demo-dev-secret-32chars-minimum!!';
}

function authDatabasePath(): string {
  const dir = join(resolveBankCoreRoot(), 'data');
  mkdirSync(dir, { recursive: true });
  return join(dir, 'auth.sqlite');
}

const trustedOrigins = Array.from(
  new Set([
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    ...(process.env.FRONTEND_ORIGINS?.split(',')
      .map((o) => o.trim())
      .filter(Boolean) ?? []),
  ]),
);

/**
 * Instancia Better Auth (sesiones + email/contraseña).
 * Base de datos dedicada `data/auth.sqlite` (independiente del SQLite TypeORM de negocio).
 */
// Better Auth acepta la instancia de better-sqlite3 en runtime, pero su tipo
// público no nombra bien esta variante cuando TypeScript emite declaraciones.

const authDatabase: BetterAuthOptions['database'] = new Database(
  authDatabasePath(),
);

const authOptions: BetterAuthOptions = {
  secret: authSecret(),
  baseURL: process.env.BETTER_AUTH_URL?.trim() || 'http://localhost:3000',
  basePath: '/api/auth',
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  database: authDatabase,
  emailAndPassword: {
    enabled: true,
    /** Longitud mínima razonable para demos (Better Auth aplica hashing seguro). */
    minPasswordLength: 10,
  },
  trustedOrigins,
  /** Limitador integrado (intentos de credenciales). */
  rateLimit: {
    enabled: true,
    window: 60,
    max: 20,
  },
};

export const auth: unknown = betterAuth(authOptions);
