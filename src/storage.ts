export const loadStored = <T>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

export const saveStored = <T>(key: string, value: T) => {
  localStorage.setItem(key, JSON.stringify(value))
}
