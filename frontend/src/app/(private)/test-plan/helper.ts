export function getRemainingDays(
  startDateString: string,
  endDateString: string
): number {
  const startDate = new Date(startDateString)
  const endDate = new Date(endDateString)

  startDate.setHours(0, 0, 0, 0)
  endDate.setHours(0, 0, 0, 0)

  const diffInMs = endDate.getTime() - startDate.getTime()
  const diffInDays = Math.ceil(diffInMs / (1000 * 60 * 60 * 24))

  return diffInDays
}
