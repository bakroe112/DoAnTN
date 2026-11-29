import { DirectChat } from "@/src/components/community/DirectChat"
export default async function Page({ params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params
  return <DirectChat id={conversationId} />
}
