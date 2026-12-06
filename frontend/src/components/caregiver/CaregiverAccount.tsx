"use client"

import { useResource } from "@/lib/hooks/use-resource"
import { getCaregiverDetails } from "@/lib/services/caregiver"
import { Card } from "@/src/components/ui/card"
import { LoadingState, LoadError } from "@/src/components/ui/resource-state"
import { CaregiverProfileForm } from "./CaregiverProfileForm"
import { CertificateManager } from "./CertificateManager"
import { ButtonLink } from "@/src/components/ui/button-link"

export function CaregiverAccount({ userId }: { userId: string }) {
  const resource = useResource(
    userId,
    getCaregiverDetails,
    "Không thể tải hồ sơ nghề nghiệp"
  )
  return (
    <Card className="min-w-0 space-y-5 p-4 sm:p-6">
      <div>
        <h2 className="font-semibold">Hồ sơ nghề nghiệp</h2>
        <p className="text-sm text-muted-foreground">
          Bạn có thể bổ sung dần. Chủ nhóm có bạn là thành viên đang hoạt động
          được xem hồ sơ và chứng chỉ.
        </p>
      </div>
      <ButtonLink
        href="/caregivers/profile"
        variant="outline"
        className="h-auto min-h-10 max-w-full py-2 text-center whitespace-normal"
      >
        Đăng hồ sơ nhận việc để người nhà tìm thấy
      </ButtonLink>
      {resource.loading ? (
        <LoadingState />
      ) : resource.error ? (
        <LoadError message={resource.error} retry={resource.refresh} />
      ) : (
        resource.data && (
          <>
            <CaregiverProfileForm profile={resource.data.profile} />
            <CertificateManager
              certificates={resource.data.certificates}
              refresh={resource.refresh}
            />
            {resource.refreshError && (
              <LoadError
                message={resource.refreshError}
                retry={resource.refresh}
              />
            )}
          </>
        )
      )}
    </Card>
  )
}
