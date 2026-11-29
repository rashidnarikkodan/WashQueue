import { useState } from "react"
import { Loader2, Send } from "lucide-react"
import { toast } from "sonner"
import SelectInput from "@/shared/components/form/SelectInput"
import { notificationApi } from "@/shared/apis/notification.api"
import type { NotificationType } from "@/shared/types/notification.types"
import { getErrorMessage } from "@/shared/utils/error"

interface QuickNotificationCardProps {
  userId: string
  userEmail: string
  userName: string
}

const NOTIFICATION_TYPE_OPTIONS: { label: string; value: NotificationType }[] = [
  { label: "System", value: "SYSTEM" },
  { label: "Bookings", value: "BOOKING" },
  { label: "Payments", value: "PAYMENT" },
  { label: "Queue", value: "QUEUE" },
]

export default function QuickNotificationCard({
  userId,
  userEmail,
  userName,
}: QuickNotificationCardProps) {
  const [isSending, setIsSending] = useState(false)
  const [notification, setNotification] = useState<{
    type: NotificationType
    subject: string
    content: string
  }>({
    type: "SYSTEM",
    subject: "",
    content: "",
  })

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!notification.subject.trim() || !notification.content.trim()) {
      toast.warning("Please fill in both subject and message content.")
      return
    }
    setIsSending(true)
    try {
      await notificationApi.createNotification({
        recipientId: userId,
        type: notification.type,
        title: notification.subject.trim(),
        message: notification.content.trim(),
        channel: "IN_APP",
        actionType: "NONE",
      })
      toast.success(`Notification sent to ${userName || userEmail}!`)
      setNotification((prev) => ({ ...prev, subject: "", content: "" }))
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to send notification."))
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div
      id="quick-notification-form"
      className="border border-border bg-card rounded-3xl p-5 xl:p-6 shadow-xl space-y-5 text-left"
    >
      <div className="flex items-center gap-2">
        <Send size={16} className="text-primary" />
        <h2 className="text-base font-black uppercase text-foreground tracking-widest">
          Quick Notification
        </h2>
      </div>

      <form onSubmit={handleSendNotification} className="space-y-4">
        <SelectInput
          label="Notification Type"
          value={notification.type}
          onChange={(val) =>
            setNotification((prev) => ({ ...prev, type: val as NotificationType }))
          }
          options={NOTIFICATION_TYPE_OPTIONS}
        />

        <div className="space-y-1.5">
          <label className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
            Subject
          </label>
          <input
            type="text"
            placeholder="Enter message subject..."
            value={notification.subject}
            onChange={(e) => setNotification((prev) => ({ ...prev, subject: e.target.value }))}
            className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary text-foreground placeholder:text-muted-foreground"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
            Message Content
          </label>
          <textarea
            rows={4}
            placeholder="Type your message here..."
            value={notification.content}
            onChange={(e) => setNotification((prev) => ({ ...prev, content: e.target.value }))}
            className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary text-foreground placeholder:text-muted-foreground resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={isSending}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-black text-xs transition-all shadow-md shadow-primary/10 cursor-pointer disabled:opacity-50"
        >
          {isSending ? (
            <>
              <Loader2 size={13} className="animate-spin" />
              <span>Sending...</span>
            </>
          ) : (
            <>
              <Send size={13} />
              <span>Send Message</span>
            </>
          )}
        </button>
      </form>
    </div>
  )
}
