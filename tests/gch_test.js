/* Node tests: granite-centering hybrid wall type + takeoff. Hand-checked numbers. */
var fails=0;
function eq(name,got,want){if(got!==want){fails++;console.error("FAIL "+name+": got "+JSON.stringify(got)+" want "+JSON.stringify(want))}else console.log("ok  "+name)}
function near(name,got,want,eps){if(!isFinite(got)||Math.abs(got-want)>(eps||1e-6)){fails++;console.error("FAIL "+name+": got "+got+" want "+want)}else console.log("ok  "+name)}
function has(name,ok){if(!ok){fails++;console.error("FAIL "+name)}else console.log("ok  "+name)}

global.S={meta:{}};
global.UI={};
global.addCol=function(){return {}};
global.addSeg=function(a,b,k){return {id:1,a:a,b:b,k:k||"O"}};
global.wallIn=function(e){return (e&&e.th)>0?+e.th:9};
global.setWallTh=function(e,v){e.th=+v};
global.opKind=function(o){return o.type==="D"?(o.dk||"D"):o.type};
global.opH=function(o){return o.h!=null?o.h:7};

var ty=require("../src/types.js");
var walls=ty.defTypes().wall;
has("hybrid type in defTypes",walls.some(function(t){return t.id==="wGCH"&&t.ctor==="gch"}));
var gch=walls.find(function(t){return t.id==="wGCH"});
eq("hybrid thickness 9\"",gch.th,9);
eq("granite 20 mm",gch.gTh,20);
eq("rod 8 mm",gch.rodDia,8);
eq("spacing 12 in",gch.rodSp,12);
eq("family optgroup",ty.tFam("wall",gch),"Granite-centering hybrid");
eq("brick stays Basic Wall",ty.tFam("wall",walls[0]),"Basic Wall");

S.meta.types=ty.defTypes();
var brick={k:"O",th:9,wt:"w9"},hy={k:"O",th:9,wt:"wGCH",ctor:"gch"};
eq("brick does not match hybrid type",ty.tMatch("wall",gch,brick),false);
eq("hybrid matches hybrid type",ty.tMatch("wall",gch,hy),true);
eq("hybrid does not match Brick 9\"",ty.tMatch("wall",walls.find(function(t){return t.id==="w9"}),hy),false);
eq("old 9\" wall still matches Brick 9\"",ty.tMatch("wall",walls.find(function(t){return t.id==="w9"}),brick),true);

var e={k:"O"};ty.applyType("wall",e,gch);
eq("applyType sets ctor",e.ctor,"gch");
eq("applyType sets wt",e.wt,"wGCH");
ty.applyType("wall",e,walls.find(function(t){return t.id==="w9"}));
eq("applyType brick clears ctor",e.ctor,undefined);

/* Old drawings: TY injects wGCH without wiping existing types */
S.meta.types={wall:[{id:"w9",name:'Brick 9"',th:9}]};
var L=ty.TY("wall");
has("old file gains hybrid type",L.some(function(t){return t.id==="wGCH"}));
has("old Brick 9\" kept",L.some(function(t){return t.id==="w9"}));

/* Takeoff: 20 ft wall, 10 ft high, 9\" thick, 20 mm granite, 8 mm @ 12\" both ways, no openings.
   granite in = 20/25.4
   area = 200 sq.ft
   gVol = 200 × (20/25.4)/12
   core in = 9 − 20/25.4
   conc = 200 × core_in/12
   nV = floor(20/1)+1 = 21, nH = floor(10/1)+1 = 11
   bar ft = 21×10 + 11×20 = 430
   kg = 430 × 0.3048 × (8×8/162)
   brick displaced = 20 × 0.75 × 10 = 150 */
var tk=require("../src/stagetk.js");
S={L:[{name:"Ground Floor",h:10,pts:[{id:1,x:0,y:0},{id:2,x:20,y:0}],
 segs:[{id:10,a:1,b:2,k:"O",th:9,wt:"wGCH",ctor:"gch",L:20}],ops:[],cols:[],beams:[],labels:[],furn:[]}],
 cur:0,meta:{types:ty.defTypes()}};
var q=tk.gchWallQty(S.L[0].segs[0],10,[],S);
var gIn=20/25.4,core=9-gIn;
near("granite area 200",q.area,200);
near("granite volume",q.gVol,200*(gIn/12),1e-6);
near("core concrete",q.conc,200*(core/12),1e-6);
near("exterior centering 200",q.cent,200);
eq("vertical bars 21",q.nV,21);
eq("horizontal bars 11",q.nH,11);
near("bar feet 430",q.barFt,430);
near("steel kg",q.steel,430*0.3048*(64/162),1e-6);
near("brick displaced 150",q.brickWas,150);

var tot=tk.gchTakeoff(S);
near("takeoff area",tot.area,200);
near("takeoff steel",tot.steel,q.steel,1e-6);

var Q0={rooms:[],sections:[{id:"wall",name:"Walls / brickwork",rows:[{id:"w_len",name:"Wall length",unit:"ft",qty:20},{id:"w_vol",name:"Brickwork volume",unit:"cu.ft",qty:150}]}]};
var dec=tk.decorateQty(JSON.parse(JSON.stringify(Q0)),{stage:false});
near("hybrid subtracted from brick volume",dec.sections.find(function(s){return s.id==="wall"}).rows.find(function(r){return r.id==="w_vol"}).qty,0);
var gsec=dec.sections.find(function(s){return s.id==="gch"});
has("gch section added",!!gsec);
near("gch granite area row",gsec.rows.find(function(r){return r.id==="gch_gran_a"}).qty,200);
has("gch concrete row cft/m³",/m³/.test(gsec.rows.find(function(r){return r.id==="gch_conc"}).qtyTxt));
eq("wall length unchanged",dec.sections.find(function(s){return s.id==="wall"}).rows[0].qty,20);

/* Brick wall on the same drawing is not granite */
S.L[0].segs.push({id:11,a:2,b:3,k:"O",th:9,wt:"w9",L:16});
var tot2=tk.gchTakeoff(S);
eq("only hybrid walls in gch takeoff",tot2.n,1);
near("brick wall not added to granite area",tot2.area,200);

if(fails){console.error(fails+" failed");process.exit(1)}
console.log("all passed");
