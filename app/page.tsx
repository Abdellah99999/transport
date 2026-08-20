"use client"

import { useState } from "react"
import NextImage from "next/image"
import heroImg from "./livraison-hero-vert.jpeg"
import Map from "./map.jpeg"
import mobileMockup from "./mobile-delivery-app-mockup.jpeg"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Clock, ShieldCheck, Truck, CreditCard, MapPin, Package, Handshake, Box, Globe, Search } from "lucide-react"
import RealTimeStatus from "@/components/real-time-status"
import RealTimeNotifications from "@/components/real-time-notifications"
import { ThemeToggle } from "@/components/theme-toggle"

import { LanguageToggle } from "@/components/language-toggle"

export default function Page() {
  const [trackingCode, setTrackingCode] = useState("")

  const handleTrackOrder = () => {
    if (trackingCode.trim()) {
      // Rediriger vers la page de suivi ou afficher modal
      window.location.href = `/orders/track?code=${encodeURIComponent(trackingCode)}`
    }
  }

  return (
    <main className="bg-background text-foreground transition-colors duration-300">
      <header className="glass-effect sticky top-0 z-30 transition-all duration-300 border-b border-border/50">
        <div className="container h-16 flex items-center justify-between">
          <Link href="/" className="font-bold text-xl gradient-text hover:scale-105 transition-transform duration-200">
            Tizla Delivery
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            <a
              href="#features"
              className="text-muted-foreground hover:text-blue-700 transition-colors duration-200 relative group"
            >
              Fonctionnalités
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-600 transition-all duration-300 group-hover:w-full"></span>
            </a>
            <a
              href="#how"
              className="text-muted-foreground hover:text-blue-700 transition-colors duration-200 relative group"
            >
              Comment ça marche
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-600 transition-all duration-300 group-hover:w-full"></span>
            </a>
            <a
              href="#contact"
              className="text-muted-foreground hover:text-blue-700 transition-colors duration-200 relative group"
            >
              Contact
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-600 transition-all duration-300 group-hover:w-full"></span>
            </a>
          </nav>
          <div className="flex gap-3 items-center">
            <LanguageToggle />
            <ThemeToggle />
            <Button asChild variant="outline" className="hover-lift bg-transparent">
              <Link href="/auth/signin">Se connecter</Link>
            </Button>
            <Button
              asChild
              className="bg-gradient-to-r from-blue-600 via-blue-500 to-red-600 hover:opacity-90 btn-modern"
            >
              <Link href="/auth/signup">Créer un compte</Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="bg-gradient-to-br from-blue-50 via-blue-100/40 to-background dark:from-blue-950/20 dark:via-blue-900/20 dark:to-background relative overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <div
            className="absolute inset-0 bg-blue-100/25"
            style={{
              backgroundImage: "radial-gradient(circle at 2px 2px, rgba(37, 99, 235, 0.18) 1px, transparent 0)",
              backgroundSize: "40px 40px",
            }}
          ></div>
        </div>
        <div className="container hero grid gap-12 md:grid-cols-2 items-center relative">
          <div className="space-y-8 animate-fade-in-up">
            <Badge className="bg-gradient-to-r from-blue-100 to-red-100 text-blue-700 dark:text-blue-400 hover:from-blue-200 hover:to-red-200 transition-all duration-300 modern-shadow">
              ✨ Nouveau • Suivi en temps réel
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold leading-tight">
              <span className="gradient-text">Livraison express</span>
              <br />
              partout au Maroc
            </h1>
            <p className="text-lg text-muted-foreground max-w-prose leading-relaxed">
              Créez vos livraisons entre villes marocaines, payez en ligne et suivez vos colis à chaque étape. Tizla
              Delivery révolutionne l'expédition au Maroc.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button
                asChild
                className="bg-gradient-to-r from-blue-600 via-blue-500 to-red-600 hover:from-blue-700 hover:to-red-700 btn-modern text-lg px-8 py-6 h-auto"
              >
                <Link href="/auth/signup">Commencer maintenant</Link>
              </Button>
              <Button asChild variant="outline" className="hover-lift text-lg px-8 py-6 h-auto bg-transparent">
                <Link href="#how">Voir comment ça marche</Link>
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-8 text-sm">
              <div className="flex items-center gap-3 group">
                <div className="p-2 rounded-full bg-blue-100 group-hover:bg-blue-200 transition-colors duration-200">
                  <ShieldCheck className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                </div>
                <span className="font-medium">Assuré</span>
              </div>
              <div className="flex items-center gap-3 group">
                <div className="p-2 rounded-full bg-blue-100 group-hover:bg-blue-200 transition-colors duration-200">
                  <Clock className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                </div>
                <span className="font-medium">Rapide</span>
              </div>
              <div className="flex items-center gap-3 group">
                <div className="p-2 rounded-full bg-blue-100 group-hover:bg-blue-200 transition-colors duration-200">
                  <CreditCard className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                </div>
                <span className="font-medium">Paiement sécurisé</span>
              </div>
            </div>
            <div className="pt-4">
              <div className="p-6 rounded-2xl glass-effect modern-shadow-lg">
                <div className="space-y-3">
                  <h3 className="font-semibold text-tizla-dark flex items-center gap-2">
                    <Package className="h-5 w-5 text-blue-600" />
                    Suivre mon colis
                  </h3>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Entrez votre code de suivi (TIZ-XXXXXX)"
                      value={trackingCode}
                      onChange={(e) => setTrackingCode(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && handleTrackOrder()}
                      className="flex-1"
                    />
                    <Button
                      onClick={handleTrackOrder}
                      className="bg-gradient-to-r from-blue-600 to-red-600 hover:opacity-90"
                    >
                      <Search className="h-4 w-4 mr-2" />
                      Suivre
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Entrez le code de suivi reçu par email ou SMS pour localiser votre colis en temps réel
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="relative animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
            <div className="absolute -inset-4 bg-gradient-to-r from-blue-400 to-red-400 rounded-2xl blur-2xl opacity-20"></div>
            <NextImage
              src={heroImg}
              alt="Illustration livraison moderne"
              width={640}
              height={420}
              className="w-full h-auto rounded-2xl modern-shadow-lg relative"
            />
          </div>
        </div>
      </section>

      <section className="container pb-16">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Truck, title: "Ramassage & dépôt", desc: "Prise en charge flexible", color: "green" },
            { icon: MapPin, title: "Suivi précis", desc: "Carte temps réel", color: "green" },
            { icon: ShieldCheck, title: "Sécurisé", desc: "Assurance & contrôle", color: "green" },
            { icon: Clock, title: "Express", desc: "Jour-même possible", color: "green" },
          ].map((f, index) => {
            const Icon = f.icon
            return (
              <Card
                key={f.title}
                className="hover-lift modern-shadow group animate-fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardHeader className="py-6">
                  <div
                    className="h-12 w-12 rounded-xl bg-blue-100 text-blue-700 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-lg mt-3 group-hover:text-blue-700 transition-colors duration-200">
                    {f.title}
                  </CardTitle>
                  <CardDescription className="text-base">{f.desc}</CardDescription>
                </CardHeader>
              </Card>
            )
          })}
        </div>
      </section>

      {/* Comment ça marche */}
      <section id="how" className="container hero">
        <div className="text-center mb-16 animate-fade-in-up">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            <span className="gradient-text">Comment ça marche ?</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Un processus simple et transparent en 3 étapes pour vos livraisons
          </p>
        </div>
        <div className="grid-3">
          {[
            {
              icon: Box,
              title: "1. Créez la livraison",
              desc: "Choisissez villes d'envoi et réception, adresses exactes et type de colis.",
              color: "green",
            },
            {
              icon: CreditCard,
              title: "2. Payez en ligne",
              desc: "Paiement sécurisé en MAD avec facture instantanée et confirmation.",
              color: "green",
            },
            {
              icon: Truck,
              title: "3. Suivez en temps réel",
              desc: "Carte interactive, notifications push et preuve de dépôt digitale.",
              color: "green",
            },
          ].map((s, index) => (
            <Card
              className="hover-lift modern-shadow-lg group animate-fade-in-up"
              key={s.title}
              style={{ animationDelay: `${index * 0.2}s` }}
            >
              <CardHeader className="items-start py-8">
                <div
                  className="h-16 w-16 rounded-2xl bg-blue-100 text-blue-700 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 mb-4 mx-auto"
                >
                  <s.icon className="h-8 w-8" />
                </div>
                <CardTitle className="text-xl mt-2 group-hover:text-blue-700 transition-colors duration-200">
                  {s.title}
                </CardTitle>
                <CardDescription className="text-base leading-relaxed">{s.desc}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      {/* Simplified background pattern for mobile section */}
      <section className="bg-gradient-to-br from-blue-50/60 via-blue-100/40 to-blue-50/60 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div
            className="absolute inset-0 bg-blue-100/30"
            style={{
              backgroundImage:
                "linear-gradient(45deg, rgba(16, 185, 129, 0.12) 25%, transparent 25%), linear-gradient(-45deg, rgba(16, 185, 129, 0.12) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(16, 185, 129, 0.12) 75%), linear-gradient(-45deg, transparent 75%, rgba(16, 185, 129, 0.12) 75%)",
              backgroundSize: "60px 60px",
              backgroundPosition: "0 0, 0 30px, 30px -30px, -30px 0px",
            }}
          ></div>
        </div>
        <div className="container hero text-center relative">
          <div className="animate-fade-in-up">
            <div className="relative inline-block">
              <div className="absolute -inset-8 bg-gradient-to-r from-blue-400 to-red-400 rounded-3xl blur-3xl opacity-20"></div>
              <NextImage
                src={mobileMockup}
                alt="Aperçu application mobile"
                width={420}
                height={520}
                className="w-auto h-auto rounded-3xl modern-shadow-lg bg-white dark:bg-slate-950 relative hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="mt-8">
              <h3 className="text-2xl font-bold gradient-text mb-2">Application mobile intuitive</h3>
              <p className="text-lg text-muted-foreground">
                Gérez vos livraisons depuis votre téléphone avec une interface moderne
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="features" className="container hero">
        <div className="text-center mb-16 animate-fade-in-up">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            <span className="gradient-text">Nos services</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Une gamme complète de services pour tous vos besoins de livraison
          </p>
        </div>
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Package,
              title: "Colis & documents",
              desc: "Du pli urgent au carton volumineux, nous gérons tout",
              color: "green",
            },
            {
              icon: Handshake,
              title: "Preuve de livraison",
              desc: "Signature électronique et photo de confirmation",
              color: "green",
            },
            {
              icon: MapPin,
              title: "Itinéraire optimisé",
              desc: "Retrait et dépôt coordonnés pour plus d'efficacité",
              color: "green",
            },
            {
              icon: ShieldCheck,
              title: "Assurance & qualité",
              desc: "Votre colis entre de bonnes mains, garanti",
              color: "green",
            },
          ].map((f, index) => (
            <Card
              key={f.title}
              className="hover-lift modern-shadow-lg group animate-fade-in-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <CardHeader className="py-8">
                <div
                  className="h-14 w-14 rounded-2xl bg-blue-100 text-blue-700 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 mb-4 mx-auto"
                >
                  <f.icon className="h-7 w-7" />
                </div>
                <CardTitle className="text-lg mt-2 group-hover:text-blue-700 transition-colors duration-200">
                  {f.title}
                </CardTitle>
                <CardDescription className="text-base leading-relaxed">{f.desc}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      {/* Grande carte */}
      <section className="container hero">
        <Card className="hover-lift modern-shadow-lg overflow-hidden animate-fade-in-up">
          <CardHeader className="py-8">
            <CardTitle className="text-2xl gradient-text">Suivi en temps réel sur la carte</CardTitle>
            <CardDescription className="text-lg">
              Visualisez le trajet complet et les étapes clés de votre livraison en direct
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/15 to-red-500/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <NextImage
                src={Map}
                alt="Carte de suivi en temps réel"
                width={1280}
                height={420}
                className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Programme de parrainage */}
      <section className="bg-gradient-to-br from-blue-50 via-blue-100/40 to-background relative overflow-hidden">
        <div className="container py-20">
          <div className="text-center mb-16 animate-fade-in-up">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="gradient-text">Programme de parrainage</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Partagez Tizla Delivery avec vos proches et gagnez des récompenses
            </p>
          </div>
          <div className="max-w-4xl mx-auto">
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { step: "1", title: "Invitez vos proches", desc: "Partagez votre lien de parrainage unique" },
                { step: "2", title: "Ils s'inscrivent", desc: "Votre ami crée un compte et effectue une livraison" },
                { step: "3", title: "Gagnez des points", desc: "Recevez des points bonus sur votre compte" },
              ].map((item) => (
                <div key={item.step} className="text-center p-6 glass-effect rounded-2xl modern-shadow">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-red-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                    {item.step}
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                  <p className="text-muted-foreground text-sm">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Premium Features Section */}

      <footer id="contact" className="border-t bg-gradient-to-br from-muted/50 to-background">
        <div className="container py-16 grid gap-8 md:grid-cols-4 text-sm">
          <div className="space-y-4">
            <div className="font-bold text-xl gradient-text">Tizla Delivery</div>
            <p className="text-muted-foreground leading-relaxed">La solution moderne pour vos livraisons au Maroc</p>
            <div className="space-y-2">
              <p className="text-muted-foreground hover:text-blue-700 transition-colors duration-200">
                contact@tizla.ma
              </p>
              <p className="text-muted-foreground hover:text-blue-700 transition-colors duration-200">
                +212 6 XX XX XX XX
              </p>
            </div>
            {/* Language selector */}
            <div className="flex items-center gap-2 pt-2">
              <Globe className="h-4 w-4 text-muted-foreground" />
              <select className="bg-transparent text-sm text-muted-foreground border-none outline-none cursor-pointer">
                <option value="fr">Français</option>
                <option value="ar">العربية</option>
              </select>
            </div>
          </div>
          <div>
            <div className="font-semibold mb-4">Produit</div>
            <ul className="space-y-3 text-muted-foreground">
              <li>
                <a className="hover:text-emerald-700 transition-colors duration-200" href="#features">
                  Fonctionnalités
                </a>
              </li>
              <li>
                <Link className="hover:text-emerald-700 transition-colors duration-200" href="/auth/signin">
                  Connexion
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <div className="font-semibold mb-4">Légal</div>
            <ul className="space-y-3 text-muted-foreground">
              <li>
                <a className="hover:text-emerald-700 transition-colors duration-200" href="#">
                  Confidentialité
                </a>
              </li>
              <li>
                <a className="hover:text-emerald-700 transition-colors duration-200" href="#">
                  Conditions
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t py-6 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Tizla Delivery. Tous droits réservés. Fait avec ❤️ au Maroc</p>
        </div>
      </footer>

    </main>
  )
}