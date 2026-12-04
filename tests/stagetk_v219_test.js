/* Node tests: stage-wise takeoff wired to v2.1.9 storage (S.gb / S.pb / S.fdn) + old-file fallbacks. */
var fails=0;
function eq(n,g,w){if(g!==w){fails++;console.error("FAIL "+n+": got "+JSON.stringify(g)+" want "+JSON.stringify(w))}else console.log("ok  "+n)}
function near(n,g,w,e){if(!isFinite(g)||Math.abs(g-w)>(e||1e-6)){fails++;console.error("FAIL "+n+": got "+g+" want "+w)}else console.log("ok  "+n)}
function has(n,ok){if(!ok){fails++;console.error("FAIL "+n)}else console.log("ok  "+n)}
var fv=require("../src/ftgview.js");
global.ftgPolyUnion=fv.ftgPolyUnion||undefined;global.ftgPolyOff=fv.ftgPolyOff;
var LVK=["pts","segs","labels","ops","furn","cols","beams","dims","notes","spots","dlines","rails","stairs","kcs","dcircs"];
function lvl(name){var L={id:0,name:name,h:10,slab:5,ceil:9.5};LVK.forEach(function(k){L[k]=[]});return L}
function doc(){var cols=[{id:1,x:0,y:0,w:9,d:9},{id:2,x:20,y:0,w:9,d:9},{id:3,x:20,y:16,w:9,d:9},{id:4,x:0,y:16,w:9,d:9}];
 var G=lvl("Ground Floor");G.cols=cols;G.pts=[{id:1,x:0,y:0},{id:2,x:20,y:0},{id:3,x:20,y:16},{id:4,x:0,y:16}];
 G.segs=[{id:10,a:1,b:2},{id:11,a:2,b:3},{id:12,a:3,b:4},{id:13,a:4,b:1}];
 return {L:[G],cur:0,meta:{name:"d",st:{ftg:{l:4,w:4,t:1.5,dep:5,pcc:3},pb:{w:9,d:12}},stageTk:{}}}}
global.S=doc();
var tk=require("../src/stagetk.js");

/* --- 2.1.8 file: no fdn/gb/pb at all --- */
eq("old file: gbList empty",tk.gbList(S).length,0);
eq("old file: pbList falls back to wall runs (not stored)",tk.pbList(S).stored,false);
near("old file: plinth len 72 from walls",tk.stagePlinth(S).len,72);
eq("old file: 4 footings",tk.footCols(S).length,4);
near("old file: excavation 720",tk.stageExcavation(S).vol,720);
var rows=tk.stageBasement(S).rows;eq("old file: no fdn wall row",rows.some(function(r){return r.id==="stg_fdnwall"}),false);

/* --- 2.1.9 file, empty host levels (normalised, as fndEnsure does) --- */
S.fdn=lvl("Footing");S.gb=lvl("Grade Beam");S.pb=lvl("Plinth Beam");S.gbeams=S.gb.beams;S.pbeams=S.pb.beams;
eq("empty hosts: gbList empty",tk.gbList(S).length,0);
eq("empty S.pb.beams: still wall-run fallback",tk.pbList(S).stored,false);
near("empty hosts: plinth len 72",tk.stagePlinth(S).len,72);

/* --- Grade Beam view beams: 3 ft deep, 9" wide, 20 ft + 16 ft --- */
S.gb.beams.push({id:21,a:{x:0,y:0},b:{x:20,y:0},w:9,d:36},{id:22,a:{x:20,y:0},b:{x:20,y:16},w:12,d:30});
var gl=tk.gbList(S);eq("S.gb.beams read",gl.length,2);
near("gb1 L",gl[0].L,20);near("gb1 h 3ft (d=36in)",gl[0].h,3);near("gb2 w 12in",gl[1].w,12);near("gb2 h 2.5ft",gl[1].h,2.5);
var g=tk.stageGradeBeams(S);
near("gb conc = 20*.75*3 + 16*1*2.5 = 85",g.conc,85);
near("gb centering two-side = 20*3*2+16*2.5*2 = 200",g.cent,200);
tk.setGbOneSide(1,true,S);near("per-beam one-side centering = 120+40 = 160",tk.stageGradeBeams(S).cent,160);
/* alias only (S.gbeams without S.gb.beams) */
var S2=doc();S2.gbeams=[{a:{x:0,y:0},b:{x:10,y:0},w:9,d:36}];eq("alias S.gbeams only",tk.gbList(S2).length,1);
/* stored beams win over the along-plinth fallback */
S.meta.stageTk.gbAlongPb=true;eq("stored wins over fallback",tk.gbEffective(S).length,2);S.meta.stageTk.gbAlongPb=false;

/* --- Plinth Beam view: per-beam sizes --- */
S.pb.beams.push({id:31,a:{x:0,y:0},b:{x:20,y:0},w:9,d:12},{id:32,a:{x:0,y:16},b:{x:20,y:16},w:9,d:15});
var pl=tk.pbList(S);eq("S.pb.beams read",pl.stored,true);eq("2 plinth beams",pl.beams.length,2);
var p=tk.stagePlinth(S);near("plinth len 40",p.len,40);
near("plinth conc = 20*.75*1 + 20*.75*1.25 = 33.75",p.conc,33.75);
near("plinth shuttering = 20*(.75+2)+20*(.75+2.5) = 120",p.cent,120);
has("plinth size text lists both sizes",/9" × 12"/.test(p.sizeTxt)&&/9" × 15"/.test(p.sizeTxt));
var r=tk.stageBasement(S).rows;near("row stg_pb 33.75",r.find(function(x){return x.id==="stg_pb"}).qty,33.75);
near("row stg_gb 85",r.find(function(x){return x.id==="stg_gb"}).qty,85);

/* --- Footing view objects --- */
S.fdn.cols.push({id:41,x:10,y:0,w:9,d:9,ftg:{l:4,w:4,t:1.5,dep:5}});            /* extra footing on the long side */
S.fdn.cols.push({id:42,x:0.01,y:0.01,w:9,d:9});                                   /* duplicate of ground col -> ignored */
eq("fdn col counted once, duplicate ignored",tk.footCols(S).length,5);
near("PCC 5 footings = 20 cft",tk.stagePcc(S).vol,20);
near("RCC 5 footings = 120 cft",tk.stageFtgRcc(S).vol,120);
var ex=tk.stageExcavation(S);eq("5 pits",ex.n,5);
/* separate pits 5*6*6*5 = 900; footings at x=0,10,20 (4 wide): borders 6 wide -> centres 10 apart, no overlap */
near("footings-only excavation 900 (no overlap)",ex.ftgVol,900);has("total excavation includes the S.gb trenches (> footings only)",ex.vol>ex.ftgVol);
S.fdn.cols.push({id:43,x:12,y:0,w:9,d:9,ftg:{l:4,w:4,t:1.5,dep:5}});            /* 2 ft from x=10 -> footings 10..14 vs 8..12 overlap */
var ex2=tk.stageExcavation(S);
near("footings-only merged excavation 960 (6 pits, 2 overlapping)",ex2.ftgVol,960);has("merged < separate sum",ex2.vol<ex2.sep-0.5&&/merged/.test(ex2.note));
S.fdn.beams.push({id:44,a:{x:0,y:0},b:{x:0,y:16},w:9,d:18});
gl=tk.gbList(S);eq("fdn tie beam appended to grade beam list",gl.length,3);eq("fdn beam tagged",gl[2].src,"fdn");near("tie beam h 1.5ft",gl[2].h,1.5);
tk.setGbOneSide(2,true,S);has("setGbOneSide on fdn beam index doesn't throw",true);
S.fdn.pts=[{id:50,x:0,y:-5},{id:51,x:6,y:-5}];S.fdn.segs=[{id:52,a:50,b:51}];
var fw=tk.fdnWalls(S);eq("fdn wall count",fw.n,1);near("fdn wall len 6",fw.len,6);
var wr=tk.stageBasement(S).rows.find(function(x){return x.id==="stg_fdnwall"});has("fdn wall row present",!!wr&&Math.abs(wr.qty-6)<1e-9);

/* --- Combined view untouched by 2.1.9 storage --- */
var Q0={rooms:[],sections:[{id:"ftg",name:"Footing",rows:[{id:"ftg_exc",name:"Excavation",unit:"cu.ft",qty:320}]}]};
eq("combined keeps ftg section",tk.decorateQty(JSON.parse(JSON.stringify(Q0)),{stage:false}).sections[0].id,"ftg");
eq("stage replaces ftg with basement",tk.decorateQty(JSON.parse(JSON.stringify(Q0)),{stage:true}).sections[0].id,"stage");


/* ===== excavation: walls / beams / grade beams, merged borders, per-depth layers ===== */
function D2(){var d=doc();d.L[0].cols=[];return d}
global.S=D2();S.fdn=lvl("Footing");S.gb=lvl("Grade Beam");S.pb=lvl("Plinth Beam");
S.fdn.cols.push({id:1,x:0,y:0,w:9,d:9,ftg:{l:4,w:4,t:1.5,dep:5}});
near("single footing pit 6×6×5 = 180",tk.stageExcavation(S).vol,180);
/* Footing-view wall 10 ft long, 9" thick, ws 1: strip (10+0.75+2)×(0.75+2) = 12.75×2.75 at depth 5 (default footing depth) placed far away */
S.fdn.pts=[{id:50,x:100,y:0},{id:51,x:110,y:0}];S.fdn.segs=[{id:52,a:50,b:51,k:"O"}];
var e=tk.stageExcavation(S);near("wall trench adds 12.75×2.75×5 = 175.3125",e.extraVol,12.75*2.75*5,1e-6);eq("1 wall counted",e.nWall,1);
/* same wall overlapping the footing: no double count */
S.fdn.pts=[{id:50,x:-5,y:0},{id:51,x:5,y:0}];e=tk.stageExcavation(S);
has("wall through footing pit: total < footing + wall alone",e.vol<180+ (10.75+2)*2.75*5-1);
var wallOnly=(10.75+2)*2.75*5;has("total ≥ larger of the two",e.vol>=Math.max(180,wallOnly)-1e-6);
/* union-by-hand: pit [-3,3]²; wall strip x∈[-6.375,6.375], y∈[-1.375,1.375]. union area = 36 + 12.75*2.75 − overlap(6×2.75=16.5) = 54.5625 → ×5 */
near("wall+footing union volume = 54.5625×5",e.vol,54.5625*5,1e-6);
/* beam (tie beam) in the Footing view: depth = beam depth, shallower than footing -> layered */
S.fdn.segs=[];S.fdn.pts=[];S.fdn.beams.push({id:60,a:{x:0,y:0},b:{x:20,y:0},w:9,d:36});
e=tk.stageExcavation(S);
/* beam strip x∈[-1.375,21.375] (len 20+0.75+2), y∈[-1.375,1.375] area 22.75×2.75=62.5625, depth 3.
   layer 0–3: union(pit 36, strip) = 36+62.5625 − overlap([-1.375,3]×2.75 = 4.375×2.75=12.03125) = 86.53125 ; layer 3–5: pit 36 */
near("tie-beam trench + deeper pit, layered = 86.53125×3 + 36×2",e.vol,86.53125*3+36*2,1e-6);
/* grade beams from S.gb counted too */
S.fdn.beams=[];S.gb.beams.push({id:70,a:{x:0,y:50},b:{x:20,y:50},w:9,d:36});
e=tk.stageExcavation(S);near("S.gb beam far away adds 22.75×2.75×3",e.extraVol,22.75*2.75*3,1e-6);eq("1 beam counted",e.nBeam,1);
/* closed ring of grade beams: hole is NOT excavated (union respects holes) */
S.gb.beams=[{id:1,a:{x:0,y:0},b:{x:20,y:0},w:9,d:36},{id:2,a:{x:20,y:0},b:{x:20,y:16},w:9,d:36},{id:3,a:{x:20,y:16},b:{x:0,y:16},w:9,d:36},{id:4,a:{x:0,y:16},b:{x:0,y:0},w:9,d:36}];
S.fdn.cols=[];e=tk.stageExcavation(S);near("ring of 4 grade beams = 198 sq.ft strip × 3 ft = 594 (hole kept)",e.vol,594,1e-6);

/* ===== Footing counted once in Stage-wise; Combined row removed from the floor-wise group ===== */
var Qc={rooms:[],parts:{ftgCent:100,gbCent:200,pbCent:50},sections:[{id:"ftg",name:"Footing",rows:[{id:"ftg_rcc",name:"RCC footing",unit:"cu.ft",qty:96}]},
 {id:"conc",name:"Concrete (RCC)",rows:[{id:"c_ftg",name:"Footing",unit:"cu.ft",qty:96},{id:"c_col",name:"Column",unit:"cu.ft",qty:22.5},{id:"c_beam",name:"Beam",unit:"cu.ft",qty:10},{id:"c_gb",name:"Grade beam",unit:"cu.ft",qty:81},{id:"c_pb",name:"Plinth beam",unit:"cu.ft",qty:15},{id:"c_slab",name:"Slab",unit:"cu.ft",qty:50},{id:"c_tot",name:"Total RCC",unit:"cu.ft",qty:274.5}]},
 {id:"cent",name:"Centering",rows:[{id:"cent",name:"Shuttering",unit:"sq.ft",qty:1000}]}]};
global.S=doc();
var stg=tk.decorateQty(JSON.parse(JSON.stringify(Qc)),{stage:true}),conc=stg.sections.find(function(s){return s.id==="conc"});
function cr(id){return conc.rows.find(function(r){return r.id===id})}
eq("stage: no floor-wise Footing row",!!cr("c_ftg"),false);eq("stage: no floor-wise grade beam row",!!cr("c_gb"),false);eq("stage: no floor-wise plinth row",!!cr("c_pb"),false);
near("stage: floor RCC total = col+beam+slab = 82.5",cr("c_tot").qty,82.5);
near("stage: floor shuttering minus footing/gb/pb parts = 650",stg.sections.find(function(s){return s.id==="cent"}).rows[0].qty,650);
var footRows=0;stg.sections.forEach(function(s){s.rows.forEach(function(r){if(/footing/i.test(r.name)&&/RCC|Footing$/i.test(r.name)&&r.unit==="cu.ft")footRows++})});
eq("footing RCC appears exactly once in stage view",footRows,1);
var cmb=tk.decorateQty(JSON.parse(JSON.stringify(Qc)),{stage:false}),cc=cmb.sections.find(function(s){return s.id==="conc"});
eq("combined keeps c_ftg",!!cc.rows.find(function(r){return r.id==="c_ftg"}),true);near("combined total unchanged 274.5",cc.rows.find(function(r){return r.id==="c_tot"}).qty,274.5);
near("combined shuttering unchanged 1000",cmb.sections.find(function(s){return s.id==="cent"}).rows[0].qty,1000);

if(fails){console.error(fails+" failed");process.exit(1)}console.log("all passed");
