/* Node tests: stage-wise basement takeoff on a 4-column sample. Hand-checked numbers. */
var fails=0;
function eq(name,got,want){if(got!==want){fails++;console.error("FAIL "+name+": got "+JSON.stringify(got)+" want "+JSON.stringify(want))}else console.log("ok  "+name)}
function near(name,got,want,eps){if(!isFinite(got)||Math.abs(got-want)>(eps||1e-9)){fails++;console.error("FAIL "+name+": got "+got+" want "+want)}else console.log("ok  "+name)}
function has(name,ok){if(!ok){fails++;console.error("FAIL "+name)}else console.log("ok  "+name)}

/* Sample: 20' × 16' rectangle, 4 columns 9×9 in at corners, footings 4'×4'×1.5' thick, 5' below GL.
   Walls along all four sides (plinth / grade-beam fallback length = 72'). */
function sample(extra){
 var cols=[{id:1,x:0,y:0,w:9,d:9},{id:2,x:20,y:0,w:9,d:9},{id:3,x:20,y:16,w:9,d:9},{id:4,x:0,y:16,w:9,d:9}];
 var D={L:[{name:"Ground Floor",h:10,slab:5,pts:[{id:1,x:0,y:0},{id:2,x:20,y:0},{id:3,x:20,y:16},{id:4,x:0,y:16}],
   segs:[{id:10,a:1,b:2,k:"O"},{id:11,a:2,b:3,k:"O"},{id:12,a:3,b:4,k:"O"},{id:13,a:4,b:1,k:"O"}],
   cols:cols,beams:[],ops:[],labels:[],furn:[]}],
  cur:0,meta:{name:"sample",ftg:{on:true,w:4,l:4,dep:5},st:{ftg:{l:4,w:4,t:1.5,dep:5,pcc:3},pb:{w:9,d:12}},stageTk:{}}};
 if(extra) extra(D);return D}

global.S=sample();
var tk=require("../src/stagetk.js");

/* --- gbList adapter --- */
eq("gbList empty when no stored list",tk.gbList(S).length,0);
S.gb=[{a:{x:0,y:0},b:{x:20,y:0},w:9,h:3,oneSide:true},{x1:20,y1:0,x2:20,y2:16,w:9,h:3}];
eq("gbList reads S.gb",tk.gbList(S).length,2);
near("gbList length first",tk.gbList(S)[0].L,20);
eq("gbList oneSide first",tk.gbList(S)[0].oneSide,true);
eq("gbList two-side second (global off)",tk.gbList(S)[1].oneSide,false);
delete S.gb;
S.meta.gb=[{a:{x:0,y:0},b:{x:16,y:0},L:16,w:9,h:3}];
eq("gbList reads S.meta.gb",tk.gbList(S).length,1);
delete S.meta.gb;
S.L[0].gb=[{pts:[{x:0,y:0},{x:0,y:16}],w:9,h:3}];
near("gbList reads S.L[0].gb",tk.gbList(S)[0].L,16);
delete S.L[0].gb;
eq("gbList back to empty",tk.gbList(S).length,0);

/* --- hand-checked basement ---
   Excavation: pit = 4+1+1 = 6 ft square × 5 ft × 4 nos = 720 cft
   PCC 3": 4×4×0.25×4 = 16 cft
   RCC footing: 4×4×1.5×4 = 96 cft
   Stub: 9"×9" × (5−1.5) ft × 4 = 0.75×0.75×3.5×4 = 7.875 cft
   Grade beam along PB, h=3 ft, w=9": L=72, conc=72×0.75×3=162 cft
     two-side centering = 72×3×2 = 432 sq.ft
     one-side centering  = 72×3   = 216 sq.ft
   Plinth 9"×12": conc=72×0.75×1=54 cft; shuttering L×(w+2d)=72×(0.75+2)=198 sq.ft
*/
var ex=tk.stageExcavation(S);
eq("4 footings",ex.n,4);
near("stage excavation 720 cft",ex.vol,720);
near("stage excavation m³",tk.qtyM3(ex.vol),20.3881,1e-6);
near("stage PCC 16 cft",tk.stagePcc(S).vol,16);
near("stage RCC 96 cft",tk.stageFtgRcc(S).vol,96);
near("stage stub 7.875 cft",tk.stageStub(S).vol,7.875);
eq("gbEffective empty until fallback",tk.gbEffective(S).length,0);
S.meta.stageTk.gbAlongPb=true;
var gb=tk.stageGradeBeams(S);
eq("fallback 4 plinth lines",gb.n,4);
near("gb length 72 ft",gb.len,72);
near("gb concrete 162 cft",gb.conc,162);
near("gb centering two-side 432",gb.cent,432);
S.meta.stageTk.gbOneSide=true;
gb=tk.stageGradeBeams(S);
near("gb centering one-side 216",gb.cent,216);
eq("all one-side",gb.oneN,4);
S.meta.stageTk.gbOneSide=false;
tk.setGbOneSide(0,true,S);
gb=tk.stageGradeBeams(S);
near("per-beam one-side mix (20' one-side + 52' two-side)",gb.cent,20*3+(16+20+16)*3*2);
eq("oneN 1",gb.oneN,1);

var pb=tk.stagePlinth(S);
near("plinth length 72",pb.len,72);
near("plinth concrete 54 cft",pb.conc,54);
near("plinth shuttering 198",pb.cent,198);

var rows=tk.stageBasement(S).rows;
function row(id){return rows.find(function(r){return r.id===id})}
/* gbAlongPb fallback is on here, so the excavation also takes the 4 grade-beam trenches (9" wide, 3 ft deep, +1 ft working space,
   runs closed at the corners): layer 0–3 ft = strip ring 198 + 4 × 19.5 of pit corners outside the strip = 276 sq.ft; 3–5 ft = 4 pits × 36.
   Volume = 276×3 + 144×2 = 1116 cft (footings alone: 720). */
near("row stg_exc 1116 (footings 720 + grade-beam trenches merged)",row("stg_exc").qty,1116);
near("row stg_pcc",row("stg_pcc").qty,16);
near("row stg_rcc",row("stg_rcc").qty,96);
near("row stg_stub",row("stg_stub").qty,7.88,0.011); /* toFixed(2) */
near("row stg_pb",row("stg_pb").qty,54);
has("cft/m³ on excavation cell",/cft/.test(row("stg_exc").qtyTxt)&&/m³/.test(row("stg_exc").qtyTxt));

/* Combined view must keep the old excavation formula: size × depth, no working space. */
var legacy=4*4*5*4;
eq("legacy excavation 320 (not 720)",legacy,320);
has("stage excavation is larger than combined",ex.vol>legacy);

var Q0={rooms:[],sections:[{id:"ftg",name:"Footing",rows:[{id:"ftg_exc",name:"Excavation",unit:"cu.ft",qty:320},{id:"ftg_pcc",name:"PCC",unit:"cu.ft",qty:16},{id:"ftg_rcc",name:"RCC",unit:"cu.ft",qty:96}]},
 {id:"conc",name:"Concrete (RCC)",rows:[{id:"c_col",name:"Column",unit:"cu.ft",qty:22.5}]}]};
S.meta.stageTk.on=false;
var plain=tk.decorateQty(JSON.parse(JSON.stringify(Q0)),{stage:false});
eq("combined still has Footing section",plain.sections[0].id,"ftg");
eq("combined ftg_exc unchanged",plain.sections[0].rows[0].qty,320);
eq("combined c_col unchanged",plain.sections[1].rows[0].qty,22.5);
var staged=tk.decorateQty(JSON.parse(JSON.stringify(Q0)),{stage:true});
eq("stage view prepends basement",staged.sections[0].id,"stage");
has("stage view drops original Footing group",!staged.sections.some(function(s){return s.id==="ftg"}));
eq("stage view keeps floor RCC",staged.sections[1].id,"conc");
eq("floor c_col still 22.5",staged.sections[1].rows[0].qty,22.5);

/* Stored S.gb wins over plinth fallback */
S.gb=[{a:{x:0,y:0},b:{x:10,y:0},w:9,h:3}];
eq("stored list wins",tk.gbEffective(S).length,1);
near("stored length 10 not 72",tk.gbEffective(S)[0].L,10);

if(fails){console.error(fails+" failed");process.exit(1)}
console.log("all passed");
