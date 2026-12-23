const isMac = navigator.userAgent.includes("Macintosh");

export const findShortcutLabel = isMac ? "⌘ F" : "Ctrl F";

export function isFindShortcut(event: KeyboardEvent) {
  const modifierHeld = isMac ? event.metaKey : event.ctrlKey;
  return modifierHeld && event.key.toLowerCase() === "f";
}
