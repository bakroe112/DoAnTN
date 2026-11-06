import Link from "next/link"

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
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-page-title">ElderCare AI</h1>
          <p className="mt-1 text-muted-foreground">{title}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
          {children}
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {footer}{" "}
          <Link
            href={href}
            className="font-medium text-primary hover:underline"
          >
            {link}
          </Link>
        </p>
      </div>
    </div>
  )
}
