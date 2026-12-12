import {
  Calendar03Icon,
  HeartAddIcon,
  Medicine02Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Badge, type BadgeProps } from "@/src/components/ui/badge"
import { IconTile } from "@/src/components/shared/icon-tile"
import styles from "./home.module.css"

export const chapterLabels = {
  schedule: "Lịch chăm sóc",
  medication: "Lịch thuốc",
  group: "Nhóm chăm sóc",
}
export type Chapter = keyof typeof chapterLabels

export const chapterIcons = {
  schedule: Calendar03Icon,
  medication: Medicine02Icon,
  group: UserGroupIcon,
}

const preview = {
  schedule: {
    title: "Lịch chăm sóc hôm nay",
    detail: "Kế hoạch của gia đình",
    rows: [
      {
        marker: "07:30",
        title: "Đi bộ buổi sáng",
        detail: "Cùng người thân",
        status: "Hoàn thành",
        variant: "success",
      },
      {
        marker: "14:00",
        title: "Lịch tái khám",
        detail: "Người thân phụ trách",
        status: "Sắp tới",
        variant: "warning",
      },
      {
        marker: "18:00",
        title: "Chuẩn bị bữa tối",
        detail: "Việc hằng ngày",
        status: "Chưa làm",
        variant: "pending",
      },
    ],
  },
  medication: {
    title: "Lịch uống thuốc",
    detail: "Theo dõi từng lần uống trong ngày",
    rows: [
      {
        marker: "08:00",
        title: "Lịch uống buổi sáng",
        detail: "Đã có ghi nhận",
        status: "Đã uống",
        variant: "success",
      },
      {
        marker: "13:00",
        title: "Lịch uống buổi trưa",
        detail: "Chờ ghi nhận",
        status: "Sắp tới",
        variant: "warning",
      },
      {
        marker: "20:00",
        title: "Lịch uống buổi tối",
        detail: "Chờ ghi nhận",
        status: "Theo lịch",
        variant: "pending",
      },
    ],
  },
  group: {
    title: "Thành viên nhóm",
    detail: "Phân công việc chăm sóc trong gia đình",
    rows: [
      {
        marker: "MA",
        title: "Minh Anh",
        detail: "Người thân",
        status: "Chủ nhóm",
        variant: "default",
      },
      {
        marker: "TH",
        title: "Thu Hà",
        detail: "Hỗ trợ lịch tái khám",
        status: "Thành viên",
        variant: "pending",
      },
      {
        marker: "NL",
        title: "Ngọc Lan",
        detail: "Hỗ trợ chăm sóc hằng ngày",
        status: "Người chăm sóc",
        variant: "success",
      },
    ],
  },
} satisfies Record<
  Chapter,
  {
    title: string
    detail: string
    rows: {
      marker: string
      title: string
      detail: string
      status: string
      variant: BadgeProps["variant"]
    }[]
  }
>

export function CarePreview({
  chapter,
  compact = false,
}: {
  chapter: Chapter
  compact?: boolean
}) {
  const { title, detail, rows } = preview[chapter]
  const Heading = compact ? "p" : "h3"
  return (
    <div
      className={`app-frame ${styles.preview} ${compact ? styles.compactPreview : ""}`}
    >
      <div className={styles.previewBar}>
        <span>
          <HugeiconsIcon icon={HeartAddIcon} aria-hidden="true" /> Không gian
          chăm sóc
        </span>
      </div>
      <div className={styles.previewBody}>
        <div className={styles.previewHeading}>
          <IconTile icon={chapterIcons[chapter]} />
          <div>
            <Heading className={styles.previewTitle}>{title}</Heading>
            <p>{detail}</p>
          </div>
        </div>
        <ul className={styles.previewRows}>
          {rows.map((row) => (
            <li key={row.marker} className={styles.previewRow}>
              <span className={styles.marker}>{row.marker}</span>
              <div className={styles.rowText}>
                <strong>{row.title}</strong>
                <small>{row.detail}</small>
              </div>
              <Badge variant={row.variant}>{row.status}</Badge>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
