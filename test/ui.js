// Öffnet die Einstellungsseite unsichtbar in Edge und prüft Sprache, Auswahl und Speichern.
// Die Seite kommt von einem lokalen Server und meldet ihr Ergebnis dorthin zurück.
const fs=require("fs"),path=require("path"),os=require("os"),http=require("http"),assert=require("assert"),{spawn}=require("child_process");
const ui=path.resolve(__dirname,"../de.local.grosseuhr.sdPlugin/ui"),edge="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const probe=(language)=>`<script>
 const sent=[];window.WebSocket=class{constructor(){setTimeout(()=>this.onopen())}send(m){sent.push(JSON.parse(m))}};
 connectElgatoStreamDeckSocket(1,"U","reg",JSON.stringify({application:{language:"${language}"}}),JSON.stringify({payload:{settings:{teil:"stunden",design:"nixie",format:"12ampm"}}}));
 const shown=getComputedStyle(document.getElementById("formatzeile")).display;
 fields.design.value="tafel";fields.design.dispatchEvent(new Event("change"));fields.teil.value="minuten";fields.teil.dispatchEvent(new Event("change"));
 fetch("/result/${language}",{method:"POST",body:JSON.stringify({lang:document.documentElement.lang,shown,hidden:getComputedStyle(document.getElementById("formatzeile")).display,texts:[...document.querySelectorAll("span,option")].map(e=>e.textContent),last:sent.at(-1).payload})});</script></body>`;
const languages=["de","en","fr"],got={},dirs=[];
const server=http.createServer((q,r)=>{const [,kind,language]=q.url.split("/");
 if(kind==="result"){let b="";q.on("data",d=>b+=d).on("end",()=>{got[language]=JSON.parse(b);r.end();if(languages.every(l=>got[l]))finish()});return}
 if(q.url.endsWith("designs.js")){r.setHeader("Content-Type","text/javascript; charset=utf-8");return r.end(fs.readFileSync(ui+"/designs.js"))}
 if(kind!=="page"){r.statusCode=404;return r.end()}
 r.setHeader("Content-Type","text/html; charset=utf-8");r.end(fs.readFileSync(ui+"/feld.html","utf8").replace("</body>",()=>probe(language)))});
server.listen(0,"127.0.0.1",()=>{for(const l of languages){const dir=fs.mkdtempSync(path.join(os.tmpdir(),"uhr-ui-"));dirs.push(dir);
 spawn(edge,["--headless=new","--disable-gpu","--no-first-run","--user-data-dir="+dir,"--screenshot="+dir+"/s.png",`http://127.0.0.1:${server.address().port}/page/${l}`],{stdio:"ignore"})}});
const timeout=setTimeout(()=>{console.error("Keine Antwort von Edge, erhalten:",Object.keys(got));process.exit(1)},30000);
function finish(){clearTimeout(timeout);const {de,en,fr}=got;
 assert.equal(de.lang,"de");assert.equal(en.lang,"en");assert.deepEqual(fr.texts,en.texts);
 for(const w of ["Anzeige","Bahnhofstafel","Bei Druck","12 Stunden mit AM/PM"])assert(de.texts.includes(w)&&!en.texts.includes(w),w);
 for(const w of ["Display","Split-flap board","On key press","12-hour with AM/PM"])assert(en.texts.includes(w)&&!de.texts.includes(w),w);
 for(const r of [de,en]){assert.deepEqual({t:r.last.teil,d:r.last.design,f:r.last.format,c:r.last.farbe},{t:"minuten",d:"tafel",f:"12ampm",c:"#f7f3e6"});assert.equal(r.shown,"flex");assert.equal(r.hidden,"none")}
 assert(!/[äöüß]/i.test(en.texts.join()),"deutscher Rest");console.log("UI OK\nEN:",en.texts.join(" | "),"\nDE:",de.texts.join(" | "));
 setTimeout(()=>{for(const d of dirs)try{fs.rmSync(d,{recursive:true,force:true,maxRetries:5,retryDelay:300})}catch{}process.exit(0)},2500)}
