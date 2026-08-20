import { useState, useCallback } from "react"
import { formatMoroccanPhone, isValidMoroccanPhone, maskPhoneNumber } from "@service/phone-utils"

export interface UsePhoneProps {
  initialValue?: string
  onValidate?: (isValid: boolean) => void
}

export interface UsePhoneReturn {
  phone: string
  setPhone: (value: string) => void
  isValid: boolean
  formattedPhone: string
  maskedPhone: string
  error: string
  reset: () => void
}

/**
 * Hook pour gérer les numéros de téléphone marocains
 * Fournit la validation, formatage et masquage automatiques
 */
export const usePhone = ({
  initialValue = "",
  onValidate,
}: UsePhoneProps = {}): UsePhoneReturn => {
  const [phone, setPhoneState] = useState(initialValue)
  const [error, setError] = useState("")

  const isValid = phone ? isValidMoroccanPhone(phone) : false
  const formattedPhone = phone ? formatMoroccanPhone(phone) : ""
  const maskedPhone = phone && isValid ? maskPhoneNumber(phone) : ""

  const setPhone = useCallback(
    (value: string) => {
      // Nettoyer et formater l'input
      const formatted = formatMoroccanPhone(value)

      if (formatted) {
        setPhoneState(formatted)
        const valid = isValidMoroccanPhone(formatted)
        setError(valid ? "" : "Format de téléphone invalide")
        onValidate?.(valid)
      } else if (value === "") {
        setPhoneState("")
        setError("")
        onValidate?.(false)
      } else {
        // Input invalide mais pas vide - ne pas updater
        setError("Format de téléphone invalide")
        onValidate?.(false)
      }
    },
    [onValidate],
  )

  const reset = useCallback(() => {
    setPhoneState(initialValue)
    setError("")
    onValidate?.(initialValue ? isValidMoroccanPhone(initialValue) : false)
  }, [initialValue, onValidate])

  return {
    phone,
    setPhone,
    isValid,
    formattedPhone,
    maskedPhone,
    error,
    reset,
  }
}
