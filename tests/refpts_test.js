/* Node tests: Coordinate Picker formatting + drawing-scoped (not per-level) storage. */
var rp=require("../src/refpts.js");
var fails=0;
function eq(name,got,want){if(got!==want){fails++;console.error("FAIL "+name+": got "+JSON.stringify(got)+" want "+JSON.stringify(want))}else console.log("ok  "+name)}
function near(name,got,want,eps){if(Math.abs(got-want)>(eps||1e-9)){fails++;console.error("FAIL "+name+": got "+got+" want "+want)}else console.log("ok  "+name)}
function deep(name,got,want){var a=JSON.stringify(got),b=JSON.stringify(want);if(a!==b){fails++;console.error("FAIL "+name+": got "+a+" want "+b)}else console.log("ok  "+name)}

near("10 ft in metres",rp.rpFtToM(10),3.048);
eq("m 3 decimals",rp.rpFmtDist(10,"m"),"3.048 m");
eq("cm 1 decimal",rp.rpFmtDist(10,"cm"),"304.8 cm");
eq("zero",rp.rpFmtDist(0,"m"),"0.000 m");
eq("example 2.345 m",rp.rpFmtDist(2.345/0.3048,"m"),"2.345 m");
eq("example 1.200 m",rp.rpFmtDist(1.2/0.3048,"m"),"1.200 m");
eq("example 3.010 m as cm",rp.rpFmtDist(3.010/0.3048,"cm"),"301.0 cm");

var refs=[{x:0,y:0},{x:10,y:0},{x:0,y:10}];
eq("label at origin m",rp.rpLabelText({x:0,y:0},refs,"m"),"COORDINATES\nR1  0.000 m\nR2  3.048 m\nR3  3.048 m");
eq("label at origin cm",rp.rpLabelText({x:0,y:0},refs,"cm"),"COORDINATES\nR1  0.0 cm\nR2  304.8 cm\nR3  304.8 cm");
eq("3-4-5 triangle m",rp.rpLabelText({x:3,y:4},[{x:0,y:0}],"m"),"COORDINATES\nR1  1.524 m");
eq("empty refs",rp.rpLabelText({x:1,y:1},[],"m"),"");
eq("header COORDINATES",rp.rpLabelText({x:0,y:0},refs,"m").split("\n")[0],"COORDINATES");
eq("no element name in overlay",/footing|corner|column|wall/i.test(rp.rpLabelText({x:0,y:0},refs,"m")),false);
eq("html has COORDINATES header",rp.rpLabelHTML({x:0,y:0},refs,"m").indexOf('class="rp-h">COORDINATES')>=0,true);
eq("html teal rows",rp.rpLabelHTML({x:0,y:0},refs,"m").indexOf("rp-dot")>=0&&rp.rpLabelHTML({x:0,y:0},refs,"m").indexOf("rp-k")>=0&&rp.rpLabelHTML({x:0,y:0},refs,"m").indexOf("rp-v")>=0,true);
eq("html three rows",rp.rpLabelHTML({x:0,y:0},refs,"m").split("rp-r").length-1,3);
eq("teal token",rp.RP_TEAL,"#0d9488");

var gA=rp.rpGuides({x:12,y:9},refs),gB=rp.rpGuides({x:18,y:14},refs);
eq("guides three segments",gA.length,3);
deep("guides from A to R1",gA[0],{x1:12,y1:9,x2:0,y2:0});
deep("guides from A to R2",gA[1],{x1:12,y1:9,x2:10,y2:0});
eq("B origin not A",gB[0].x1===18&&gB[0].y1===14,true);
eq("old A origin gone on B",gB.every(function(s){return s.x1!==12||s.y1!==9}),true);
eq("no guides without point",rp.rpGuides(null,refs).length,0);
eq("no guides without refs",rp.rpGuides({x:1,y:1},[]).length,0);
var pin=rp.rpPinGeom({x:40,y:80});
eq("pin tip is the vertex x",pin.tx,40);
eq("pin tip is the vertex y",pin.ty,80);
eq("pin head offset up-right x",pin.hx>pin.tx,true);
eq("pin head offset up-right y",pin.hy<pin.ty,true);
eq("guides still end at vertex not head",gA[0].x2===0&&gA[0].y2===0,true);

deep("sanitize keeps x,y only",rp.rpSanitize([{x:1,y:2,z:9,id:4},{x:"3",y:"4"}]),[{x:1,y:2},{x:3,y:4}]);
deep("sanitize drops junk and caps at 3",rp.rpSanitize([{x:1,y:1},{x:NaN,y:2},null,{x:2,y:2},{x:3,y:3},{x:4,y:4}]),[{x:1,y:1},{x:2,y:2},{x:3,y:3}]);
deep("sanitize missing field is empty",rp.rpSanitize(undefined),[]);

global.S={L:[{name:"Ground Floor",pts:[],segs:[]},{name:"First Floor",pts:[],segs:[]}],cur:0,meta:{name:"old"}};
deep("old drawing without meta.rp",rp.rpPts(),[]);
rp.rpStore([{x:10,y:20},{x:30,y:40},{x:0,y:5}]);
deep("stored once on S.meta.rp",S.meta.rp,[{x:10,y:20},{x:30,y:40},{x:0,y:5}]);
global.S.cur=1;
deep("same points after switching level",rp.rpPts(),[{x:10,y:20},{x:30,y:40},{x:0,y:5}]);
global.S.L.push({name:"Second Floor",pts:[],segs:[]});
deep("same points after adding a later level",rp.rpPts(),[{x:10,y:20},{x:30,y:40},{x:0,y:5}]);
eq("not copied onto a level array",S.L[0].rp==null&&S.L[1].rp==null,true);
rp.rpStore([]);
eq("clear deletes meta.rp so old-style files stay clean",S.meta.rp==null,true);
eq("name/other meta untouched",S.meta.name,"old");

/* Fresh session: Picker tool + R1–R3 already set, tap shows distances (no Wall tool first). */
global.UI={tool:"refpts",clean:false,elev:false,refUnit:"m"};
global.toast=function(m){global._toast=m};
global.snapPick=function(w){return {x:w.x,y:w.y}};
global.CW=400;global.CH=400;
global.w2s=function(x,y){return {x:x,y:y}};
var el={style:{display:"none"},innerHTML:""};
global.$=function(id){return id==="refdist"?el:{style:{},innerHTML:""}};
global.render=function(){};
rp.rpStore([{x:0,y:0},{x:10,y:0},{x:0,y:10}]);
eq("fresh session three refs ready",rp.rpReady(),true);
var got=rp.rpPlaceRef({x:3,y:4});
eq("picker tap returns the point",got.x===3&&got.y===4,true);
eq("does not add a 4th ref",rp.rpPts().length,3);
eq("shows COORDINATES overlay",el.innerHTML.indexOf("COORDINATES")>=0,true);
eq("metres 3 decimals for 3-4-5",el.innerHTML.indexOf("1.524 m")>=0,true);
eq("Clear resets hint",/Clear resets/.test(global._toast||""),true);
eq("html has close button",rp.rpLabelHTML({x:0,y:0},refs,"m").indexOf("rp-x")>=0,true);

var scheduled=[];
var _st=setTimeout,_ct=clearTimeout;
global.setTimeout=function(fn,ms){var id=scheduled.length+1;scheduled.push({id:id,fn:fn,ms:ms});return id};
global.clearTimeout=function(id){scheduled=scheduled.filter(function(t){return t.id!==id})};
el.style.display="none";el.innerHTML="";
rp.rpShow(3,4);
eq("rpShow writes COORDINATES",el.innerHTML.indexOf("COORDINATES")>=0,true);
eq("overlay visible immediately",el.style.display,"block");
eq("no auto-hide timeout scheduled",scheduled.length,0);
scheduled.forEach(function(t){if(t.ms<=5000)t.fn()});
eq("still visible after a 5s wait",el.style.display,"block");
eq("_rpAt stays until dismissed",!!(UI._rpAt&&UI._rpAt.x===3&&UI._rpAt.y===4),true);
eq("close button bound",typeof el.querySelector==="function"?true:!!el.innerHTML.match(/rp-x/),true);
rp.rpHide();
eq("rpHide hides the card",el.style.display,"none");
eq("rpHide clears _rpAt",UI._rpAt,null);
rp.rpShow(1,2);
eq("shown again before next pick",el.style.display,"block");
global.setTimeout=_st;global.clearTimeout=_ct;

if(fails){console.error(fails+" failed");process.exit(1)}
console.log("all passed");
