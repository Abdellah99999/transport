import React, { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle, Package, Weight, DollarSign, MapPin } from "lucide-react"

interface CreatePackageFormProps {
  onSubmit?: (data: PackageData) => Promise<void>
  onCancel?: () => void
  isLoading?: boolean
  error?: string
}

export interface PackageData {
  package_description: string
  package_weight: number
  delivery_fee: number
  pickup_address: string
  delivery_address: string
  notes?: string
}

/**
 * Composant pour créer un nouveau colis avec validation
 * S'assure que le contenu n'est pas vide
 */
export const CreatePackageForm = React.forwardRef<HTMLFormElement, CreatePackageFormProps>(
  ({ onSubmit, onCancel, isLoading = false, error: externalError }, ref) => {
    const [formData, setFormData] = useState<PackageData>({
      package_description: "",
      package_weight: 1,
      delivery_fee: 0,
      pickup_address: "",
      delivery_address: "",
      notes: "",
    })

    const [errors, setErrors] = useState<Partial<Record<keyof PackageData, string>>>({})
    const [touched, setTouched] = useState<Partial<Record<keyof PackageData, boolean>>>({})

    const validateField = (field: keyof PackageData, value: any): string => {
      switch (field) {
        case "package_description":
          if (!value || value.trim() === "") {
            return "Le contenu du colis ne peut pas être vide"
          }
          if (value.trim().length < 5) {
            return "Décrivez le contenu avec au moins 5 caractères"
          }
          if (value.trim().length > 500) {
            return "La description ne doit pas dépasser 500 caractères"
          }
          return ""

        case "package_weight":
          if (!value || value <= 0) {
            return "Le poids doit être supérieur à 0"
          }
          if (value > 100) {
            return "Le poids ne peut pas dépasser 100 kg"
          }
          return ""

        case "delivery_fee":
          if (value < 0) {
            return "Les frais de livraison ne peuvent pas être négatifs"
          }
          if (value > 10000) {
            return "Les frais de livraison semblent trop élevés"
          }
          return ""

        case "pickup_address":
          if (!value || value.trim() === "") {
            return "L'adresse de collecte est requise"
          }
          return ""

        case "delivery_address":
          if (!value || value.trim() === "") {
            return "L'adresse de livraison est requise"
          }
          return ""

        default:
          return ""
      }
    }

    const handleFieldChange = (field: keyof PackageData, value: any) => {
      setFormData((prev) => ({ ...prev, [field]: value }))

      // Valider le champ si touché
      if (touched[field]) {
        const error = validateField(field, value)
        setErrors((prev) => ({
          ...prev,
          [field]: error,
        }))
      }
    }

    const handleFieldBlur = (field: keyof PackageData) => {
      setTouched((prev) => ({ ...prev, [field]: true }))
      const error = validateField(field, formData[field])
      setErrors((prev) => ({
        ...prev,
        [field]: error,
      }))
    }

    const validateForm = (): boolean => {
      const newErrors: Partial<Record<keyof PackageData, string>> = {}

      Object.keys(formData).forEach((key) => {
        const field = key as keyof PackageData
        const error = validateField(field, formData[field])
        if (error) newErrors[field] = error
      })

      setErrors(newErrors)
      setTouched(
        Object.keys(formData).reduce(
          (acc, key) => {
            acc[key as keyof PackageData] = true
            return acc
          },
          {} as Record<keyof PackageData, boolean>
        )
      )

      return Object.keys(newErrors).length === 0
    }

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault()

      if (!validateForm()) {
        return
      }

      try {
        await onSubmit?.(formData)
      } catch (err) {
        console.error("Error submitting package:", err)
      }
    }

    return (
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            Créer un Nouveau Colis
          </CardTitle>
          <CardDescription>
            Décrivez le contenu de votre colis et les détails de livraison
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form ref={ref} onSubmit={handleSubmit} className="space-y-6">
            {externalError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{externalError}</AlertDescription>
              </Alert>
            )}

            {/* Contenu du Colis - REQUIRED */}
            <div className="space-y-2">
              <Label htmlFor="package_description" className="flex items-center gap-2">
                <Package className="w-4 h-4" />
                Contenu du Colis
                <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="package_description"
                placeholder="Décrivez le contenu du colis (ex: Électronique, livres, vêtements...)"
                value={formData.package_description}
                onChange={(e) => handleFieldChange("package_description", e.target.value)}
                onBlur={() => handleFieldBlur("package_description")}
                className={`resize-none ${errors.package_description ? "border-red-500" : ""}`}
                rows={4}
                required
              />
              {errors.package_description && (
                <p className="text-xs text-red-500">{errors.package_description}</p>
              )}
              <p className="text-xs text-gray-500">
                {formData.package_description.length}/500 caractères
              </p>
            </div>

            {/* Poids */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="package_weight" className="flex items-center gap-2">
                  <Weight className="w-4 h-4" />
                  Poids (kg)
                  <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="package_weight"
                  type="number"
                  min="0.1"
                  step="0.1"
                  max="100"
                  placeholder="1.5"
                  value={formData.package_weight}
                  onChange={(e) => handleFieldChange("package_weight", parseFloat(e.target.value))}
                  onBlur={() => handleFieldBlur("package_weight")}
                  className={errors.package_weight ? "border-red-500" : ""}
                  required
                />
                {errors.package_weight && (
                  <p className="text-xs text-red-500">{errors.package_weight}</p>
                )}
              </div>

              {/* Frais de Livraison */}
              <div className="space-y-2">
                <Label htmlFor="delivery_fee" className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Frais de Livraison (MAD)
                  <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="delivery_fee"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="25.00"
                  value={formData.delivery_fee}
                  onChange={(e) => handleFieldChange("delivery_fee", parseFloat(e.target.value))}
                  onBlur={() => handleFieldBlur("delivery_fee")}
                  className={errors.delivery_fee ? "border-red-500" : ""}
                  required
                />
                {errors.delivery_fee && (
                  <p className="text-xs text-red-500">{errors.delivery_fee}</p>
                )}
              </div>
            </div>

            {/* Adresse de Collecte */}
            <div className="space-y-2">
              <Label htmlFor="pickup_address" className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Adresse de Collecte
                <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="pickup_address"
                placeholder="Adresse complète de collecte"
                value={formData.pickup_address}
                onChange={(e) => handleFieldChange("pickup_address", e.target.value)}
                onBlur={() => handleFieldBlur("pickup_address")}
                className={`resize-none ${errors.pickup_address ? "border-red-500" : ""}`}
                rows={2}
                required
              />
              {errors.pickup_address && (
                <p className="text-xs text-red-500">{errors.pickup_address}</p>
              )}
            </div>

            {/* Adresse de Livraison */}
            <div className="space-y-2">
              <Label htmlFor="delivery_address" className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Adresse de Livraison
                <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="delivery_address"
                placeholder="Adresse complète de livraison"
                value={formData.delivery_address}
                onChange={(e) => handleFieldChange("delivery_address", e.target.value)}
                onBlur={() => handleFieldBlur("delivery_address")}
                className={`resize-none ${errors.delivery_address ? "border-red-500" : ""}`}
                rows={2}
                required
              />
              {errors.delivery_address && (
                <p className="text-xs text-red-500">{errors.delivery_address}</p>
              )}
            </div>

            {/* Notes Optionnelles */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notes Additionnelles (optionnel)</Label>
              <Textarea
                id="notes"
                placeholder="Instructions spéciales, précautions..."
                value={formData.notes || ""}
                onChange={(e) => handleFieldChange("notes", e.target.value)}
                className="resize-none"
                rows={2}
              />
            </div>

            {/* Boutons d'action */}
            <div className="flex gap-3 justify-end">
              <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
                Annuler
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Création en cours..." : "Créer le Colis"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    )
  }
)

CreatePackageForm.displayName = "CreatePackageForm"
