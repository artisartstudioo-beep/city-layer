import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  Dumbbell,
  MapPin,
  Music,
  Palette,
  Sparkles,
  Utensils,
  Users,
  Waves,
} from "lucide-react"

const categoryIcons = {
  Music,
  Food: Utensils,
  Outdoors: Dumbbell,
  Arts: Palette,
  Tech: Briefcase,
  Community: Users,
  Business: Briefcase,
  Family: Users,
  Wellness: Waves,
  Learning: Briefcase,
  Workshops: Briefcase,
}

const categoryColors = {
  Music: "from-violet-500 to-purple-500",
  Food: "from-teal-500 to-emerald-500",
  Outdoors: "from-purple-500 to-fuchsia-500",
  Arts: "from-pink-500 to-rose-500",
  Tech: "from-cyan-500 to-blue-500",
  Community: "from-cyan-500 to-blue-500",
  Business: "from-slate-600 to-slate-800",
  Family: "from-green-500 to-teal-500",
  Wellness: "from-sky-500 to-cyan-500",
  Learning: "from-amber-500 to-orange-500",
  Workshops: "from-amber-500 to-orange-500",
}

function formatDateLine(event) {
  const date = event.date || event.startDate || ""
  const time = event.time || event.startTime || ""

  if (!date && !time) return "Date coming soon"
  if (date && time) return `${date} · ${time}`
  return date || time
}

function shortTeaser(event) {
  const category = event.category || "local"
  const area = event.neighborhood || event.location || event.venue || "near you"

  const teasers = {
    Music: `Live sounds and easy vibes in ${area}.`,
    Food: `Good bites and a relaxed crowd in ${area}.`,
    Outdoors: `Fresh air, movement, and friendly faces in ${area}.`,
    Arts: `Creative energy and local talent in ${area}.`,
    Tech: `Useful ideas and maker energy in ${area}.`,
    Family: `Simple family-friendly fun around ${area}.`,
    Wellness: `A calm, feel-good reset around ${area}.`,
    Learning: `Learn something new with people nearby.`,
    Community: `Meet neighbors and discover something local in ${area}.`,
    Business: `Connect, learn, and meet people in ${area}.`,
    Workshops: `Learn something new with people nearby.`,
  }

  return teasers[category] || `A friendly ${category.toLowerCase()} event in ${area}.`
}

function formatPrice(price) {
  if (price === 0 || price === "0" || String(price).toLowerCase() === "free") return "Free"
  if (String(price).startsWith("$")) return price
  return `$${price}`
}

export default function EventCard({
  event,
  onDetails,
  onSave,
  onGoing,
  isSaved = false,
  isGoing = false,
}) {
  const Icon = categoryIcons[event.category] || Sparkles
  const iconGradient = categoryColors[event.category] || "from-blue-500 to-purple-500"
  const openDetails = () => onDetails?.(event)

  return (
    <article
      className="event-card card-clickable"
      role="button"
      tabIndex={0}
      onClick={openDetails}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          openDetails()
        }
      }}
    >
      <div className="event-card-top">
        <span className="event-chip">{event.category}</span>
        <span className="event-price">{formatPrice(event.price)}</span>
      </div>

      <div className="event-card-main">
        <div className={`event-icon bg-gradient-to-br ${iconGradient}`}>
          <Icon size={34} strokeWidth={2.5} />
        </div>

        <div className="event-info">
          <button className="event-title-btn" onClick={(e) => { e.stopPropagation(); openDetails() }}>
            {event.title}
          </button>

          <div className="event-meta">
            <span>
              <CalendarDays size={17} />
              {formatDateLine(event)}
            </span>

            <span>
              <MapPin size={17} />
              {event.neighborhood || event.location || event.venue || "Nearby"}
            </span>
          </div>

          <p>{shortTeaser(event)}</p>

          <div className="event-actions">
            <button className="details-btn" onClick={(e) => { e.stopPropagation(); openDetails() }}>
              Details
              <ArrowRight size={18} />
            </button>

            {onSave && (
              <button className="save-btn" onClick={(e) => { e.stopPropagation(); onSave(event) }}>
                {isSaved ? "Saved" : "Save"}
              </button>
            )}

            {onGoing && (
              <button className="save-btn" onClick={(e) => { e.stopPropagation(); onGoing(event) }}>
                {isGoing ? "Going" : "Going?"}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
