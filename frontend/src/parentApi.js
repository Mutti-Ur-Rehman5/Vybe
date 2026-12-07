import axios from "axios"
import { getParentToken } from "./parentAuth"

// Parent API client. The token is attached as a Bearer header (cross-origin SPA)
// and cookies are sent for the HttpOnly parent session. Kept separate from the
// adult axios usage so parent requests can never carry an adult identity.
const API_ORIGIN = import.meta.env.VITE_SERVER_URL || "http://localhost:8000"

const parentApi = axios.create({
  baseURL: `${API_ORIGIN}/api/parent`,
  withCredentials: true
})

parentApi.interceptors.request.use((config) => {
  const token = getParentToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default parentApi
