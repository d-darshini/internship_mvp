'use client'
import { Toaster } from 'sonner'

export function Providers({ children }) {
  return (
    <>
      {children}
      <Toaster theme="dark" richColors position="top-right" />
    </>
  )
}
