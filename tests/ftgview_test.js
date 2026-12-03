/* Node tests: Footing view items, snap sites, session-only flag, shared S.meta.rp. */
var fails=0;
function eq(name,got,want){if(got!==want){fails++;console.error("FAIL "+name+": got "+JSON.stringify(got)+" want "+JSON.stringify(want))}else console.log("ok  "+name)}
function near(name,got,want,eps){if(!isFinite(got)||Math.abs(got-want)>(eps||1e-9)){fails++;console.error("FAIL "+name+": got "+got+" want "+want)}else console.log("ok  "+name)}
function has(name,ok){if(!ok){fails++;console.error("FAIL "+name)}else console.log("ok  "+name)}

global.S={L:[{name:"Ground Floor",cols:[{id:1,x:10,y:20,w:9,d:9,rot:0,ftg:{l:5,w:4,t:1.5,dep:5}},{id:2,x:30,y:20,w:9,d:9,rot:0}],pts:[],segs:[],labels:[],ops:[],furn:[],beams:[]},
 {name:"First Floor",cols:[],pts:[],segs:[],labels:[],ops:[],furn:[],beams:[]}],cur:0,meta:{name:"old"}};
global.UI={ftgView:false,sel:[],pick:null,clean:false};
global.esc=function(s){return String(s)};
global.fi=function(L){return L+"'"};
global.ftgOf=function(c){var o=(c&&c.ftg)||{};return {l:+o.l||4,w:+o.w||4,t:+o.t||1.5,dep:+o.dep||5}};
global.ftgPoly=function(c){var f=ftgOf(c),hw=f.w/2,hl=f.l/2;return [{x:c.x-hw,y:c.y-hl},{x:c.x+hw,y:c.y-hl},{x:c.x+hw,y:c.y+hl},{x:c.x-hw,y:c.y+hl}]};
global.stCols=function(){return S.L[0].cols};
global.ftgTypes=function(cols){return [{mark:"F1",items:[cols[0]]},{mark:"F2",items:[cols[1]]}]};
global.colTypes=function(cols){return [{mark:"C1",items:cols}]};
global.markOf=function(types,it){for(var i=0;i<types.length;i++)if(types[i].items.indexOf(it)>=0)return types[i].mark;return ""};
global.gsnap=function(v){return Math.round(v*96)/96};

var fv=require("../src/ftgview.js");
var items=fv.ftgPlanItems();
eq("two footings",items.length,2);
eq("mark F1",items[0].mark,"F1");
near("footing w",items[0].f.w,4);
near("footing l",items[0].f.l,5);
eq("poly 4 corners",items[0].poly.length,4);
near("centred on column x", (items[0].poly[0].x+items[0].poly[2].x)/2, 10);
near("centred on column y", (items[0].poly[0].y+items[0].poly[2].y)/2, 20);

var pts=fv.ftgSnapPts();
has("centre snap",pts.some(function(p){return p.snap==="ftg-c"&&p.x===10&&p.y===20}));
has("corner snap",pts.some(function(p){return p.snap==="ftg-pt"&&Math.abs(p.x-8)<1e-9&&Math.abs(p.y-17.5)<1e-9}));
has("edge midpoint",pts.some(function(p){return p.snap==="ftg-mid"&&Math.abs(p.x-10)<1e-9&&Math.abs(p.y-17.5)<1e-9}));
var hit=fv.ftgSnapAt({x:10.01,y:20.01},0.5);
eq("snap near centre",hit.snap,"ftg-c");
near("snap x gsnap-ready",hit.x,10);

UI.ftgView=true;
eq("flag is session UI not S",S.ftgView,undefined);
eq("flag not on meta",S.meta.ftgView,undefined);
eq("old files still open",S.meta.name,"old");
var html=fv.ftgLvChipsHTML();
has("Ground Floor chip",html.indexOf("Ground Floor")>=0);
has("First Floor chip",html.indexOf("First Floor")>=0);
has("Footing chip",html.indexOf("Footing")>=0);
has("Footing chip on",html.indexOf('data-c="lv:ftg"')>=0&&html.indexOf("lvb on")>=0);
has("Grade Beam chip",html.indexOf('data-c="lv:gb"')>=0);
has("Plinth Beam chip",html.indexOf('data-c="lv:pb"')>=0);
has("EW poly is 1ft outside", (function(){var ew=fv.ftgEwPoly(items[0].poly),bb=function(P){var x0=Infinity,x1=-Infinity;P.forEach(function(p){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x)});return x1-x0};return Math.abs(bb(ew)-bb(items[0].poly)-2)<1e-6})());

var rp=require("../src/refpts.js");
rp.rpStore([{x:10,y:20},{x:30,y:20},{x:10,y:40}]);
deepRp();
function deepRp(){
 var a=JSON.stringify(rp.rpPts()),b=JSON.stringify([{x:10,y:20},{x:30,y:20},{x:10,y:40}]);
 if(a!==b){fails++;console.error("FAIL shared S.meta.rp: got "+a)}else console.log("ok  shared S.meta.rp")}
S.cur=1;
eq("picker still drawing-wide on other floor",rp.rpPts().length,3);
UI.ftgView=true;
eq("picker still there in footing view",rp.rpPts().length,3);
eq("not copied onto a level",S.L[0].rp==null&&S.L[1].rp==null,true);

if(fails){console.error(fails+" failed");process.exit(1)}
console.log("all passed");
