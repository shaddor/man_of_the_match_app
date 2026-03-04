export const formatDate = (dateString: string) => {
  if (!dateString) return '';
  
  // Handle YYYY-MM-DD (standard from <input type="date"> and database)
  if (dateString.includes('-')) {
    const parts = dateString.split('-');
    if (parts.length === 3) {
      const [year, month, day] = parts;
      // Ensure we have 2 digits for day and month
      const d = day.padStart(2, '0');
      const m = month.padStart(2, '0');
      return `${d}/${m}/${year}`;
    }
  }
  
  // Handle ISO strings or other formats if they slip through
  try {
    const date = new Date(dateString);
    if (!isNaN(date.getTime())) {
      const d = String(date.getDate()).padStart(2, '0');
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const y = date.getFullYear();
      return `${d}/${m}/${y}`;
    }
  } catch (e) {
    // Fallback
  }

  return dateString;
};
