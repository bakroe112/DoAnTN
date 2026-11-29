import type { CareCriteria } from "@/lib/types/community"
import { CARE_SKILLS, SHIFTS, WEEKDAYS, displayPrice } from "@/lib/community/constants"

export function CriteriaSummary({ value }: { value: CareCriteria }) {
  return (
    <div className="space-y-3 rounded-xl bg-surface-secondary p-4 text-sm">
      <dl className="grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Khu vực</dt>
          <dd>
            {value.region} {value.district && `· ${value.district}`}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Giá / ngân sách</dt>
          <dd>{displayPrice(value)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Kinh nghiệm</dt>
          <dd>{value.years} năm</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Khoảng ngày</dt>
          <dd>
            {value.from} đến {value.to}
          </dd>
        </div>
      </dl>
      <p>
        <span className="text-muted-foreground">Kỹ năng: </span>
        {value.skills.map((s) => CARE_SKILLS[s] ?? s).join(", ")}
      </p>
      <p className="text-muted-foreground">Lịch theo giờ Việt Nam:</p>
      <ul className="grid gap-1 sm:grid-cols-2">
        {value.slots.map((slot) => {
          const [day, shift] = slot.split(":")
          return (
            <li key={slot}>
              {WEEKDAYS[Number(day) - 1]} · {SHIFTS[shift]}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
