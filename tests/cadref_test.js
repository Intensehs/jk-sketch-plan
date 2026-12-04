/* Node tests: CAD (DXF) background import – units, layers, blocks (nested / mirrored / rotated), bulge arcs, transform, snap, size limit. */
var fs=require("fs"),path=require("path"),C=require("../src/cadref.js");
var fails=0;
function ok(name,c,info){if(!c){fails++;console.error("FAIL "+name+(info!==undefined?": "+JSON.stringify(info):""))}else console.log("ok  "+name)}
function near(name,got,want,eps){ok(name,Math.abs(got-want)<=(eps||1e-6),{got:got,want:want})}
function fx(n){return fs.readFileSync(path.join(__dirname,"fixtures",n),"utf8")}
function lay(R,n){return R.layers.findIndex(function(l){return l.n===n})}
function hasLine(E,li,x1,y1,x2,y2,eps){eps=eps||1e-3;return E.some(function(e){if(e[0]!=="L"||(li!=null&&e[1]!==li))return false;
 function m(a,b,c,d){return Math.abs(a-c)<=eps&&Math.abs(b-d)<=eps}return (m(e[2],e[3],x1,y1)&&m(e[4],e[5],x2,y2))||(m(e[2],e[3],x2,y2)&&m(e[4],e[5],x1,y1))})}
function arcMid(e){var sw=C.cadSweep(e[5],e[6]),a=e[5]+sw/2;return [e[2]+e[4]*Math.cos(a),e[3]+e[4]*Math.sin(a)]}
/* ---- bulge maths ---- */
var b1=C.cadBulgeArc({x:0,y:0},{x:2,y:0},1);near("bulge 1 centre x",b1.cx,1);near("bulge 1 centre y",b1.cy,0);near("bulge 1 radius",b1.r,1);
var m1=arcMid(["A",0,b1.cx,b1.cy,b1.r,b1.a0,b1.a1]);near("bulge +1 (CCW) bulges to the right of travel: mid y",m1[1],-1);
var b2=C.cadBulgeArc({x:0,y:0},{x:2,y:0},-1),m2=arcMid(["A",0,b2.cx,b2.cy,b2.r,b2.a0,b2.a1]);near("bulge -1 (CW) mid y",m2[1],1);
var bq=C.cadBulgeArc({x:0,y:0},{x:1,y:1},Math.tan(Math.PI/8));near("quarter arc bulge radius",bq.r,1);near("quarter sweep 90°",C.cadSweep(bq.a0,bq.a1),Math.PI/2);
/* ---- mm house (AC1015, LWPOLYLINE, block DOOR900 normal + mirrored, TEXT, MTEXT, CIRCLE) ---- */
var R=C.cadParseDXF(fx("house_mm.dxf"));
ok("mm: $INSUNITS 4 -> mm",R.units==="mm",R.units);
["WALL","WINDOW","DOOR","TEXT","COLUMN"].forEach(function(n){ok("mm layer "+n,lay(R,n)>=0)});
var W=lay(R,"WALL"),Dl=lay(R,"DOOR");
ok("outer wall rectangle closed edge",hasLine(R.e,W,0,7500,0,0));
ok("inner wall edge",hasLine(R.e,W,230,230,8770,230));
ok("partition line",hasLine(R.e,W,5000,230,5000,7270));
var win=R.e.filter(function(e){return e[0]==="A"&&e[1]===lay(R,"WINDOW")});ok("window bulge -> one arc",win.length===1,win.length);
var wm=arcMid(win[0]);near("bulge arc mid x",wm[0],2250,0.01);near("bulge arc mid y",wm[1],-750,0.01);near("bulge arc r",win[0][4],750,0.01);
ok("door block line at insert",hasLine(R.e,Dl,5115,2000,6015,2000));
ok("door block jamb line",hasLine(R.e,Dl,5115,2000,5115,2900));
ok("mirrored door: jamb goes down (yScale -1)",hasLine(R.e,Dl,2000,7270,2000,6370));
var darcs=R.e.filter(function(e){return e[0]==="A"&&e[1]===Dl});ok("two door swing arcs",darcs.length===2,darcs.length);
var dm=darcs.map(arcMid);ok("normal swing arc mid above-right",dm.some(function(p){return Math.abs(p[0]-(5115+636.4))<1&&Math.abs(p[1]-(2000+636.4))<1}),dm);
ok("mirrored swing arc mid below-right",dm.some(function(p){return Math.abs(p[0]-(2000+636.4))<1&&Math.abs(p[1]-(7270-636.4))<1}),dm);
var col=R.e.filter(function(e){return e[0]==="C"});ok("column circle",col.length===1&&col[0][2]===4500&&col[0][3]===3750&&col[0][4]===150,col);
var tx=R.e.filter(function(e){return e[0]==="T"}).map(function(e){return e[6]});ok("TEXT kept",tx.indexOf("BED ROOM")>=0,tx);ok("MTEXT \\P -> space",tx.indexOf("HALL 5000 x 7000")>=0,tx);
ok("mm counts INSERT 2",R.counts.INSERT===2,R.counts);
near("mm extents width",R.ext.w,9000,1e-6);
/* place at 0,0: 9000 mm = 29.5276 ft, CAD Y-up -> app Y-down */
var it=C.cadBuildItem(R,{name:"mm",lv:"L1"}).item;near("item k mm",it.k,1/304.8,1e-12);
var X=C.cadXf(it),p=X(9000,7500);near("9000 mm -> ft",p[0],29.527559,1e-5);near("7500 mm up -> -24.606 ft (Y down)",p[1],-24.606299,1e-5);
var it2=C.cadBuildItem(R,{name:"mm",lv:"L1",u:"cm"}).item;near("unit override cm",C.cadXf(it2)(9000,0)[0],9000/30.48,1e-6);
var it3=C.cadBuildItem(R,{lv:"L1",sc:2,rot:90,ox:10,oy:5}).item,X3=C.cadXf(it3),q=X3(304.8,0);near("rot 90: +x -> up (Y-)",q[0],10,1e-9);near("rot 90 scale 2",q[1],5-2,1e-9);
var it4=C.cadBuildItem(R,{lv:"L1",place:"view",center:{x:100,y:50}}).item,c4=C.cadXf(it4)((R.ext.x0+R.ext.x1)/2,(R.ext.y0+R.ext.y1)/2);near("centre on view x",c4[0],100,1e-3);near("centre on view y",c4[1],50,1e-3);
var lsel={};R.layers.forEach(function(l,i){lsel[i]=l.n==="WALL"});var it5=C.cadBuildItem(R,{lv:"L1",layers:lsel}).item;ok("layer filter keeps only WALL",it5.layers.length===1&&it5.e.every(function(e){return e[1]===0}),it5.layers);
ok("item JSON round trip (no cache leak)",(function(){C.cadCache(it);var j=JSON.stringify(it);return j.indexOf("_cc")<0&&JSON.parse(j).e.length===it.e.length})());
/* ---- snap ---- */
var R1=0.5,s=C.cadSnapAt({x:29.4,y:-0.1},R1,[it]);ok("snap to imported corner end point",s&&s.snap==="cad-pt"&&Math.abs(s.x-29.527559)<1e-5&&Math.abs(s.y)<1e-9,s);
var mid=C.cadXf(it)(4500,230),s2=C.cadSnapAt({x:mid[0]+0.1,y:mid[1]},0.3,[it]);ok("snap to imported midpoint",s2&&s2.snap==="cad-mid"&&Math.abs(s2.x-mid[0])<1e-9,s2);
var cc=C.cadXf(it)(4500,3750),s3=C.cadSnapAt({x:cc[0]+0.1,y:cc[1]},0.3,[it]);ok("snap to column centre",s3&&s3.snap==="center",s3);
var wm2=C.cadXf(it)(2250,-750),s4=C.cadSnapAt({x:wm2[0],y:wm2[1]+0.05},0.3,[it]);ok("snap to bulge-arc midpoint",s4&&s4.snap==="cad-mid"&&Math.abs(s4.y-wm2[1])<1e-6,s4);
it.layers[0].on=false;var lw=it.layers.findIndex(function(l){return l.n==="WALL"});it.layers.forEach(function(l){l.on=true});it.layers[lw].on=false;
ok("hidden layer does not snap",!C.cadSnapAt({x:29.4,y:-0.1},R1,[it]));it.layers[lw].on=true;
it.snap=false;ok("snap off per item",!C.cadSnapAt({x:29.4,y:-0.1},R1,[it]));it.snap=true;it.on=false;ok("hidden item does not snap",!C.cadSnapAt({x:29.4,y:-0.1},R1,[it]));it.on=true;
/* ---- ft house (R12 POLYLINE/VERTEX, nested + rotated inserts, ARC, CIRCLE) ---- */
var F=C.cadParseDXF(fx("house_ft.dxf"));ok("ft: $INSUNITS 2 -> ft",F.units==="ft",F.units);
var AW=lay(F,"A-WALL"),G=lay(F,"A-GLAZ");
ok("R12 closed polyline edge",hasLine(F.e,AW,0,24,0,0));ok("R12 inner polyline",hasLine(F.e,AW,0.75,0.75,29.25,0.75));
var fa=F.e.filter(function(e){return e[0]==="A"&&e[1]===AW});ok("R12 bulge arc",fa.length===1,fa.length);var fm=arcMid(fa[0]);near("bulge -0.5 mid x",fm[0],7.5,1e-3);near("bulge -0.5 mid y",fm[1],25.25,1e-3);
ok("nested WIN2>WIN4 first",hasLine(F.e,G,20,0,24,0)&&hasLine(F.e,G,20,0.2,24,0.2));ok("nested WIN2>WIN4 second",hasLine(F.e,G,25,0,29,0)&&hasLine(F.e,G,25,0.2,29,0.2));
ok("rotated 90° insert",hasLine(F.e,G,30,8,30,12)&&hasLine(F.e,G,29.8,8,29.8,12));
var da=F.e.filter(function(e){return e[0]==="A"&&e[1]===lay(F,"A-DOOR")});ok("ARC degrees->radians",da.length===1&&Math.abs(C.cadSweep(da[0][5],da[0][6])-Math.PI/2)<1e-6,da);
var fit=C.cadBuildItem(F,{lv:"fdn"}).item;near("ft item k=1",fit.k,1);ok("foundation level key kept",fit.lv==="fdn");
/* ---- units guess / limits ---- */
ok("guess mm",C.cadGuessUnits({w:9000,h:7500})==="mm");ok("guess ft",C.cadGuessUnits({w:30,h:24})==="ft");ok("guess m",C.cadGuessUnits({w:9,h:7.5})==="m");
var noUnits=fx("house_mm.dxf").replace("$INSUNITS\n70\n4\n","$INSUNITS\n70\n0\n"),RN=C.cadParseDXF(noUnits);ok("no INSUNITS -> null + guess mm",RN.units===null&&RN.guess==="mm",[RN.units,RN.guess]);
var RL=C.cadParseDXF(fx("house_mm.dxf"),{max:5});ok("limit truncates and counts the rest",RL.e.length===5&&RL.truncated>0,[RL.e.length,RL.truncated]);
var big={e:[]};for(var i=0;i<90000;i++)big.e.push(["L",0,i,i,i+1,i+1]);big.e.push(["T",0,0,0,1,0,"x"]);var sh=C.cadShrink(big);ok("huge import shrunk under size cap",JSON.stringify(sh.e).length<=2600000&&sh.notes.length>0,sh.notes);
ok("DWG binary rejected with save-as-DXF hint",(function(){try{C.cadParseDXF("AC1032\u0000\u0000binary");return false}catch(e){return /DXF/.test(e.message)}})());
/* ---- ranked together with drawn points through snapmark.js osnPts / osnapAt ---- */
global.S={pts:[{id:1,x:5,y:5}],segs:[],cols:[],beams:[],rails:[],cur:0,L:[{id:0}],meta:{}};global.snapR=function(){return 0.5};
var SM=require("../src/snapmark.js");
var cit=C.cadBuildItem(F,{lv:"L0"}).item;S.meta.cad=[cit];global.fdnHost=function(){return null};
global.cadPtsNear=C.cadPtsNear;
var near1=C.cadPtsNear({x:0.1,y:0.1},0.6,[cit]);ok("cadPtsNear returns CAD corner + nothing far",near1.some(function(p){return p.snap==="cad-pt"&&p.x===0&&p.y===0}),near1);
var o1=SM.osnPts({x:0.1,y:0.1},0.6),k1=o1.filter(function(p){return /^cad/.test(p.snap)}).length;ok("osnPts(w,R) includes CAD points (hidden when called without w)",k1>0&&SM.osnPts().filter(function(p){return /^cad/.test(p.snap)}).length===0,k1);
ok("osnKind maps cad-pt -> corner (square), cad-mid -> mid (triangle)",SM.osnKind("cad-pt")==="corner"&&SM.osnKind("cad-mid")==="mid");
var a1=SM.osnPick(SM.osnPts({x:15.1,y:-0.7},0.6),{x:15.1,y:-0.7},0.6);ok("CAD end point (15,-0.75) picked, kind corner",a1&&a1.snap==="cad-pt"&&a1.x===15&&Math.abs(a1.y+0.75)<1e-9,a1);
S.pts.push({id:2,x:0.2,y:0.2});
var a2=SM.osnPick(SM.osnPts({x:0.05,y:0.05},0.6),{x:0.05,y:0.05},0.6);ok("CAD corner nearer than a drawn point -> CAD wins",a2&&a2.snap==="cad-pt"&&a2.x===0,a2);
var a3=SM.osnPick(SM.osnPts({x:0.19,y:0.19},0.6),{x:0.19,y:0.19},0.6);ok("drawn point nearer than the CAD corner -> drawn wins (same class, nearest)",a3&&a3.snap==="pt"&&a3.x===0.2,a3);
var ao=SM.osnapAt({x:0.1,y:0.1});ok("osnapAt (Picker) snaps to CAD corner with kind corner",ao&&ao.kind==="corner"&&ao.x===0&&ao.y===0,ao);
console.log(fails?fails+" FAILED":"all cadref tests passed");process.exit(fails?1:0);
