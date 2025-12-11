export function formatDateToReadable(dateString: string): string {
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short', // <-- "Apr" instead of "April"
    day: '2-digit', // <-- "03" instead of "3"
  };
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', options);
}
