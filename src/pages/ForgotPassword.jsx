import { Link } from "react-router-dom"
import { useState } from "react"

export default function ForgotPassword() {
  const [loginId, setLoginId] = useState("")
  const [message, setMessage] = useState("")

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="logo-bubble">
          <span>CL</span>
          <strong>CityLayer</strong>
        </div>
        <h1>Reset your password</h1>
        <p className="auth-copy">Enter your email or cell number.</p>
        <form className="auth-form" onSubmit={(event) => { event.preventDefault(); setMessage("Account recovery is demo-only right now. Create a new local profile if needed.") }}>
          <input value={loginId} onChange={(event) => setLoginId(event.target.value)} placeholder="Email or cell number" required />
          <button className="details-btn" type="submit">Send reset link</button>
        </form>
        {message && <div className="auth-error">{message}</div>}
        <div className="auth-links"><Link to="/login">Back to login</Link></div>
      </section>
    </main>
  )
}
