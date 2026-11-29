import { ButtonLink } from "@/src/components/ui/button-link"

export function MessageNavigation({ direct = false }: { direct?: boolean }) {
  return (
    <nav aria-label="Loại tin nhắn" className="flex gap-2">
      <ButtonLink variant={direct ? "outline" : "default"} href="/messages" aria-current={!direct ? "page" : undefined}>
        Tin nhắn nhóm
      </ButtonLink>
      <ButtonLink
        variant={direct ? "default" : "outline"}
        href="/messages/direct"
        aria-current={direct ? "page" : undefined}
      >
        Chat riêng
      </ButtonLink>
    </nav>
  )
}
