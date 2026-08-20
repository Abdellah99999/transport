/**
 * Utilitaires de validation des colis et commandes
 */

export interface PackageValidationResult {
  isValid: boolean
  errors: Record<string, string>
}

export interface PackageData {
  package_description: string
  package_weight: number
  delivery_fee: number
  pickup_address: string
  delivery_address: string
  notes?: string
}

const DESCRIPTION_MIN_LENGTH = 5
const DESCRIPTION_MAX_LENGTH = 500
const MAX_WEIGHT = 100
const MAX_DELIVERY_FEE = 10000

/**
 * Valide le contenu d'un colis
 * Le contenu ne peut pas être vide
 */
export const isValidPackageDescription = (description: string | null | undefined): boolean => {
  if (!description) return false
  const trimmed = description.trim()
  return trimmed.length >= DESCRIPTION_MIN_LENGTH && trimmed.length <= DESCRIPTION_MAX_LENGTH
}

/**
 * Valide le poids d'un colis
 */
export const isValidPackageWeight = (weight: number | null | undefined): boolean => {
  if (weight === null || weight === undefined) return false
  return weight > 0 && weight <= MAX_WEIGHT
}

/**
 * Valide les frais de livraison
 */
export const isValidDeliveryFee = (fee: number | null | undefined): boolean => {
  if (fee === null || fee === undefined) return false
  return fee >= 0 && fee <= MAX_DELIVERY_FEE
}

/**
 * Valide une adresse
 */
export const isValidAddress = (address: string | null | undefined): boolean => {
  if (!address) return false
  return address.trim().length >= 5
}

/**
 * Valide un colis entier
 */
export const validatePackage = (data: Partial<PackageData>): PackageValidationResult => {
  const errors: Record<string, string> = {}

  // Valider le contenu
  if (!isValidPackageDescription(data.package_description)) {
    if (!data.package_description || data.package_description.trim() === "") {
      errors.package_description = "Le contenu du colis ne peut pas être vide"
    } else if (data.package_description.trim().length < DESCRIPTION_MIN_LENGTH) {
      errors.package_description = `Décrivez le contenu avec au moins ${DESCRIPTION_MIN_LENGTH} caractères`
    } else {
      errors.package_description = `La description ne doit pas dépasser ${DESCRIPTION_MAX_LENGTH} caractères`
    }
  }

  // Valider le poids
  if (!isValidPackageWeight(data.package_weight)) {
    if (!data.package_weight || data.package_weight <= 0) {
      errors.package_weight = "Le poids doit être supérieur à 0"
    } else {
      errors.package_weight = `Le poids ne peut pas dépasser ${MAX_WEIGHT} kg`
    }
  }

  // Valider les frais
  if (!isValidDeliveryFee(data.delivery_fee)) {
    if (data.delivery_fee === null || data.delivery_fee === undefined) {
      errors.delivery_fee = "Les frais de livraison sont requis"
    } else if (data.delivery_fee < 0) {
      errors.delivery_fee = "Les frais de livraison ne peuvent pas être négatifs"
    } else {
      errors.delivery_fee = "Les frais de livraison semblent trop élevés"
    }
  }

  // Valider les adresses
  if (!isValidAddress(data.pickup_address)) {
    errors.pickup_address = "L'adresse de collecte doit contenir au moins 5 caractères"
  }

  if (!isValidAddress(data.delivery_address)) {
    errors.delivery_address = "L'adresse de livraison doit contenir au moins 5 caractères"
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Formate un colis pour l'affichage
 */
export const formatPackageForDisplay = (data: PackageData) => {
  return {
    ...data,
    package_description: data.package_description.trim(),
    package_weight: parseFloat(data.package_weight.toFixed(2)),
    delivery_fee: parseFloat(data.delivery_fee.toFixed(2)),
    pickup_address: data.pickup_address.trim(),
    delivery_address: data.delivery_address.trim(),
    notes: data.notes?.trim() || "",
  }
}

/**
 * Génère un résumé du colis
 */
export const generatePackageSummary = (data: PackageData): string => {
  return `Colis: ${data.package_description} (${data.package_weight}kg) - De "${data.pickup_address}" à "${data.delivery_address}"`
}

/**
 * Vérifie si un colis est vide
 */
export const isPackageEmpty = (data: Partial<PackageData>): boolean => {
  return (
    !data.package_description ||
    data.package_description.trim() === "" ||
    !data.pickup_address ||
    data.pickup_address.trim() === "" ||
    !data.delivery_address ||
    data.delivery_address.trim() === ""
  )
}

/**
 * Obtient les champs manquants d'un colis
 */
export const getMissingPackageFields = (data: Partial<PackageData>): string[] => {
  const missing: string[] = []

  if (!data.package_description || data.package_description.trim() === "") {
    missing.push("Contenu du colis")
  }
  if (!data.package_weight || data.package_weight <= 0) {
    missing.push("Poids")
  }
  if (data.delivery_fee === null || data.delivery_fee === undefined) {
    missing.push("Frais de livraison")
  }
  if (!data.pickup_address || data.pickup_address.trim() === "") {
    missing.push("Adresse de collecte")
  }
  if (!data.delivery_address || data.delivery_address.trim() === "") {
    missing.push("Adresse de livraison")
  }

  return missing
}
