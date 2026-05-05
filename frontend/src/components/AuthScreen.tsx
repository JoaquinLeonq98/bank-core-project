import { type FormEvent, useState } from 'react'
import { authClient } from '../lib/auth-client'

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (mode === 'register' && password !== passwordConfirm) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setBusy(true)
    try {
      if (mode === 'login') {
        const { error: err } = await authClient.signIn.email({
          email: email.trim(),
          password,
        })
        if (err) setError(err.message ?? 'No se pudo iniciar sesión.')
      } else {
        const display = name.trim() || email.trim().split('@')[0] || 'usuario'
        const { error: err } = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: display,
        })
        if (err) setError(err.message ?? 'No se pudo crear la cuenta.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.03] p-8 shadow-xl shadow-black/40">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400/90">
          Acceso seguro
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
          {mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Contraseña mínimo 10 caracteres. Sesión HTTP-only gestionada por Better Auth (cookies).
        </p>

        <form className="mt-8 space-y-4" onSubmit={(ev) => void handleSubmit(ev)}>
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-slate-400">
                Nombre visible
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(ev) => setName(ev.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none ring-emerald-500/40 focus:ring-2"
                placeholder="Opcional"
              />
            </div>
          )}
          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-400">
              Correo
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none ring-emerald-500/40 focus:ring-2"
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-slate-400">
              Contraseña
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={10}
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none ring-emerald-500/40 focus:ring-2"
            />
          </div>
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-password-confirm" className="block text-xs font-medium text-slate-400">
                Confirmar contraseña
              </label>
              <input
                id="auth-password-confirm"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
                value={passwordConfirm}
                onChange={(ev) => setPasswordConfirm(ev.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none ring-emerald-500/40 focus:ring-2"
              />
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-950/40 px-3 py-2 text-sm text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {busy ? 'Procesando…' : mode === 'login' ? 'Entrar' : 'Registrarme'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          {mode === 'login' ? (
            <>
              ¿Sin cuenta?{' '}
              <button
                type="button"
                className="font-medium text-emerald-400 hover:text-emerald-300"
                onClick={() => {
                  setMode('register')
                  setError(null)
                  setPasswordConfirm('')
                }}
              >
                Registrarse
              </button>
            </>
          ) : (
            <>
              ¿Ya tienes cuenta?{' '}
              <button
                type="button"
                className="font-medium text-emerald-400 hover:text-emerald-300"
                onClick={() => {
                  setMode('login')
                  setError(null)
                  setPasswordConfirm('')
                }}
              >
                Iniciar sesión
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  )
}
