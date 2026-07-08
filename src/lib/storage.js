export function readJson(key, fallback = null) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

export function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
  return value
}

export function removeJson(key) {
  localStorage.removeItem(key)
}

export function keysStartingWith(prefix) {
  return Object.keys(localStorage).filter((key) => key.startsWith(prefix))
}

export function unique(items) {
  return [...new Set(items)]
}
