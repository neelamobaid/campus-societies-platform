const TOKEN_KEY = 'token'

const RAW_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
const API_BASE = RAW_BASE
  ? RAW_BASE.endsWith('/api')
    ? RAW_BASE
    : `${RAW_BASE}/api`
  : '/api'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong')
  }
  return data
}