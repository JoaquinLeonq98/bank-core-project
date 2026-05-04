import { AuthScreen } from './components/AuthScreen'
import { BankDashboard } from './components/BankDashboard'
import { authClient } from './lib/auth-client'

export default function App() {
  const { data: session, isPending } = authClient.useSession()

  if (isPending) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-950 text-slate-400">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-500/30 border-t-emerald-400" />
        <p className="text-sm">Comprobando sesión…</p>
      </div>
    )
  }

  if (!session?.user) {
    return <AuthScreen />
  }

  return <BankDashboard userEmail={session.user.email} />
}
