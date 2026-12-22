// Spielt die Stream-Deck-App nach: registriert, zeigt zwei Tasten, ändert Einstellungen.
const http=require("http"),crypto=require("crypto"),{spawn}=require("child_process"),fs=require("fs"),assert=require("assert");
const got=[];const srv=http.createServer();
srv.on("upgrade",(q,s)=>{s.write("HTTP/1.1 101 X\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: "+crypto.createHash("sha1").update(q.headers["sec-websocket-key"]+"258EAFA5-E914-47DA-95CA-C5AB0DC85B11").digest("base64")+"\r\n\r\n");
 const send=o=>{const b=Buffer.from(JSON.stringify(o));s.write(Buffer.concat([Buffer.from(b.length<126?[0x81,b.length]:[0x81,126,b.length>>8,b.length&255]),b]))};
 let buf=Buffer.alloc(0);s.on("error",()=>{});s.on("data",d=>{buf=Buffer.concat([buf,d]);for(;;){if(buf.length<2)return;let n=buf[1]&127,o=2;if(n===126){if(buf.length<4)return;n=buf.readUInt16BE(2);o=4}if(buf.length<o+4+n)return;const m=buf.subarray(o,o+4),p=Buffer.from(buf.subarray(o+4,o+4+n)).map((x,i)=>x^m[i%4]);if((buf[0]&15)===1)got.push(JSON.parse(p));buf=buf.subarray(o+4+n)}});
 const ev=(event,context,settings)=>send({event,context,device:/^(s-|aus|N|.12|x-)/.test(context)?"E":"D",action:"de.local.grosseuhr.feld",payload:{settings}});
 setTimeout(()=>{ev("willAppear","H",{teil:"stunden",druck:"design"});ev("willAppear","M",{teil:"minuten"});ev("willAppear","S",{teil:"sekunden"});["tag","monat","jahr","jahrhundert","jahrkurz"].forEach(t=>ev("willAppear",t,{teil:t}));for(const d of ["tafel","flip","oszi"])ev("willAppear","s-"+d,{teil:"sekunden",design:d});ev("willAppear","aus",{teil:"sekunden",design:"tafel",animation:"aus"});ev("willAppear","N",{teil:"minuten"});for(const d of ["flip","tafel","nixie","oszi"]){ev("willAppear","x-"+d,{teil:"ampm"});setTimeout(()=>ev("didReceiveSettings","x-"+d,{teil:"ampm",design:d}),400)}ev("willAppear","h12",{teil:"stunden",format:"12ampm"});ev("willAppear","h12ohne",{teil:"stunden",format:"12"});ev("willAppear","m12",{teil:"minuten",format:"12ampm"});setTimeout(()=>ev("didReceiveSettings","N",{teil:"minuten",design:"nixie"}),400);setTimeout(()=>ev("keyDown","S",{}),50)},100);
 setTimeout(()=>ev("didReceiveSettings","M",{teil:"minuten",farbe:"#ff8800",hintergrund:"kaputt",druck:"design"}),2300);
 setTimeout(()=>ev("keyDown","H",{}),2600);setTimeout(()=>ev("keyDown","M",{}),3000);
 setTimeout(()=>{const txt=c=>got.filter(g=>g.event==="setImage"&&g.context===c).map(g=>Buffer.from(g.payload.image.split(",")[1],"base64").toString());
  const n=new Date(),two=x=>String(x).padStart(2,"0");
  assert.deepEqual(got[0],{event:"reg",uuid:"U"});
  assert(txt("H")[0].includes(`>${two(n.getHours())}<`));
  assert(txt("M").some(x=>x.includes("#ff8800")&&x.includes("#000000")));const st=c=>got.filter(g=>g.event==="setSettings"&&g.context===c).map(g=>g.payload.design+g.payload.teil);assert.deepEqual(st("H"),["flipstunden","punktestunden"]);assert.deepEqual(st("M"),["flipminuten","punkteminuten"]);assert(txt("H").at(-1).includes("circle"));assert(txt("S").length>=3,"Sekunden laufen");
  
  const y=String(n.getFullYear());for(const [t,v] of [["tag",two(n.getDate())],["monat",two(n.getMonth()+1)],["jahr",y],["jahrhundert",y.slice(0,2)],["jahrkurz",y.slice(2)]])assert(txt(t)[0].includes(`>${v}<`),t);
  assert.equal(got.filter(g=>g.event==="setSettings"&&g.context==="S").length,2,"Druck auf S darf nichts tun");
  const c=Object.fromEntries(["s-tafel","s-flip","s-oszi","aus","N"].map(k=>[k,txt(k).length]));console.log(c);assert(c["s-tafel"]>=7&&c["s-flip"]>=11&&c["s-oszi"]>=11&&c.aus<=5&&c.N>=8,"Animationen");
  assert(txt("x-flip")[0].includes(`>${n.getHours()<12?"AM":"PM"}<`));for(const d of ["flip","tafel","nixie","oszi"])assert(txt("x-"+d).length>=5,"AM/PM-Animation "+d);
  for(const k of ["x-flip","x-tafel","x-nixie","x-oszi","s-tafel","s-flip","s-oszi","N"])assert(txt(k).every(x=>!/NaN|undefined/.test(x)),k);
  const h12=two(n.getHours()%12||12),half=n.getHours()<12?"AM":"PM";assert(txt("h12")[0].includes(`>${h12}<`)&&txt("h12")[0].includes(`>${half}<`),"12h mit AM/PM");assert(txt("h12ohne")[0].includes(`>${h12}<`)&&!/[AP]M</.test(txt("h12ohne")[0]),"12h ohne");assert(!/[AP]M</.test(txt("m12")[0]),"Minuten ohne AM/PM");
  const src=fs.readFileSync(__dirname+"/../de.local.grosseuhr.sdPlugin/bin/plugin.js","utf8"),P=new Function(src.slice(src.indexOf("const PARTS"),src.indexOf("const keys"))+"return PARTS")();
  assert.deepEqual([0,1,11,12,13,23].map(h=>P.stunden(new Date(2026,0,1,h),{format:"12"})),[12,1,11,12,1,11]);assert.equal(P.stunden(new Date(2026,0,1,0)),0);
  console.log("OK H",txt("H").length,"M",txt("M").length,"S",txt("S").length);p.kill();process.exit(0)},3600)});
let p;srv.listen(0,"127.0.0.1",()=>{p=spawn(process.execPath,[__dirname+"/../de.local.grosseuhr.sdPlugin/bin/plugin.js","-port",srv.address().port,"-pluginUUID","U","-registerEvent","reg","-info","{}"],{stdio:"inherit"})});
setTimeout(()=>{console.log("TIMEOUT",got.length);p.kill();process.exit(1)},10000);
