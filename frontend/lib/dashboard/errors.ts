export class ReportAccessError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "ReportAccessError"
  }
}
