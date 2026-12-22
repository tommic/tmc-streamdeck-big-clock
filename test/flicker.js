// Prüft viele zufällige Flacker-Abläufe und zeigt ihre Streuung.
const assert=require("assert"),fs=require("fs"),src=fs.readFileSync(__dirname+"/../de.local.grosseuhr.sdPlugin/bin/plugin.js","utf8");
const {flickerFrames,flickerPause}=new Function(src.slice(src.indexOf("const between"),src.indexOf("function flicker("))+"return {flickerFrames,flickerPause}")();
const runs=Array.from({length:20000},()=>flickerFrames("14"));
for(const r of runs)for(const f of r){assert.match(f.text,/^\d\d$/);assert(f.light.length===2&&f.light.every(l=>l>=0.1&&l<=1))}
const len=runs.map(r=>r.length),p=Array.from({length:20000},()=>flickerPause()/1000).sort((a,b)=>a-b);
console.log("Dauer",Math.min(...len)/10,"bis",Math.max(...len)/10,"s | Pause min/median/mittel/max",[p[0],p[10000],p.reduce((a,b)=>a+b)/2e4,p.at(-1)].map(x=>Math.round(x)).join("/"),"s | verschiedene Abläufe",new Set(runs.map(r=>JSON.stringify(r))).size);
