import { UserFacingError } from "@/lib/utils/error-message"

export const REPORT_PAGE_SIZE = 500

export async function readReportPages<T extends { id: string }>(
  page: (
    after: string | null
  ) => PromiseLike<{ data: T[] | null; error: unknown }>
): Promise<T[]> {
  const rows = new Map<string, T>()
  let cursor: string | null = null
  for (;;) {
    const result = await page(cursor)
    if (result.error) throw result.error
    if (!result.data) throw new UserFacingError("Không nhận được dữ liệu báo cáo.")
    for (const row of result.data) rows.set(row.id, row)
    if (result.data.length < REPORT_PAGE_SIZE) return [...rows.values()]
    const next = result.data.at(-1)!.id
    if (cursor !== null && next <= cursor)
      throw new UserFacingError("Không thể đọc đầy đủ báo cáo. Vui lòng thử lại.")
    cursor = next
  }
}
