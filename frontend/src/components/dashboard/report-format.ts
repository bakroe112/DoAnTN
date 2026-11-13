export const reportNumber = (value: number) =>
  value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })
export const reportMoney = (value: number) =>
  value.toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  })
export const reportPercent = (value: number, total: number) =>
  `${reportNumber(total ? (value / total) * 100 : 0)}%`
