/**
 * Validates required environment variables at startup.
 * Import this in _app or layout to catch misconfigurations early.
 */

const required = [
  'NEXT_PUBLIC_API_URL',
  'NEXT_PUBLIC_RAZORPAY_KEY_ID',
] as const

type EnvKey = typeof required[number]

function validateEnv() {
  const missing: string[] = []
  for (const key of required) {
    if (!process.env[key]) missing.push(key)
  }
  if (missing.length > 0 && process.env.NODE_ENV === 'production') {
    throw new Error(
      `Missing required environment variables:\n${missing.map(k => `  - ${k}`).join('\n')}\n\nCopy .env.local.example to .env.local and fill in all values.`
    )
  }
  if (missing.length > 0) {
    console.warn(`⚠️  Missing env vars (non-fatal in dev): ${missing.join(', ')}`)
  }
}

export const env = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
}

// Run validation on import
if (typeof window !== 'undefined' || process.env.NODE_ENV !== 'test') {
  validateEnv()
}
