import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type { HealthProfile } from "@/lib/types/health"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"
import { FormField } from "@/src/components/ui/form-field"

export const allergyLabels = {
  unknown: "Chưa cập nhật",
  none: "Không ghi nhận dị ứng",
  known: "Có dị ứng / phản ứng thuốc",
}

export function AllergyEditor({
  profile,
  onChange,
}: {
  profile: HealthProfile
  onChange: (value: HealthProfile) => void
}) {
  return (
    <section className="space-y-3">
      <h3 className="font-semibold">Dị ứng và phản ứng thuốc</h3>
      <NativeSelect
        aria-label="Tình trạng dị ứng"
        value={profile.allergy_status}
        className="h-10"
        onChange={(e) =>
          onChange({
            ...profile,
            allergy_status: e.target.value as HealthProfile["allergy_status"],
            allergies: e.target.value === "known" ? profile.allergies : [],
          })
        }
      >
        {Object.entries(allergyLabels).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </NativeSelect>
      {profile.allergy_status === "known" && (
        <>
          {profile.allergies.map((item, index) => (
            <div
              key={index}
              className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2"
            >
              <FormField label="Thuốc / chất gây dị ứng *">
                <Input
                  required
                  value={item.name}
                  onChange={(e) =>
                    onChange({
                      ...profile,
                      allergies: profile.allergies.map((a, i) =>
                        i === index ? { ...a, name: e.target.value } : a
                      ),
                    })
                  }
                />
              </FormField>
              <FormField label="Biểu hiện phản ứng">
                <Input
                  value={item.reaction}
                  onChange={(e) =>
                    onChange({
                      ...profile,
                      allergies: profile.allergies.map((a, i) =>
                        i === index ? { ...a, reaction: e.target.value } : a
                      ),
                    })
                  }
                />
              </FormField>
              <IconButton
                type="button"
                variant="destructive-outline"
                onClick={() =>
                  onChange({
                    ...profile,
                    allergies: profile.allergies.filter((_, i) => i !== index),
                  })
                }
                icon={Cancel01Icon}
                label={`Bỏ mục dị ứng ${index + 1}`}
              />
            </div>
          ))}
          <Button
            type="button"
            variant="primary-outline"
            onClick={() =>
              onChange({
                ...profile,
                allergies: [...profile.allergies, { name: "", reaction: "" }],
              })
            }
          >
            Thêm dị ứng / phản ứng thuốc
          </Button>
        </>
      )}
    </section>
  )
}
