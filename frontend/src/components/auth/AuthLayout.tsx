import Link from "next/link"
import { CaduceusIcon } from "@hugeicons/core-free-icons"
import { IconTile } from "@/src/components/shared/icon-tile"
import { Card } from "@/src/components/ui/card"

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
    <main className="grid min-h-dvh place-items-center bg-linear-to-b from-(--auth-gradient-start) to-(--auth-gradient-end) px-4 py-8 sm:py-12">
      <div className="w-full max-w-md">
        <Card className="space-y-6 border-t-2 border-t-navigation-accent-foreground/75 p-5 shadow-md sm:p-8 [&_button[type=submit]]:min-h-11">
          <header className="space-y-4 border-b pb-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-brand-ink">
              <IconTile icon={CaduceusIcon} /> ElderCare AI
            </div>
            <h1 className="text-page-title wrap-anywhere">{title}</h1>
          </header>
          {children}
        </Card>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {footer}{" "}
          <Link
            href={href}
            className="font-medium text-primary-dark underline underline-offset-4 dark:text-brand-ink"
          >
            {link}
          </Link>
        </p>
      </div>
    </main>
  )
}
