// Type declarations for the Razorpay checkout.js global
declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance
  }
}

interface RazorpayOptions {
  key: string
  subscription_id?: string
  order_id?: string
  amount?: number
  currency?: string
  name: string
  description?: string
  image?: string
  handler?: (response: RazorpayResponse) => void
  prefill?: {
    name?: string
    email?: string
    contact?: string
  }
  theme?: {
    color?: string
  }
  modal?: {
    ondismiss?: () => void
    confirm_close?: boolean
  }
}

interface RazorpayResponse {
  razorpay_payment_id: string
  razorpay_subscription_id?: string
  razorpay_signature?: string
}

interface RazorpayInstance {
  open(): void
  close(): void
  on(event: string, handler: (...args: any[]) => void): void
}

export {}
