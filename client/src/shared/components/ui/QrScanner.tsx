import React, { useCallback, useRef, useState } from "react"
import { Camera as CameraIcon, CameraOff, RefreshCw, Upload, Zap, ZapOff } from "lucide-react"
import { toast } from "sonner"
import { Camera, type CameraVideoState } from "@/shared/components/ui/Camera"
import { decodeQrFromFile, useQrScanner } from "@/shared/hooks/useQrScanner"

export interface QrScannerProps {
  onScanSuccess: (decodedText: string) => void
  isProcessing?: boolean
  className?: string
}

const noop = async () => {}

/**
 * QR code scanner built on top of the reusable `Camera` component and `useQrScanner` hook.
 */
export const QrScanner: React.FC<QrScannerProps> = ({
  onScanSuccess,
  isProcessing = false,
  className = "",
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [isCameraEnabled, setIsCameraEnabled] = useState(false)
  const [isDecodingFile, setIsDecodingFile] = useState(false)
  const [videoState, setVideoState] = useState<CameraVideoState>({
    videoElement: null,
    isActive: false,
    isInitializing: false,
    isFrontCamera: false,
    isTorchSupported: false,
    isTorchOn: false,
    toggleTorch: noop,
  })

  const handleVideoStateChange = useCallback((nextState: CameraVideoState) => {
    setVideoState(nextState)
  }, [])

  const { triggerDecodedText } = useQrScanner({
    videoElement: videoState.videoElement,
    isActive: isCameraEnabled && videoState.isActive,
    isPaused: isProcessing || isDecodingFile,
    onScanSuccess,
  })

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsDecodingFile(true)
    try {
      const decoded = await decodeQrFromFile(file)
      if (decoded) {
        triggerDecodedText(decoded)
      } else {
        toast.error("Could not find a valid QR code in the uploaded image")
      }
    } catch {
      toast.error("Could not process the uploaded image")
    } finally {
      setIsDecodingFile(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  return (
    <div className={`w-full min-w-0 flex flex-col space-y-3.5 sm:space-y-4 ${className}`}>
      <Camera
        variant="inline"
        enabled={isCameraEnabled}
        onEnabledChange={setIsCameraEnabled}
        idealResolution={{ width: 1280, height: 720 }}
        showCaptureControls={false}
        onVideoStateChange={handleVideoStateChange}
        idleOverlay={
          <div className="absolute inset-0 bg-slate-950 p-5 sm:p-6 flex flex-col items-center justify-center text-center space-y-4 z-20">
            <div className="h-14 w-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <CameraOff className="h-6 w-6 text-primary" />
            </div>
            <div className="space-y-1.5 max-w-xs">
              <p className="text-sm sm:text-base font-bold text-slate-100">QR Gate Scanner Ready</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Start the camera to scan a customer&apos;s QR admit pass, or upload a QR image
                below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCameraEnabled(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-bold hover:opacity-90 transition-all flex items-center gap-2 cursor-pointer shadow-md"
            >
              <CameraIcon className="h-4 w-4" />
              Start Camera Scanner
            </button>
          </div>
        }
        overlay={
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 p-4">
            <div className="w-44 h-44 sm:w-56 sm:h-56 rounded-3xl relative flex items-center justify-center shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]">
              <div className="absolute top-0 left-0 w-7 h-7 sm:w-9 sm:h-9 border-t-4 border-l-4 border-primary rounded-tl-2xl drop-shadow-md" />
              <div className="absolute top-0 right-0 w-7 h-7 sm:w-9 sm:h-9 border-t-4 border-r-4 border-primary rounded-tr-2xl drop-shadow-md" />
              <div className="absolute bottom-0 left-0 w-7 h-7 sm:w-9 sm:h-9 border-b-4 border-l-4 border-primary rounded-bl-2xl drop-shadow-md" />
              <div className="absolute bottom-0 right-0 w-7 h-7 sm:w-9 sm:h-9 border-b-4 border-r-4 border-primary rounded-br-2xl drop-shadow-md" />
              <div className="w-[88%] h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent shadow-lg shadow-primary/60 animate-pulse" />
            </div>
          </div>
        }
        errorActions={
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-primary" /> Upload QR Image
          </button>
        }
        statusOverlay={
          (isProcessing || isDecodingFile) && (
            <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex flex-col items-center justify-center space-y-2 z-30">
              <RefreshCw className="h-8 w-8 text-primary animate-spin" />
              <span className="text-xs font-bold text-slate-200">
                {isDecodingFile ? "Reading QR Image..." : "Validating Admit Pass..."}
              </span>
            </div>
          )
        }
      />

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsCameraEnabled((prev) => !prev)}
            className={`min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-xl border flex items-center gap-2 text-xs font-semibold cursor-pointer transition-colors ${
              isCameraEnabled
                ? "bg-destructive/10 hover:bg-destructive/20 text-destructive border-destructive/30"
                : "bg-primary/10 hover:bg-primary/20 text-primary border-primary/30"
            }`}
          >
            {isCameraEnabled ? (
              <CameraOff className="h-4 w-4" />
            ) : (
              <CameraIcon className="h-4 w-4" />
            )}
            <span>{isCameraEnabled ? "Stop Camera" : "Start Camera"}</span>
          </button>

          {isCameraEnabled && videoState.isTorchSupported && (
            <button
              type="button"
              onClick={() => void videoState.toggleTorch()}
              className={`min-h-[44px] sm:min-h-0 px-3 py-2.5 rounded-xl border flex items-center gap-2 text-xs font-semibold cursor-pointer transition-colors ${
                videoState.isTorchOn
                  ? "bg-warning/20 text-warning border-warning/40"
                  : "bg-muted hover:bg-muted/80 text-foreground border-border"
              }`}
              title={videoState.isTorchOn ? "Turn off flash" : "Turn on flash"}
              aria-label={videoState.isTorchOn ? "Turn off flash" : "Turn on flash"}
            >
              {videoState.isTorchOn ? (
                <Zap className="h-4 w-4 text-warning fill-warning" />
              ) : (
                <ZapOff className="h-4 w-4" />
              )}
              <span>Flash</span>
            </button>
          )}
        </div>

        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-xl bg-muted hover:bg-muted/80 text-foreground border border-border flex items-center gap-2 text-xs font-semibold cursor-pointer transition-colors"
        >
          <Upload className="h-4 w-4 text-primary" />
          <span>Upload Image</span>
        </button>
      </div>
    </div>
  )
}

export default QrScanner
