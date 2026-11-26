import { UserFacingError } from "@/lib/utils/error-message"

export class ReportAccessError extends UserFacingError {
  constructor(message: string) {
    super(message)
    this.name = "ReportAccessError"
  }
}
