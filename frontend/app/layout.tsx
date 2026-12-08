import type { Metadata } from "next"
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google"

import "./globals.css"
import { SITE_NAME, SITE_SLOGAN } from "@/lib/brand"
import { ThemeProvider } from "@/src/layout/theme-provider"
import { cn } from "@/lib/utils"
import AppShell from "@/src/layout/AppShell"
import { PageWaves } from "@/src/layout/PageWaves"
import { ServiceWorkerRegistration } from "@/src/layout/ServiceWorkerRegistration"
import { SmoothWheelScroll } from "@/src/layout/SmoothWheelScroll"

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
  title: {
    default: SITE_NAME,
    template: `%s - ${SITE_NAME}`,
  },
  description: `${SITE_SLOGAN} Theo dõi và hỗ trợ chăm sóc người cao tuổi.`,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="vi"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={cn(
        plusJakartaSans.variable,
        fontMono.variable,
        "font-sans antialiased",
      )}
    >
      <body>
        <ServiceWorkerRegistration />
        <SmoothWheelScroll />
        <ThemeProvider>
          <PageWaves />
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  )
}
