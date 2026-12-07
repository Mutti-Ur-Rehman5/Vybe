import jwt from "jsonwebtoken"
import { cookieOptions, clearCookieOptions } from "./cookie.js"

export const PARENT_ACCESS_COOKIE = "parent_token"
export const PARENT_REFRESH_COOKIE = "parent_refresh"

export const genParentAccessToken = (parent) => {
  const pid = parent?._id || parent
  const tv = Number(parent?.tokenVersion || 0)
  return jwt.sign({ pid, tv, role: "PARENT", purpose: "parent_access" }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  })
}

export const genParentRefreshToken = (parent) => {
  const pid = parent?._id || parent
  const tv = Number(parent?.tokenVersion || 0)
  return jwt.sign({ pid, tv, role: "PARENT", purpose: "parent_refresh" }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d"
  })
}

export const parentCookieOptions = () => ({ ...cookieOptions(), path: "/" })
export const clearParentCookieOptions = () => ({ ...clearCookieOptions(), path: "/" })
