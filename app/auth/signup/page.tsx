"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Eye, EyeOff, Mail, Lock, MapPin, Home, AlertCircle, CheckCircle, Upload, User, Trash2, Phone } from "lucide-react"
import NextImage from "next/image"
import { ThemeToggle } from "@/components/theme-toggle"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { MoroccanCitySelect } from "@/components/moroccan-city-select"
import { PhoneInput } from "@/components/phone-input"
import { formatMoroccanPhone, isValidMoroccanPhone } from "@service/phone-utils"

export default function SignUpPage() {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    userType: "client",
    city: "",
    address: "",
    companyName: "",
    companyId: "",
    companyLandline: "",
    profilePicture: "",
  })
  const [selectedProfile, setSelectedProfile] = useState<"client" | "b2b" | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const router = useRouter()

  const handleProfilePictureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setError("La photo de profil ne doit pas dépasser 2 Mo")
        return
      }

      const reader = new FileReader()
      reader.onloadend = () => {
        handleInputChange("profilePicture", reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleRemoveProfilePicture = () => {
    handleInputChange("profilePicture", "")
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setError("")
  }

  const validateForm = () => {
    const { firstName, lastName, email, phone, password, confirmPassword, userType, city, address, companyName, companyId, companyLandline } = formData

    if (!firstName || !lastName || !email || !phone || !password || !confirmPassword || !userType || !city || !address) {
      setError("Tous les champs requis doivent être remplis")
      return false
    }

    // Validation email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      setError("Format d'email invalide. Doit contenir @ et .")
      return false
    }

    // Validation téléphone - doit être un numéro marocain valide
    if (!isValidMoroccanPhone(phone)) {
      setError("Le numéro doit être au format marocain valide (+212 suivi de 9 chiffres). Exemple: +212612345678 ou 0612345678")
      return false
    }

    if (userType === "b2b" && (!companyName || !companyId || !companyLandline)) {
      setError("Merci de renseigner les informations de votre entreprise (raison sociale, ICE, fixe)")
      return false
    }

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères")
      return false
    }

    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas")
      return false
    }

    if (!acceptTerms) {
      setError("Veuillez accepter les conditions d'utilisation")
      return false
    }

    return true
  }

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!validateForm()) return

    setIsLoading(true)

    try {
      // 🔹 Adapter le payload pour correspondre à l'API backend
      const payload = {
        email: formData.email,
        password: formData.password,
        first_name: formData.firstName,
        last_name: formData.lastName,
        phone: formData.phone,
        user_type: formData.userType,
        city: formData.city,
        address: formData.address,
        profile_picture: formData.profilePicture,
        ...(formData.userType === "b2b"
          ? {
            company_name: formData.companyName,
            company_id: formData.companyId,
            company_landline: formData.companyLandline,
          }
          : {}),
      }

      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setSuccess(true)
        setTimeout(() => router.push("/auth/signin"), 2000)
      } else {
        setError(data.error || "Erreur lors de la création du compte")
      }
    } catch (err) {
      console.error("Registration error:", err)
      setError("Erreur de connexion. Veuillez réessayer.")
    } finally {
      setIsLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-white flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900 dark:text-white">Compte créé !</CardTitle>
            <CardDescription>Votre compte a été créé avec succès</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-sm text-muted-foreground mb-6">Redirection vers la page de connexion...</p>
            <Link href="/auth/signin">
              <Button className="w-full bg-gradient-to-r from-tizla-blue to-tizla-red hover:opacity-90">Se connecter maintenant</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-white flex items-center justify-center p-4 py-8">
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <ThemeToggle />
        <Link href="/">
          <Button variant="outline" size="sm" className="bg-white/80 backdrop-blur-sm">
            <Home className="w-4 h-4 mr-2" />
            Accueil
          </Button>
        </Link>
      </div>

      <Card className="w-full max-w-3xl shadow-lg my-8">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center bg-white dark:bg-slate-950">
              <NextImage src="/images/tizla-logo.png" alt="Tizla logo" width={80} height={80} />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-gray-900 dark:text-white">Créer un compte</CardTitle>
          <CardDescription>Choisissez votre type de compte.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 max-h-[75vh] overflow-y-auto px-6 pb-6">
          {/* Profile Picture Upload - Top of form */}
          <div className="flex flex-col items-center justify-center mb-6">
            <div className="relative group">
              <Avatar className="w-24 h-24 border-2 border-gray-200 dark:border-slate-800">
                <AvatarImage src={formData.profilePicture} alt="Profile" />
                <AvatarFallback className="bg-gray-100 dark:bg-slate-800">
                  <User className="w-12 h-12 text-gray-400" />
                </AvatarFallback>
              </Avatar>
              <label
                htmlFor="profile-upload"
                className="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity rounded-full cursor-pointer"
              >
                <Upload className="w-6 h-6" />
              </label>
              <input
                id="profile-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleProfilePictureUpload}
              />
              {formData.profilePicture && (
                <button
                  type="button"
                  onClick={handleRemoveProfilePicture}
                  className="absolute -top-1 -right-1 bg-red-500 text-white p-1 rounded-full shadow-sm hover:bg-red-600 transition-colors"
                  title="Supprimer la photo"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Photo de profil (optionnel)
            </p>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                type="button"
                variant={selectedProfile === "client" ? "default" : "outline"}
                className={selectedProfile === "client" ? "bg-tizla-blue hover:bg-tizla-blue/90" : ""}
                onClick={() => {
                  setSelectedProfile("client")
                  handleInputChange("userType", "client")
                }}
              >
                Client Normal
              </Button>
              <Button
                type="button"
                variant={selectedProfile === "b2b" ? "default" : "outline"}
                className={selectedProfile === "b2b" ? "bg-tizla-blue hover:bg-tizla-blue/90" : ""}
                onClick={() => {
                  setSelectedProfile("b2b")
                  handleInputChange("userType", "b2b")
                }}
              >
                Client en Compte (B2B)
              </Button>
            </div>
          </div>

          {selectedProfile && (
            <>
              {error && (
                <div className="p-3 mb-2 rounded-lg bg-red-50 border border-red-200">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">Prénom</Label>
                    <Input
                      id="firstName"
                      placeholder="Prénom"
                      value={formData.firstName}
                      onChange={(e) => handleInputChange("firstName", e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Nom</Label>
                    <Input
                      id="lastName"
                      placeholder="Nom"
                      value={formData.lastName}
                      onChange={(e) => handleInputChange("lastName", e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Adresse email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="exemple@email.com"
                        value={formData.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Numéro de téléphone</Label>
                    <PhoneInput
                      value={formData.phone}
                      onChange={(value) => handleInputChange("phone", value)}
                      label="Numéro de téléphone"
                      required={true}
                      error={error && error.includes("numéro") ? error : ""}
                      showHint={true}
                      showOperator={true}
                    />
                  </div>
                </div>

                {selectedProfile === "b2b" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="companyName">Raison sociale</Label>
                      <Input
                        id="companyName"
                        placeholder="Nom de l'entreprise"
                        value={formData.companyName}
                        onChange={(e) => handleInputChange("companyName", e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="companyId">Identifiant (ICE)</Label>
                      <Input
                        id="companyId"
                        placeholder="ICE / Identifiant fiscal"
                        value={formData.companyId}
                        onChange={(e) => handleInputChange("companyId", e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="companyLandline">Numéro fixe de l'entreprise</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="companyLandline"
                          type="tel"
                          placeholder="05XXXXXXXX"
                          value={formData.companyLandline}
                          onChange={(e) => handleInputChange("companyLandline", e.target.value)}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">Ville</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <MoroccanCitySelect
                        value={formData.city}
                        onChange={(val) => handleInputChange("city", val)}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address">Adresse</Label>
                    <Input
                      id="address"
                      placeholder="Adresse complète"
                      value={formData.address}
                      onChange={(e) => handleInputChange("address", e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="password">Mot de passe</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={(e) => handleInputChange("password", e.target.value)}
                        className="pl-10 pr-10"
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={formData.confirmPassword}
                        onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                        className="pl-10 pr-10"
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Checkbox id="terms" checked={acceptTerms} onCheckedChange={(checked) => setAcceptTerms(checked === true)} />
                  <Label htmlFor="terms" className="text-sm">
                    J'accepte les{" "}
                    <Link href="/terms" className="text-tizla-blue hover:underline">
                      conditions d'utilisation
                    </Link>{" "}
                    et la{" "}
                    <Link href="/privacy" className="text-tizla-blue hover:underline">
                      politique de confidentialité
                    </Link>
                  </Label>
                </div>

                <div className="pt-4 pb-2">
                  <Button type="submit" className="w-full bg-gradient-to-r from-tizla-blue to-tizla-red hover:opacity-90 text-white h-14 text-lg font-bold shadow-lg" disabled={isLoading}>
                    {isLoading ? "Création du compte..." : "✓ Créer mon compte"}
                  </Button>
                </div>
              </form>

              <div className="mt-4 text-center">
                <p className="text-sm text-muted-foreground">
                  Déjà inscrit ?{" "}
                  <Link href="/auth/signin" className="text-tizla-blue hover:underline font-medium">
                    Se connecter
                  </Link>
                </p>
              </div>
            </>
          )}

          {!selectedProfile && (
            <div className="text-center">
              <p className="text-sm text-muted-foreground">
                Rejoignez Tizla Delivery en quelques clics. Sélectionnez votre type de compte puis remplissez le formulaire adapté.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
