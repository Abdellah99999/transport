import React from "react"
import { Phone } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatMoroccanPhone, isValidMoroccanPhone, formatPhoneForDisplay } from "@service/phone-utils"

interface PhoneInputProps {
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  placeholder?: string
  required?: boolean
  disabled?: boolean
  error?: string
  id?: string
  label?: string
  showHint?: boolean
  showOperator?: boolean
}

/**
 * Composant de saisie de numéro de téléphone marocain
 * Accepte plusieurs formats et formate automatiquement
 */
export const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  (
    {
      value,
      onChange,
      onBlur,
      placeholder = "Entrez 06xxxxxxxx ou +212xxxxxxxxx",
      required = false,
      disabled = false,
      error,
      id = "phone-input",
      label = "Numéro de téléphone",
      showHint = true,
      showOperator = false,
    },
    ref,
  ) => {
    const [displayValue, setDisplayValue] = React.useState(value)
    const isValid = value ? isValidMoroccanPhone(value) : true

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const inputValue = e.target.value
      setDisplayValue(inputValue)

      // Formater le numéro
      const formatted = formatMoroccanPhone(inputValue)
      if (formatted) {
        onChange(formatted)
      } else if (inputValue === "") {
        onChange("")
      }
      // Si le format est invalide mais que l'utilisateur tape encore, on n'update pas
    }

    const handleBlur = () => {
      // Formater le display value
      if (displayValue && isValidMoroccanPhone(displayValue)) {
        setDisplayValue(formatPhoneForDisplay(displayValue))
      }
      onBlur?.()
    }

    const handleFocus = () => {
      // Afficher le format brut quand on focus
      if (value && isValidMoroccanPhone(value)) {
        setDisplayValue(value)
      }
    }

    return (
      <div className="space-y-2">
        <Label htmlFor={id}>
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </Label>
        <div className="relative">
          <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            ref={ref}
            id={id}
            type="tel"
            placeholder={placeholder}
            value={displayValue || value}
            onChange={handleChange}
            onBlur={handleBlur}
            onFocus={handleFocus}
            className={`pl-10 ${error ? "border-red-500" : isValid ? "" : "border-amber-500"}`}
            disabled={disabled}
            required={required}
          />
          {isValid && value && (
            <div className="absolute right-3 top-3 h-4 w-4 text-green-500">✓</div>
          )}
        </div>

        {error && <p className="text-xs text-red-500">{error}</p>}

        {showHint && (
          <p className="text-xs text-gray-500">
            Format marocain: 06xxxxxxxx ou +212xxxxxxxxx (9 chiffres après l'indicatif)
          </p>
        )}

        {showOperator && value && isValidMoroccanPhone(value) && (
          <p className="text-xs text-gray-600">
            {value.startsWith("+2120") && "Opérateur: Maroc Telecom"}
            {value.startsWith("+2126") && "Opérateur: Orange"}
            {value.startsWith("+2127") && "Opérateur: INWI"}
            {value.startsWith("+2121") && "Opérateur: STCA"}
          </p>
        )}
      </div>
    )
  },
)

PhoneInput.displayName = "PhoneInput"
