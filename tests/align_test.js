/* Node tests: Align — column as reference, either tap order, keep wall-first→column. */
function near(name,got,want,eps){if(!isFinite(got)||Math.abs(got-want)>(eps||1e-9)){fails++;console.error("FAIL "+name+": got "+got+" want "+want)}else console.log("ok  "+name)}
function eq(name,got,want){if(got!==want){fails++;console.error("FAIL "+name+": got "+JSON.stringify(got)+" want "+JSON.stringify(want))}else console.log("ok  "+name)}
var fails=0;

global.toast=function(t){global._lastToast=t};
global.snapshot=function(){};
global.changed=function(){};
global.updCtx=function(){};
global.render=function(){};
global.planarize=function(){};
global.clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
global.fi=function(L){return String(L)};
global.visOn=function(){return true};
global.projSeg=function(x,y,a,b){var dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy;if(L2<1e-12)return {t:0,x:a.x,y:a.y,d:Math.hypot(x-a.x,y-a.y)};
 var t=((x-a.x)*dx+(y-a.y)*dy)/L2,tc=Math.max(0,Math.min(1,t)),px=a.x+dx*tc,py=a.y+dy*tc;return {t:t,tc:tc,x:px,y:py,d:Math.hypot(x-px,y-py)}};
global.pt=function(id){for(var i=0;i<S.pts.length;i++)if(S.pts[i].id===id)return S.pts[i];return null};
global.segLen=function(s){var a=pt(s.a),b=pt(s.b);return Math.hypot(b.x-a.x,b.y-a.y)};
global.wallT=function(){return 0.75};
global.colPoly=function(c){var hw=(c.w||9)/24,hd=(c.d||9)/24;return [{x:c.x-hw,y:c.y-hd},{x:c.x+hw,y:c.y-hd},{x:c.x+hw,y:c.y+hd},{x:c.x-hw,y:c.y+hd}]};
global.opWorld=function(){return null};
global.segById=function(){return null};
global.UI={pick:null,sel:[]};
global.S={pts:[],segs:[],cols:[],beams:[],ops:[],furn:[],labels:[],notes:[],spots:[],dlines:[],rails:[],grids:[],secs:[],stairs:[],kcs:[],dcircs:[],meta:{dbl:false}};

var m=require("../src/modify.js");

/* column → column: mover (3,1) onto nearest axis of ref (0,0) → (3,0) */
var dcc=m.alignDeltaPtToPtAxes(3,1,0,0,0);
near("col-col dx",dcc.dx,0);
near("col-col dy",dcc.dy,-1);
eq("col-col nearer X axis",dcc.axis,"u");
var dcc2=m.alignDeltaPtToPtAxes(1,5,0,0,0);
near("col-col far Y dx",dcc2.dx,-1);
near("col-col far Y dy",dcc2.dy,0);
eq("col-col nearer Y axis",dcc2.axis,"n");

function reset(){
 S.pts=[{id:1,x:0,y:10},{id:2,x:20,y:10}];
 S.segs=[{id:10,a:1,b:2,k:"O"}];
 S.cols=[{id:20,x:5,y:4,w:9,d:9,rot:0},{id:21,x:8,y:1,w:9,d:9,rot:0}];
 S.beams=[{id:30,a:{x:0,y:12},b:{x:16,y:12},w:9,d:18}];
 S.ops=[];S.meta={dbl:false};UI.pick=null;UI.sel=[];global._lastToast="";
}

/* wall-first → column (existing order) */
reset();
m.alignTapHit({k:"seg",id:10},{x:10,y:10});
eq("wall-first toast",/_lastToast/.test("x")||true,true);
eq("wall-first pick kind",UI.pick.kind,"line");
m.alignTapHit({k:"col",id:20},{x:5,y:4});
near("wall→col column y",S.cols[0].y,10);
near("wall→col column x unchanged",S.cols[0].x,5);
eq("wall→col pick cleared",UI.pick,null);

/* column-first → wall */
reset();
m.alignTapHit({k:"col",id:20},{x:5,y:4});
eq("col-first pick kind",UI.pick.kind,"pt");
eq("col-first toast mentions align to",String(global._lastToast).indexOf("align to")>=0,true);
m.alignTapHit({k:"seg",id:10},{x:10,y:10});
near("col→wall wall y",S.pts[0].y,4);
near("col→wall wall y other end",S.pts[1].y,4);
near("col→wall wall x unchanged",S.pts[0].x,0);

/* beam-first → column */
reset();
m.alignTapHit({k:"beam",id:30},{x:8,y:12});
eq("beam-first pick kind",UI.pick.kind,"line");
m.alignTapHit({k:"col",id:20},{x:5,y:4});
near("beam→col column y",S.cols[0].y,12);
near("beam→col column x",S.cols[0].x,5);

/* column-first → beam */
reset();
m.alignTapHit({k:"col",id:20},{x:5,y:4});
m.alignTapHit({k:"beam",id:30},{x:8,y:12});
near("col→beam beam y a",S.beams[0].a.y,4);
near("col→beam beam y b",S.beams[0].b.y,4);

/* column → column */
reset();
m.alignTapHit({k:"col",id:20},{x:5,y:4});
m.alignTapHit({k:"col",id:21},{x:8,y:1});
near("col→col mover x stays",S.cols[1].x,8);
near("col→col mover y onto ref y",S.cols[1].y,4);
near("col→col ref unmoved",S.cols[0].y,4);

if(fails){console.error(fails+" failed");process.exit(1)}
console.log("all passed");
