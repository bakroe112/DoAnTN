//  Các dịch vụ quản lý thuốc.
export * from "./medications"
export * from "./logs"
export * from "./today"
export * from "./writes"

import * as medications from "./medications"
import * as logs from "./logs"
import * as today from "./today"
import * as writes from "./writes"

export const medicationService = {
  ...medications,
  ...logs,
  ...today,
  ...writes,
}
