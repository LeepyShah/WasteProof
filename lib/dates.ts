// All "calendar day" logic runs in India time so missed-day maths is the same
// on a laptop in Bengaluru and on a UTC server (e.g. Vercel).
export const TZ = "Asia/Kolkata";

/** YYYY-MM-DD of an instant in India time. */
export const istDate = (d: Date | string | number = new Date()) =>
  new Date(d).toLocaleDateString("en-CA", { timeZone: TZ });

/** Shift a YYYY-MM-DD string by n days (pure date arithmetic, no timezone drift). */
export const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

/** 0 = Sunday … 6 = Saturday for a YYYY-MM-DD string. */
export const weekday = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

/** An ISO instant for a given India-time date + hour (fractional hours allowed). */
export const istInstant = (date: string, hour: number) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0) + (hour - 5.5) * 36e5).toISOString();
};

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
