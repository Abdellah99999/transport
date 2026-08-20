"use client"

import { useState, useEffect, useRef } from "react"
import { Html5Qrcode } from "html5-qrcode"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { X, Camera } from "lucide-react"

interface QrScannerProps {
  onScan: (decodedText: string) => void
  onClose: () => void
}

export default function QrScanner({ onScan, onClose }: QrScannerProps) {
  const [isScanning, setIsScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const scannerInitialized = useRef(false)

  useEffect(() => {
    return () => {
      // Cleanup scanner on unmount
      if (scannerRef.current && scannerInitialized.current) {
        scannerRef.current
          .stop()
          .then(() => {
            scannerRef.current?.clear()
          })
          .catch((err) => console.error("Failed to stop scanner:", err))
      }
    }
  }, [])

  const startScanning = async () => {
    try {
      setError(null)
      setIsScanning(true)

      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode("qr-reader")
      }

      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
      }

      await scannerRef.current.start(
        { facingMode: "environment" },
        config,
        (decodedText) => {
          // Success callback
          onScan(decodedText)
          stopScanning()
        },
        (errorMessage) => {
          // Error callback (ignore frequent scan errors)
        }
      )

      scannerInitialized.current = true
    } catch (err: any) {
      setError(err.message || "Impossible d'accéder à la caméra")
      setIsScanning(false)
    }
  }

  const stopScanning = async () => {
    if (scannerRef.current && scannerInitialized.current) {
      try {
        await scannerRef.current.stop()
        scannerRef.current.clear()
        scannerInitialized.current = false
      } catch (err) {
        console.error("Failed to stop scanner:", err)
      }
    }
    setIsScanning(false)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Scanner QR Code</CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                stopScanning()
                onClose()
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <CardDescription>Positionnez le QR code devant la caméra</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
              {error}
            </div>
          )}

          <div
            id="qr-reader"
            className="w-full rounded-lg overflow-hidden"
            style={{ minHeight: isScanning ? "300px" : "0" }}
          />

          {!isScanning ? (
            <Button className="w-full bg-tizla-blue hover:bg-tizla-blue/90" onClick={startScanning}>
              <Camera className="w-4 h-4 mr-2" />
              Démarrer le scan
            </Button>
          ) : (
            <Button variant="outline" className="w-full" onClick={stopScanning}>
              Arrêter le scan
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
