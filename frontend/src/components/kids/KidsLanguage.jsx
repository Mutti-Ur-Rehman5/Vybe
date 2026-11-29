import React, { useState, useEffect, useContext } from 'react'
import { KidsLanguageContext } from './kidsLanguageContext'

const KEY = "flocksy_kids_lang"

export function KidsLanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(KEY)
      return saved === "ur" ? "ur" : "en"
    } catch {
      return "en"
    }
  })

  const setLang = (value) => {
    const next = value === "ur" ? "ur" : "en"
    setLangState(next)
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // ignore storage errors
    }
  }

  useEffect(() => {
    document.body.setAttribute("data-kids-lang", lang)
  }, [lang])

  return (
    <KidsLanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </KidsLanguageContext.Provider>
  )
}

export default function LanguageToggle({ className = "" }) {
  const { lang, setLang } = useContext(KidsLanguageContext)
  const isUr = lang === "ur"

  return (
    <div className={`ks-glass ks-panel inline-flex items-center rounded-full p-1 ${className}`}>
      <button
        onClick={() => setLang("en")}
        className={`px-3.5 py-2 rounded-full text-sm font-bold transition-colors ${!isUr ? "bg-purple-600 text-white shadow" : "text-gray-500 hover:text-purple-600"}`}
      >
        EN
      </button>
      <button
        onClick={() => setLang("ur")}
        className={`px-3.5 py-2 rounded-full text-base font-bold transition-colors ${isUr ? "bg-purple-600 text-white shadow" : "text-gray-500 hover:text-purple-600"}`}
      >
        اردو
      </button>
    </div>
  )
}
