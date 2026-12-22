// Vorschau: zieht DRAW und MOTION aus dem Plugin, ohne es zu starten.
const fs=require("fs"),src=fs.readFileSync(__dirname+"/../de.local.grosseuhr.sdPlugin/bin/plugin.js","utf8");
require("../de.local.grosseuhr.sdPlugin/ui/designs.js");
const {label,DRAW,MOTION,FONT,GLYPHS}=new Function("require",src.slice(src.indexOf("const isWord"),src.indexOf("function look"))+"return {label,DRAW,MOTION,FONT,GLYPHS}")(require);
if(!GLYPHS)throw "Schriftumrisse fehlen";if(!FONT.every(d=>d.length===7&&d.every(r=>r.length===5)))throw "Raster";
const img=(d,frame,p="minuten")=>{const s=designSettings(d,p);return '<img width=100 style="border-radius:9px;margin:3px" src="data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144"><rect width="144" height="144" fill="'+s.hintergrund+'"/>'+DRAW[d](frame.text,s.farbe,frame)+(frame.half?label(d,frame.half,s.farbe,s.hintergrund):'')+'</svg>').toString("base64")+'">'};
let h="<body style='margin:8px;background:#444'>";
for(const d of ["vfd","oszi","tafel"])h+=["14","58","37","09","26","2026"].map(text=>img(d,{text})).join("")+"<br>";
for(const [d,a,b] of [["tafel","38","40"],["flip","59","00"],["oszi","14","15"],["nixie","14","15"]])h+=MOTION[d](a,b,"minuten").slice(0,6).map(f=>img(d,f)).join("")+"<br>";
h+=img("nixie",{text:"14",light:[1,.35]})+img("nixie",{text:"14"})+img("flip",{text:"14"});
h+="<br>";let n=0;for(const d in DESIGNS)h+=img(d,{text:"08",half:"PM"},"stunden")+(++n%5?"":"<br>");
if(process.argv[2]==="ampm")h="<body style='margin:8px;background:#444'>";for(const w of ["AM","PM"]){n=0;for(const d in DESIGNS)h+=img(d,{text:w})+(++n%5?"":"<br>")}
for(const d of ["flip","tafel"])h+=MOTION[d]("AM","PM").map(x=>img(d,x)).join("")+"<br>";
fs.writeFileSync(__dirname+"/v.html",h);
