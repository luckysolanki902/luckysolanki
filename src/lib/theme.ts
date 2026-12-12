export const DAY_START = 7;
export const NIGHT_START = 19;

export function localTheme(hour = new Date().getHours()) {
  return hour >= DAY_START && hour < NIGHT_START ? "light" : "dark";
}
