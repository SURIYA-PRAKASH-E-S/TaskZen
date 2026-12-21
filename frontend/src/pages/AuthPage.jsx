import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, KeyRound } from 'lucide-react'
import api, { getErrorMessage } from '../lib/api'
import { useAuth } from '../context/useAuth'

export default function AuthPage({ mode }) {
  const { token } = useParams()
  const navigate = useNavigate()
  const { login } = useAuth()
  const [form, setForm] = useState({ fullname: '', username: '', email: '', password: '', confirmPassword: '' })
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [verified, setVerified] = useState(false)

  useEffect(() => {
    if (mode !== 'verify' || !token) return
    let active = true
    setBusy(true)
    api.get(`/auth/verify-email/${token}`)
      .then((response) => {
        if (active) {
          setNotice(response.data.message || 'Your email is verified. You can now sign in.')
          setVerified(true)
        }
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError))
      })
      .finally(() => active && setBusy(false))
    return () => { active = false }
  }, [mode, token])

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
    setError('')
    setNotice('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')

    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password })
        navigate('/')
      } else if (mode === 'register') {
        const response = await api.post('/auth/register', {
          fullname: form.fullname,
          username: form.username.toLowerCase(),
          email: form.email,
          password: form.password,
        })
        setNotice(response.data.message || 'Account created. Check your email to verify your account.')
      } else if (mode === 'forgot') {
        const response = await api.post('/auth/forgot-password', { email: form.email })
        setNotice(response.data.message || 'If your account exists, a reset link is on its way.')
      } else if (mode === 'reset') {
        if (form.password !== form.confirmPassword) {
          setError('Passwords do not match.')
          return
        }
        const response = await api.post(`/auth/reset-password/${token}`, {
          newPassword: form.password,
          confirmPassword: form.confirmPassword,
        })
        setNotice(response.data.message || 'Password updated. You can sign in now.')
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const title = {
    login: 'Sign in to your account',
    register: 'Create your account',
    forgot: 'Reset your password',
    reset: 'Choose a new password',
    verify: verified ? 'Email verified' : 'Verify your email',
  }[mode]

  const description = {
    login: 'Welcome back. Please enter your details.',
    register: 'Bring your projects and team into one calm workspace.',
    forgot: 'We will send a password reset link to your inbox.',
    reset: 'Use a new password with at least 8 characters.',
    verify: 'Confirming the email address linked to your account.',
  }[mode]

  return (
    <main className="auth-page d-grid min-vh-100">
      <section className="auth-brand-panel min-vh-100 flex-column overflow-hidden">
        <Link to="/login" className="brand d-inline-flex align-items-center auth-brand"><img src="/taskzen.svg" alt="" width="33" height="33" /><span>Task<span className="brand-accent">Zen</span></span></Link>
        <div className="auth-brand-content position-relative">
          <h1>Bring your projects, tasks and teams together.</h1>
          <p>A modern workspace designed for execution, collaboration, and clarity.</p>
        </div>
        <div className="auth-panel-footer position-relative">Designed for teams that deliver.</div>
      </section>
      <section className="auth-form-panel d-flex flex-column align-items-center">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><img src="/taskzen.svg" alt="" width="33" height="33" /> <span>Task<span className="brand-accent">Zen</span></span></div>
          <span className="auth-icon d-grid"><KeyRound size={20} /></span>
          <h2>{title}</h2>
          <p className="auth-description">{description}</p>

          {error && <div className="alert d-flex align-items-start gap-2 mb-0 alert-error" role="alert">{error}</div>}
          {notice && <div className="alert d-flex align-items-start gap-2 mb-0 alert-success" role="status"><CheckCircle2 size={17} />{notice}</div>}

          {mode === 'verify' ? (
            <div className="d-grid gap-3">
              {busy && <div className="inline-loading d-flex align-items-center"><span className="spinner rounded-circle" /> Verifying your email...</div>}
              <Link className="btn d-inline-flex align-items-center justify-content-center btn-primary w-100" to="/login">Continue to sign in <ArrowRight size={17} /></Link>
            </div>
          ) : (
            <form className="auth-form d-grid" onSubmit={handleSubmit}>
              {mode === 'register' && <>
                <label>Full name <input className="form-control" name="fullname" value={form.fullname} onChange={updateField} placeholder="Alex Morgan" autoComplete="name" /></label>
                <label>Username <input className="form-control" name="username" value={form.username} onChange={updateField} placeholder="alexmorgan" autoComplete="username" minLength="3" required /></label>
              </>}
              {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
                <label>Email address <input className="form-control" name="email" type="email" value={form.email} onChange={updateField} placeholder="you@company.com" autoComplete="email" required /></label>
              )}
              {(mode === 'login' || mode === 'register' || mode === 'reset') && (
                <label>{mode === 'reset' ? 'New password' : 'Password'}
                  <input className="form-control" name="password" type="password" value={form.password} onChange={updateField} placeholder="At least 8 characters" minLength="8" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
                </label>
              )}
              {mode === 'reset' && (
                <label>Confirm password <input className="form-control" name="confirmPassword" type="password" value={form.confirmPassword} onChange={updateField} placeholder="Enter your password again" minLength="8" autoComplete="new-password" required /></label>
              )}
              {mode === 'login' && <div className="form-meta d-flex align-items-center justify-content-between"><span>Secure sign in</span><Link to="/forgot-password">Forgot password?</Link></div>}
              <button className="btn d-inline-flex align-items-center justify-content-center btn-primary w-100" type="submit" disabled={busy}>
                {busy ? <><span className="spinner rounded-circle spinner-light" /> Please wait...</> : <>{mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Update password'} <ArrowRight size={17} /></>}
              </button>
            </form>
          )}

          <div className="auth-switch text-center">
            {mode === 'login' && <>New to TaskZen? <Link to="/register">Create an account</Link></>}
            {mode === 'register' && <>Already have an account? <Link to="/login">Sign in</Link></>}
            {(mode === 'forgot' || mode === 'reset' || mode === 'verify') && <Link to="/login">Back to sign in</Link>}
          </div>
        </div>
        <div className="auth-legal mt-auto text-center">By continuing, you agree to use this workspace responsibly.</div>
      </section>
    </main>
  )
}
