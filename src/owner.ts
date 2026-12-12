// Whose bookcase this is. Change it here (and in index.html and public/manifest.webmanifest).
export const OWNER = "Moti";
export const APP_NAME = `${OWNER}'s Books`;

export function greeting(date = new Date()): string {
  const h = date.getHours();
  const part = h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return `${part}, ${OWNER}`;
}
