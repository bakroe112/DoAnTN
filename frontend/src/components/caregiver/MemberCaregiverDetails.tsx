"use client"

import { useResource } from "@/lib/hooks/use-resource"
import { getCaregiverDetails } from "@/lib/services/caregiver"
import { LoadingState, LoadError } from "@/src/components/ui/resource-state"
import { Badge } from "@/src/components/ui/badge"
import { CertificateList } from "./CertificateList"

export function MemberCaregiverDetails({ userId }: { userId: string }) {
  const resource = useResource(
    userId,
    getCaregiverDetails,
    "Không thể tải hồ sơ nghề nghiệp"
  )
  if (resource.loading) return <LoadingState />
  if (resource.error)
    return <LoadError message={resource.error} retry={resource.refresh} />
  const profile = resource.data?.profile
  if (!profile && !resource.data?.certificates.length)
    return (
      <p className="text-sm text-muted-foreground">
        Chưa có hồ sơ nghề nghiệp hoặc bạn không có quyền xem.
      </p>
    )
  return (
    <section className="space-y-3 border-t pt-4">
      <h3 className="font-semibold">Hồ sơ nghề nghiệp</h3>
      {profile && (
        <>
          <p className="text-sm whitespace-pre-wrap">
            {profile.introduction || "Chưa bổ sung giới thiệu."}
          </p>
          <p className="text-sm">
            <strong>Kinh nghiệm: </strong>
            <span className="font-semibold text-primary">
              {profile.years_experience} năm
            </span>
          </p>
          {profile.experience_description && (
            <p className="text-sm whitespace-pre-wrap">
              {profile.experience_description}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {profile.skills.map((skill) => (
              <Badge key={skill} variant="secondary">
                {skill}
              </Badge>
            ))}
          </div>
        </>
      )}
      <h4 className="font-medium">Chứng chỉ</h4>
      <CertificateList certificates={resource.data?.certificates ?? []} />
    </section>
  )
}
