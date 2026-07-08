import { ArrowRight } from "lucide-react"

const groupAccent = {
  Neighborhood: "from-violet-500 to-cyan-500",
  Food: "from-teal-500 to-blue-500",
  Fitness: "from-purple-500 to-cyan-500",
  Arts: "from-violet-500 to-teal-500",
  Tech: "from-blue-500 to-teal-500",
  Family: "from-purple-500 to-cyan-500",
  Wellness: "from-violet-500 to-blue-500",
  Learning: "from-blue-500 to-cyan-500",
}

export default function GroupCard({
  group,
  onDetails,
  onJoin,
  isJoined = false,
}) {
  const accent = groupAccent[group.category] || "from-violet-500 to-cyan-500"
  const initial =
    group.initial ||
    group.category?.charAt(0)?.toUpperCase() ||
    group.name?.charAt(0)?.toUpperCase() ||
    "G"

  const openDetails = () => onDetails?.(group)

  return (
    <article
      className="group-card card-clickable"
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
      <div className={`group-icon bg-gradient-to-br ${accent}`}>
        {initial}
      </div>

      <div className="group-content">
        <div className="group-title-row">
          <span className="group-chip">{group.category}</span>
          <h3>{group.name}</h3>
        </div>

        <p className="group-meta">
          {group.members} members - {group.schedule || group.frequency || group.cadence || "Weekly"}
        </p>

        <p className="group-description">
          {group.shortDescription || group.description}
        </p>

        <div className="group-actions">
          <button
            className="details-btn"
            onClick={(e) => {
              e.stopPropagation()
              openDetails()
            }}
          >
            Details
            <ArrowRight size={16} />
          </button>

          <button
            className="join-btn"
            onClick={(e) => {
              e.stopPropagation()
              onJoin?.(group)
            }}
          >
            {isJoined ? "Joined" : "Join"}
          </button>
        </div>
      </div>
    </article>
  )
}
