import { AdminWorkspace } from "@/src/components/community/AdminWorkspace"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ report?: string | string[]; feedback?: string }>
}) {
  const { report, feedback } = await searchParams
  const reportId =
    typeof report === "string" &&
    /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(report)
      ? report
      : undefined

  return <AdminWorkspace tab="reports" reportId={reportId} feedback={feedback === "1"} />
}
