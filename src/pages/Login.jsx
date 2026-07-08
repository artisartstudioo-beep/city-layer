import { Link, useLocation, useNavigate } from "react-router-dom"
import { useState } from "react"
import { isOnboardingComplete, loginUser } from "../lib/auth"

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ loginId: "", password: "" })
  const [error, setError] = useState("")

  const submit = (event) => {
    event.preventDefault()
    const result = loginUser(form.loginId, form.password)
    if (!result.ok) {
      setError(result.message)
      return
    }
    navigate(isOnboardingComplete() ? location.state?.from || "/" : "/welcome", { replace: true })
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="logo-bubble">
          <span>CL</span>
          <strong>CityLayer</strong>
        </div>
        <p className="auth-kicker">Your weekend starts here.</p>
        <h1>Find your next local moment</h1>
        <p className="auth-copy">Discover events, join groups, and build plans around your city.</p>
        <div className="auth-chips">
          {["Save events", "Join groups", "Plan weekends", "Meet locals"].map((chip) => <span key={chip}>{chip}</span>)}
        </div>
        <form onSubmit={submit} className="auth-form">
          <input value={form.loginId} onChange={(event) => setForm({ ...form, loginId: event.target.value })} placeholder="Email or cell number" />
          <p className="auth-helper">Use your email or cell number to jump back in.</p>
          <input value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Password" type="password" />
          {error && <div className="auth-error">{error}</div>}
          <button className="details-btn" type="submit">Jump back in</button>
        </form>
        <div className="auth-links">
          <Link to="/signup">Create your local profile</Link>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
      </section>
    </main>
  )
}
