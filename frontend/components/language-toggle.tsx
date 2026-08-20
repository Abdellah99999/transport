"use client"

import { useTranslation } from "@/lib/i18n/context"
import { Button } from "@/components/ui/button"
import { Globe } from "lucide-react"

export function LanguageToggle() {
  const { language, setLanguage } = useTranslation()

  const toggleLanguage = () => {
    setLanguage(language === "fr" ? "ar" : "fr")
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleLanguage}
      className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
      title={language === "fr" ? "Passer en Arabe (العربية)" : "Passer en Français"}
    >
      <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
      <span>{language === "fr" ? "العربية" : "FR"}</span>
    </Button>
  )
}
