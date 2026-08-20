"use client"

import React, { createContext, useContext, useEffect, useState } from "react"
import frDict from "@/locales/fr.json"
import arDict from "@/locales/ar.json"

export type SupportedLanguage = "fr" | "ar"

interface I18nContextType {
  language: SupportedLanguage
  setLanguage: (lang: SupportedLanguage) => void
  t: (path: string) => string
  isRtl: boolean
}

const dictionaries = {
  fr: frDict,
  ar: arDict,
}

const I18nContext = createContext<I18nContextType>({
  language: "fr",
  setLanguage: () => {},
  t: (path: string) => path,
  isRtl: false,
})

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>("fr")

  useEffect(() => {
    const saved = localStorage.getItem("app_lang") as SupportedLanguage
    if (saved && (saved === "fr" || saved === "ar")) {
      setLanguageState(saved)
    }
  }, [])

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang)
    localStorage.setItem("app_lang", lang)
    if (typeof document !== "undefined") {
      document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"
      document.documentElement.lang = lang
    }
  }

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dir = language === "ar" ? "rtl" : "ltr"
      document.documentElement.lang = language
    }
  }, [language])

  const t = (path: string): string => {
    const dict = dictionaries[language]
    const keys = path.split(".")
    let current: any = dict

    for (const key of keys) {
      if (current && typeof current === "object" && key in current) {
        current = current[key]
      } else {
        return path
      }
    }

    return typeof current === "string" ? current : path
  }

  const isRtl = language === "ar"

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, isRtl }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useTranslation() {
  return useContext(I18nContext)
}
