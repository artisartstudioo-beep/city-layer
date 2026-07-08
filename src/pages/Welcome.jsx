import { useNavigate } from "react-router-dom"
import { completeOnboarding } from "../lib/auth"

export default function Welcome() {
  const navigate = useNavigate()
  const start = () => {
    completeOnboarding()
    window.location.assign("/")
  }

  return (
    <main className="auth-page">
      <section className="auth-card auth-card-wide">
        <div className="logo-bubble">
          <span>CL</span>
          <strong>CityLayer</strong>
        </div>
        <p className="auth-kicker">Welcome to CityLayer</p>
        <h1>Your city plans start here.</h1>
        <div className="welcome-grid">
          {["Discover Events", "Join Groups", "Save Your Plans"].map((item) => (
            <div className="welcome-tile" key={item}>
              <strong>{item}</strong>
              <p>Keep it local, easy, and fun.</p>
            </div>
          ))}
        </div>
        <div className="event-actions">
          <button className="details-btn" onClick={start}>Start Exploring</button>
          <button className="save-btn" onClick={() => { completeOnboarding(); navigate("/profile", { replace: true }) }}>Tune my profile</button>
        </div>
      </section>
    </main>
  )
}
