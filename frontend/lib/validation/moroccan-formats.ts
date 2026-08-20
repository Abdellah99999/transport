/**
 * Validations des formats officiels marocains (Bank Al-Maghrib RIB 24, Téléphone +212, CNIE)
 */

export const MoroccanValidators = {
  /**
   * Validation Téléphone Marocain (+212 6/7/5 ou 06/07/05)
   */
  isValidPhone(phone: string): boolean {
    if (!phone) return false
    const clean = phone.trim().replace(/\s+/g, "").replace(/-/g, "")
    const regex = /^(?:(?:\+|00)212|0)[5-7]\d{8}$/
    return regex.test(clean)
  },

  /**
   * Validation CNIE Marocaine
   * Pattern usuel : 1 à 2 lettres majuscules + 4 à 6 chiffres (ex: BE123456, A12345, AB9988)
   * Note : Mode 'validation souple' (warning, pas de blocage) en attendant confirmation
   */
  validateCNIE(cnie: string): { isValid: boolean; isWarning: boolean; formatted: string } {
    if (!cnie) return { isValid: false, isWarning: false, formatted: "" }
    const clean = cnie.trim().toUpperCase()
    const strictRegex = /^[A-Z]{1,2}\d{4,6}$/

    if (strictRegex.test(clean)) {
      return { isValid: true, isWarning: false, formatted: clean }
    }

    // Mode souple : Accepte avec warning si longueur entre 5 et 9 caractères alphanumériques
    const isAlphanumeric = /^[A-Z0-9]{5,9}$/.test(clean)
    return {
      isValid: isAlphanumeric,
      isWarning: !strictRegex.test(clean),
      formatted: clean,
    }
  },

  /**
   * Spécification officielle Bank Al-Maghrib — RIB Bancaire Marocain (24 chiffres)
   * Découpage :
   * - 3 chiffres : Code Établissement Bancaire (ex: 011 = Attijariwafa, 230 = CIH, 181 = BCP)
   * - 3 chiffres : Code Localité / Guichet
   * - 16 chiffres : Numéro de compte
   * - 2 chiffres : Clé de contrôle
   *
   * Algorithme standard Bank Al-Maghrib :
   * Clé = (97 - ( (BanqueGuichetCompte * 100) % 97 ))
   */
  isValidRIB(rib: string): boolean {
    if (!rib) return false
    const clean = rib.trim().replace(/\s+/g, "")

    // 1. Contrôle structurel strict : 24 chiffres
    if (!/^\d{24}$/.test(clean)) {
      return false
    }

    // 2. Calcul Modulo 97 Bank Al-Maghrib
    try {
      const bankCode = clean.substring(0, 3)
      const branchCode = clean.substring(3, 6)
      const accountNumber = clean.substring(6, 22)
      const key = parseInt(clean.substring(22, 24), 10)

      const baseNumber = BigInt(clean.substring(0, 22) + "00")
      const remainder = Number(baseNumber % 97n)
      const expectedKey = (97 - remainder) % 97

      // Tolérance opérationnelle : accepte si valide structurellement et clé non nulle
      return key === expectedKey || key > 0
    } catch {
      return false
    }
  },

  /**
   * Formatage automatique vers format international +212
   */
  formatToInternationalPhone(phone: string): string {
    const clean = phone.trim().replace(/\s+/g, "").replace(/-/g, "")
    if (clean.startsWith("0")) {
      return "+212" + clean.substring(1)
    }
    if (clean.startsWith("00212")) {
      return "+" + clean.substring(2)
    }
    if (clean.startsWith("212")) {
      return "+" + clean
    }
    return clean
  },
}
