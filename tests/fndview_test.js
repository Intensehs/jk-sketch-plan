/* Node tests: v2.1.9 foundation host (S.fdn / S.gb / S.pb), EW merge, picker, snap. */
var fails=0;
function eq(name,got,want){if(got!==want){fails++;console.error("FAIL "+name+": got "+JSON.stringify(got)+" want "+JSON.stringify(want))}else console.log("ok  "+name)}
function near(name,got,want,eps){if(!isFinite(got)||Math.abs(got-want)>(eps||1e-9)){fails++;console.error("FAIL "+name+": got "+got+" want "+want)}else console.log("ok  "+name)}
function has(name,ok){if(!ok){fails++;console.error("FAIL "+name)}else console.log("ok  "+name)}
function deep(name,got,want){var a=JSON.stringify(got),b=JSON.stringify(want);if(a!==b){fails++;console.error("FAIL "+name+": got "+a+" want "+b)}else console.log("ok  "+name)}

global.LVK=["pts","segs","labels","ops","furn","cols","beams","dims","notes","spots","dlines","rails","stairs","kcs","dcircs"];
function emptyLv(name){var L={id:1,name:name,h:10,slab:5,ceil:9.5};LVK.forEach(function(k){L[k]=[]});return L}
function bindFloor(D){LVK.forEach(function(k){Object.defineProperty(D,k,{configurable:true,enumerable:false,get:function(){return D.L[D.cur][k]},set:function(v){D.L[D.cur][k]=v}})});return D}
function nid(){return S.nid++}
global.nid=nid;
global.esc=function(s){return String(s)};
global.fi=function(L){return L+"'"};
global.toast=function(){};
global.UI={ftgView:false,fndView:null,sel:[],pick:null,clean:false,tool:"sel",beamSz:[9,18]};
global.S=bindFloor({nid:10,cur:0,meta:{name:"old"},L:[emptyLv("Ground Floor"),emptyLv("First Floor")]});
S.L[0].cols=[{id:1,x:10,y:20,w:9,d:9,rot:0,ftg:{l:5,w:4,t:1.5,dep:5}},{id:2,x:30,y:20,w:9,d:9,rot:0}];
global.ftgOf=function(c){var o=(c&&c.ftg)||{};return {l:+o.l||4,w:+o.w||4,t:+o.t||1.5,dep:+o.dep||5}};
global.ftgPoly=function(c){var f=ftgOf(c),hw=f.w/2,hl=f.l/2;return [{x:c.x-hw,y:c.y-hl},{x:c.x+hw,y:c.y-hl},{x:c.x+hw,y:c.y+hl},{x:c.x-hw,y:c.y+hl}]};
global.stCols=function(){return S.L[0].cols};
global.colPoly=function(c){var hw=c.w/24,hd=c.d/24;return [{x:c.x-hw,y:c.y-hd},{x:c.x+hw,y:c.y-hd},{x:c.x+hw,y:c.y+hd},{x:c.x-hw,y:c.y+hd}]};
global.beamPoly=function(m){var L=Math.hypot(m.b.x-m.a.x,m.b.y-m.a.y)||1,nx=-(m.b.y-m.a.y)/L*m.w/24,ny=(m.b.x-m.a.x)/L*m.w/24;return [{x:m.a.x+nx,y:m.a.y+ny},{x:m.b.x+nx,y:m.b.y+ny},{x:m.b.x-nx,y:m.b.y-ny},{x:m.a.x-nx,y:m.a.y-ny}]};
global.wallPoly=function(s){var a=pt(s.a),b=pt(s.b),L=Math.hypot(b.x-a.x,b.y-a.y)||1,h=0.375,nx=-(b.y-a.y)/L*h,ny=(b.x-a.x)/L*h;
 return [{x:a.x+nx,y:a.y+ny},{x:b.x+nx,y:b.y+ny},{x:b.x-nx,y:b.y-ny},{x:a.x-nx,y:a.y-ny}]};
global.pt=function(id){for(var i=0;i<S.pts.length;i++)if(S.pts[i].id===id)return S.pts[i];return null};
global.polyArea=function(P){var a=0;for(var i=0;i<P.length;i++){var p=P[i],q=P[(i+1)%P.length];a+=p.x*q.y-q.x*p.y}return a/2};
global.inPoly=function(x,y,P){var c=false;for(var i=0,j=P.length-1;i<P.length;j=i++){var a=P[i],b=P[j];if(((a.y>y)!==(b.y>y))&&(x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x))c=!c}return c};
global.projSeg=function(x,y,a,b){var dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy;if(L2<1e-12)return {t:0,x:a.x,y:a.y,d:Math.hypot(x-a.x,y-a.y)};
 var t=((x-a.x)*dx+(y-a.y)*dy)/L2,tc=Math.max(0,Math.min(1,t)),px=a.x+dx*tc,py=a.y+dy*tc;return {t:t,tc:tc,x:px,y:py,d:Math.hypot(x-px,y-py)}};
global.gsnap=function(v){return Math.round(v*96)/96};
global.V={s:20};
global.snapR=function(){return 22/V.s};

var fv=require("../src/ftgview.js");
var fnd=require("../src/fndview.js");
var rp=require("../src/refpts.js");

/* ----- chips ----- */
var html=fv.ftgLvChipsHTML();
has("Ground Floor chip",html.indexOf("Ground Floor")>=0);
has("Footing chip",html.indexOf('data-c="lv:ftg"')>=0);
has("Grade Beam chip",html.indexOf('data-c="lv:gb"')>=0);
has("Plinth Beam chip",html.indexOf('data-c="lv:pb"')>=0);

/* ----- old file: missing fdn/gb/pb ----- */
var old=JSON.parse(JSON.stringify({v:3,nid:4,cur:0,meta:{name:"from-218"},L:[
 {name:"Ground Floor",h:10,slab:5,ceil:9.5,pts:[{id:1,x:0,y:0},{id:2,x:10,y:0}],segs:[{id:3,a:1,b:2,k:"O"}],labels:[],ops:[],furn:[],cols:[],beams:[],dims:[],notes:[],spots:[],dlines:[],rails:[],stairs:[],kcs:[],dcircs:[]}
]}));
delete old.fdn;delete old.gb;delete old.pb;delete old.gbeams;delete old.pbeams;
fnd.fndEnsure(old);
has("old file gets empty fdn",old.fdn&&Array.isArray(old.fdn.pts)&&old.fdn.pts.length===0);
has("old file gets empty gb",old.gb&&old.gb.beams.length===0);
has("old file gets empty pb",old.pb&&old.pb.beams.length===0);
eq("old GF walls intact",old.L[0].segs.length,1);

/* ----- routing: tools write to S.fdn, not floors ----- */
fnd.fndEnsure(S);
eq("fdn not in S.L",S.L.some(function(L){return L===S.fdn}),false);
UI.ftgView=true;UI.fndView=null;
fnd.fdnBind(S);
eq("host is fdn",fnd.fdnHost(),"fdn");
eq("S.pts is fdn.pts",S.pts,S.fdn.pts);

function addPt(x,y){var id=nid();S.pts.push({id:id,x:x,y:y});return id}
function addWall(x0,y0,x1,y1){var a=addPt(x0,y0),b=addPt(x1,y1);S.segs.push({id:nid(),a:a,b:b,k:"O"});return S.segs[S.segs.length-1]}
function addBeam(a,b){var m={id:nid(),a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},w:9,d:18};S.beams.push(m);return m}
function addCol(x,y){var c={id:nid(),x:x,y:y,w:9,d:9,rot:0};S.cols.push(c);return c}
function addDim(a,b){var m={id:nid(),a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},off:1};S.dims.push(m);return m}
function addNote(x,y,t){var n={id:nid(),x:x,y:y,t:t||"N"};S.notes.push(n);return n}

var floorSnap=JSON.stringify(S.L);
var w1=addWall(0,0,8,0),w2=addWall(8,0,8,8),w3=addWall(8,8,0,8),w4=addWall(0,8,0,0);
var bm=addBeam({x:0,y:4},{x:8,y:4});
var col=addCol(40,40);
var dim=addDim({x:0,y:0},{x:8,y:0});
var note=addNote(4,4,"SUMP");
eq("fdn has 4 walls",S.fdn.segs.length,4);
eq("fdn has beam",S.fdn.beams.length,1);
eq("fdn has extra col",S.fdn.cols.length,1);
eq("fdn has dim",S.fdn.dims.length,1);
eq("fdn has note",S.fdn.notes.length,1);
eq("GF walls unchanged",S.L[0].segs.length,0);
eq("GF cols still 2 auto",S.L[0].cols.length,2);
eq("GF beams empty",S.L[0].beams.length,0);
eq("FF empty",S.L[1].segs.length,0);
eq("S.L JSON same as before drawing",JSON.stringify(S.L),floorSnap);
has("S.L floors did not gain segs/beams/notes",S.L[0].segs.length===0&&S.L[0].beams.length===0&&S.L[0].notes.length===0&&S.L[1].pts.length===0);

/* delete wall in footing */
S.fdn.segs=S.fdn.segs.filter(function(s){return s.id!==w1.id});
eq("deleted from fdn",S.fdn.segs.length,3);
eq("still not on GF",S.L[0].segs.length,0);

/* undo/redo via stringify (same as snapshot) */
var snap=JSON.stringify(S);
S.fdn.notes=[];
eq("note cleared",S.fdn.notes.length,0);
var restored=JSON.parse(snap);
fnd.fndEnsure(restored);
eq("undo restores fdn note",restored.fdn.notes.length,1);
eq("undo leaves GF notes empty",restored.L[0].notes.length,0);

/* save/load round-trip */
var packed=JSON.parse(JSON.stringify(S));
has("saved fdn enumerable",packed.fdn&&packed.fdn.segs.length===3);
has("saved L has no fdn walls",packed.L[0].segs.length===0);
fnd.fndEnsure(packed);
eq("load fdn walls",packed.fdn.segs.length,3);

/* unbind restores floor getters */
fnd.fdnUnbind(S);UI.ftgView=false;
eq("unbound S.pts is GF",S.pts,S.L[0].pts);
S.segs.push({id:nid(),a:1,b:2,k:"O"});
eq("drawing on GF after exit",S.L[0].segs.length,1);
eq("fdn segs unchanged",S.fdn.segs.length,3);

/* ----- Grade / Plinth routing ----- */
UI.fndView="gb";UI.ftgView=false;
fnd.fdnBind(S);
eq("host gb",fnd.fdnHost(),"gb");
addBeam({x:1,y:1},{x:5,y:1});
eq("gb beam stored",S.gb.beams.length,1);
eq("alias gbeams",S.gbeams.length,1);
eq("not on GF beams after gb",S.L[0].beams.length,0);
fnd.fdnUnbind(S);UI.fndView="pb";
fnd.fdnBind(S);
addBeam({x:2,y:2},{x:6,y:2});
eq("pb beam stored",S.pb.beams.length,1);
eq("layout uses stored pb",fnd.pbLayoutBeams().length,1);
fnd.fdnUnbind(S);UI.fndView=null;

/* ----- picker without Wall first ----- */
var toasts=[];global.toast=function(m){toasts.push(m)};
global.snapPick=function(w){return {x:w.x,y:w.y,snap:"pt"}};
var shown=null;
var _show=rp.rpOnWorld;
S.meta.rp=[{x:0,y:0},{x:10,y:0},{x:0,y:10}];
UI.tool="refpts";UI.clean=false;UI.elev=false;
var el={style:{},innerHTML:""};
global.$=function(){return el};
global.w2s=function(x,y){return {x:x*20,y:y*20}};
global.CW=800;global.CH=600;
var p=rp.rpPlaceRef({x:3,y:4});
has("picker tap with R1-R3 already set returns point",p&&p.x===3&&p.y===4);
has("Clear resets hint",toasts.some(function(t){return /Clear resets/.test(t)}));
has("overlay HTML has COORDINATES",el.innerHTML.indexOf("COORDINATES")>=0);
has("3 dp metres in overlay",el.innerHTML.indexOf("1.524 m")>=0); /* 3-4-5 * 0.3048 = 1.524 */
eq("refs still 3 (not a 4th)",rp.rpPts().length,3);
S.cur=1;
eq("R1-R3 drawing-wide on other floor",rp.rpPts().length,3);
UI.ftgView=true;
eq("R1-R3 in footing view",rp.rpPts().length,3);
UI.ftgView=false;UI.fndView="gb";
eq("R1-R3 in grade beam view",rp.rpPts().length,3);
UI.fndView=null;
eq("not stored on a level",S.L[0].rp==null&&S.L[1].rp==null,true);

/* ----- snap: exact vertex at several zooms ----- */
UI.ftgView=true;fnd.fdnBind(S);
var corner={x:8,y:17.5}; /* F1 4x5 at (10,20) */
[5,12,20,40,80].forEach(function(s){
 V.s=s;
 var R=fv.ftgSnapR();
 var hit=fv.ftgSnapAt({x:corner.x+Math.min(R*0.3,0.08),y:corner.y+Math.min(R*0.3,0.08)});
 eq("zoom "+s+" snap kind corner",hit&&hit.snap,"ftg-pt");
 near("zoom "+s+" exact x",hit.x,corner.x,1e-12);
 near("zoom "+s+" exact y",hit.y,corner.y,1e-12);
});
V.s=20;
/* picker distances from snapped corners */
rp.rpStore([{x:8,y:17.5},{x:12,y:17.5},{x:8,y:22.5}]);
var rows=rp.rpLabelRows({x:12,y:22.5},rp.rpPts(),"m");
eq("R1 dist 3dp",rows[0].v,((Math.hypot(4,5)*0.3048).toFixed(3)+" m"));
eq("R2 dist 3dp",rows[1].v,((5*0.3048).toFixed(3)+" m"));
eq("R3 dist 3dp",rows[2].v,((4*0.3048).toFixed(3)+" m"));

/* ----- EW: footing alone ----- */
fnd.fdnUnbind(S);UI.ftgView=true;S.fdn.segs=[];S.fdn.pts=[];S.fdn.beams=[];S.fdn.cols=[];S.fdn.notes=[];S.fdn.dims=[];
fnd.fdnBind(S);
var loops=fv.ftgEwLoops();
has("footing-only EW has loops",loops.length>=1);
var one=S.L[0].cols.slice(1); /* temporarily one col */
var keep=S.L[0].cols;S.L[0].cols=[keep[0]];
loops=fv.ftgEwLoops();
eq("single footing one EW loop",loops.length,1);
var bb=bbox(loops[0]);
near("EW 1ft outside width",bb.w,4+2,0.05);
near("EW 1ft outside length",bb.h,5+2,0.05);
S.L[0].cols=keep;

function bbox(P){var x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;P.forEach(function(p){x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)});return {x0:x0,y0:y0,x1:x1,y1:y1,w:x1-x0,h:y1-y0}}

/* two overlapping 4x4 rects → one merged loop */
var A=[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:0,y:4}];
var B=[{x:2,y:0},{x:6,y:0},{x:6,y:4},{x:2,y:4}];
var U=fv.ftgPolyUnion([A,B]);
eq("overlapping rects one outer",U.length,1);
var u=bbox(U[0]);
near("union width",u.w,6,0.05);
near("union height",u.h,4,0.05);

/* closed enclosure: 4 wall rectangles, drop inner hole */
var t=0.75;
var frame=[
 [{x:0,y:0},{x:8,y:0},{x:8,y:t},{x:0,y:t}],
 [{x:0,y:8-t},{x:8,y:8-t},{x:8,y:8},{x:0,y:8}],
 [{x:0,y:0},{x:t,y:0},{x:t,y:8},{x:0,y:8}],
 [{x:8-t,y:0},{x:8,y:0},{x:8,y:8},{x:8-t,y:8}]
];
var FU=fv.ftgPolyUnion(frame);
eq("enclosure union one outer (hole dropped)",FU.length,1);
var fb=bbox(FU[0]);
near("enclosure outer ~8",fb.w,8,0.15);
has("no EW inside the sump (centre not a vertex of a small inner loop)",FU.every(function(P){return Math.abs(polyArea(P))>20}));
var off=fv.ftgPolyOff(FU[0],1);
var ob=bbox(off);
near("enclosure EW ~10 wide",ob.w,10,0.3);
has("sump centre not on EW ring",off.every(function(p){return Math.hypot(p.x-4,p.y-4)>2}));

/* open L-shaped wall: two rects, bay (5,5) must stay outside EW */
var Lh=[{x:0,y:-0.375},{x:10,y:-0.375},{x:10,y:0.375},{x:0,y:0.375}];
var Lv=[{x:-0.375,y:0},{x:0.375,y:0},{x:0.375,y:10},{x:-0.375,y:10}];
var LU=fv.ftgPolyUnion([Lh,Lv]);
eq("L union one region",LU.length,1);
var LE=fv.ftgPolyOff(LU[0],1);
has("L EW does not fill the bay",(function(){var c=false;for(var i=0,j=LE.length-1;i<LE.length;j=i++){var a=LE[i],b=LE[j];if(((a.y>5)!==(b.y>5))&&(5<(b.x-a.x)*(5-a.y)/(b.y-a.y)+a.x))c=!c}return !c})());

/* EW selectable by id */
UI.ftgView=true;
var hit=fv.ftgEwHitAt({x:7,y:20},0.6);
has("can hit EW near offset",hit&&hit.k==="ew");

/* tools blocked */
has("roof blocked in host",fnd.fdnToolBlocked("roof"));
has("grid blocked",fnd.fdnToolBlocked("grid"));
has("wall not blocked",!fnd.fdnToolBlocked("draw"));
has("beam not blocked",!fnd.fdnToolBlocked("beam"));

/* floors byte-identical vs a clone taken after unbind */
fnd.fdnUnbind(S);UI.ftgView=false;UI.fndView=null;
var gf=JSON.stringify(S.L);
UI.ftgView=true;fnd.fdnBind(S);
S.pts.push({id:nid(),x:99,y:99});
S.segs.push({id:nid(),a:1,b:2,k:"O"});
eq("L JSON while bound still floor-only",JSON.stringify(S.L),gf);
fnd.fdnUnbind(S);UI.ftgView=false;
eq("L JSON after unbind still floor-only",JSON.stringify(S.L),gf);

if(fails){console.error(fails+" failed");process.exit(1)}
console.log("all passed");
