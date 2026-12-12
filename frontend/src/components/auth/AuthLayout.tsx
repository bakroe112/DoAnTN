import Image from "next/image"
import Link from "next/link"
import { Fraunces } from "next/font/google"
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { SITE_NAME, SITE_SLOGAN } from "@/lib/brand"
import { ButtonLink } from "@/src/components/ui/button-link"
import styles from "./AuthLayout.module.css"

const brandFont = Fraunces({
  subsets: ["latin"],
  weight: "600",
  display: "swap",
})

export function AuthLayout({
  title,
  children,
  footer,
  href,
  link,
}: {
  title: string
  children: React.ReactNode
  footer: string
  href: string
  link: string
}) {
  return (
    <main className={styles.layout}>
      <div className={styles.hero}>
        <Image
          src="/images/auth-sunset-living-room.webp"
          alt=""
          fill
          loading="eager"
          fetchPriority="high"
          sizes="(min-width: 64rem) max(67vw, 150svh), 100vw"
          className={styles.photo}
        />
        <div className={styles.identity}>
          <p className={`${styles.brand} ${brandFont.className}`}>{SITE_NAME}</p>
          <p className={styles.slogan}>{SITE_SLOGAN}</p>
        </div>
      </div>
      <div className={styles.panel}>
        <div className="w-full max-w-[26rem]">
          <ButtonLink href="/" variant="ghost" className="mb-3 min-h-11 text-brand-ink">
            <HugeiconsIcon icon={ArrowLeft01Icon} aria-hidden="true" />
            Về trang chủ
          </ButtonLink>
          <header className="mb-6 text-center sm:mb-8">
            <h1 className="text-page-title wrap-anywhere text-brand-ink">
              {title}
            </h1>
          </header>
          {children}
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {footer}{" "}
            <Link
              href={href}
              className="font-semibold text-brand-ink underline underline-offset-4"
            >
              {link}
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
