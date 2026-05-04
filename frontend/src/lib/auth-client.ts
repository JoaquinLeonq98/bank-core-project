import { createAuthClient } from 'better-auth/react'

/**
 * Sesión por cookie SameSite=Lax en el mismo origen del front (Vite proxy → Nest).
 * No exponer tokens en localStorage.
 */
export const authClient = createAuthClient({
  basePath: '/api/auth',
})
