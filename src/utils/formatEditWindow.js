export const DEFAULT_EDIT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** Human-readable label for the edit window (e.g. "24 hours"). */
function formatEditWindowLabel(editWindowMs) {
  const hours = editWindowMs / (60 * 60 * 1000);
  if (Number.isInteger(hours) && hours >= 1) {
    return hours === 1 ? "1 hour" : `${hours} hours`;
  }

  const days = editWindowMs / (24 * 60 * 60 * 1000);
  if (Number.isInteger(days) && days >= 1) {
    return days === 1 ? "1 day" : `${days} days`;
  }

  return `${Math.round(editWindowMs / (60 * 60 * 1000))} hours`;
}

export function editWindowToastMessage(editWindowMs) {
  return `Transactions can only be edited within ${formatEditWindowLabel(editWindowMs)} of creation`;
}
