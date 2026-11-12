"use client"

import { useState } from "react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Badge } from "@/src/components/ui/badge"

export function SkillsInput({
  skills,
  onChange,
  disabled,
}: {
  skills: string[]
  onChange: (skills: string[]) => void
  disabled: boolean
}) {
  const [value, setValue] = useState("")
  function add() {
    const skill = value.trim()
    if (skill) onChange([...new Set([...skills, skill])])
    setValue("")
  }
  return (
    <div className="space-y-2">
      <label htmlFor="caregiver-skill" className="text-sm font-medium">
        Kỹ năng (tùy chọn)
      </label>
      <div className="flex gap-2">
        <Input
          id="caregiver-skill"
          value={value}
          disabled={disabled}
          placeholder="Ví dụ: Sơ cứu, chăm sóc người cao tuổi"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              add()
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={disabled || !value.trim()}
          onClick={add}
        >
          Thêm kỹ năng
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {skills.map((skill) => (
          <Badge key={skill} variant="secondary" className="gap-2">
            {skill}
            <button
              type="button"
              disabled={disabled}
              aria-label={`Xóa kỹ năng ${skill}`}
              onClick={() => onChange(skills.filter((item) => item !== skill))}
            >
              ×
            </button>
          </Badge>
        ))}
      </div>
      {!skills.length && (
        <p className="text-xs text-muted-foreground">Chưa bổ sung kỹ năng.</p>
      )}
    </div>
  )
}
