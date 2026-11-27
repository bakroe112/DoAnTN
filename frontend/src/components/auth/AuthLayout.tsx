import Link from "next/link"
import { CaduceusIcon } from "@hugeicons/core-free-icons"
import { IconTile } from "@/src/components/shared/icon-tile"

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
    <main className="grid min-h-dvh place-items-center bg-surface-secondary px-4 py-8 sm:py-12">
      <div className="w-full max-w-md">
        <div className="space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-8">
          <header className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-brand-ink">
              <IconTile icon={CaduceusIcon} /> ElderCare AI
            </div>
            <h1 className="text-page-title">{title}</h1>
          </header>
          {children}
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {footer}{" "}
          <Link
            href={href}
            className="font-medium text-brand-ink underline underline-offset-4"
          >
            {link}
          </Link>
        </p>
      </div>
    </main>
  )
}
