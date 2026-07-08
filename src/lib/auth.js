import { readJson, removeJson, writeJson } from "./storage"

const USER_KEY = "citylayer_user"
const USERS_KEY = "citylayer_users"
const AUTH_KEY = "citylayer_auth"
const ONBOARDING_KEY = "citylayer_onboarding_complete"

// This is demo-only localStorage auth. Phone login does not send SMS.
// Replace with real backend auth and SMS/email verification before production.
export function normalizePhone(phone = "") {
  const digits = String(phone).replace(/\D/g, "")
  return digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits
}

export function isEmail(value = "") {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim())
}

export function isPhone(value = "") {
  return normalizePhone(value).length >= 10
}

export function normalizeLoginId(value = "") {
  const raw = String(value).trim()
  return isPhone(raw) ? normalizePhone(raw) : raw.toLowerCase()
}

function getUsers() {
  const users = readJson(USERS_KEY, [])
  const current = readJson(USER_KEY)
  if (current && !users.some((user) => user.id === current.id)) return [current, ...users]
  return users
}

function saveUser(user) {
  const users = getUsers().filter((item) => item.id !== user.id)
  writeJson(USERS_KEY, [user, ...users])
  return writeJson(USER_KEY, user)
}

export function getCurrentUser() {
  return readJson(USER_KEY)
}

export function isLoggedIn() {
  return readJson(AUTH_KEY, false) === true && Boolean(getCurrentUser())
}

export function loginUser(loginId, password) {
  if (!loginId || !password) {
    return { ok: false, message: "Email or cell number and password are required." }
  }
  const normalized = normalizeLoginId(loginId)
  const user = getUsers().find((candidate) => {
    const emailMatch = candidate.email && candidate.email.toLowerCase() === normalized
    const phoneMatch = candidate.phone && normalizePhone(candidate.phone) === normalized
    return emailMatch || phoneMatch
  })
  if (!user) {
    return { ok: false, message: "No profile found. Create one to start exploring CityLayer." }
  }
  if (user.password && user.password !== password) {
    return { ok: false, message: "That password does not match this local demo profile." }
  }
  saveUser(user)
  writeJson(AUTH_KEY, true)
  return { ok: true, user }
}

export function signupUser({ name, email = "", phone = "", password, city, interests }) {
  const trimmedEmail = email.trim().toLowerCase()
  const normalizedPhone = normalizePhone(phone)
  if (!name || !password || !city) {
    return { ok: false, message: "Name, password, and city are required." }
  }
  if (!trimmedEmail && !normalizedPhone) {
    return { ok: false, message: "Add an email or cell number so you can access your profile." }
  }
  if (trimmedEmail && !isEmail(trimmedEmail)) {
    return { ok: false, message: "Use a valid email address." }
  }
  if (phone && normalizedPhone.length < 10) {
    return { ok: false, message: "Cell number should include at least 10 digits." }
  }
  if (!interests || interests.length < 2) {
    return { ok: false, message: "Choose at least two interests." }
  }
  const duplicate = getUsers().find((user) =>
    (trimmedEmail && user.email?.toLowerCase() === trimmedEmail) ||
    (normalizedPhone && normalizePhone(user.phone) === normalizedPhone)
  )
  if (duplicate) {
    return { ok: false, message: "A local demo profile already uses that email or cell number." }
  }

  const user = {
    id: `user-${Date.now()}`,
    name,
    email: trimmedEmail,
    phone: normalizedPhone,
    password,
    city,
    interests,
    avatarColor: "#7c3aed",
    createdAt: new Date().toISOString(),
  }
  saveUser(user)
  writeJson(AUTH_KEY, true)
  removeJson(ONBOARDING_KEY)
  return { ok: true, user }
}

export function logoutUser() {
  writeJson(AUTH_KEY, false)
}

export function updateUserProfile(updates) {
  const user = getCurrentUser()
  if (!user) return null
  const next = {
    ...user,
    ...updates,
    email: updates.email ? updates.email.trim().toLowerCase() : updates.email === "" ? "" : user.email,
    phone: updates.phone !== undefined ? normalizePhone(updates.phone) : user.phone,
  }
  return saveUser(next)
}

export function completeOnboarding() {
  return writeJson(ONBOARDING_KEY, true)
}

export function isOnboardingComplete() {
  return readJson(ONBOARDING_KEY, false) === true
}
