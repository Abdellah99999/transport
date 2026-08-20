"use client"

import type React from "react"
import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Eye, EyeOff, Mail, Lock, Home, AlertCircle } from "lucide-react"
import NextImage from "next/image"
import { ThemeToggle } from "@/components/theme-toggle"

export default function SignInPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        // Stocker le token et l'utilisateur
        localStorage.setItem("token", data.token)
        localStorage.setItem("user", JSON.stringify(data.user))

        // Redirection selon le type d'utilisateur
        switch (data.user.user_type) {
          case "super_admin":
            router.push("/super-admin")
            break
          case "client":
          case "normal_client":
          case "account_client":
            router.push("/client")
            break
          case "driver":
            router.push("/driver")
            break
          case "agency":
          case "agency_agent":
            router.push("/agency")
            break
          case "transporter":
          case "courier":
            router.push("/transporter")
            break
          case "admin":
            router.push("/admin")
            break
          default:
            router.push("/")
        }
      } else {
        setError(data.error || "Identifiants incorrects")
      }
    } catch (err) {
      console.error("Login error:", err)
      setError("Erreur de connexion. Veuillez réessayer.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-white flex items-center justify-center p-4">
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <ThemeToggle />
        <Link href="/">
          <Button variant="outline" size="sm" className="bg-white/80 backdrop-blur-sm">
            <Home className="w-4 h-4 mr-2" />
            Accueil
          </Button>
        </Link>
      </div>

      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center bg-white dark:bg-slate-950">
              <NextImage src="/images/tizla-logo.png" alt="Tizla logo" width={80} height={80} />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-gray-900 dark:text-white">Connexion</CardTitle>
          <CardDescription>Connectez-vous à votre compte Tizla Delivery</CardDescription>
        </CardHeader>

        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Adresse email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="votre@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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

            <div className="flex items-center justify-between">
              <Link href="/auth/forgot-password" className="text-sm text-tizla-blue hover:underline">
                Mot de passe oublié ?
              </Link>
            </div>

            <Button type="submit" className="w-full bg-gradient-to-r from-tizla-blue to-tizla-red hover:opacity-90 text-white" disabled={isLoading}>
              {isLoading ? "Connexion..." : "Se connecter"}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">
              Pas encore de compte ?{" "}
              <Link href="/auth/signup" className="text-tizla-blue hover:underline font-medium">
                Créer un compte
              </Link>
            </p>
          </div>

          <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
            <p className="text-xs text-gray-700 mb-2 font-semibold flex items-center justify-between">
              <span>🎯 Remplissage rapide démo (Pass: <code>demo123456</code>) :</span>
            </p>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => { setEmail("superadmin@tizla.ma"); setPassword("demo123456"); }}
                className="px-2 py-1 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded font-medium transition"
              >
                🔐 Super Admin
              </button>
              <button
                type="button"
                onClick={() => { setEmail("admin@tizla.ma"); setPassword("demo123456"); }}
                className="px-2 py-1 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded font-medium transition"
              >
                👨‍💼 Admin
              </button>
              <button
                type="button"
                onClick={() => { setEmail("agent.casa@tizla.ma"); setPassword("demo123456"); }}
                className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded font-medium transition"
              >
                🏢 Agence
              </button>
              <button
                type="button"
                onClick={() => { setEmail("driver.ahmed@tizla.ma"); setPassword("demo123456"); }}
                className="px-2 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded font-medium transition"
              >
                🚗 Livreur
              </button>
              <button
                type="button"
                onClick={() => { setEmail("courier.rashid@tizla.ma"); setPassword("demo123456"); }}
                className="px-2 py-1 bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded font-medium transition"
              >
                🚚 Transitaire
              </button>
              <button
                type="button"
                onClick={() => { setEmail("client.ahmed@gmail.com"); setPassword("demo123456"); }}
                className="px-2 py-1 bg-cyan-100 hover:bg-cyan-200 text-cyan-800 rounded font-medium transition"
              >
                👤 Client
              </button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
