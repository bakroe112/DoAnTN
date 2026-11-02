// Barrel export — import từ đây để dùng medication service
// Ví dụ: import { medicationService } from "@/lib/services/medication"

export * from "./medications"
export * from "./logs"
export * from "./today"

// Object tổng hợp — dùng khi muốn group call theo namespace
// Ví dụ: medicationService.getAllMedications()
import * as medications from "./medications"
import * as logs from "./logs"
import * as today from "./today"

export const medicationService = {
  ...medications,
  ...logs,
  ...today,
}
