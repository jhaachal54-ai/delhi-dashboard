// US EPA AQI band colour, shared by every AQI display.
export function aqiColor(aqi: number | null): string {
  if (aqi == null) return "#97a1c0";
  if (aqi <= 50) return "#4ade80";
  if (aqi <= 100) return "#facc15";
  if (aqi <= 150) return "#fb923c";
  if (aqi <= 200) return "#fb7185";
  if (aqi <= 300) return "#c084fc";
  return "#f43f5e";
}

// US EPA AQI category label for a numeric reading.
export function aqiBand(aqi: number | null): string {
  if (aqi == null) return "";
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for sensitive groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very unhealthy";
  return "Hazardous";
}

// Practical, Delhi-specific guidance per band (used on the area AQI pages).
export function aqiAdvice(aqi: number | null): string {
  if (aqi == null) return "";
  if (aqi <= 50) return "Rare, clear air — a perfect day for parks, monuments and long walks.";
  if (aqi <= 100) return "Fine for most people. Sensitive groups should keep intense outdoor exercise short.";
  if (aqi <= 150)
    return "Kids, the elderly and anyone with asthma should limit prolonged outdoor exertion. A mask helps on long commutes.";
  if (aqi <= 200)
    return "Wear an N95 outdoors, keep outings short, and prefer the metro over open autos or walking along traffic.";
  if (aqi <= 300)
    return "Avoid outdoor exercise entirely. N95 outdoors, purifier or closed windows indoors, keep children in.";
  return "Hazardous — stay indoors if at all possible. Seal windows, run a purifier, and postpone non-essential travel.";
}

// Rough typical US-AQI for Delhi by month (monsoon clears the air; winter is
// brutal). Used for "better/worse than usual" context — not precise.
export const TYPICAL_AQI = [385, 250, 175, 195, 205, 175, 95, 85, 120, 235, 350, 360];

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
