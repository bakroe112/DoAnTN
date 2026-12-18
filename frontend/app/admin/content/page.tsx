import { AdminWorkspace } from "@/src/components/community/AdminWorkspace"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>
}) {
  const { status } = await searchParams
  const reviewStatus = status === "pending" ? "pending" : "all"

  return (
    <AdminWorkspace
      key={reviewStatus}
      tab="content"
      initialReviewStatus={reviewStatus}
    />
  )
}
