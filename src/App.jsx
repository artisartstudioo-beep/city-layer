import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet"
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import "./App.css"
import EventCard from "./components/EventCard"
import GroupCard from "./components/GroupCard"
import ProtectedRoute from "./components/ProtectedRoute"
import { cityCenter, eventCategories, neighborhoods } from "./citySeed"
import ForgotPassword from "./pages/ForgotPassword"
import Login from "./pages/Login"
import Signup from "./pages/Signup"
import Welcome from "./pages/Welcome"
import { getCurrentUser, isOnboardingComplete, logoutUser, updateUserProfile } from "./lib/auth"
import {
  getActivitiesForDate,
  getActivitiesForMonth,
  getActivityDotColor,
  getDotTypesForActivity,
  removeCalendarPlan,
  saveCalendarPlan,
  savePlannerItems,
} from "./lib/calendar"
import { keysStartingWith, readJson, removeJson, writeJson } from "./lib/storage"
import {
  create_event_alert,
  create_group,
  delete_event_alert,
  generate_day_plan,
  generate_weekend_plan,
  get_city_pulse,
  get_event_details,
  get_group_details,
  get_local_state,
  get_recommendations,
  join_group,
  leave_group,
  list_event_alerts,
  mark_going,
  remove_saved_event,
  save_event,
  search_events,
  search_groups,
  submit_event,
  unmark_going,
  update_profile,
} from "./cityTools"

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
})

const navItems = [
  ["home", "Home", "/"],
  ["events", "Explore Events", "/explore"],
  ["groups", "Groups", "/groups"],
  ["map", "Map", "/map"],
  ["saved", "Saved", "/saved"],
  ["calendar", "Calendar", "/calendar"],
  ["planner", "Planner", "/planner"],
  ["alerts", "Alerts", "/alerts"],
  ["submit", "Submit Event", "/submit-event"],
  ["createGroup", "Create Group", "/create-group"],
  ["profile", "Profile", "/profile"],
  ["settings", "Settings/About", "/settings"],
]

const navColors = {
  "/": { bg: "#2563EB", color: "#FFFFFF" },
  "/explore": { bg: "#14B8A6", color: "#FFFFFF" },
  "/groups": { bg: "#8B5CF6", color: "#FFFFFF" },
  "/map": { bg: "#F97316", color: "#FFFFFF" },
  "/saved": { bg: "#EC4899", color: "#FFFFFF" },
  "/calendar": { bg: "#22C55E", color: "#FFFFFF" },
  "/planner": { bg: "#06B6D4", color: "#FFFFFF" },
  "/alerts": { bg: "#F59E0B", color: "#241336" },
  "/submit-event": { bg: "#10B981", color: "#FFFFFF" },
  "/create-group": { bg: "#A855F7", color: "#FFFFFF" },
  "/profile": { bg: "#FB7185", color: "#FFFFFF" },
  "/settings": { bg: "#64748B", color: "#FFFFFF" },
}

const blankEvent = {
  title: "",
  category: "Music",
  neighborhood: "Downtown",
  venue: "",
  date: "2026-07-18",
  time: "18:00",
  price: "Free",
  description: "",
  host: "",
  capacity: 40,
  organizerName: "",
  contactEmail: "",
  contactPhone: "",
  contactLink: "",
  questionsNote: "",
  allowQuestions: true,
}

const blankGroup = {
  name: "",
  category: "Music",
  neighborhood: "Downtown",
  cadence: "Monthly",
  description: "",
  organizerName: "",
  contactEmail: "",
  contactPhone: "",
  groupLink: "",
  questionPrompt: "",
  allowQuestions: true,
}

const mapPinColors = {
  Music: "#8b5cf6",
  Food: "#14b8a6",
  Outdoors: "#22c55e",
  Arts: "#ec4899",
  Tech: "#2563eb",
  Family: "#f97316",
  Wellness: "#06b6d4",
  Learning: "#f59e0b",
}

function pageFromPath(pathname) {
  if (pathname === "/") return "home"
  if (pathname === "/explore") return "events"
  if (pathname === "/groups") return "groups"
  if (pathname === "/groups/map") return "map"
  if (pathname.startsWith("/groups/")) return "group"
  if (pathname === "/map" || pathname === "/map/near-you") return "map"
  if (pathname.startsWith("/events/")) return "event"
  if (pathname === "/saved") return "saved"
  if (pathname === "/calendar") return "calendar"
  if (pathname === "/planner") return "planner"
  if (pathname === "/alerts") return "alerts"
  if (pathname === "/submit-event") return "submit"
  if (pathname === "/create-group") return "createGroup"
  if (pathname === "/profile") return "profile"
  if (pathname === "/settings") return "settings"
  return "home"
}

function isNavItemActive(id, path, pathname) {
  if (path === "/") return pathname === "/"
  if (id === "events") return pathname === "/explore" || pathname.startsWith("/events/")
  if (id === "groups") return pathname === "/groups" || pathname.startsWith("/groups/")
  if (id === "map") return pathname === "/map" || pathname === "/map/near-you"
  return pathname === path
}

function getInitials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/*" element={isOnboardingComplete() ? <CityLayerApp /> : <Navigate to="/welcome" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

function CityLayerApp() {
  const location = useLocation()
  const navigate = useNavigate()
  const page = pageFromPath(location.pathname)
  const selectedEventId = location.pathname.startsWith("/events/") ? location.pathname.split("/").pop() : "event-1"
  const selectedGroupId = location.pathname.startsWith("/groups/") ? location.pathname.split("/").pop() : "group-1"
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("All")
  const [neighborhood, setNeighborhood] = useState("All")
  const [date, setDate] = useState("")
  const [toast, setToast] = useState("")
  const [revision, setRevision] = useState(0)

  const state = useMemo(() => get_local_state(), [revision])
  const events = useMemo(
    () => search_events({ query, category, neighborhood, date }),
    [query, category, neighborhood, date, revision],
  )
  const groups = useMemo(
    () => search_groups({ query, category, neighborhood }),
    [query, category, neighborhood, revision],
  )
  const pulse = useMemo(() => get_city_pulse(), [revision])
  const recommendations = useMemo(() => get_recommendations(), [revision])

  const refresh = (message) => {
    setRevision((value) => value + 1)
    if (message) {
      setToast(message)
      window.setTimeout(() => setToast(""), 1800)
    }
  }

  const openEvent = (eventId) => navigate(`/events/${eventId}`)
  const openGroup = (groupId) => navigate(`/groups/${groupId}`)
  const setPage = (nextPage) => navigate(navItems.find(([id]) => id === nextPage)?.[2] || "/")

  const share = async (text) => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "CityLayer", text })
        return
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text)
        refresh("Share text copied")
        return
      }
      refresh("Share text ready")
    } catch {
      refresh("Share text ready")
    }
  }

  return (
    <div className="min-h-screen bg-base-200 text-base-content">
      <header className="sticky top-0 z-[1000] border-b border-base-300 bg-base-100/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center">
          <button className="logo-bubble" onClick={() => setPage("home")}>
            <span>CL</span>
            <strong>CityLayer</strong>
          </button>
          <label className="input input-bordered flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white">
            <span className="font-bold text-primary">Search</span>
            <input
              className="grow"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="events, groups, neighborhoods"
            />
          </label>
          <button className="btn btn-primary rounded-full" onClick={() => setPage("events")}>Explore</button>
          <button className="profile-pill" onClick={() => setPage("profile")}>{getInitials(getCurrentUser()?.name || "CL")}</button>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 pb-3">
          {navItems.map(([id, label, path]) => {
            const isActive = isNavItemActive(id, path, location.pathname)
            const activeColor = navColors[path]
            return (
              <button
                key={id}
                className={`nav-pill ${isActive ? "nav-pill-active" : ""}`}
                style={
                  isActive
                    ? {
                        background: activeColor.bg,
                        color: activeColor.color,
                        borderColor: activeColor.bg,
                        boxShadow: `0 8px 20px ${activeColor.bg}40`,
                      }
                    : undefined
                }
                aria-current={isActive ? "page" : undefined}
                onClick={() => navigate(path)}
              >
                {label}
              </button>
            )
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        <motion.div
          key={page}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
        >
          {page === "home" && <Home pulse={pulse} recommendations={recommendations} openEvent={openEvent} setPage={setPage} />}
          {page === "events" && (
            <Explore
              events={events}
              category={category}
              setCategory={setCategory}
              neighborhood={neighborhood}
              setNeighborhood={setNeighborhood}
              date={date}
              setDate={setDate}
              openEvent={openEvent}
              state={state}
              refresh={refresh}
              setPage={setPage}
            />
          )}
          {page === "groups" && <Groups groups={groups} openGroup={openGroup} state={state} refresh={refresh} setPage={setPage} />}
          {page === "map" && <CityMap openEvent={openEvent} refresh={refresh} setPage={setPage} />}
          {page === "event" && <EventDetails eventId={selectedEventId} state={state} refresh={refresh} share={share} />}
          {page === "group" && <GroupDetails groupId={selectedGroupId} state={state} refresh={refresh} share={share} />}
          {page === "saved" && <Saved state={state} openEvent={openEvent} openGroup={openGroup} refresh={refresh} />}
          {page === "calendar" && <Calendar state={state} openEvent={openEvent} refresh={refresh} setPage={setPage} />}
          {page === "planner" && <Planner openEvent={openEvent} refresh={refresh} />}
          {page === "alerts" && <Alerts refresh={refresh} />}
          {page === "submit" && <SubmitEvent refresh={refresh} setPage={setPage} />}
          {page === "createGroup" && <CreateGroup refresh={refresh} setPage={setPage} />}
          {page === "profile" && <Profile state={state} refresh={refresh} />}
          {page === "settings" && <Settings pulse={pulse} state={state} refresh={refresh} />}
        </motion.div>
      </main>

      {toast && <div className="toast toast-end toast-bottom z-[2000]"><div className="alert alert-success text-success-content">{toast}</div></div>}
    </div>
  )
}

function Home({ pulse, recommendations, openEvent, setPage }) {
  return (
    <section className="space-y-6">
      <div className="hero-panel">
        <div>
          <p className="font-bold text-primary">Local plans, groups, and map moments</p>
          <h1 className="max-w-2xl text-4xl font-black leading-tight md:text-6xl">Find your next neighborhood thing.</h1>
          <p className="mt-4 max-w-xl text-lg font-medium">CityLayer is a cheerful local events board with groups, saves, alerts, planning, and a live-feeling city map.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button className="btn btn-primary rounded-full" onClick={() => setPage("events")}>Browse Events</button>
            <button className="btn btn-accent rounded-full" onClick={() => setPage("map")}>Open Map</button>
            <button className="btn rounded-full" onClick={() => setPage("submit")}>Submit Event</button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Events" value={pulse.events} />
          <Stat label="Groups" value={pulse.groups} />
          <Stat label="Free picks" value={pulse.free} />
          <Stat label="Categories" value={pulse.categories} />
        </div>
      </div>
      <SectionTitle title="Recommended for you" action="Tune profile" onAction={() => setPage("profile")} />
      <CardGrid>{recommendations.map((event) => <EventCard key={event.id} event={event} onDetails={(item) => openEvent(item.id)} />)}</CardGrid>
    </section>
  )
}

function Explore(props) {
  return (
    <section className="space-y-5">
      <SectionTitle title="Explore Events" action="Create alert" onAction={() => props.setPage("alerts")} />
      <Filters {...props} />
      <CategoryBubbles active={props.category} setCategory={props.setCategory} />
      <CardGrid>
        {props.events.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            isSaved={props.state.saved.includes(event.id)}
            isGoing={props.state.going.includes(event.id)}
            onDetails={(item) => props.openEvent(item.id)}
            onSave={(item) => {
              const saved = props.state.saved.includes(item.id)
              saved ? remove_saved_event({ eventId: item.id }) : save_event({ eventId: item.id })
              props.refresh(saved ? "Removed" : "Saved")
            }}
            onGoing={(item) => {
              const going = props.state.going.includes(item.id)
              going ? unmark_going({ eventId: item.id }) : mark_going({ eventId: item.id })
              props.refresh(going ? "Removed" : "Going")
            }}
          />
        ))}
      </CardGrid>
    </section>
  )
}

function Groups({ groups, openGroup, state, refresh, setPage }) {
  return (
    <section className="space-y-5">
      <SectionTitle title="Groups" action="Create group" onAction={() => setPage("createGroup")} />
      <CardGrid className="groups-grid">
        {groups.map((group) => (
          <GroupCard
            key={group.id}
            group={group}
            isJoined={state.joined.includes(group.id)}
            onDetails={(item) => openGroup(item.id)}
            onJoin={(item) => {
              const joined = state.joined.includes(item.id)
              joined ? leave_group({ groupId: item.id }) : join_group({ groupId: item.id })
              refresh(joined ? "Left group" : "Joined group")
            }}
          />
        ))}
      </CardGrid>
    </section>
  )
}

function CityMap({ openEvent, refresh, setPage }) {
  const plannerStops = generate_day_plan().slice(0, 4)
  const plannerPath = plannerStops.map((event) => event.coords)
  return (
    <section className="map-page space-y-6">
      <div className="map-quick-card-grid">
        <MapQuickCard title="Explore Events" text="Browse colorful event pins by category." button="View Events" onClick={() => setPage("events")} />
        <MapQuickCard title="Near You" text="See nearby events based on your saved city." button="See Nearby" onClick={() => setPage("events")} />
        <MapQuickCard title="Group Spots" text="Find local groups and meetups around your city." button="View Groups" onClick={() => setPage("groups")} />
      </div>

      <MapPreviewShell
        title="Planner Map"
        description="Build a simple day route with your selected events."
      >
        <PlannerMapPreview
          plan={plannerStops}
          plannerPath={plannerPath}
          openEvent={openEvent}
          refresh={refresh}
        />
      </MapPreviewShell>
    </section>
  )
}

function MapQuickCard({ title, text, button, onClick }) {
  return (
    <article className="map-quick-card">
      <span className="map-badge">{title}</span>
      <h2>{title}</h2>
      <p>{text}</p>
      <button className="details-btn" type="button" onClick={onClick}>{button}</button>
    </article>
  )
}

function MapPreviewShell({ kicker, title, action, description, children }) {
  return (
    <section className="map-preview-section">
      <div className="map-preview-header">
        <div>
          {kicker && <p>{kicker}</p>}
          <h2>{title}</h2>
          <span>{description}</span>
        </div>
        {action && <strong>{action}</strong>}
      </div>
      {children}
    </section>
  )
}

function PlannerMapPreview({ plan, plannerPath, openEvent, refresh }) {
  return (
    <div className="planner-map-grid">
      <MapFrame>
        <MapContainer center={cityCenter} zoom={12} zoomControl={false} className="h-full w-full">
          <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {plannerPath.length > 1 && <Polyline positions={plannerPath} pathOptions={{ color: "#8b5cf6", weight: 4, dashArray: "8 10" }} />}
          <MapControlStack />
          <Marker position={cityCenter} icon={mapPinIcon("#241336", "o")}><Popup>Your current area</Popup></Marker>
          {plan.map((event, index) => (
            <Marker key={event.id} position={event.coords} icon={mapPinIcon(mapPinColors[event.category] || "#8b5cf6", String(index + 1))}>
              <Popup>{event.title}</Popup>
            </Marker>
          ))}
        </MapContainer>
      </MapFrame>
      <div className="planner-map-panel">
        <div className="flex flex-wrap gap-2">
          <span className="map-chip map-chip-active">Day Plan</span>
          <span className="map-chip">Weekend Plan</span>
        </div>
        <div className="planner-stop-list">
          {plan.map((event, index) => (
            <button key={event.id} onClick={() => openEvent(event.id)}>
              <span>{index + 1}</span>
              <strong>{event.title}</strong>
              <small>{event.time} - {event.neighborhood}</small>
            </button>
          ))}
        </div>
        <button className="btn btn-accent rounded-full" onClick={() => refresh("Plan refreshed")}>Generate Plan</button>
      </div>
    </div>
  )
}

function MapFrame({ children }) {
  return <div className="map-shell map-frame"><div className="map-area">{children}</div></div>
}

function MapControlStack() {
  const map = useMap()
  return (
    <div className="map-controls planner-map-controls">
      <button className="map-control-btn" type="button" aria-label="Center map" onClick={() => map.setView(cityCenter, 12)}>o</button>
      <button className="map-control-btn" type="button" aria-label="Zoom in" onClick={() => map.zoomIn()}>+</button>
      <button className="map-control-btn" type="button" aria-label="Zoom out" onClick={() => map.zoomOut()}>-</button>
      <button className="map-control-btn" type="button" aria-label="Map layers">L</button>
    </div>
  )
}

function mapPinIcon(color, label = "") {
  return L.divIcon({
    className: "city-map-pin-wrap",
    html: `<span class="city-map-pin" style="--pin-color:${color}"><span class="city-map-pin-label">${label}</span></span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -14],
  })
}

function formatEventDate(date) {
  if (!date) return "Date coming soon"
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })
}

function formatShortDate(date) {
  if (!date) return "Not listed"
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
}

function isPastEvent(date) {
  if (!date) return false
  const eventDate = new Date(`${date}T23:59:59`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return eventDate < today
}

async function copyText(text) {
  try {
    if (!navigator.clipboard) return false
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function externalUrl(value) {
  if (!value) return ""
  const url = String(value).trim()
  if (!url) return ""
  return /^https?:\/\//i.test(url) ? url : `https://${url}`
}

function EventDetails({ eventId, state, refresh, share }) {
  const navigate = useNavigate()
  const event = get_event_details({ eventId }) || search_events()[0]
  const saved = state.saved.includes(event.id)
  const going = state.going.includes(event.id)
  const eventStatus = isPastEvent(event.date) ? "Past event" : "Upcoming"
  const email = event.contactEmail || event.organizerEmail || ""
  const phone = event.contactPhone || event.organizerPhone || ""
  const link = event.contactLink || event.organizerWebsite || event.ticketUrl || event.sourceUrl || ""
  const contactLink = externalUrl(link)
  const ticketLink = externalUrl(event.ticketUrl || event.sourceUrl)
  const contactLine = [email, phone, link].filter(Boolean).join(" | ")
  const similarEvents = search_events({ category: event.category })
    .filter((item) => item.id !== event.id && (item.category === event.category || item.neighborhood === event.neighborhood))
    .slice(0, 3)
  const shareEvent = () => {
    const route = `${window.location.origin}/events/${event.id}`
    share(`${event.title} - ${route}`)
  }
  const addToCalendar = () => {
    saveCalendarPlan({
      id: `event-plan-${event.id}`,
      title: event.title,
      date: event.date,
      time: event.time,
      category: event.category,
      location: event.venue || event.location || event.neighborhood,
      note: "Added from event details.",
    })
    refresh("Added to your CityLayer calendar.")
  }
  const copyContact = async () => {
    await copyText(contactLine || `${event.organizerName || event.host || "CityLayer Local Host"} - contact pending`)
    refresh("Contact info copied")
  }
  return (
    <DetailShell title={event.title} kicker={`${event.category} in ${event.neighborhood}`}>
      <div className="flex flex-wrap gap-2">
        <span className="badge badge-lg rounded-full">{event.category}</span>
        <span className="badge badge-lg badge-secondary rounded-full">{event.price}</span>
        <span className="badge badge-lg badge-outline rounded-full">{event.type || "In-person"}</span>
        <span className="badge badge-lg rounded-full bg-base-200">{eventStatus}</span>
        {going && <span className="badge badge-lg rounded-full calendar-status-pill calendar-status-going">Going</span>}
        {saved && <span className="badge badge-lg rounded-full calendar-status-pill calendar-status-saved">Saved</span>}
      </div>

      <p className="text-lg font-medium">{event.description}</p>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-box bg-white p-4 shadow-sm">
          <h2 className="text-2xl font-black">Date and time</h2>
          <p className="mt-2 font-semibold">{formatEventDate(event.date)}</p>
          <p className="font-semibold">{event.time || "Time coming soon"}</p>
        </div>
        <div className="rounded-box bg-white p-4 shadow-sm">
          <h2 className="text-2xl font-black">Location</h2>
          <p className="mt-2 font-semibold">{event.venue || "Venue coming soon"}</p>
          <p className="font-semibold">{event.location || event.neighborhood}</p>
          <p className="text-sm font-semibold">{event.address || "Exact address will appear when the organizer adds it."}</p>
          <button className="btn btn-sm mt-3 rounded-full" onClick={() => navigate("/map")}>Open Map</button>
        </div>
      </div>

      <div className="rounded-box bg-white p-4 shadow-sm">
        <h2 className="text-2xl font-black">Contact organizer</h2>
        <p className="mt-2 font-semibold">{event.organizerName || event.host || "CityLayer Local Host"}</p>
        {contactLine ? <p className="font-semibold">{contactLine}</p> : <p className="font-semibold">Organizer contact will appear here when added.</p>}
        {event.questionsNote && <p className="mt-2 font-semibold">{event.questionsNote}</p>}
        {event.allowQuestions && <p className="mt-2 font-semibold">Questions are welcome for this event.</p>}
        <ActionRow compact>
          {email && <a className="btn btn-sm rounded-full" href={`mailto:${email}`}>Email</a>}
          {phone && <a className="btn btn-sm rounded-full" href={`tel:${phone}`}>Phone</a>}
          {contactLink && <a className="btn btn-sm rounded-full" href={contactLink} target="_blank" rel="noreferrer">Link</a>}
          <button className="btn btn-sm rounded-full" onClick={copyContact}>Copy contact</button>
        </ActionRow>
      </div>

      <InfoGrid items={[
        ["Category", event.category],
        ["Price", event.price],
        ["Time", event.time || "TBA"],
        ["Location", event.venue || event.neighborhood],
        ["Good for", event.tags?.slice(0, 3).join(", ") || "Neighbors"],
        ["Last updated", formatShortDate(event.lastUpdated)],
      ]} />

      <ActionRow>
        <button className={`btn rounded-full ${saved ? "btn-secondary" : "btn-primary"}`} onClick={() => { saved ? remove_saved_event({ eventId: event.id }) : save_event({ eventId: event.id }); refresh(saved ? "Removed from saved" : "Saved event") }}>{saved ? "Saved" : "Save"}</button>
        <button className={`btn rounded-full ${going ? "btn-accent" : ""}`} onClick={() => { going ? unmark_going({ eventId: event.id }) : mark_going({ eventId: event.id }); refresh(going ? "Going removed" : "Marked going") }}>{going ? "Not Going" : "Going?"}</button>
        <button className="btn rounded-full" onClick={() => { create_event_alert({ query: event.title, category: event.category, neighborhood: event.neighborhood }); refresh("Alert created") }}>Alert</button>
        <button className="btn rounded-full" onClick={shareEvent}>Share</button>
        <button className="btn rounded-full" onClick={addToCalendar}>Add to Calendar</button>
        <button className="btn rounded-full" onClick={() => navigate("/map")}>Plan Trip</button>
      </ActionRow>
      {ticketLink && <a className="btn btn-outline rounded-full" href={ticketLink} target="_blank" rel="noreferrer">{event.ticketUrl ? "Tickets / RSVP" : "View source"}</a>}

      {similarEvents.length > 0 && (
        <div>
          <h2 className="mb-3 text-2xl font-black">Similar events</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {similarEvents.map((item) => (
              <button key={item.id} className="event-row card-clickable" onClick={() => navigate(`/events/${item.id}`)}>
                <strong>{item.title}</strong>
                <span>{item.date} - {item.neighborhood}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="text-sm font-semibold opacity-70">Event information is based on local CityLayer data. Check organizer details before attending.</p>
    </DetailShell>
  )
}

function GroupDetails({ groupId, state, refresh, share }) {
  const group = get_group_details({ groupId }) || search_groups()[0]
  const joined = state.joined.includes(group.id)
  const contactLine = [group.contactEmail, group.contactPhone, group.groupLink].filter(Boolean).join(" | ")
  const groupLink = externalUrl(group.groupLink)
  const copyContact = async () => {
    await copyText(contactLine || `${group.organizerName || group.name} - contact pending`)
    refresh("Contact info copied")
  }
  return (
    <DetailShell title={group.name} kicker={`${group.category} group in ${group.neighborhood}`}>
      <p className="text-lg font-medium">{group.description}</p>
      <InfoGrid items={[["Members", group.members], ["Cadence", group.cadence], ["Neighborhood", group.neighborhood], ["Category", group.category]]} />
      <div className="rounded-box bg-white p-4 shadow-sm">
        <h2 className="text-2xl font-black">Ask the organizer</h2>
        <p className="mt-2 font-semibold">{group.organizerName || group.name}</p>
        {contactLine ? <p className="font-semibold">{contactLine}</p> : <p className="font-semibold">Organizer contact will appear here when added.</p>}
        {group.questionPrompt && <p className="mt-2 font-semibold">{group.questionPrompt}</p>}
        {group.allowQuestions && <p className="mt-2 font-semibold">New member questions are welcome.</p>}
        <ActionRow compact>
          {group.contactEmail && <a className="btn btn-sm rounded-full" href={`mailto:${group.contactEmail}`}>Email</a>}
          {group.contactPhone && <a className="btn btn-sm rounded-full" href={`tel:${group.contactPhone}`}>Phone</a>}
          {groupLink && <a className="btn btn-sm rounded-full" href={groupLink} target="_blank" rel="noreferrer">Link</a>}
          <button className="btn btn-sm rounded-full" onClick={copyContact}>Copy contact</button>
        </ActionRow>
      </div>
      <ActionRow>
        <button className={`btn rounded-full ${joined ? "btn-accent" : "btn-primary"}`} onClick={() => { joined ? leave_group({ groupId: group.id }) : join_group({ groupId: group.id }); refresh(joined ? "Left group" : "Joined group") }}>{joined ? "Joined" : "Join Group"}</button>
        <button className="btn rounded-full" onClick={() => share(`${group.name}: ${group.description}`)}>Share</button>
      </ActionRow>
    </DetailShell>
  )
}

function Saved({ state, openEvent, openGroup, refresh }) {
  const savedEvents = state.saved.map((eventId) => get_event_details({ eventId })).filter(Boolean)
  const goingEvents = state.going.map((eventId) => get_event_details({ eventId })).filter(Boolean)
  const joinedGroups = state.joined.map((groupId) => get_group_details({ groupId })).filter(Boolean)
  return (
    <section className="space-y-6">
      <SectionTitle title="Saved" action={`${savedEvents.length + joinedGroups.length} saved items`} />
      <MiniList title="Saved Events" items={savedEvents} open={openEvent} empty="No saved events yet." />
      <MiniList title="Going" items={goingEvents} open={openEvent} empty="No going plans yet." />
      <div>
        <h2 className="mb-3 text-2xl font-black">Joined Groups</h2>
        <CardGrid className="groups-grid">
          {joinedGroups.map((group) => (
            <GroupCard
              key={group.id}
              group={group}
              isJoined
              onDetails={(item) => openGroup(item.id)}
              onJoin={(item) => {
                leave_group({ groupId: item.id })
                refresh("Left group")
              }}
            />
          ))}
        </CardGrid>
      </div>
    </section>
  )
}

function Calendar({ state, openEvent, refresh, setPage }) {
  const navigate = useNavigate()
  const today = new Date()
  const [viewMode, setViewMode] = useState("plans")
  const [currentMonth, setCurrentMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [selectedDate, setSelectedDate] = useState(toIsoDate(today))
  const [planModal, setPlanModal] = useState(null)
  const [planDraft, setPlanDraft] = useState(blankCalendarPlan(toIsoDate(today)))
  const includeUpcoming = viewMode === "upcoming"
  const monthActivities = getActivitiesForMonth(currentMonth.getFullYear(), currentMonth.getMonth(), { includeUpcoming })
  const selectedActivities = getActivitiesForDate(selectedDate, { includeUpcoming })
  const activityMap = groupMonthActivities(monthActivities)
  const monthDays = buildMonthDays(currentMonth)

  const openPlanForm = (date = selectedDate, plan = null) => {
    setPlanDraft(plan ? { ...plan } : blankCalendarPlan(date))
    setPlanModal("form")
  }

  const submitPlan = (event) => {
    event.preventDefault()
    saveCalendarPlan(planDraft)
    setSelectedDate(planDraft.date)
    setCurrentMonth(new Date(`${planDraft.date}T00:00:00`))
    setPlanModal(null)
    refresh(planDraft.id ? "Plan updated" : "Plan added")
  }

  const deletePlan = (planId) => {
    removeCalendarPlan(planId)
    setPlanModal(null)
    refresh("Plan removed")
  }

  const toggleSaved = (activity) => {
    if (!activity.eventId) return
    if (state.saved.includes(activity.eventId)) {
      remove_saved_event({ eventId: activity.eventId })
      refresh("Removed from saved")
    } else {
      save_event({ eventId: activity.eventId })
      refresh("Saved event")
    }
  }

  const toggleGoing = (activity) => {
    if (!activity.eventId) return
    if (state.going.includes(activity.eventId)) {
      unmark_going({ eventId: activity.eventId })
      refresh("Removed going")
    } else {
      mark_going({ eventId: activity.eventId })
      refresh("Added to going")
    }
  }

  const openDetails = (activity) => {
    if (activity.type === "event" && activity.eventId) openEvent(activity.eventId)
    if (activity.type === "group" && activity.groupId) navigate(`/groups/${activity.groupId}`)
    if (activity.type === "plan") openPlanForm(activity.date, activity)
  }

  return (
    <section className="space-y-5 calendar-page">
      <SectionTitle title="Calendar" action={`${monthActivities.length} activities`} />
      <div className="calendar-shell">
        <div className="calendar-card rounded-box bg-base-100 p-4 shadow-sm">
          <div className="calendar-toolbar">
            <button className="btn btn-sm rounded-full" onClick={() => setCurrentMonth(addMonths(currentMonth, -1))}>Previous</button>
            <h2>{currentMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2>
            <button className="btn btn-sm rounded-full" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>Next</button>
          </div>
          <div className="calendar-mode">
            <button className={`btn btn-sm rounded-full ${viewMode === "plans" ? "btn-primary" : ""}`} onClick={() => setViewMode("plans")}>My Plans</button>
            <button className={`btn btn-sm rounded-full ${viewMode === "upcoming" ? "btn-primary" : ""}`} onClick={() => setViewMode("upcoming")}>Upcoming</button>
          </div>
          <div className="calendar-weekdays">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <span key={day}>{day}</span>)}
          </div>
          <div className="calendar-grid">
            {monthDays.map((day) => {
              const iso = toIsoDate(day.date)
              const activities = activityMap[iso] || []
              const dotTypes = uniqueCalendarDotTypes(activities)
              const visibleDotTypes = dotTypes.slice(0, 4)
              const overflow = Math.max(0, activities.length - visibleDotTypes.length)
              return (
                <button
                  key={iso}
                  className={`calendar-day ${day.inMonth ? "" : "calendar-day-muted"} ${iso === toIsoDate(today) ? "calendar-day-today" : ""} ${iso === selectedDate ? "calendar-day-selected" : ""}`}
                  onClick={() => setSelectedDate(iso)}
                >
                  <span className="calendar-date-number">{day.date.getDate()}</span>
                  <span className="calendar-dots" aria-label={`${activities.length} activities`}>
                    {visibleDotTypes.map((dotType) => <span key={dotType} className="calendar-dot" style={{ background: getActivityDotColor(dotType) }} />)}
                    {overflow > 0 && <span className="calendar-more">+{overflow}</span>}
                  </span>
                </button>
              )
            })}
          </div>
          <CalendarLegend />
        </div>
        <div className="rounded-box bg-base-100 p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-bold text-primary">Selected day</p>
              <h2 className="text-2xl font-black">Activities on {formatFriendlyDate(selectedDate)}</h2>
            </div>
            <button className="btn btn-accent rounded-full" onClick={() => openPlanForm(selectedDate)}>Add Plan</button>
          </div>
          <div className="mt-4 grid gap-3">
            {selectedActivities.length === 0 && (
              <div className="calendar-empty">
                <p>No plans yet for this day.</p>
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-primary rounded-full" onClick={() => setPage("events")}>Explore Events</button>
                  <button className="btn rounded-full" onClick={() => openPlanForm(selectedDate)}>Add Plan</button>
                </div>
              </div>
            )}
            {selectedActivities.map((activity) => (
              <CalendarActivityCard
                key={`${activity.eventId || activity.id}-${activity.date}`}
                activity={activity}
                isSaved={state.saved.includes(activity.eventId)}
                isGoing={state.going.includes(activity.eventId)}
                onDetails={openDetails}
                onSave={toggleSaved}
                onGoing={toggleGoing}
                onRemove={deletePlan}
              />
            ))}
          </div>
        </div>
      </div>
      <SettingsModal title={planDraft.id ? "Edit Plan" : "Add Plan"} open={planModal === "form"} onClose={() => setPlanModal(null)}>
        <form className="settings-modal-stack" onSubmit={submitPlan}>
          <input className="input input-bordered rounded-full" placeholder="Plan title" value={planDraft.title} onChange={(event) => setPlanDraft({ ...planDraft, title: event.target.value })} required />
          <input className="input input-bordered rounded-full" type="date" value={planDraft.date} onChange={(event) => setPlanDraft({ ...planDraft, date: event.target.value })} required />
          <input className="input input-bordered rounded-full" type="time" value={planDraft.time} onChange={(event) => setPlanDraft({ ...planDraft, time: event.target.value })} />
          <select className="select select-bordered rounded-full" value={planDraft.category} onChange={(event) => setPlanDraft({ ...planDraft, category: event.target.value })}>
            {eventCategories.map((item) => <option key={item}>{item}</option>)}
          </select>
          <input className="input input-bordered rounded-full" placeholder="Location" value={planDraft.location} onChange={(event) => setPlanDraft({ ...planDraft, location: event.target.value })} />
          <textarea className="textarea textarea-bordered rounded-box" placeholder="Note optional" value={planDraft.note} onChange={(event) => setPlanDraft({ ...planDraft, note: event.target.value })} />
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-primary rounded-full">{planDraft.id ? "Save Changes" : "Add Plan"}</button>
            {planDraft.id && <button type="button" className="btn btn-secondary rounded-full" onClick={() => deletePlan(planDraft.id)}>Delete</button>}
          </div>
        </form>
      </SettingsModal>
    </section>
  )
}

function toIsoDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1)
}

function buildMonthDays(monthDate) {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const first = new Date(year, month, 1)
  const start = new Date(year, month, 1 - first.getDay())
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return { date, inMonth: date.getMonth() === month }
  })
}

function groupMonthActivities(activities) {
  return activities.reduce((grouped, activity) => {
    grouped[activity.date] = [...(grouped[activity.date] || []), activity]
    return grouped
  }, {})
}

function uniqueCalendarDotTypes(activities) {
  return [...new Set(activities.flatMap(getDotTypesForActivity))]
}

function CalendarActivityCard({ activity, isSaved, isGoing, onDetails, onSave, onGoing, onRemove }) {
  const statuses = activity.statuses || [activity.source]
  return (
    <div className="calendar-activity">
      <div>
        <span className="calendar-category-pill" style={{ background: getActivityDotColor(activity.category), color: "#fff" }}>{activity.category}</span>
        <h3>{activity.title}</h3>
        <p>{activity.time || "Any time"} &middot; {activity.location || "CityLayer"}</p>
        {activity.note && <p>{activity.note}</p>}
      </div>
      <div className="calendar-status-row" aria-label="Activity status">
        {statuses.map((status) => <span key={status} className={`calendar-status-pill calendar-status-${status.toLowerCase()}`}>{status}</span>)}
      </div>
      <div className="calendar-activity-actions" aria-label="Activity actions">
        <button className="calendar-action-btn calendar-action-details" onClick={(event) => { event.stopPropagation(); onDetails(activity) }}>{activity.type === "plan" ? "Edit" : "Details"}</button>
        {activity.type === "event" && <button className={`calendar-action-btn ${isSaved ? "calendar-action-saved" : ""}`} onClick={(event) => { event.stopPropagation(); onSave(activity) }}>{isSaved ? "Saved" : "Save"}</button>}
        {activity.type === "event" && <button className={`calendar-action-btn ${isGoing ? "calendar-action-going" : ""}`} onClick={(event) => { event.stopPropagation(); onGoing(activity) }}>{isGoing ? "Not Going" : "Going?"}</button>}
        {activity.type === "plan" && <button className="calendar-action-btn calendar-action-remove" onClick={(event) => { event.stopPropagation(); onRemove(activity.id) }}>Remove</button>}
      </div>
    </div>
  )
}

function formatFriendlyDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })
}

function blankCalendarPlan(date) {
  return {
    title: "",
    date,
    time: "",
    category: "Music",
    location: "",
    note: "",
  }
}

function CalendarLegend() {
  const items = [
    ["Music", "#C026D3"],
    ["Food", "#EA580C"],
    ["Outdoors", "#16A34A"],
    ["Going", "#18FFFF"],
    ["Group", "#7C3AED"],
    ["Created", "#059669"],
  ]
  return (
    <div className="calendar-legend">
      {items.map(([label, color]) => (
        <span key={label}><i style={{ background: color }} />{label}</span>
      ))}
    </div>
  )
}

function Planner({ openEvent, refresh }) {
  const [mode, setMode] = useState("day")
  const [category, setCategory] = useState("All")
  const plan = mode === "day" ? generate_day_plan({ category }) : generate_weekend_plan({ category })
  const savePlanToCalendar = () => {
    savePlannerItems(plan)
    refresh("Planner items added to calendar")
  }
  return (
    <section className="space-y-5">
      <SectionTitle title="Planner" action="Plans use local events" />
      <div className="rounded-box bg-base-100 p-4 shadow-sm">
        <div className="flex flex-wrap gap-3">
          <button className={`btn rounded-full ${mode === "day" ? "btn-primary" : ""}`} onClick={() => setMode("day")}>Day Plan</button>
          <button className={`btn rounded-full ${mode === "weekend" ? "btn-primary" : ""}`} onClick={() => setMode("weekend")}>Weekend Plan</button>
          <select className="select select-bordered rounded-full" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option>All</option>
            {eventCategories.map((item) => <option key={item}>{item}</option>)}
          </select>
          <button className="btn btn-accent rounded-full" onClick={savePlanToCalendar}>Generate Plan</button>
        </div>
      </div>
      <CardGrid>{plan.map((event) => <EventCard key={event.id} event={event} onDetails={(item) => openEvent(item.id)} />)}</CardGrid>
    </section>
  )
}

function Alerts({ refresh }) {
  const [alert, setAlert] = useState({ query: "", category: "Music", neighborhood: "Downtown" })
  const alerts = list_event_alerts()
  return (
    <section className="space-y-5">
      <SectionTitle title="Alerts" action={`${alerts.length} active`} />
      <form className="form-card" onSubmit={(event) => { event.preventDefault(); create_event_alert(alert); setAlert({ ...alert, query: "" }); refresh("Alert saved") }}>
        <input className="input input-bordered rounded-full" placeholder="Keyword alert" value={alert.query} onChange={(event) => setAlert({ ...alert, query: event.target.value })} required />
        <select className="select select-bordered rounded-full" value={alert.category} onChange={(event) => setAlert({ ...alert, category: event.target.value })}>{eventCategories.map((item) => <option key={item}>{item}</option>)}</select>
        <select className="select select-bordered rounded-full" value={alert.neighborhood} onChange={(event) => setAlert({ ...alert, neighborhood: event.target.value })}>{neighborhoods.map((item) => <option key={item}>{item}</option>)}</select>
        <button className="btn btn-primary rounded-full">Create Alert</button>
      </form>
      <div className="grid gap-3">
        {alerts.map((item) => (
          <div className="rounded-box bg-base-100 p-4 shadow-sm" key={item.id}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <strong>{item.query}</strong>
              <span className="badge badge-secondary">{item.category}</span>
              <span className="badge badge-accent">{item.neighborhood}</span>
              <button className="btn btn-sm rounded-full" onClick={() => { delete_event_alert({ alertId: item.id }); refresh("Alert deleted") }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function SubmitEvent({ refresh, setPage }) {
  const [event, setEvent] = useState(blankEvent)
  return <EntityForm title="Submit Event" value={event} setValue={setEvent} submitLabel="Submit Event" onSubmit={() => { submit_event(event); setEvent(blankEvent); refresh("Event saved locally. Members can view the details and contact info."); setPage("events") }} />
}

function CreateGroup({ refresh, setPage }) {
  const [group, setGroup] = useState(blankGroup)
  return <EntityForm title="Create Group" value={group} setValue={setGroup} submitLabel="Create Group" onSubmit={() => { create_group(group); setGroup(blankGroup); refresh("Group saved locally. Members can view contact info and ask questions."); setPage("groups") }} group />
}

function Profile({ state, refresh }) {
  const navigate = useNavigate()
  const user = getCurrentUser() || { name: "Alex Johnson", city: "Nashville, TN", interests: ["Music", "Food", "Outdoors"] }
  const [profile, setProfile] = useState(user)
  const toggleInterest = (interest) => {
    const interests = profile.interests.includes(interest)
      ? profile.interests.filter((item) => item !== interest)
      : [...profile.interests, interest]
    setProfile({ ...profile, interests })
  }
  return (
    <section className="space-y-5">
      <SectionTitle title="Profile" action={profile.city || "Nashville, TN"} />
      <div className="rounded-box bg-base-100 p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center gap-4">
          <div className="profile-avatar" style={{ background: profile.avatarColor || "#7c3aed" }}>{getInitials(profile.name)}</div>
          <div>
            <h2 className="text-3xl font-black">{profile.name}</h2>
            <p>{profile.city}</p>
            {profile.email && <p>{profile.email}</p>}
            {profile.phone && <p>Cell: {profile.phone}</p>}
          </div>
        </div>
        <InfoGrid items={[["Events Saved", state.saved.length], ["Groups Joined", state.joined.length], ["Going", state.going.length], ["Events Hosted", state.submitted.length], ["Groups Created", state.createdGroups.length], ["Alerts", state.alerts.length]]} />
        <div className="grid gap-4 md:grid-cols-2">
          <input className="input input-bordered rounded-full" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
          <input className="input input-bordered rounded-full" value={profile.city} onChange={(event) => setProfile({ ...profile, city: event.target.value })} />
          <input className="input input-bordered rounded-full" value={profile.email || ""} onChange={(event) => setProfile({ ...profile, email: event.target.value })} placeholder="Email" />
          <input className="input input-bordered rounded-full" value={profile.phone || ""} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="Cell phone" />
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {["Music", "Food", "Outdoors", "Community", "Arts", "Fitness", "Family", "Business"].map((item) => <button key={item} className={`btn btn-sm rounded-full ${profile.interests.includes(item) ? "btn-primary" : ""}`} onClick={() => toggleInterest(item)}>{item}</button>)}
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn btn-accent rounded-full" onClick={() => { updateUserProfile(profile); refresh("Profile saved") }}>Save Profile</button>
          <button className="btn rounded-full" onClick={() => { logoutUser(); navigate("/login", { replace: true }) }}>Logout</button>
        </div>
      </div>
    </section>
  )
}

const notificationDefaults = {
  eventReminders: true,
  groupUpdates: true,
  priceAlerts: false,
  nearbyEvents: true,
}

const localDataKeys = [
  "citylayer_user",
  "citylayer_users",
  "citylayer_auth",
  "citylayer_onboarding_complete",
  "citylayer_saved_events",
  "citylayer_joined_groups",
  "citylayer_going_events",
  "citylayer_alerts",
  "citylayer_submitted_events",
  "citylayer_created_groups",
  "citylayer_profile_interests",
  "citylayer_notification_settings",
  "citylayer_display_mode",
  "citylayer_recent_searches",
  "citylayer_layer_settings",
  "citylayer_calendar_plans",
  "citylayer_planner_items",
]

const appStateKeys = [
  "citylayer.savedEvents",
  "citylayer.goingEvents",
  "citylayer.joinedGroups",
  "citylayer.submittedEvents",
  "citylayer.createdGroups",
  "citylayer.alerts",
  "citylayer.profile",
  "citylayer.recentSearches",
]

function Settings({ pulse, state, refresh }) {
  const navigate = useNavigate()
  const [modal, setModal] = useState(null)
  const [showStoredData, setShowStoredData] = useState(false)
  const [notifications, setNotifications] = useState(() => ({ ...notificationDefaults, ...readJson("citylayer_notification_settings", {}) }))
  const [displayMode, setDisplayMode] = useState(() => readJson("citylayer_display_mode", "Light"))
  const settingsStats = [
    ["Events", pulse.events || 0],
    ["Groups", pulse.groups || 0],
    ["Saved", state.saved?.length || 0],
    ["Joined", state.joined?.length || 0],
    ["Going", state.going?.length || 0],
    ["Alerts", state.alerts?.length || 0],
  ]

  const toggleNotification = (key) => {
    const nextSettings = { ...notificationDefaults, ...notifications, [key]: !notifications[key] }
    setNotifications(nextSettings)
    writeJson("citylayer_notification_settings", nextSettings)
  }

  const saveDisplayMode = (mode) => {
    setDisplayMode(mode)
    writeJson("citylayer_display_mode", mode)
  }

  const copySupportInfo = async () => {
    const text = [
      "CityLayer demo app",
      "Version 1.0.0",
      "Local profile storage",
      `Current route: ${window.location.pathname}`,
      `Browser origin: ${window.location.origin}`,
    ].join("\n")
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable")
      await navigator.clipboard.writeText(text)
      refresh("Support info copied")
    } catch {
      refresh("Support info ready")
    }
  }

  const resetTips = () => {
    removeJson("citylayer_tips_seen")
    removeJson("citylayer_dismissed_tips")
    refresh("Tips reset")
  }

  const viewStoredCounts = () => {
    setShowStoredData((value) => !value)
  }

  const logout = () => {
    removeJson("citylayer_auth")
    navigate("/login", { replace: true })
  }

  const clearLocalData = () => {
    uniqueCityLayerKeys().forEach(removeJson)
    navigate("/login", { replace: true })
  }

  const settingsItems = [
    { label: "Edit Profile", subtitle: "Update your name, city, and interests.", action: () => navigate("/profile") },
    { label: "Notifications", subtitle: "Choose which reminders and alerts you want.", action: () => { setShowStoredData(false); setModal("notifications") } },
    { label: "Privacy", subtitle: "See how your demo data is stored.", action: () => { setShowStoredData(false); setModal("privacy") } },
    { label: "Display", subtitle: "Choose light, dark, or system mode.", action: () => { setShowStoredData(false); setModal("display") } },
    { label: "Help & Support", subtitle: "Get quick help and support info.", action: () => { setShowStoredData(false); setModal("help") } },
    { label: "About CityLayer", subtitle: "Learn what this app is made for.", action: () => { setShowStoredData(false); setModal("about") } },
    { label: "Terms of Service", subtitle: "Read demo terms for this preview.", action: () => { setShowStoredData(false); setModal("terms") } },
    { label: "Privacy Policy", subtitle: "Read how demo data is handled.", action: () => { setShowStoredData(false); setModal("privacyPolicy") } },
  ]

  return (
    <section className="grid gap-5 lg:grid-cols-2">
      <DetailShell title="Settings/About" kicker="Your local city hub">
        <p className="font-medium">Manage your profile, privacy, alerts, and local CityLayer data in one place.</p>
        <div>
          <h2 className="mb-3 text-2xl font-black">What CityLayer helps you do</h2>
          <div className="settings-feature-grid">
            <MiniInfoCard title="Discover Events" text="Find local events by interest, date, and neighborhood." />
            <MiniInfoCard title="Join Groups" text="Connect with local groups and meet people nearby." />
            <MiniInfoCard title="Plan Your Day" text="Save events, mark plans, and build simple city plans." />
          </div>
        </div>
        <InfoGrid items={settingsStats} />
      </DetailShell>
      <div className="rounded-box bg-base-100 p-5 shadow-sm">
        <h2 className="text-2xl font-black">Settings</h2>
        <div className="settings-list">
          {settingsItems.map((item) => (
            <button key={item.label} className="settings-row" onClick={item.action}>
              <span>
                <strong>{item.label}</strong>
                <small>{item.subtitle}</small>
              </span>
              <span aria-hidden="true">&gt;</span>
            </button>
          ))}
        </div>
        <p className="mt-4 font-semibold">Demo profile is stored locally on this device. Version 1.0.0</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button className="btn rounded-full" onClick={logout}>Logout</button>
          <button className="btn btn-secondary rounded-full" onClick={() => setModal("clearData")}>Clear local data</button>
        </div>
      </div>
      <SettingsModal title={settingsTitle(modal)} open={Boolean(modal)} onClose={() => setModal(null)}>
        {modal === "notifications" && (
          <div className="settings-modal-stack">
            <p>Choose what CityLayer should remind you about.</p>
            <ToggleRow label="Event reminders" checked={Boolean(notifications.eventReminders)} onChange={() => toggleNotification("eventReminders")} />
            <ToggleRow label="Group updates" checked={Boolean(notifications.groupUpdates)} onChange={() => toggleNotification("groupUpdates")} />
            <ToggleRow label="Price alerts" checked={Boolean(notifications.priceAlerts)} onChange={() => toggleNotification("priceAlerts")} />
            <ToggleRow label="Nearby events" checked={Boolean(notifications.nearbyEvents)} onChange={() => toggleNotification("nearbyEvents")} />
          </div>
        )}
        {modal === "privacy" && (
          <div className="settings-modal-stack">
            <p>CityLayer is running as a local demo. Your demo profile, saved events, joined groups, and alerts are stored on this device using localStorage.</p>
            <InfoGrid items={[["Saved events", state.saved?.length || 0], ["Joined groups", state.joined?.length || 0], ["Alerts", state.alerts?.length || 0]]} />
            <button className="btn btn-primary rounded-full" onClick={viewStoredCounts}>View Stored Data</button>
            {showStoredData && <InfoGrid items={storedDataCounts(state)} />}
          </div>
        )}
        {modal === "display" && (
          <div className="settings-modal-stack">
            <div className="settings-choice-group" aria-label="Display mode">
              {["Light", "Dark", "System"].map((mode) => (
                <button key={mode} className={`settings-choice ${displayMode === mode ? "settings-choice-active" : ""}`} onClick={() => saveDisplayMode(mode)}>
                  {mode}
                </button>
              ))}
            </div>
            {displayMode !== "Light" && <p className="font-semibold">Dark mode polish coming later.</p>}
          </div>
        )}
        {modal === "help" && (
          <div className="settings-modal-stack">
            <p>CityLayer helps you find local events, join groups, and manage simple plans.</p>
            <div className="flex flex-wrap gap-3">
              <button className="btn btn-primary rounded-full" onClick={copySupportInfo}>Copy Support Info</button>
              <button className="btn rounded-full" onClick={resetTips}>Reset Tips</button>
            </div>
          </div>
        )}
        {modal === "about" && (
          <div className="settings-modal-stack">
            <p>CityLayer helps you discover local events, join groups, save plans, and build simple city days around your neighborhood.</p>
            <ul className="settings-feature-list">
              {["Event discovery", "Local groups", "Saved plans", "Alerts", "Planner", "Map view"].map((item) => <li key={item}>{item}</li>)}
            </ul>
            <div>
              <h3 className="text-xl font-black">Version details</h3>
              <p>CityLayer is currently a React + Vite local demo with Leaflet maps and localStorage-first data. A backend/MCP layer can come later.</p>
            </div>
          </div>
        )}
        {modal === "terms" && (
          <p>CityLayer is a demo local discovery app. Event and group data may be sample data. Do not rely on demo data for real-world decisions.</p>
        )}
        {modal === "privacyPolicy" && (
          <p>This preview stores profile and app activity locally on this device using localStorage. No production account system is connected yet.</p>
        )}
        {modal === "clearData" && (
          <div className="settings-modal-stack">
            <p>This will clear your demo profile, saved events, joined groups, alerts, submitted events, and created groups on this device.</p>
            <div className="flex flex-wrap gap-3">
              <button className="btn rounded-full" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-secondary rounded-full" onClick={clearLocalData}>Clear Data</button>
            </div>
          </div>
        )}
      </SettingsModal>
    </section>
  )
}

function settingsTitle(modal) {
  const titles = {
    notifications: "Notifications",
    privacy: "Privacy",
    display: "Display",
    help: "Help & Support",
    about: "About CityLayer",
    terms: "Terms of Service",
    privacyPolicy: "Privacy Policy",
    clearData: "Clear local data",
  }
  return titles[modal] || ""
}

function uniqueCityLayerKeys() {
  return [...new Set([...localDataKeys, ...appStateKeys, ...keysStartingWith("citylayer.")])]
}

function storedDataCounts(state) {
  return [
    ["Saved", state.saved?.length || 0],
    ["Joined", state.joined?.length || 0],
    ["Going", state.going?.length || 0],
    ["Alerts", state.alerts?.length || 0],
    ["Submitted", state.submitted?.length || 0],
    ["Created groups", state.createdGroups?.length || 0],
  ]
}

function MiniInfoCard({ title, text }) {
  return (
    <div className="settings-mini-card">
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  )
}

function SettingsModal({ title, open, onClose, children }) {
  useEffect(() => {
    if (!open) return undefined
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", closeOnEscape)
    return () => window.removeEventListener("keydown", closeOnEscape)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="settings-modal-backdrop" onMouseDown={onClose}>
      <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="settings-modal-header">
          <h2 id="settings-modal-title">{title}</h2>
          <button className="settings-modal-close" aria-label="Close settings modal" onClick={onClose}>x</button>
        </div>
        <div className="settings-modal-body">{children}</div>
      </section>
    </div>
  )
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <label className="settings-toggle-row">
      <span>{label}</span>
      <input type="checkbox" className="toggle toggle-primary" checked={checked} onChange={onChange} />
    </label>
  )
}

function Filters({ category, setCategory, neighborhood, setNeighborhood, date, setDate }) {
  return (
    <div className="grid gap-3 rounded-box bg-base-100 p-4 shadow-sm md:grid-cols-4">
      <select className="select select-bordered rounded-full" value={category} onChange={(event) => setCategory(event.target.value)}>
        <option>All</option>
        {eventCategories.map((item) => <option key={item}>{item}</option>)}
      </select>
      <select className="select select-bordered rounded-full" value={neighborhood} onChange={(event) => setNeighborhood(event.target.value)}>
        <option>All</option>
        {neighborhoods.map((item) => <option key={item}>{item}</option>)}
      </select>
      <input className="input input-bordered rounded-full" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      <button className="btn btn-secondary rounded-full" onClick={() => { setCategory("All"); setNeighborhood("All"); setDate("") }}>Reset Filters</button>
    </div>
  )
}

function EntityForm({ title, value, setValue, submitLabel, onSubmit, group = false }) {
  const [message, setMessage] = useState("")
  const update = (field, nextValue) => setValue({ ...value, [field]: nextValue })
  const hasContact = Boolean(value.contactEmail || value.contactPhone || value.contactLink || value.groupLink)
  const validateAndSubmit = (event) => {
    event.preventDefault()
    if (!value.organizerName?.trim()) {
      setMessage("Organizer name is required.")
      return
    }
    if (value.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.contactEmail)) {
      setMessage("Please enter a valid email address.")
      return
    }
    if (value.contactPhone && value.contactPhone.replace(/\D/g, "").length < 10) {
      setMessage("Please enter at least 10 digits for the phone number.")
      return
    }
    onSubmit()
  }
  return (
    <section className="space-y-5">
      <SectionTitle title={title} action="Saved locally" />
      <form className="form-card" onSubmit={validateAndSubmit}>
        <input className="input input-bordered rounded-full" placeholder={group ? "Group name" : "Event title"} value={group ? value.name : value.title} onChange={(event) => setValue({ ...value, [group ? "name" : "title"]: event.target.value })} required />
        <select className="select select-bordered rounded-full" value={value.category} onChange={(event) => setValue({ ...value, category: event.target.value })}>{eventCategories.map((item) => <option key={item}>{item}</option>)}</select>
        <select className="select select-bordered rounded-full" value={value.neighborhood} onChange={(event) => setValue({ ...value, neighborhood: event.target.value })}>{neighborhoods.map((item) => <option key={item}>{item}</option>)}</select>
        {!group && <input className="input input-bordered rounded-full" placeholder="Venue" value={value.venue} onChange={(event) => setValue({ ...value, venue: event.target.value })} required />}
        {!group && <input className="input input-bordered rounded-full" type="date" value={value.date} onChange={(event) => setValue({ ...value, date: event.target.value })} required />}
        {!group && <input className="input input-bordered rounded-full" type="time" value={value.time} onChange={(event) => setValue({ ...value, time: event.target.value })} required />}
        {group && <input className="input input-bordered rounded-full" placeholder="Cadence" value={value.cadence} onChange={(event) => setValue({ ...value, cadence: event.target.value })} />}
        <textarea className="textarea textarea-bordered min-h-32 rounded-box md:col-span-2" placeholder="Description" value={value.description} onChange={(event) => setValue({ ...value, description: event.target.value })} required />
        <div className="md:col-span-2 rounded-box bg-white p-4 shadow-sm">
          <h2 className="text-2xl font-black">Contact & questions</h2>
          <p className="mt-1 font-semibold">Add a way for people to reach out if they need more details.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <input className="input input-bordered rounded-full" placeholder={group ? "Who runs this group?" : "Who is hosting?"} value={value.organizerName} onChange={(event) => update("organizerName", event.target.value)} required />
            <input className="input input-bordered rounded-full" placeholder="Email for questions" value={value.contactEmail} onChange={(event) => update("contactEmail", event.target.value)} />
            <input className="input input-bordered rounded-full" placeholder="Cell number for questions" value={value.contactPhone} onChange={(event) => update("contactPhone", event.target.value)} />
            <input className="input input-bordered rounded-full" placeholder={group ? "Website, chat, or social link" : "Ticket, RSVP, or info link"} value={group ? value.groupLink : value.contactLink} onChange={(event) => update(group ? "groupLink" : "contactLink", event.target.value)} />
            <textarea className="textarea textarea-bordered rounded-box md:col-span-2" placeholder={group ? "What can new members ask about?" : "What should people know before they ask questions?"} value={group ? value.questionPrompt : value.questionsNote} onChange={(event) => update(group ? "questionPrompt" : "questionsNote", event.target.value)} />
            <label className="flex items-start gap-3 rounded-box border border-base-300 bg-base-100 p-3 md:col-span-2">
              <input className="toggle toggle-primary mt-1" type="checkbox" checked={value.allowQuestions} onChange={(event) => update("allowQuestions", event.target.checked)} />
              <span>
                <strong>{group ? "Allow members to ask questions before joining" : "Allow people to ask questions about this event"}</strong>
                <small className="block font-semibold opacity-75">{group ? "Useful for meetups, rules, location details, or beginner questions." : "Members can use this contact info to reach out."}</small>
              </span>
            </label>
          </div>
          {!hasContact && <p className="mt-3 text-sm font-bold text-warning">{group ? "Adding contact info helps new members reach the organizer." : "You can still submit, but adding contact info helps people reach you."}</p>}
          {message && <p className="mt-3 text-sm font-bold text-error">{message}</p>}
        </div>
        <button className="btn btn-primary rounded-full md:col-span-2">{submitLabel}</button>
      </form>
    </section>
  )
}

function CategoryBubbles({ active, setCategory }) {
  return (
    <div className="flex flex-wrap gap-2">
      {["All", ...eventCategories].map((item) => <button key={item} className={`btn btn-sm rounded-full ${active === item ? "btn-primary" : "bg-base-100"}`} onClick={() => setCategory(item)}>{item}</button>)}
    </div>
  )
}

function SectionTitle({ title, action, onAction }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-3xl font-black md:text-5xl">{title}</h1>
      {action && onAction && <button className="btn btn-sm rounded-full bg-base-100" onClick={onAction}>{action}</button>}
      {action && !onAction && <span className="badge badge-lg bg-base-100 p-4 font-black">{action}</span>}
    </div>
  )
}

function DetailShell({ title, kicker, children }) {
  return (
    <section className="rounded-box bg-base-100 p-5 shadow-sm md:p-8">
      <p className="font-bold text-primary">{kicker}</p>
      <h1 className="mt-2 max-w-4xl text-4xl font-black md:text-6xl">{title}</h1>
      <div className="mt-6 space-y-5">{children}</div>
    </section>
  )
}

function InfoGrid({ items }) {
  return <div className="grid gap-3 md:grid-cols-3">{items.map(([label, value]) => <Stat key={label} label={label} value={value} />)}</div>
}

function Stat({ label, value }) {
  return <div className="rounded-box bg-white p-4 shadow-sm"><div className="text-sm font-bold text-primary">{label}</div><div className="mt-1 text-2xl font-black">{value}</div></div>
}

function CardGrid({ children, className = "" }) {
  return <div className={`grid gap-4 md:grid-cols-2 xl:grid-cols-3 ${className}`}>{children}</div>
}

function ActionRow({ children, compact = false }) {
  return <div className={`flex flex-wrap gap-2 ${compact ? "mt-4" : ""}`}>{children}</div>
}

function MiniList({ title, items, open, empty }) {
  return (
    <div>
      <h2 className="mb-3 text-2xl font-black">{title}</h2>
      {items.length === 0 ? <Empty text={empty} /> : <div className="grid gap-3 md:grid-cols-2">{items.map((item) => <button key={item.id} className="event-row card-clickable" onClick={() => open(item.id)}>{item.date} - {item.title}</button>)}</div>}
    </div>
  )
}

function Empty({ text }) {
  return <div className="rounded-box bg-base-100 p-5 font-bold shadow-sm">{text}</div>
}

export default App
