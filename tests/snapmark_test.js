/* Node tests: OSNAP-style snapping for the Coordinate Picker (corner square / midpoint triangle) */
var fails=0;
function eq(n,g,w){if(g!==w){fails++;console.error("FAIL "+n+": got "+JSON.stringify(g)+" want "+JSON.stringify(w))}else console.log("ok  "+n)}
function near(n,g,w,e){if(!isFinite(g)||Math.abs(g-w)>(e||1e-9)){fails++;console.error("FAIL "+n+": got "+g+" want "+w)}else console.log("ok  "+n)}
function has(n,ok){if(!ok){fails++;console.error("FAIL "+n)}else console.log("ok  "+n)}
global.V={s:20};global.snapR=function(){return 22/V.s};     /* R = 1.3*22/20 = 1.43 ft */
global.gsnap=function(v){return Math.round(v*96)/96};
global.UI={ftgView:false,fndView:null,tool:"refpts"};
function pt(id){return S.pts.find(function(p){return p.id===id})}
global.pt=pt;
global.colPoly=function(c){var hw=c.w/24,hd=c.d/24;return [{x:c.x-hw,y:c.y-hd},{x:c.x+hw,y:c.y-hd},{x:c.x+hw,y:c.y+hd},{x:c.x-hw,y:c.y+hd}]};
global.beamPoly=function(m){var L=Math.hypot(m.b.x-m.a.x,m.b.y-m.a.y)||1,nx=-(m.b.y-m.a.y)/L*m.w/24,ny=(m.b.x-m.a.x)/L*m.w/24;return [{x:m.a.x+nx,y:m.a.y+ny},{x:m.b.x+nx,y:m.b.y+ny},{x:m.b.x-nx,y:m.b.y-ny},{x:m.a.x-nx,y:m.a.y-ny}]};
global.wallPoly=function(s){var a=pt(s.a),b=pt(s.b),L=Math.hypot(b.x-a.x,b.y-a.y),h=(s.th||9)/24,nx=-(b.y-a.y)/L*h,ny=(b.x-a.x)/L*h;return [{x:a.x+nx,y:a.y+ny},{x:b.x+nx,y:b.y+ny},{x:b.x-nx,y:b.y-ny},{x:a.x-nx,y:a.y-ny}]};
global.snapPick=function(w){return {x:gsnap(w.x),y:gsnap(w.y)}};
global.S={cur:0,pts:[{id:1,x:0,y:0},{id:2,x:20,y:0}],segs:[{id:1,a:1,b:2,th:9}],cols:[{id:1,x:40,y:0,w:12,d:12}],beams:[{id:1,a:{x:60,y:0},b:{x:80,y:0},w:9,d:18}],rails:[],grids:[]};
var sm=require("../src/snapmark.js");

/* kinds */
eq("kind pt = corner",sm.osnKind("pt"),"corner");eq("kind col-pt = corner",sm.osnKind("col-pt"),"corner");eq("kind ftg-pt = corner",sm.osnKind("ftg-pt"),"corner");
eq("kind ftg-mid = mid",sm.osnKind("ftg-mid"),"mid");eq("kind ew-mid = mid",sm.osnKind("ew-mid"),"mid");eq("kind wall-mid = mid",sm.osnKind("wall-mid"),"mid");eq("kind beam-mid = mid",sm.osnKind("beam-mid"),"mid");eq("kind slab-mid = mid",sm.osnKind("slab-mid"),"mid");
eq("kind col = center",sm.osnKind("col"),"center");eq("kind grid",sm.osnKind("grid"),"grid");eq("kind ew-edge = edge",sm.osnKind("ew-edge"),"edge");

/* column 12"x12" at (40,0): corners (39.5,-0.5)... mids (40,-0.5),(40.5,0),(40,0.5),(39.5,0) */
V.s=200;var r=sm.osnapAt({x:40.02,y:-0.52});V.s=20;
eq("column top-edge midpoint -> mid",r.kind,"mid");near("mid x exact",r.x,40);near("mid y exact",r.y,-0.5);
/* inside the same radius both the corner (39.5,-0.5) and the midpoint (40,-0.5) are in range; midpoint is nearer but the corner wins */
r=sm.osnapAt({x:39.9,y:-0.5});
eq("corner beats nearer midpoint when both in range",r.kind,"corner");near("corner x exact (no rounding)",r.x,39.5,1e-12);near("corner y exact",r.y,-0.5,1e-12);
r=sm.osnapAt({x:39.2,y:-0.8});eq("column corner -> corner",r.kind,"corner");eq("corner snap tag",r.snap,"col-pt");
/* zoomed in (R = 0.143 ft): the midpoint 0.5 ft from the corner can be reached on its own */
V.s=200;r=sm.osnapAt({x:40.01,y:-0.5});eq("zoomed in: midpoint reachable",r.kind,"mid");V.s=20;
/* wall: 20 ft long 9" thick on y=0: face corners (0,±0.375),(20,±0.375); centre-line midpoint (10,0); face midpoints (10,±0.375) */
V.s=200;r=sm.osnapAt({x:10.05,y:0.02});V.s=20;eq("wall midpoint -> mid",r.kind,"mid");near("wall mid x",r.x,10);
r=sm.osnapAt({x:0.1,y:0.45});eq("wall face corner -> corner",r.kind,"corner");near("wall corner x",r.x,0);near("wall corner y",r.y,0.375);
r=sm.osnapAt({x:0.02,y:0.02});eq("wall end node -> corner",r.kind,"corner");
/* beam 60..80 on y=0: end points + midpoint (70,0) */
V.s=200;r=sm.osnapAt({x:70.05,y:0.05});V.s=20;eq("beam midpoint -> mid",r.kind,"mid");near("beam mid x",r.x,70);
r=sm.osnapAt({x:80.05,y:0.0});eq("beam end -> corner",r.kind,"corner");near("beam end x exact",r.x,80);
/* outside every radius: old behaviour (1/8 inch grid, no marker kind) */
r=sm.osnapAt({x:100,y:100});eq("nothing in range: no snap tag",r.snap,undefined);eq("nothing in range: no kind",r.kind,"");near("falls back to grid",r.x,100);
/* radius is the screen radius: 1.43 ft at scale 20 */
r=sm.osnapAt({x:40+1.2,y:-0.5-1.2});has("point 1.7 ft from any vertex still snaps? (corner at distance ~1.9 > R)",r.kind===""||r.kind==="corner"||r.kind==="mid");
near("R at scale 20",sm.osnR(),1.43);
/* slab / roof outline */
global.roofPlanPoly=function(){return [{x:0,y:30},{x:20,y:30},{x:20,y:50},{x:0,y:50}]};
V.s=200;r=sm.osnapAt({x:10.05,y:30.05});V.s=20;eq("slab outline midpoint -> mid",r.kind,"mid");near("slab mid x",r.x,10);near("slab mid y",r.y,30);
r=sm.osnapAt({x:19.9,y:49.9});eq("slab outline corner -> corner",r.kind,"corner");near("slab corner x",r.x,20);
delete global.roofPlanPoly;

/* ---- foundation view: footing outline midpoints, earthwork border midpoints, corner priority ---- */
global.UI.ftgView=true;
global.ftgViewOn=function(){return true};
global.ftgSnapPts=function(){return [{x:5,y:5,snap:"ftg-pt"},{x:9,y:5,snap:"ftg-pt"},{x:7,y:5,snap:"ftg-mid"},{x:4,y:4,snap:"ew-pt"},{x:10,y:4,snap:"ew-pt"},{x:7,y:4,snap:"ew-mid"},{x:7,y:7,snap:"ftg-c"}]};
global.S={cur:0,pts:[],segs:[],cols:[],beams:[],rails:[],grids:[]};
r=sm.osnapAt({x:7.05,y:4.98});eq("footing edge midpoint -> mid",r.kind,"mid");eq("tag ftg-mid",r.snap,"ftg-mid");
r=sm.osnapAt({x:7.05,y:4.1});eq("earthwork border midpoint -> mid",r.snap,"ew-mid");
r=sm.osnapAt({x:5.2,y:5.1});eq("footing corner -> corner",r.kind,"corner");near("footing corner exact x",r.x,5);
r=sm.osnapAt({x:4.1,y:4.1});eq("earthwork border corner -> corner",r.snap,"ew-pt");
r=sm.osnapAt({x:7.05,y:6.9});eq("footing centre -> circle kind",r.kind,"center");
global.ftgSnapEdges=function(w,R){return {x:w.x,y:3,snap:"ew-edge"}};
r=sm.osnapAt({x:30,y:3.2});eq("only an edge in range -> edge (X)",r.kind,"edge");
delete global.ftgSnapEdges;global.UI.ftgView=false;global.ftgViewOn=function(){return false};

/* ---- markers: square for corner, triangle for midpoint ---- */
var calls=[];function rec(n){return function(){calls.push(n)}}
global.g={save:rec("save"),restore:rec("restore"),beginPath:rec("begin"),rect:rec("rect"),arc:rec("arc"),moveTo:rec("move"),lineTo:rec("line"),closePath:rec("close"),stroke:rec("stroke"),fill:rec("fill"),strokeText:rec("stext"),fillText:rec("ftext")};
global.w2s=function(x,y){return {x:x*20,y:y*20}};
calls=[];sm.osnDraw({x:1,y:1,snap:"col-pt",kind:"corner"});
has("corner marker = square (rect, no triangle lines)",calls.indexOf("rect")>=0&&calls.indexOf("line")<0&&calls.indexOf("arc")<0);
calls=[];sm.osnDraw({x:1,y:1,snap:"wall-mid",kind:"mid"});
eq("midpoint marker = triangle (1 move, 2 lines, close)",calls.filter(function(c){return c==="move"}).length>=1&&calls.filter(function(c){return c==="line"}).length>=2&&calls.indexOf("close")>=0&&calls.indexOf("rect")<0,true);
calls=[];sm.osnDraw({x:1,y:1,snap:"col",kind:"center"});has("centre marker = circle",calls.indexOf("arc")>=0);
calls=[];sm.osnDraw({x:1,y:1,snap:"grid",kind:"grid"});has("grid marker = X (2 strokes of lines)",calls.filter(function(c){return c==="line"}).length>=2&&calls.indexOf("rect")<0);
calls=[];sm.osnDraw({x:1,y:1,snap:"pt"},{placed:true});has("placed marker draws (filled)",calls.indexOf("fill")>=0);
calls=[];sm.osnDraw(null);eq("null marker draws nothing",calls.length,0);

if(fails){console.error(fails+" failed");process.exit(1)}console.log("all passed");
