import MessagesPage from "@/src/components/messages/MessagesPage"
export default async function Page({
  params,
}: {
  params: Promise<{ conversationId: string }>
}) {
  const { conversationId } = await params
  return <MessagesPage direct conversationId={conversationId} />
}
