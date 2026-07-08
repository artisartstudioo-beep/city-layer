import { seedEvents, seedGroups } from "../citySeed"
import { readJson, writeJson } from "./storage"

const keys = {
  plans: "citylayer_calendar_plans",
  saved: "citylayer_saved_events",
  going: "citylayer_going_events",
  submitted: "citylayer_submitted_events",
  createdGroups: "citylayer_created_groups",
  alerts: "citylayer_alerts",
  planner: "citylayer_planner_items",
}

const legacyKeys = {
  saved: "citylayer.savedEvents",
  going: "citylayer.goingEvents",
  submitted: "citylayer.submittedEvents",
  createdGroups: "citylayer.createdGroups",
  alerts: "citylayer.alerts",
  planner: "citylayer.plannerItems",
}

const dotColors = {
  Music: "#C026D3",
  Food: "#EA580C",
  Outdoors: "#16A34A",
  Going: "#18FFFF",
  Group: "#7C3AED",
  Created: "#059669",
  Arts: "#E11D48",
  Tech: "#0891B2",
  Family: "#0D9488",
  Learning: "#4F46E5",
  Wellness: "#65A30D",
  Community: "#0284C7",
  Planner: "#4F46E5",
}

function readBoth(key, fallback = []) {
  return [...readJson(keys[key], fallback), ...readJson(legacyKeys[key], fallback)]
}

function uniqueValues(items) {
  return [...new Set(items.filter(Boolean))]
}

function uniqueObjectsBy(items, keyGetter) {
  const seen = new Set()
  return items.filter((item) => {
    const key = keyGetter(item)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function allSubmittedEvents() {
  return uniqueObjectsBy(readBoth("submitted"), (event) => event.id)
}

function eventById(eventId) {
  return [...seedEvents, ...allSubmittedEvents()].find((event) => event.id === eventId)
}

function normalizeDate(value) {
  if (!value) return ""
  return String(value).slice(0, 10)
}

export function getCalendarPlans() {
  return readJson(keys.plans, [])
}

export function saveCalendarPlan(plan) {
  const nextPlan = {
    id: plan.id || `plan-${Date.now()}`,
    title: plan.title,
    date: normalizeDate(plan.date),
    time: plan.time || "",
    category: plan.category || "Community",
    location: plan.location || "",
    note: plan.note || "",
    type: "plan",
  }
  const plans = getCalendarPlans().filter((item) => item.id !== nextPlan.id)
  return writeJson(keys.plans, [nextPlan, ...plans])
}

export function removeCalendarPlan(planId) {
  return writeJson(keys.plans, getCalendarPlans().filter((plan) => plan.id !== planId))
}

export function savePlannerItems(items = []) {
  const plannerItems = items.map((event) => ({
    ...normalizeEventToCalendarActivity(event, "Planner"),
    id: `planner-${event.id}`,
    source: "Planner",
    status: "Planner",
  }))
  return writeJson(keys.planner, plannerItems)
}

export function normalizeEventToCalendarActivity(event, source = "Upcoming") {
  const category = event.category || "Community"
  const sourceDots = {
    Going: [category, "Going"],
    Created: [category, "Created"],
    Planner: [category],
    Upcoming: [category],
    Saved: [category],
  }
  return {
    id: event.id,
    eventId: event.id,
    title: event.title,
    date: normalizeDate(event.date),
    time: event.time || "",
    location: event.venue || event.location || event.neighborhood || "",
    category,
    source,
    statuses: [source],
    dotTypes: sourceDots[source] || [category],
    type: "event",
  }
}

function normalizePlan(plan) {
  return {
    id: plan.id,
    title: plan.title,
    date: normalizeDate(plan.date),
    time: plan.time || "",
    location: plan.location || "",
    category: plan.category || "Community",
    note: plan.note || "",
    source: "Created",
    statuses: ["Created"],
    dotTypes: ["Created"],
    type: "plan",
  }
}

function normalizeAlert(alert) {
  return {
    id: alert.id,
    title: alert.query || "Event alert",
    date: normalizeDate(alert.date),
    time: alert.time || "",
    location: alert.neighborhood || "",
    category: alert.category || "Alert",
    source: "Alert",
    statuses: ["Alert"],
    dotTypes: [],
    type: "alert",
  }
}

function normalizeGroup(group) {
  return {
    id: group.id,
    groupId: group.id,
    title: group.name,
    date: normalizeDate(group.date),
    time: group.time || "",
    location: group.neighborhood || "",
    category: "Group",
    source: "Group",
    statuses: ["Group"],
    dotTypes: ["Group"],
    type: "group",
  }
}

export function getActivityKey(activity) {
  return activity.eventId || activity.groupId || activity.id || `${activity.title}-${activity.date}-${activity.time}-${activity.location}`
}

export function getDotTypesForActivity(activity) {
  const dotTypes = activity.dotTypes?.length
    ? activity.dotTypes
    : [activity.category, ...(activity.statuses || [activity.source])]
  return uniqueValues(dotTypes.filter((item) => item !== "Saved" && item !== "Upcoming" && item !== "Alert"))
}

export function mergeActivityStatuses(activities) {
  const priority = ["Going", "Saved", "Created", "Planner", "Alert", "Upcoming", "Group"]
  const statuses = uniqueValues(activities.flatMap((activity) => activity.statuses || [activity.status || activity.source]))
  const dotTypes = uniqueValues(activities.flatMap(getDotTypesForActivity))
  const first = activities[0]
  return {
    ...first,
    source: statuses[0] || first.source,
    statuses: statuses.sort((a, b) => {
      const left = priority.includes(a) ? priority.indexOf(a) : priority.length
      const right = priority.includes(b) ? priority.indexOf(b) : priority.length
      return left - right
    }),
    dotTypes,
  }
}

export function dedupeActivities(activities) {
  const grouped = activities.reduce((acc, activity) => {
    const key = getActivityKey(activity)
    acc[key] = [...(acc[key] || []), activity]
    return acc
  }, {})
  return Object.values(grouped).map(mergeActivityStatuses)
}

export function sanitizeCalendarStorage() {
  const sanitizeIds = (key) => writeJson(keys[key], uniqueValues(readJson(keys[key], [])))
  sanitizeIds("going")
  sanitizeIds("saved")
  writeJson(keys.plans, uniqueObjectsBy(readJson(keys.plans, []), (plan) => plan.id))
  writeJson(keys.planner, uniqueObjectsBy(readJson(keys.planner, []), getActivityKey))
  writeJson(keys.submitted, uniqueObjectsBy(readJson(keys.submitted, []), (event) => event.id || getActivityKey(event)))
  writeJson(keys.createdGroups, uniqueObjectsBy(readJson(keys.createdGroups, []), (group) => group.id || group.name))
  writeJson(keys.alerts, uniqueObjectsBy(readJson(keys.alerts, []), (alert) => alert.id || `${alert.query}-${alert.category}-${alert.neighborhood}-${alert.date || ""}`))
}

export function getAllCalendarActivities({ includeUpcoming = false } = {}) {
  sanitizeCalendarStorage()
  const saved = readBoth("saved").map(eventById).filter(Boolean).map((event) => normalizeEventToCalendarActivity(event, "Saved"))
  const going = readBoth("going").map(eventById).filter(Boolean).map((event) => normalizeEventToCalendarActivity(event, "Going"))
  const submitted = allSubmittedEvents().map((event) => normalizeEventToCalendarActivity(event, "Created"))
  const alerts = readBoth("alerts").map(normalizeAlert).filter((item) => item.date)
  const plans = getCalendarPlans().map(normalizePlan).filter((item) => item.date)
  const planner = readBoth("planner").filter((item) => item.date)
  const groups = [...seedGroups, ...readBoth("createdGroups")].map(normalizeGroup).filter((item) => item.date)
  const upcoming = includeUpcoming ? seedEvents.map((event) => normalizeEventToCalendarActivity(event, "Upcoming")) : []

  return dedupeActivities([...plans, ...saved, ...going, ...submitted, ...planner, ...alerts, ...groups, ...upcoming].filter((item) => item.date))
}

export function groupActivitiesByDate(activities) {
  return activities.reduce((grouped, activity) => {
    grouped[activity.date] = [...(grouped[activity.date] || []), activity]
    return grouped
  }, {})
}

export function getActivitiesForDate(date, options = {}) {
  return groupActivitiesByDate(getAllCalendarActivities(options))[normalizeDate(date)] || []
}

export function getActivitiesForMonth(year, month, options = {}) {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`
  return getAllCalendarActivities(options).filter((activity) => activity.date.startsWith(prefix))
}

export function getActivityDotColor(typeOrCategory) {
  const key = typeof typeOrCategory === "string" ? typeOrCategory : typeOrCategory?.source || typeOrCategory?.category
  return dotColors[key] || dotColors.Community
}
