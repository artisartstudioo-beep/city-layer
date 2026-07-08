import { Link, useNavigate } from "react-router-dom"
import { useState } from "react"
import { signupUser } from "../lib/auth"

const interests = ["Music", "Food", "Outdoors", "Family", "Nightlife", "Sports", "Arts", "Community", "Fitness", "Business", "Gaming", "Culture"]

export default function Signup() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", city: "Nashville, TN", interests: ["Music", "Food"] })
  const [error, setError] = useState("")

  const toggle = (interest) => {
    const next = form.interests.includes(interest)
      ? form.interests.filter((item) => item !== interest)
      : [...form.interests, interest]
    setForm({ ...form, interests: next })
  }

  const submit = (event) => {
    event.preventDefault()
    const result = signupUser(form)
    if (!result.ok) {
      setError(result.message)
      return
    }
    navigate("/welcome", { replace: true })
  }

  return (
    <main className="auth-page">
      <section className="auth-card auth-card-wide">
        <div className="logo-bubble">
          <span>CL</span>
          <strong>CityLayer</strong>
        </div>
        <p className="auth-kicker">Your local profile</p>
        <h1>Create your CityLayer profile</h1>
        <p className="auth-copy">Tell us what you like so we can help you find better events.</p>
        <form onSubmit={submit} className="auth-form auth-grid">
          <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Name" />
          <input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Email (optional)" type="email" />
          <input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="Cell phone (optional)" />
          <input value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Password" type="password" />
          <input value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} placeholder="City" />
          <p className="auth-helper">No email? Use your cell number instead.</p>
          <div className="auth-interest-panel">
            {interests.map((interest) => (
              <button key={interest} type="button" className={form.interests.includes(interest) ? "selected" : ""} onClick={() => toggle(interest)}>
                {interest}
              </button>
            ))}
          </div>
          {error && <div className="auth-error">{error}</div>}
          <button className="details-btn" type="submit">Create profile</button>
        </form>
        <div className="auth-links"><Link to="/login">Already have a profile?</Link></div>
      </section>
    </main>
  )
}
