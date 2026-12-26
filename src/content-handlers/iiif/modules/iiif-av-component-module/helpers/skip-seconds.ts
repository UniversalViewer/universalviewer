const MIN_SKIP_SECONDS = 2;
const MAX_SKIP_SECONDS = 30;

// A number, or a string holding one (config values are often quoted), as a
// number; anything else is NaN.
const readSeconds = (value: unknown): number =>
  typeof value === "string" && value.trim() !== ""
    ? Number(value)
    : typeof value === "number"
      ? value
      : NaN;

// How many seconds fast forward and fast rewind jump, from the skipSeconds
// option, rounded to a whole second and clamped to 2–30. When the option
// isn't a number, the fallback (AVCenterPanel gives the AV extension config's
// own skipSeconds), held to the same range.
export function skipSeconds(value: unknown, fallback: number): number {
  const read = readSeconds(value);
  const seconds = Number.isFinite(read) ? read : fallback;
  return Math.min(
    MAX_SKIP_SECONDS,
    Math.max(MIN_SKIP_SECONDS, Math.round(seconds))
  );
}
