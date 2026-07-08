import { eventCategories, seedEvents, seedGroups } from "./citySeed"
import { readJson, unique, writeJson } from "./lib/storage"

const keys = {
  saved: "citylayer_saved_events",
  going: "citylayer_going_events",
  joined: "citylayer_joined_groups",
  submitted: "citylayer_submitted_events",
  createdGroups: "citylayer_created_groups",
  alerts: "citylayer_alerts",
  profile: "citylayer.profile",
  searches: "citylayer_recent_searches",
}

const legacyKeys = {
  saved: "citylayer.savedEvents",
  going: "citylayer.goingEvents",
  joined: "citylayer.joinedGroups",
  submitted: "citylayer.submittedEvents",
  createdGroups: "citylayer.createdGroups",
  alerts: "citylayer.alerts",
  searches: "citylayer.recentSearches",
}

const readList = (key) => unique([...readJson(keys[key], []), ...readJson(legacyKeys[key], [])])
const readObjects = (key) => {
  const seen = new Set()
  return [...readJson(keys[key], []), ...readJson(legacyKeys[key], [])].filter((item) => {
    const id = item?.id || JSON.stringify(item)
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
}
const writeList = (key, items) => writeJson(keys[key], unique(items))

function sanitizeLocalStateStorage() {
  ;["saved", "going", "joined", "searches"].forEach((key) => writeList(key, readList(key)))
  ;["submitted", "createdGroups", "alerts"].forEach((key) => writeJson(keys[key], readObjects(key)))
}

const allEvents = () => [...seedEvents, ...readObjects("submitted")]
const allGroups = () => [...seedGroups, ...readObjects("createdGroups")]
const includesText = (value, query) => value.toLowerCase().includes(query.toLowerCase())

export function search_events({ query = "", category = "All", neighborhood = "All", date = "" } = {}) {
  if (query.trim()) {
    const searches = readList("searches")
    writeList("searches", unique([query.trim(), ...searches]).slice(0, 8))
  }
  return allEvents().filter((event) => {
    const text = `${event.title} ${event.category} ${event.neighborhood} ${event.venue} ${event.tags.join(" ")}`
    return (!query || includesText(text, query)) &&
      (category === "All" || event.category === category) &&
      (neighborhood === "All" || event.neighborhood === neighborhood) &&
      (!date || event.date === date)
  })
}

export function get_event_details({ eventId }) {
  return allEvents().find((event) => event.id === eventId) || null
}

export function save_event({ eventId }) {
  return writeList("saved", [...readList("saved"), eventId])
}

export function remove_saved_event({ eventId }) {
  return writeList("saved", readList("saved").filter((id) => id !== eventId))
}

export function mark_going({ eventId }) {
  return writeList("going", [...readList("going"), eventId])
}

export function unmark_going({ eventId }) {
  return writeList("going", readList("going").filter((id) => id !== eventId))
}

export function search_groups({ query = "", category = "All", neighborhood = "All" } = {}) {
  return allGroups().filter((group) => {
    const text = `${group.name} ${group.category} ${group.neighborhood} ${group.tags.join(" ")}`
    return (!query || includesText(text, query)) &&
      (category === "All" || group.category === category) &&
      (neighborhood === "All" || group.neighborhood === neighborhood)
  })
}

export function get_group_details({ groupId }) {
  return allGroups().find((group) => group.id === groupId) || null
}

export function join_group({ groupId }) {
  return writeList("joined", [...readList("joined"), groupId])
}

export function leave_group({ groupId }) {
  return writeList("joined", readList("joined").filter((id) => id !== groupId))
}

export function submit_event(eventInput) {
  const event = {
    id: `submitted-${Date.now()}`,
    host: eventInput.host || "Community host",
    capacity: Number(eventInput.capacity || 40),
    price: eventInput.price || "Free",
    tags: [eventInput.category, eventInput.neighborhood, "Submitted"],
    coords: eventInput.coords || [36.1627, -86.7816],
    location: eventInput.location || eventInput.neighborhood || "",
    address: eventInput.address || "",
    type: eventInput.type || "In-person",
    organizerName: eventInput.organizerName || eventInput.host || "CityLayer Local Host",
    organizerEmail: eventInput.organizerEmail || eventInput.contactEmail || "",
    organizerPhone: eventInput.organizerPhone || eventInput.contactPhone || "",
    organizerWebsite: eventInput.organizerWebsite || eventInput.contactLink || "",
    contactEmail: eventInput.contactEmail || eventInput.organizerEmail || "",
    contactPhone: eventInput.contactPhone || eventInput.organizerPhone || "",
    contactLink: eventInput.contactLink || eventInput.organizerWebsite || eventInput.ticketUrl || "",
    questionsNote: eventInput.questionsNote || "",
    allowQuestions: eventInput.allowQuestions !== false,
    createdByUser: true,
    sourceUrl: eventInput.sourceUrl || "",
    ticketUrl: eventInput.ticketUrl || "",
    lastUpdated: new Date().toISOString().slice(0, 10),
    ...eventInput,
  }
  return writeJson(keys.submitted, [event, ...readObjects("submitted")])
}

export function create_group(groupInput) {
  const group = {
    id: `created-${Date.now()}`,
    members: 1,
    cadence: groupInput.cadence || "Monthly",
    tags: [groupInput.category, groupInput.neighborhood, "Created locally"],
    organizerName: groupInput.organizerName || "CityLayer Local Host",
    contactEmail: groupInput.contactEmail || "",
    contactPhone: groupInput.contactPhone || "",
    groupLink: groupInput.groupLink || "",
    questionPrompt: groupInput.questionPrompt || "",
    allowQuestions: groupInput.allowQuestions !== false,
    createdByUser: true,
    lastUpdated: new Date().toISOString().slice(0, 10),
    ...groupInput,
  }
  return writeJson(keys.createdGroups, [group, ...readObjects("createdGroups")])
}

export function create_event_alert(alertInput) {
  const alert = { id: `alert-${Date.now()}`, ...alertInput }
  return writeJson(keys.alerts, [alert, ...readObjects("alerts")])
}

export function list_event_alerts() {
  return readObjects("alerts")
}

export function delete_event_alert({ alertId }) {
  return writeJson(keys.alerts, readObjects("alerts").filter((alert) => alert.id !== alertId))
}

export function generate_day_plan({ category = "All" } = {}) {
  return search_events({ category }).slice(0, 4)
}

export function generate_weekend_plan({ category = "All" } = {}) {
  return search_events({ category }).filter((event) => Number(event.date.slice(-2)) >= 11).slice(0, 6)
}

export function get_city_pulse() {
  const events = allEvents()
  return {
    events: events.length,
    groups: allGroups().length,
    free: events.filter((event) => event.price === "Free").length,
    categories: eventCategories.length,
  }
}

export function get_recommendations() {
  const profile = readJson(keys.profile, { name: "Neighbor", interests: ["Music", "Food", "Outdoors"] })
  return search_events().filter((event) => profile.interests.includes(event.category)).slice(0, 8)
}

export function get_local_state() {
  sanitizeLocalStateStorage()
  return {
    saved: readList("saved"),
    going: readList("going"),
    joined: readList("joined"),
    submitted: readObjects("submitted"),
    createdGroups: readObjects("createdGroups"),
    alerts: readObjects("alerts"),
    profile: readJson(keys.profile, { name: "Jamil", neighborhood: "Downtown", interests: ["Music", "Food", "Outdoors"] }),
    searches: readList("searches"),
  }
}

export function update_profile(profile) {
  return writeJson(keys.profile, profile)
}
