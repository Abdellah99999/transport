"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Upload, Download, FileSpreadsheet, AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react"

export function BulkImportModal({ onImportSuccess }: { onImportSuccess?: () => void }) {
  const [isOpen, setIsOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [importResult, setImportResult] = useState<any>(null)

  const downloadSampleCsv = () => {
    const csvContent = `recipient_name,phone,city,address,package_description,cod_amount,weight_kg
Hassan Benali,+212612345678,Casablanca,23 Rue Jura Maarif,Montre Homme Luxe,450,1.2
Samira Alami,0623456789,Rabat,15 Avenue Fal Ould Oumeir Agdal,Robe Caftan Soie,600,0.8
Mehdi Tazi,+212634567890,Marrakech,Gueliz Boulevard Zerktouni,Chaussures Cuir,350,1.5`

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.setAttribute("href", url)
    link.setAttribute("download", "modele_import_colis_tizla.csv")
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
      setImportResult(null)
    }
  }

  const handleUpload = async () => {
    if (!file) return
    setIsProcessing(true)

    try {
      const text = await file.text()
      const lines = text.split("\n").filter((l) => l.trim().length > 0)
      const headers = lines[0].split(",").map((h) => h.trim())

      const rows = []
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(",").map((v) => v.trim())
        if (values.length >= 4) {
          rows.push({
            recipient_name: values[0] || "",
            phone: values[1] || "",
            city: values[2] || "",
            address: values[3] || "",
            package_description: values[4] || "Colis",
            cod_amount: Number(values[5]) || 0,
            weight_kg: Number(values[6]) || 1.0,
          })
        }
      }

      const res = await fetch("/api/orders/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows, auto_confirm: false }),
      })

      const data = await res.json()
      setImportResult(data)
      if (data.success && onImportSuccess) {
        onImportSuccess()
      }
    } catch (err) {
      console.error("[Bulk Import] Parsing error:", err)
      setImportResult({ success: false, message: "Erreur lors de la lecture du fichier CSV" })
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="bg-white hover:bg-slate-50 text-slate-800 border-slate-300">
          <FileSpreadsheet className="w-4 h-4 mr-2 text-emerald-600" />
          Import Excel / CSV
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-2xl bg-white">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <Upload className="w-5 h-5 text-blue-600" />
            Importation de Colis en Masse
          </DialogTitle>
          <DialogDescription>
            Importez des centaines de commandes en quelques secondes via un fichier CSV ou Excel.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          <div className="flex items-center justify-between p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl">
            <div>
              <p className="text-sm font-semibold text-blue-900">Modèle officiel d'importation</p>
              <p className="text-xs text-blue-700">Colonnes obligatoires : Nom, Téléphone (+212), Ville, Adresse, COD</p>
            </div>
            <Button size="sm" variant="outline" onClick={downloadSampleCsv} className="bg-white text-blue-700 border-blue-300">
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Télécharger Modèle
            </Button>
          </div>

          <div className="border-2 border-dashed border-slate-200 hover:border-blue-400 transition rounded-xl p-6 text-center bg-slate-50/50">
            <input
              type="file"
              id="csv-file-input"
              accept=".csv, .txt, .xlsx"
              onChange={handleFileChange}
              className="hidden"
            />
            <label htmlFor="csv-file-input" className="cursor-pointer space-y-2 block">
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                {file ? file.name : "Cliquez pour sélectionner un fichier CSV"}
              </p>
              <p className="text-xs text-slate-500">Format .csv (UTF-8) avec en-têtes</p>
            </label>
          </div>

          {importResult && (
            <div className={`p-4 rounded-xl border ${importResult.success ? "bg-emerald-50 border-emerald-200" : "bg-rose-50 border-rose-200"}`}>
              <div className="flex items-center gap-2 mb-2">
                {importResult.success ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                )}
                <p className="text-sm font-bold text-slate-900">{importResult.message}</p>
              </div>

              {importResult.errors && importResult.errors.length > 0 && (
                <div className="mt-3 max-h-40 overflow-y-auto space-y-1 text-xs">
                  <p className="font-semibold text-rose-800">Détails des anomalies :</p>
                  {importResult.errors.map((e: any, idx: number) => (
                    <div key={idx} className="p-1.5 bg-white/80 rounded border border-rose-200 text-rose-700">
                      Ligne {e.row} : <strong>{e.field}</strong> — {e.error}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Fermer
            </Button>
            <Button
              onClick={handleUpload}
              disabled={!file || isProcessing}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Traitement en cours...
                </>
              ) : (
                "Lancer l'importation"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
