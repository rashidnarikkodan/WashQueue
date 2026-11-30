import React, { useCallback, useEffect, useRef, useState } from "react"
import {
  AlertTriangle,
  Camera as CameraIcon,
  Check,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SwitchCamera,
  X,
  Zap,
  ZapOff,
} from "lucide-react"
import { toast } from "sonner"
import { drawRotatedFrame, type CameraRotation } from "@/shared/utils/cameraFrame"

export type { CameraRotation }
export type CameraFacingMode = "environment" | "user"
export type CameraVariant = "modal" | "inline"

interface CameraDevice {
  id: string
  label: string
}

export interface CameraVideoState {
  videoElement: HTMLVideoElement | null
  isActive: boolean
  isInitializing: boolean
  rotation: CameraRotation
  isFrontCamera: boolean
}

export interface CameraProps {
  /** Render as a fullscreen modal dialog or an inline viewport. Defaults to "inline". */
  variant?: CameraVariant
  /** Controlled enabled state. When omitted, uses `defaultEnabled`. */
  enabled?: boolean
  /** Initial enabled state when uncontrolled. Defaults to `true`. */
  defaultEnabled?: boolean
  /** Called when internal lifecycle events (such as page hide) change enabled state. */
  onEnabledChange?: (enabled: boolean) => void
  /** Initial facing mode. Defaults to "environment" (rear camera). */
  initialFacingMode?: CameraFacingMode
  /** Ideal video resolution constraints. Defaults to 1920x1080 when capturing photos, 1280x720 otherwise. */
  idealResolution?: { width: number; height: number }
  title?: string
  subtitle?: string
  /** Called with the captured JPEG File when the user confirms a captured photo. */
  onCapture?: (file: File) => void
  /** Show shutter / retake / use-photo controls. Defaults to `Boolean(onCapture)`. */
  showCaptureControls?: boolean
  onClose?: () => void
  /** Notifies consumers (such as scanners) whenever the video element or stream state changes. */
  onVideoStateChange?: (state: CameraVideoState) => void
  /** Overlay rendered above the live video when camera is active (e.g. framing guides). */
  overlay?: React.ReactNode
  /** Overlay rendered when camera is disabled/stopped (`enabled === false`). */
  idleOverlay?: React.ReactNode
  /** Overlay rendered above the viewport during external async work (e.g. processing). */
  statusOverlay?: React.ReactNode
  /** Extra action buttons rendered alongside "Retry Camera" on camera errors. */
  errorActions?: React.ReactNode
  className?: string
}

const MAX_DIMENSION = 1280
const JPEG_QUALITY = 0.7

/**
 * General-purpose reusable camera component.
 * Handles permissions, stream lifecycle, front/rear switching, automatic front-camera
 * preview mirroring (without mirroring captured images), rotation, torch, and photo capture.
 */
export const Camera: React.FC<CameraProps> = ({
  variant = "inline",
  enabled,
  defaultEnabled = true,
  onEnabledChange,
  initialFacingMode = "environment",
  idealResolution,
  title = "Camera",
  subtitle,
  onCapture,
  showCaptureControls = Boolean(onCapture),
  onClose,
  onVideoStateChange,
  overlay,
  idleOverlay,
  statusOverlay,
  errorActions,
  className = "",
}) => {
  const isControlled = enabled !== undefined
  const [internalEnabled, setInternalEnabled] = useState<boolean>(defaultEnabled)
  const isCameraEnabled = isControlled ? enabled : internalEnabled

  const setCameraEnabled = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalEnabled(next)
      onEnabledChange?.(next)
    },
    [isControlled, onEnabledChange]
  )

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const isMountedRef = useRef<boolean>(true)

  const [cameras, setCameras] = useState<CameraDevice[]>([])
  const [selectedCameraId, setSelectedCameraId] = useState<string>("")
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false)
  const [isInitializing, setIsInitializing] = useState<boolean>(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [facingMode, setFacingMode] = useState<CameraFacingMode>(initialFacingMode)
  const [resolvedFacingMode, setResolvedFacingMode] = useState<CameraFacingMode>(initialFacingMode)
  const [rotation, setRotation] = useState<CameraRotation>(0)
  const [isTorchSupported, setIsTorchSupported] = useState<boolean>(false)
  const [isTorchOn, setIsTorchOn] = useState<boolean>(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [capturedFile, setCapturedFile] = useState<File | null>(null)

  const isFrontCamera = resolvedFacingMode === "user"
  const idealWidth = idealResolution?.width ?? (showCaptureControls ? 1920 : 1280)
  const idealHeight = idealResolution?.height ?? (showCaptureControls ? 1080 : 720)

  const stopCamera = useCallback(() => {
    if (mediaStreamRef.current) {
      try {
        mediaStreamRef.current.getTracks().forEach((track) => {
          track.stop()
          track.enabled = false
        })
      } catch {
        // Ignore stream cleanup errors
      }
      mediaStreamRef.current = null
    }

    if (videoRef.current?.srcObject) {
      try {
        const stream = videoRef.current.srcObject as MediaStream
        stream.getTracks().forEach((track) => track.stop())
        videoRef.current.srcObject = null
      } catch {
        // Ignore video element cleanup errors
      }
    }

    setIsCameraActive(false)
    setIsTorchOn(false)
  }, [])

  const startCamera = useCallback(async () => {
    if (!isMountedRef.current) return
    setCameraError(null)
    setIsInitializing(true)
    stopCamera()

    if (!navigator.mediaDevices?.getUserMedia) {
      setIsInitializing(false)
      setCameraError(
        "Camera access is unavailable in this browser or requires a secure HTTPS connection."
      )
      return
    }

    const requestStream = (videoConstraint: MediaTrackConstraints) =>
      navigator.mediaDevices.getUserMedia({ video: videoConstraint, audio: false })

    try {
      let stream: MediaStream
      const baseConstraint: MediaTrackConstraints = selectedCameraId
        ? {
            deviceId: { exact: selectedCameraId },
            width: { ideal: idealWidth },
            height: { ideal: idealHeight },
          }
        : {
            facingMode,
            width: { ideal: idealWidth },
            height: { ideal: idealHeight },
          }

      try {
        stream = await requestStream(baseConstraint)
      } catch (constraintErr: unknown) {
        const errName = (constraintErr as { name?: string })?.name
        if (
          selectedCameraId &&
          (errName === "OverconstrainedError" || errName === "NotFoundError")
        ) {
          stream = await requestStream({
            facingMode,
            width: { ideal: idealWidth },
            height: { ideal: idealHeight },
          })
        } else {
          throw constraintErr
        }
      }

      if (!isMountedRef.current) {
        stream.getTracks().forEach((track) => {
          track.stop()
          track.enabled = false
        })
        return
      }

      mediaStreamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }

      const track = stream.getVideoTracks()[0]
      if (track) {
        const capabilities = track.getCapabilities?.() as Record<string, unknown> | undefined
        setIsTorchSupported(Boolean(capabilities?.torch))

        const settings = track.getSettings?.()
        const trackFacing = settings?.facingMode
        if (trackFacing === "user" || trackFacing === "environment") {
          setResolvedFacingMode(trackFacing)
        } else {
          const lbl = track.label.toLowerCase()
          const looksFront =
            lbl.includes("front") ||
            lbl.includes("user") ||
            lbl.includes("selfie") ||
            lbl.includes("facetime")
          setResolvedFacingMode(looksFront ? "user" : facingMode)
        }
      } else {
        setIsTorchSupported(false)
        setResolvedFacingMode(facingMode)
      }

      if (navigator.mediaDevices?.enumerateDevices) {
        navigator.mediaDevices
          .enumerateDevices()
          .then((devices) => {
            if (!isMountedRef.current) return
            const videoDevices = devices
              .filter((d) => d.kind === "videoinput")
              .map((d, index) => ({ id: d.deviceId, label: d.label || `Camera ${index + 1}` }))
            setCameras(videoDevices)
          })
          .catch(() => {})
      }

      setIsCameraActive(true)
      setIsInitializing(false)
    } catch (err: unknown) {
      console.error("Camera stream error:", err)
      stopCamera()
      setIsInitializing(false)

      const errorObj = err as { name?: string; message?: string }
      if (errorObj?.name === "NotAllowedError" || errorObj?.name === "PermissionDeniedError") {
        setCameraError(
          "Camera permission denied. Please allow camera access in your browser settings."
        )
      } else if (errorObj?.name === "NotFoundError" || errorObj?.name === "DevicesNotFoundError") {
        setCameraError("No camera hardware detected on this device.")
      } else if (errorObj?.name === "NotReadableError") {
        setCameraError("Camera is currently being used by another application.")
      } else {
        setCameraError(errorObj?.message || "Failed to initialize camera.")
      }
    }
  }, [facingMode, idealHeight, idealWidth, selectedCameraId, stopCamera])

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      stopCamera()
    }
  }, [stopCamera])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  useEffect(() => {
    const handlePageHide = () => {
      stopCamera()
      setCameraEnabled(false)
    }
    const handleVisibilityChange = () => {
      if (document.hidden) handlePageHide()
    }

    window.addEventListener("pagehide", handlePageHide)
    window.addEventListener("beforeunload", handlePageHide)
    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      window.removeEventListener("pagehide", handlePageHide)
      window.removeEventListener("beforeunload", handlePageHide)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      stopCamera()
    }
  }, [setCameraEnabled, stopCamera])

  useEffect(() => {
    if (!isCameraEnabled) {
      return
    }
    let ignore = false
    void Promise.resolve().then(async () => {
      if (ignore) return
      await startCamera()
    })
    return () => {
      ignore = true
      stopCamera()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCameraEnabled, selectedCameraId, facingMode])

  useEffect(() => {
    onVideoStateChange?.({
      videoElement: videoRef.current,
      isActive: isCameraActive,
      isInitializing,
      rotation,
      isFrontCamera,
    })
  }, [isCameraActive, isFrontCamera, isInitializing, onVideoStateChange, rotation])

  const toggleFacingMode = () => {
    const nextMode: CameraFacingMode = facingMode === "environment" ? "user" : "environment"
    setFacingMode(nextMode)
    setResolvedFacingMode(nextMode)
    setRotation(0)

    const currentDeviceId =
      mediaStreamRef.current?.getVideoTracks()[0]?.getSettings?.()?.deviceId || selectedCameraId

    if (cameras.length > 1) {
      const match = cameras.find((c) => {
        const lbl = c.label.toLowerCase()
        if (nextMode === "environment") {
          return lbl.includes("back") || lbl.includes("environment") || lbl.includes("rear")
        }
        return (
          lbl.includes("front") ||
          lbl.includes("user") ||
          lbl.includes("selfie") ||
          lbl.includes("facetime")
        )
      })
      if (match) {
        setSelectedCameraId(match.id)
      } else {
        const other = cameras.find((c) => c.id !== currentDeviceId)
        setSelectedCameraId(other?.id || "")
      }
    } else {
      setSelectedCameraId("")
    }
  }

  const toggleTorch = async () => {
    if (!isTorchSupported || !mediaStreamRef.current) return
    try {
      const nextState = !isTorchOn
      const track = mediaStreamRef.current.getVideoTracks()[0] as
        | (MediaStreamTrack & {
            applyConstraints?: (constraints: MediaTrackConstraints) => Promise<void>
          })
        | undefined
      if (track?.applyConstraints) {
        await track.applyConstraints({
          advanced: [{ torch: nextState } as unknown as MediaTrackConstraintSet],
        })
        setIsTorchOn(nextState)
      }
    } catch {
      toast.error("Torch control is not supported by your camera hardware")
    }
  }

  const handleRotate = () => {
    setRotation((prev) => ((prev + 90) % 360) as CameraRotation)
  }

  const handleShutter = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth || !video.videoHeight) return

    // Draw raw unmirrored video frame so captured images preserve original orientation.
    const canvas = drawRotatedFrame(
      video,
      video.videoWidth,
      video.videoHeight,
      rotation,
      MAX_DIMENSION
    )
    if (!canvas) {
      toast.error("Failed to capture photo")
      return
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          toast.error("Failed to encode photo")
          return
        }
        const file = new File([blob], `vehicle-photo-${Date.now()}.jpg`, {
          type: "image/jpeg",
        })
        setCapturedFile(file)
        setPreviewUrl(URL.createObjectURL(file))
      },
      "image/jpeg",
      JPEG_QUALITY
    )
  }

  const handleRetake = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    setCapturedFile(null)
  }

  const handleUsePhoto = () => {
    if (capturedFile && onCapture) {
      onCapture(capturedFile)
    }
  }

  // On mobile, rear camera defaults to horizontal landscape framing; front camera uses portrait/selfie framing.
  const viewportAspectClass = isFrontCamera
    ? "aspect-[3/4] sm:aspect-[4/3]"
    : "aspect-video sm:aspect-[4/3]"

  // Mirror preview horizontally only when the active camera is the front camera.
  const videoTransform = `${isFrontCamera ? "scaleX(-1) " : ""}rotate(${rotation}deg)`

  const viewport = (
    <div
      className={`relative w-full ${viewportAspectClass} rounded-2xl sm:rounded-3xl bg-black border border-border overflow-hidden flex flex-col items-center justify-center shadow-lg`}
    >
      {previewUrl ? (
        <img
          src={previewUrl}
          alt="Captured preview"
          className="w-full h-full object-contain bg-black"
        />
      ) : (
        <video
          ref={videoRef}
          playsInline
          autoPlay
          muted
          style={{ transform: videoTransform }}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-200"
        />
      )}

      {!isCameraEnabled && idleOverlay}

      {isCameraEnabled && isCameraActive && !isInitializing && !previewUrl && overlay}

      {!previewUrl && isCameraEnabled && (
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
          {isTorchSupported && (
            <button
              type="button"
              onClick={toggleTorch}
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full backdrop-blur-md border transition-all cursor-pointer ${
                isTorchOn
                  ? "bg-amber-500/30 text-amber-300 border-amber-400/50"
                  : "bg-black/55 text-white border-white/15 hover:bg-black/75"
              }`}
              title={isTorchOn ? "Turn off flashlight" : "Turn on flashlight"}
              aria-label={isTorchOn ? "Turn off flashlight" : "Turn on flashlight"}
            >
              {isTorchOn ? (
                <Zap className="h-4 w-4 text-amber-300 fill-amber-300" />
              ) : (
                <ZapOff className="h-4 w-4 opacity-80" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleRotate}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-black/55 text-white border border-white/15 hover:bg-black/75 backdrop-blur-md transition-all cursor-pointer"
            title="Rotate / tilt camera 90°"
            aria-label="Rotate camera 90 degrees"
          >
            <RotateCw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleFacingMode}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-black/55 text-white border border-white/15 hover:bg-black/75 backdrop-blur-md transition-all cursor-pointer"
            title="Switch front/back camera"
            aria-label="Switch front/back camera"
          >
            <SwitchCamera className="h-4 w-4" />
          </button>
        </div>
      )}

      {isCameraEnabled && isInitializing && !previewUrl && (
        <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-center text-white space-y-3 p-6 text-center">
          <RefreshCw className="h-8 w-8 text-primary animate-spin" />
          <p className="text-xs font-semibold text-white/90">Opening camera...</p>
        </div>
      )}

      {isCameraEnabled && cameraError && (
        <div className="absolute inset-0 z-30 bg-black/95 p-5 sm:p-6 flex flex-col items-center justify-center text-center space-y-3.5">
          <div className="h-11 w-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          </div>
          <p className="text-xs sm:text-sm font-medium text-slate-200 max-w-xs leading-relaxed">
            {cameraError}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => startCamera()}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry Camera
            </button>
            {errorActions}
          </div>
        </div>
      )}

      {statusOverlay}
    </div>
  )

  const captureControls = showCaptureControls && (
    <div className="flex items-center justify-center gap-3">
      {previewUrl ? (
        <>
          <button
            type="button"
            onClick={handleRetake}
            className="px-5 py-3 rounded-2xl bg-muted hover:bg-muted/80 text-foreground font-bold text-sm transition-colors border border-border cursor-pointer flex items-center gap-2"
          >
            <RotateCcw className="h-4 w-4" /> Retake
          </button>
          <button
            type="button"
            onClick={handleUsePhoto}
            className="px-6 py-3 rounded-2xl bg-primary text-primary-foreground font-extrabold text-sm hover:opacity-90 transition-all shadow-md cursor-pointer flex items-center gap-2"
          >
            <Check className="h-4 w-4" /> Use Photo
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={handleShutter}
          disabled={!isCameraActive || isInitializing}
          className="h-16 w-16 rounded-full bg-primary text-primary-foreground shadow-lg hover:opacity-90 disabled:opacity-40 transition-all cursor-pointer flex items-center justify-center border-4 border-primary/30"
          title="Take photo"
        >
          <CameraIcon className="h-6 w-6" />
        </button>
      )}
    </div>
  )

  if (variant === "modal") {
    return (
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
        <div
          className={`w-full max-w-2xl bg-card text-card-foreground border border-border rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 ${className}`}
        >
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border shrink-0">
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold uppercase tracking-widest text-foreground truncate">
                {title}
              </h3>
              {subtitle && <p className="text-xs text-muted-foreground truncate">{subtitle}</p>}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full hover:bg-muted text-muted-foreground transition-colors cursor-pointer shrink-0"
                title="Close"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          <div className="p-3 sm:p-5 flex flex-col gap-4">
            {viewport}
            {captureControls}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`w-full min-w-0 flex flex-col gap-3.5 sm:gap-4 ${className}`}>
      {viewport}
      {captureControls}
    </div>
  )
}

export default Camera
