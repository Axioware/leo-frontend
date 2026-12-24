import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Navigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { AuthLayout, AuthMessage } from '@/components/auth/AuthLayout'
import { SessionLoading } from '@/components/auth/SessionLoading'
import { safeNextPath } from '@/services/api/url'
import { toApiError } from '@/services/api/errors'
import { WORKSPACE_LIST_INCOMPLETE } from '@/services/api/workspaces'
import { useAuthStore } from '@/stores/auth.store'

const schema = z.object({
  email: z.string().trim().min(1, 'Enter your email'),
  password: z.string().min(1, 'Enter your password'),
})
type Form = z.infer<typeof schema>

const input = 'h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs outline-none focus-visible:border-brand'

/** One message per failure kind. A wrong email and a wrong password read the same. */
function loginErrorMessage(error: unknown): string {
  const e = toApiError(error)
  if (e.code === WORKSPACE_LIST_INCOMPLETE) return e.detail
  if (e.status === 429) {
    const minutes = e.retryAfter ? Math.max(1, Math.ceil(e.retryAfter / 60)) : null
    return minutes ? `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.` : 'Too many attempts. Try again later.'
  }
  if (e.status === 401 || e.status === 400) return 'The email or password is incorrect.'
  if (e.status === 0) return "Can't reach the server. Check your connection and try again."
  return 'Sign-in failed. Try again.'
}

export default function LoginPage() {
  const status = useAuthStore((s) => s.status)
  const message = useAuthStore((s) => s.message)
  const login = useAuthStore((s) => s.login)
  const [params] = useSearchParams()
  const next = safeNextPath(params.get('next'))
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, resetField, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  if (status === 'disabled' || status === 'ready') return <Navigate to={next} replace />
  if (status === 'booting' || status === 'unavailable') return <SessionLoading />
  if (status === 'choosingWorkspace' || status === 'noWorkspace') return <Navigate to={`/workspaces?next=${encodeURIComponent(next)}`} replace />

  const submit = handleSubmit(async ({ email, password }) => {
    setError(null)
    try {
      await login(email.trim(), password)
    } catch (e) {
      setError(loginErrorMessage(e))
      resetField('password')
    }
  })

  return (
    <AuthLayout title="Sign in" subtitle="Use the email and password for your account.">
      {message && !error && <AuthMessage>{message}</AuthMessage>}
      {error && <AuthMessage tone="error">{error}</AuthMessage>}
      <form onSubmit={submit} noValidate className="space-y-3">
        <label className="block space-y-1">
          <span className="text-eyebrow">Email</span>
          <input {...register('email')} type="email" autoComplete="username" autoFocus className={input} />
          {errors.email && <span className="text-[10px] text-danger">{errors.email.message}</span>}
        </label>
        <label className="block space-y-1">
          <span className="text-eyebrow">Password</span>
          <input {...register('password')} type="password" autoComplete="current-password" className={input} />
          {errors.password && <span className="text-[10px] text-danger">{errors.password.message}</span>}
        </label>
        <button type="submit" disabled={isSubmitting} className="h-9 w-full rounded-lg bg-brand-strong text-xs font-medium text-white disabled:opacity-50">
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  )
}
