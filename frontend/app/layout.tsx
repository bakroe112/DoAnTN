import type { Metadata } from "next"
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/src/layout/theme-provider"
import { cn } from "@/lib/utils"
import AppShell from "@/src/layout/AppShell"
import { ServiceWorkerRegistration } from "@/src/layout/ServiceWorkerRegistration"

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: "ElderCare AI",
  description: "AI-powered elderly care monitoring dashboard",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={cn(
        plusJakartaSans.variable,
        fontMono.variable,
        "font-sans antialiased",
      )}
    >
      <body>
        <ServiceWorkerRegistration />
        <ThemeProvider>
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  )
}
