// Gemeinsam genutzt von Plugin (Node) und Einstellungsseite (Browser).
globalThis.DESIGNS = {
  flip: { name: "Flip clock", de: "Klappuhr", farbe: "#f5f5f5", akzent: "#ff8a1f", hintergrund: "#000000" },
  punkte: { name: "Classic LED", de: "LED klassisch", farbe: "#27f5a3", hintergrund: "#03110c" },
  kacheln: { name: "LED tiles", de: "LED-Kacheln", farbe: "#ff4a3d", hintergrund: "#0a0505" },
  flipdot: { name: "Flip-dot", de: "Flip-Dot", farbe: "#ffd92e", hintergrund: "#0b0b0b" },
  lcd: { name: "Retro LCD", de: "Retro-LCD", farbe: "#1f2a14", hintergrund: "#a9b86a" },
  nixie: { name: "Nixie tubes", de: "Nixie-Röhren", farbe: "#ff6a14", hintergrund: "#0a0605" },
  tafel: { name: "Split-flap board", de: "Bahnhofstafel", farbe: "#f7f3e6", hintergrund: "#000000" },
  vfd: { name: "VFD (VCR display)", de: "VFD (Videorekorder)", farbe: "#4df5e0", hintergrund: "#040c0c" },
  oszi: { name: "Oscilloscope", de: "Oszilloskop", farbe: "#3dff6e", hintergrund: "#020a05" },
  schlicht: { name: "Plain", de: "Schlicht", farbe: "#ffffff", hintergrund: "#000000" },
};
globalThis.designSettings = (design, teil) => ({ teil, design, farbe: (["stunden", "tag"].includes(teil) && DESIGNS[design].akzent) || DESIGNS[design].farbe, hintergrund: DESIGNS[design].hintergrund });
