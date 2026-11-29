import { EntryDetail } from "@/src/components/community/EntryDetail"
export default async function Page({ params }: { params: Promise<{ entryId: string }> }) {
  const { entryId } = await params
  return <EntryDetail id={entryId} editing />
}
