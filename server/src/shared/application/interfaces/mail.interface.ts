export interface BookingConfirmationEmailParams {
  customerName: string
  bookingNumber: string
  stationName: string
  serviceType: string
  scheduledDate: string
  scheduledTime: string
  totalAmount: number
  paymentMethod: string
  paymentStatus: string
  bookingUrl?: string
}

export interface PaymentReceiptEmailParams {
  customerName: string
  transactionId: string
  amount: number
  paymentMethod: string
  paymentStatus?: string
  date: string
  description: string
  bookingNumber?: string
  stationName?: string
  receiptUrl?: string
}

export interface BookingCancellationEmailParams {
  customerName: string
  bookingNumber: string
  stationName: string
  serviceType?: string
  scheduledDate?: string
  reason?: string
  refundAmount?: number
  refundMethod?: string
}

export interface IMailService {
  sendVerificationEmail(email: string, otp: string): Promise<void>
  sendForgotPasswordEmail(email: string, otp: string): Promise<void>
  sendOwnerApprovalEmail(email: string, fullName: string): Promise<void>
  sendOwnerRejectionEmail(email: string, fullName: string, reason: string): Promise<void>
  sendManagerInvitationEmail(
    email: string,
    data: { managerName?: string; stationName: string; token: string }
  ): Promise<void>
  sendBookingConfirmationEmail(email: string, data: BookingConfirmationEmailParams): Promise<void>
  sendPaymentReceiptEmail(email: string, data: PaymentReceiptEmailParams): Promise<void>
  sendBookingCancellationEmail(email: string, data: BookingCancellationEmailParams): Promise<void>
}
