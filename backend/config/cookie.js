// Shared auth cookie options.
// In production the frontend (Vercel) and backend (Render) are different origins,
// so the JWT cookie must be cross-site capable (SameSite=None + Secure).
// Locally we keep SameSite=Strict and Secure=false. NODE_ENV is the only switch:
// an unrelated CLIENT_URL must not silently turn on production cookie flags.
const TOKEN_MAX_AGE=7*24*60*60*1000

const isProduction = () => process.env.NODE_ENV === "production"

export const cookieOptions = () => ({
    httpOnly: true,
    maxAge: TOKEN_MAX_AGE,
    secure: isProduction(),
    sameSite: isProduction() ? "None" : "Strict",
    path: "/"
})

// clearCookie must be called with the same path/SameSite/Secure attributes.
export const clearCookieOptions = () => ({
    httpOnly: true,
    secure: isProduction(),
    sameSite: isProduction() ? "None" : "Strict",
    path: "/"
})
