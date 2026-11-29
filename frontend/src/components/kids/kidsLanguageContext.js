import { createContext, useContext } from 'react'

export const KidsLanguageContext = createContext({
  lang: "en",
  setLang: () => {}
})

export function useKidsLanguage() {
  return useContext(KidsLanguageContext)
}
