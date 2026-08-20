/**
 * Utilitaires pour la validation et formatage des numéros de téléphone marocains
 */

export const MOROCCAN_PHONE_REGEX = /^\+212[0-9]{9}$/
export const MOROCCAN_OPERATORS = {
  MAROC_TELECOM: { prefix: "+2120", name: "Maroc Telecom" },
  ORANGE: { prefix: "+2126", name: "Orange" },
  INWI: { prefix: "+2127", name: "INWI" },
  STCA: { prefix: "+2121", name: "STCA" },
}

/**
 * Valide un numéro de téléphone marocain
 * @param phone Numéro de téléphone à valider (format: +212XXXXXXXXX)
 * @returns true si le numéro est valide
 */
export const isValidMoroccanPhone = (phone: string): boolean => {
  if (!phone) return false
  return MOROCCAN_PHONE_REGEX.test(phone)
}

/**
 * Formate un numéro de téléphone marocain
 * Accepte les formats: 0XXXXXXXXX, 212XXXXXXXXX, +212XXXXXXXXX
 * @param phone Numéro brut à formater
 * @returns Numéro au format international +212XXXXXXXXX ou vide si invalide
 */
export const formatMoroccanPhone = (phone: string): string => {
  if (!phone) return ""

  // Supprimer les espaces et caractères spéciaux
  let cleaned = phone.replace(/[\s\-()]/g, "")

  // Si commence par +212, garder le format
  if (cleaned.startsWith("+212")) {
    const digits = cleaned.replace(/\D/g, "")
    if (digits.length === 12) return `+${digits}`
  }

  // Si commence par 212 sans +
  if (cleaned.startsWith("212")) {
    const digits = cleaned.replace(/\D/g, "")
    if (digits.length === 12) return `+${digits}`
  }

  // Si commence par 0 (format marocain local)
  if (cleaned.startsWith("0")) {
    const digits = cleaned.replace(/\D/g, "")
    if (digits.length === 10) return `+212${digits.slice(1)}`
  }

  return ""
}

/**
 * Détecte l'opérateur télécom à partir du numéro
 * @param phone Numéro de téléphone (format: +212XXXXXXXXX)
 * @returns Objet avec le nom de l'opérateur ou null
 */
export const detectOperator = (
  phone: string,
): { name: string; prefix: string } | null => {
  if (!isValidMoroccanPhone(phone)) return null

  for (const [_, operator] of Object.entries(MOROCCAN_OPERATORS)) {
    if (phone.startsWith(operator.prefix)) {
      return operator
    }
  }

  return null
}

/**
 * Formate un numéro pour l'affichage (avec espaces)
 * @param phone Numéro au format +212XXXXXXXXX
 * @returns Numéro formaté pour l'affichage: +212 6XX XXX XXX
 */
export const formatPhoneForDisplay = (phone: string): string => {
  if (!isValidMoroccanPhone(phone)) return phone

  // Format: +212 6XX XXX XXX
  return phone.replace(/(\+212)(\d{3})(\d{3})(\d{3})/, "$1 $2 $3 $4")
}

/**
 * Masque un numéro de téléphone pour la sécurité
 * @param phone Numéro au format +212XXXXXXXXX
 * @returns Numéro masqué: +212 6XX XXX ***
 */
export const maskPhoneNumber = (phone: string): string => {
  if (!isValidMoroccanPhone(phone)) return phone

  return phone.replace(/(\+212)(\d{3})(\d{3})(\d{3})/, "$1 $2 $3 ***")
}

/**
 * Extrait les chiffres d'un numéro de téléphone
 * @param phone Numéro de téléphone
 * @returns Seulement les chiffres
 */
export const extractPhoneDigits = (phone: string): string => {
  return phone.replace(/\D/g, "")
}
