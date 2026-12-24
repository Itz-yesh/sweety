export const slots = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];
export const today = () => new Date().toISOString().slice(0, 10);
export function validDay(date) {
  return (
    typeof date === "string" &&
    /^[1-9]\d{3}-\d\d-\d\d$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date
  );
}
export function validate({ date, slot, value }) {
  if (!validDay(date)) return "Please enter a valid date.";
  if (date > today()) return "Date cannot be in the future.";
  if (!Number.isInteger(slot) || !slots[slot])
    return "Please select a time slot.";
  if (value == null || value === "") return "Please enter a glucose value.";
  if (!Number.isInteger(value) || value < 40 || value > 600)
    return "Enter a whole number between 40 and 600 mg/dl.";
}
