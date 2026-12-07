const PARENT_TOKEN_KEY = "flocksy_parent_token"

export const getParentToken = () => localStorage.getItem(PARENT_TOKEN_KEY)

export const setParentToken = (token) => {
  if (token) localStorage.setItem(PARENT_TOKEN_KEY, token)
  else localStorage.removeItem(PARENT_TOKEN_KEY)
}

export const clearParentToken = () => localStorage.removeItem(PARENT_TOKEN_KEY)
