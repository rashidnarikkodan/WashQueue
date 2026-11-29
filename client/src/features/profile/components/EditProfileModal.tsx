import { useEffect, useMemo, useRef, useState } from "react"
import { X, Camera, Check, Loader2, UserCheck, Upload, Trash2 } from "lucide-react"
import type { UserProfile, UpdateProfileInput } from "../types"
import { getInitials } from "@/shared/utils/avatar"

export type EditProfileInitialValues = Pick<
  UserProfile,
  "role" | "name" | "email" | "phone" | "avatar"
>

interface EditProfileModalProps {
  isOpen: boolean
  onClose: () => void
  initialValues: EditProfileInitialValues | null
  onSubmit: (input: UpdateProfileInput) => Promise<boolean>
  isSubmitting?: boolean
}

export default function EditProfileModal({
  isOpen,
  onClose,
  initialValues,
  onSubmit,
  isSubmitting = false,
}: EditProfileModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [avatar, setAvatar] = useState("")
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const previewUrl = useMemo(
    () => (avatarFile ? URL.createObjectURL(avatarFile) : null),
    [avatarFile]
  )

  useEffect(() => {
    if (isOpen && initialValues) {
      queueMicrotask(() => {
        setName(initialValues.name || "")
        setPhone(initialValues.phone || "")
        setAvatar(initialValues.avatar || "")
        setAvatarFile(null)
        setRemoveAvatar(false)
        setErrors({})
      })
    }
  }, [isOpen, initialValues])

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal()
        document.body.style.overflow = "hidden"
      }
    } else {
      if (dialog.open) {
        dialog.close()
        document.body.style.overflow = ""
      }
    }
  }, [isOpen])

  useEffect(() => {
    return () => {
      document.body.style.overflow = ""
    }
  }, [])

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!name.trim()) {
      newErrors.name = "Full Name is required"
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrors((prev) => ({ ...prev, avatar: "Please choose a JPG, PNG, or WEBP image." }))
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, avatar: "Image must be smaller than 5MB." }))
      return
    }
    setErrors((prev) => {
      const next = { ...prev }
      delete next.avatar
      return next
    })
    setAvatarFile(file)
    setRemoveAvatar(false)
  }

  const handleRemovePhoto = () => {
    setAvatarFile(null)
    setAvatar("")
    setRemoveAvatar(true)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    const inputData: UpdateProfileInput = {
      name: name.trim(),
      phone: phone.trim() || undefined,
      avatarFile,
      removeAvatar,
    }

    const success = await onSubmit(inputData)
    if (success) {
      onClose()
    }
  }

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      onClose()
    }
  }

  if (!isOpen) return null

  const displayedAvatar = previewUrl || (!removeAvatar ? avatar : "")

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      onCancel={onClose}
      className="fixed inset-0 z-50 m-auto p-0 bg-transparent backdrop:bg-background/80 backdrop:backdrop-blur-md w-[95vw] sm:w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl open:animate-in open:fade-in open:zoom-in-95 duration-200 border border-border"
    >
      <div className="bg-card text-card-foreground w-full max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-border bg-card sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">Edit Profile</h2>
              <p className="text-xs text-muted-foreground font-medium">
                Update your personal account information
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-grow p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/60">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="relative group shrink-0 cursor-pointer"
                title="Change profile photo"
              >
                {displayedAvatar ? (
                  <img
                    src={displayedAvatar}
                    alt={name}
                    className="w-20 h-20 rounded-2xl object-cover ring-2 ring-border group-hover:ring-primary/50 transition-all"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-primary/20 border-2 border-primary/40 flex items-center justify-center text-primary text-2xl font-black group-hover:border-primary transition-all">
                    {getInitials(name || initialValues?.email || "U")}
                  </div>
                )}
                <div className="absolute -bottom-1.5 -right-1.5 w-7 h-7 bg-primary text-primary-foreground rounded-lg flex items-center justify-center border-2 border-card shadow-md">
                  <Camera className="w-3.5 h-3.5" />
                </div>
              </button>

              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">Profile Photo</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  JPG, PNG or WEBP up to 5MB.
                </p>
                {errors.avatar && (
                  <p className="text-xs text-destructive font-medium">{errors.avatar}</p>
                )}
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-muted/40 hover:bg-muted text-xs font-bold text-foreground transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-primary" />
                <span>{displayedAvatar ? "Change" : "Upload"}</span>
              </button>

              {displayedAvatar && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-destructive/30 bg-destructive/10 hover:bg-destructive/20 text-xs font-bold text-destructive transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Full Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-muted/60 text-foreground text-sm font-semibold border border-border focus:border-primary focus:outline-none transition-all placeholder:text-muted-foreground"
                placeholder="Enter full name"
                required
              />
              {errors.name && <p className="text-xs text-destructive font-medium">{errors.name}</p>}
            </div>

            <div className="space-y-2 relative">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={initialValues?.email || ""}
                  disabled
                  className="w-full px-4 py-3 pr-10 rounded-xl bg-muted/40 text-muted-foreground text-sm font-semibold border border-border cursor-not-allowed opacity-90"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full bg-success/10 text-success">
                  <Check className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-muted/60 text-foreground text-sm font-semibold border border-border focus:border-primary focus:outline-none transition-all placeholder:text-muted-foreground"
                placeholder="Enter 10-digit phone number"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-6 py-3 rounded-xl border border-border text-foreground hover:bg-muted text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-3 rounded-xl bg-primary text-primary-foreground hover:bg-primary/95 text-sm font-bold transition-all shadow-lg shadow-primary/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
