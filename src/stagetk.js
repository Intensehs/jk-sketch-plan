/* ===== Stage-wise basement takeoff (Qty Takeoff toggle) =====
   v2.1.9 storage adapters (all fall back gracefully for 2.1.8 / older files):
   - S.gb  (grade-beam level object; .beams = S.gbeams alias)  -> gbList()
   - S.pb  (plinth-beam level object; .beams = S.pbeams alias) -> pbList(); no stored beams -> wall runs (S106)
   - S.fdn (Footing-view level object: extra columns/footings, tie beams, walls) -> fdnCols()/fdnBeams()/fdnWalls()
   Legacy fallbacks: plain-array S.gb / S.gradeBeams / S.meta.gb / S.L[0].gb, then S.meta.stageTk.gbAlongPb
   (grade beam along plinth wall lines, height 3 ft). Combined (non-stage) qtyBuild totals are unchanged. */
var CFT_M3=0.028316846592, STAGE_WS=1;
function tkDoc(doc){return doc||(typeof S!=="undefined"?S:null)}
function stageCfg(doc){doc=tkDoc(doc);var m=(doc&&doc.meta&&doc.meta.stageTk)||{};
 return {on:!!m.on,gbAlongPb:!!m.gbAlongPb,gbH:m.gbH>0?+m.gbH:3,gbW:m.gbW>0?+m.gbW:0,gbOneSide:!!m.gbOneSide,gbSide:Array.isArray(m.gbSide)?m.gbSide:[],ws:m.ws>0?+m.ws:STAGE_WS}}
function stageSet(key,val,doc){doc=tkDoc(doc);if(!doc)return;doc.meta=doc.meta||{};doc.meta.stageTk=doc.meta.stageTk||{};doc.meta.stageTk[key]=val;return doc.meta.stageTk}
function tkFtgOf(c,doc){if(typeof ftgOf==="function"&&(!doc||doc===S))return ftgOf(c);
 var g=(doc&&doc.meta&&doc.meta.ftg)||{},m=(doc&&doc.meta&&doc.meta.st&&doc.meta.st.ftg)||{},o=(c&&c.ftg)||{};
 return {l:+o.l||+m.l||+g.l||4,w:+o.w||+m.w||+g.w||4,t:+o.t||+m.t||1.5,dep:+o.dep||+m.dep||+g.dep||5,pcc:o.pcc!=null?+o.pcc:(m.pcc!=null?+m.pcc:3)}}
function tkPbCfg(doc){if(typeof pbCfg==="function"&&(!doc||doc===S))return pbCfg();
 var d=(doc&&doc.meta&&doc.meta.st&&doc.meta.st.pb)||(doc&&doc.meta&&doc.meta.pb)||{};return {w:+d.w||9,d:+d.d||12}}
function tkPts(doc,lv){var L=doc&&doc.L&&doc.L[lv!=null?lv:0];if(!L)return {};var o={};(L.pts||[]).forEach(function(p){o[p.id]=p});return o}
function pbLines(doc){doc=tkDoc(doc);if(!doc)return [];if(typeof pbRuns==="function"&&doc===S){try{return pbRuns(0)||[]}catch(e){}}
 var L=doc.L&&doc.L[0],pts=tkPts(doc,0);if(!L)return [];
 return (L.segs||[]).map(function(s){var a=pts[s.a],b=pts[s.b];return a&&b?{a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},L:Math.hypot(b.x-a.x,b.y-a.y)}:null}).filter(Boolean)}
function groundCols(doc){doc=tkDoc(doc);if(!doc)return [];return (doc.L&&doc.L[0]&&doc.L[0].cols)||doc.cols||[]}
/* every footing: ground-floor columns + columns placed in the Footing view (S.fdn.cols), de-duplicated by position */
function footCols(doc){doc=tkDoc(doc);var base=groundCols(doc).slice();
 fdnCols(doc).forEach(function(c){if(!base.some(function(o){return Math.abs(o.x-c.x)<0.05&&Math.abs(o.y-c.y)<0.05}))base.push(c)});return base}
function arr1(v){return Array.isArray(v)&&v.length?v:null}
function hostArr(doc,key,alias,sub){var o=doc&&doc[key];if(o&&!Array.isArray(o)&&typeof o==="object"){var a=arr1(o[sub||"beams"]);if(a)return a}
 return arr1(doc&&doc[alias])}
function fdnLv(doc){var o=doc&&doc.fdn;return o&&typeof o==="object"&&!Array.isArray(o)?o:null}
function fdnCols(doc){doc=tkDoc(doc);var o=fdnLv(doc);return (o&&Array.isArray(o.cols)?o.cols:[]).filter(function(c){return c&&isFinite(c.x)&&isFinite(c.y)})}
function fdnBeams(doc){doc=tkDoc(doc);var o=fdnLv(doc);return o&&Array.isArray(o.beams)?o.beams:[]}
function fdnWalls(doc){doc=tkDoc(doc);var o=fdnLv(doc);if(!o||!Array.isArray(o.segs)||!o.segs.length)return {n:0,len:0};
 var pts={};(o.pts||[]).forEach(function(p){pts[p.id]=p});var len=0,n=0;
 o.segs.forEach(function(s){var a=pts[s.a],b=pts[s.b];if(a&&b){n++;len+=Math.hypot(b.x-a.x,b.y-a.y)}});return {n:n,len:len}}
function gbPickSrc(doc){function arr(v){return arr1(v)}
 return hostArr(doc,"gb","gbeams")||arr(doc.gb)||arr(doc.gradeBeams)||(doc.meta&&(arr(doc.meta.gb)||arr(doc.meta.gradeBeams)))||(doc.L&&doc.L[0]&&(arr(doc.L[0].gb)||arr(doc.L[0].gradeBeams)))||[]}
function gbNorm(g,i,doc){if(!g||typeof g!=="object")return null;
 var a=g.a||g.p1||g.start,b=g.b||g.p2||g.end;
 if((!a||a.x==null)&&g.x1!=null)a={x:+g.x1,y:+g.y1};if((!b||b.x==null)&&g.x2!=null)b={x:+g.x2,y:+g.y2};
 if((!a||a.x==null)&&Array.isArray(g.pts)&&g.pts.length>=2){a=g.pts[0];b=g.pts[g.pts.length-1]}
 var L=g.L!=null?+g.L:g.len!=null?+g.len:NaN;if(!isFinite(L)&&a&&b&&a.x!=null&&b.x!=null)L=Math.hypot(b.x-a.x,b.y-a.y);if(!(L>0))return null;
 var cfg=stageCfg(doc),pb=tkPbCfg(doc),wIn=g.w!=null?+g.w:(cfg.gbW||pb.w||9),h;
 if(g.h!=null&&+g.h>0)h=+g.h;else if(g.ht!=null&&+g.ht>0)h=+g.ht;
 else if(g.d!=null&&+g.d>0)h=+g.d>=4?(+g.d)/12:+g.d;else h=cfg.gbH;
 var one=g.oneSide!=null?!!g.oneSide:(g.os!=null?!!g.os:(g.one_side!=null?!!g.one_side:null));
 if(one==null&&cfg.gbSide[i]!=null)one=!!cfg.gbSide[i];if(one==null)one=!!cfg.gbOneSide;
 return {i:i,id:g.id||("GB"+(i+1)),a:a,b:b,L:L,w:wIn,h:h,oneSide:!!one}}
/* Stored grade beams from the Grade Beam view (S.gb.beams) + tie beams drawn in the Footing view (S.fdn.beams). Empty when absent. */
function gbList(doc){doc=tkDoc(doc);if(!doc)return [];var out=gbPickSrc(doc).map(function(g,i){return gbNorm(g,i,doc)}).filter(Boolean);
 fdnBeams(doc).forEach(function(m){var g=gbNorm(m,out.length,doc);if(g){g.id="FB"+(out.length+1);g.src="fdn";out.push(g)}});return out}
/* Plinth beams: Plinth Beam view layout (S.pb.beams, per-beam w×d in inches); else ground-floor wall runs. */
function pbList(doc){doc=tkDoc(doc);if(!doc)return {stored:false,beams:[]};
 var src=hostArr(doc,"pb","pbeams");
 if(src){var out=src.map(function(m,i){var a=m.a,b=m.b;if(!a||!b||a.x==null||b.x==null)return null;var L=Math.hypot(b.x-a.x,b.y-a.y);if(!(L>0))return null;
   var pb=tkPbCfg(doc);return {i:i,a:a,b:b,L:L,w:+m.w>0?+m.w:pb.w,d:+m.d>0?+m.d:pb.d}}).filter(Boolean);
  if(out.length)return {stored:true,beams:out}}
 var cfg=tkPbCfg(doc);return {stored:false,beams:pbLines(doc).map(function(m,i){return {i:i,a:m.a,b:m.b,L:m.L,w:cfg.w,d:cfg.d}})}}
function gbEffective(doc){doc=tkDoc(doc);var stored=gbList(doc);if(stored.length)return stored;
 var cfg=stageCfg(doc);if(!cfg.gbAlongPb)return [];var pb=tkPbCfg(doc),w=cfg.gbW||pb.w||9;
 return pbLines(doc).map(function(m,i){var one=cfg.gbSide[i]!=null?!!cfg.gbSide[i]:!!cfg.gbOneSide;
  return {i:i,id:"PB"+(i+1),a:m.a,b:m.b,L:m.L,w:w,h:cfg.gbH,oneSide:one}})}
function setGbOneSide(i,on,doc){doc=tkDoc(doc);if(!doc)return;doc.meta=doc.meta||{};doc.meta.stageTk=doc.meta.stageTk||{};
 doc.meta.stageTk.gbSide=doc.meta.stageTk.gbSide||[];doc.meta.stageTk.gbSide[i]=!!on;
 var src=gbPickSrc(doc);if(src[i]&&typeof src[i]==="object"&&i<src.length)src[i].oneSide=!!on}
function qtyM3(cft){return +(cft*CFT_M3).toFixed(4)}
function tkRow(id,name,unit,qty,note){var r={id:id,name:name,unit:unit,qty:+(+qty).toFixed(2),note:note||""};
 if(unit==="cu.ft"||unit==="cft"){r.qtyM3=qtyM3(qty);r.qtyTxt=r.qty+" cft / "+r.qtyM3+" m³";r.unitDisp="cft / m³"}
 else if(unit==="kg"){r.qtyTxt=r.qty+" kg";r.unitDisp="kg"}
 else r.qtyTxt=String(r.qty);return r}
function qtyCell(r){if(r.qtyTxt)return r.qtyTxt;if(r.unit==="cu.ft"||r.unit==="cft")return r.qty+" cft / "+qtyM3(r.qty)+" m³";if(r.unit==="kg")return r.qty+" kg";return String(r.qty)}
function qtyUnit(r){return r.unitDisp||r.unit||""}
function tkKgm(d){return typeof kgm==="function"?kgm(d):d*d/162}
function gchTypeOf(s,doc){if(!s)return null;if(typeof typeOf==="function"&&(!doc||doc===S)){var t=typeOf("wall",s);if(t&&t.ctor==="gch")return t}
 if(s.ctor==="gch"||s.wt==="wGCH"){var L=doc&&doc.meta&&doc.meta.types&&doc.meta.types.wall||[];return L.find(function(x){return x.id===s.wt})||{id:"wGCH",ctor:"gch",th:s.th||9,gTh:20,rodDia:8,rodSp:12}}
 var types=(doc&&doc.meta&&doc.meta.types&&doc.meta.types.wall)||[];var by=s.wt&&types.find(function(x){return x.id===s.wt});return by&&by.ctor==="gch"?by:null}
function gchWallQty(s,H,ops,doc){var t=gchTypeOf(s,doc);if(!t)return null;
 var L=s.L!=null?+s.L:(typeof segLen==="function"&&(!doc||doc===S)?segLen(s):0);if(!(L>0)&&s.a&&s.b)L=Math.hypot(s.b.x-s.a.x,s.b.y-s.a.y);
 var th=t.th!=null?+t.th:((typeof wallIn==="function"&&(!doc||doc===S))?wallIn(s):(s.th||9));
 var gTh=+t.gTh||20,rod=+t.rodDia||8,spIn=+t.rodSp||12,spFt=spIn/12,gIn=gTh/25.4,coreIn=Math.max(0,th-gIn);
 var opA=0;(ops||[]).forEach(function(o){if(o.seg!==s.id)return;opA+=(o.w||3)*(typeof opH==="function"?opH(o):(o.h||7))});
 var area=Math.max(0,L*H-opA),gVol=area*(gIn/12),conc=area*(coreIn/12),cent=area;
 var nV=Math.max(2,Math.floor(L/spFt)+1),nH=Math.max(2,Math.floor(H/spFt)+1),barFt=nV*H+nH*L,steel=barFt*0.3048*tkKgm(rod);
 var brickWas=L*(th/12)*H;return {L:L,H:H,th:th,gTh:gTh,rod:rod,spIn:spIn,area:area,gVol:gVol,conc:conc,cent:cent,steel:steel,barFt:barFt,brickWas:brickWas,nV:nV,nH:nH}}
function gchTakeoff(doc){doc=tkDoc(doc);var tot={area:0,gVol:0,conc:0,cent:0,steel:0,brickWas:0,n:0,barFt:0};if(!doc||!doc.L)return tot;
 doc.L.forEach(function(Lv,i){var H=Lv.h||10,ops=Lv.ops||[];
  (Lv.segs||[]).forEach(function(s){var q=gchWallQty(s,H,ops,doc);if(!q)return;tot.n++;tot.area+=q.area;tot.gVol+=q.gVol;tot.conc+=q.conc;tot.cent+=q.cent;tot.steel+=q.steel;tot.brickWas+=q.brickWas;tot.barFt+=q.barFt})});
 return tot}
function gchSection(g){g=g||gchTakeoff();return {id:"gch",name:"Granite-centering hybrid",rows:[
  tkRow("gch_gran_a","Interior granite face","sq.ft",g.area,"one face, openings deducted"),
  tkRow("gch_gran_v","Granite volume","cu.ft",g.gVol,"area × granite thickness"),
  tkRow("gch_cent","Exterior centering (one side)","sq.ft",g.cent,"permanent granite is the other face"),
  tkRow("gch_conc","Core concrete pour","cu.ft",g.conc,"length × height × (wall − granite) thickness"),
  tkRow("gch_stl","Steel rods both ways","kg",g.steel,(g.n||0)+" walls · 1 ft spacing · see type rod dia")
 ]}}
var GCH_EST=[{sec:"Granite-centering hybrid",id:"gch_gran_a",name:"Interior granite facing",unit:"sq.ft",rate:220,src:"gch_gran_a"},
 {sec:"Granite-centering hybrid",id:"gch_cent",name:"Exterior centering (one side)",unit:"sq.ft",rate:48,src:"gch_cent"},
 {sec:"Granite-centering hybrid",id:"gch_conc",name:"Core RCC pour",unit:"cu.ft",rate:280,src:"gch_conc"},
 {sec:"Granite-centering hybrid",id:"gch_stl",name:"Hybrid wall steel rods",unit:"kg",rate:82,src:"gch_stl"}];

/* --- basement sequence --- */
function stagePcc(doc){doc=tkDoc(doc);var vol=0,th=0;
 footCols(doc).forEach(function(c){var f=tkFtgOf(c,doc);th=f.pcc||3;vol+=f.l*f.w*(th/12)});
 return {vol:vol,th:th||3}}
function stageFtgRcc(doc){doc=tkDoc(doc);var vol=0;
 footCols(doc).forEach(function(c){var f=tkFtgOf(c,doc);vol+=f.l*f.w*f.t});return {vol:vol}}
function stageStub(doc){doc=tkDoc(doc);var vol=0,n=0;
 footCols(doc).forEach(function(c){var f=tkFtgOf(c,doc),h=Math.max(0,f.dep-f.t),w=(c.w||9)/12,d=(c.d||9)/12;n++;vol+=w*d*h});
 return {vol:vol,n:n,note:"column from footing top to NGL (not floor height)"}}
function stageGradeBeams(doc){doc=tkDoc(doc);var list=gbEffective(doc),conc=0,cent=0,len=0,os=0;
 list.forEach(function(g){var wf=(g.w||9)/12;conc+=g.L*wf*g.h;cent+=g.L*g.h*(g.oneSide?1:2);len+=g.L;if(g.oneSide)os++});
 return {list:list,conc:conc,cent:cent,len:len,n:list.length,oneN:os,
  note:list.length?(os?"one-side shuttering where marked (other side against earth)":"two-side shuttering"):"no grade beams — enable “along plinth lines” or draw them in the Grade Beam view"}}
function stagePlinth(doc){doc=tkDoc(doc);var P=pbList(doc),len=0,conc=0,cent=0,sizes={};
 P.beams.forEach(function(m){var wf=m.w/12,df=m.d/12;len+=m.L;conc+=m.L*wf*df;cent+=m.L*(wf+2*df);sizes[m.w+'" × '+m.d+'"']=1});
 var sz=Object.keys(sizes),cfg=tkPbCfg(doc);
 return {len:len,conc:conc,cent:cent,w:cfg.w,d:cfg.d,n:P.beams.length,stored:P.stored,sizeTxt:sz.length?sz.join(", "):cfg.w+'" × '+cfg.d+'"',
  note:P.stored?"Plinth Beam view layout (S.pb) · per-beam sizes":"S.meta.st.pb · along ground-floor wall lines (S106 layout)"}}
function tkBox(x,y,w,l){var hw=w/2,hl=l/2;return [{x:x-hw,y:y-hl},{x:x+hw,y:y-hl},{x:x+hw,y:y+hl},{x:x-hw,y:y+hl}]}
function tkArea(P){var a=0;for(var i=0;i<P.length;i++){var p=P[i],q=P[(i+1)%P.length];a+=p.x*q.y-q.x*p.y}return a/2}
/* Excavation: footing + working space each side. Overlapping working-space borders are merged (as drawn in the Footing view)
   when every footing has the same depth; otherwise each footing is excavated on its own. */
function stageExcavation(doc){doc=tkDoc(doc);var cfg=stageCfg(doc),cols=footCols(doc),n=0,vol=0,sep=0,deps={},note="footing + "+cfg.ws+" ft working space each side × depth";
 var polys=[];cols.forEach(function(c){var f=tkFtgOf(c,doc);n++;sep+=(f.l+2*cfg.ws)*(f.w+2*cfg.ws)*f.dep;deps[f.dep]=1;
  polys.push({c:c,x:c.x,y:c.y,f:f})});
 vol=sep;var dk=Object.keys(deps);
 if(n>1&&dk.length===1&&typeof ftgPolyUnion==="function"&&typeof ftgPolyOff==="function"){
  try{var merged=ftgPolyUnion(polys.map(function(q){return typeof ftgPoly==="function"?ftgPoly(q.c):tkBox(q.x,q.y,q.f.w,q.f.l)})),a=0;
   merged.forEach(function(P){var O=ftgPolyOff(P,cfg.ws);a+=Math.abs(tkArea(O))});
   if(a>0&&a<=sep/+dk[0]+1e-6){vol=a*(+dk[0]);if(sep-vol>0.01)note+=" · overlapping borders merged"}}catch(e){}}
 return {n:n,vol:vol,sep:sep,note:note}}
function stageBasement(doc){doc=tkDoc(doc);var ex=stageExcavation(doc),pcc=stagePcc(doc),rcc=stageFtgRcc(doc),st=stageStub(doc),gb=stageGradeBeams(doc),pb=stagePlinth(doc),fw=fdnWalls(doc);
 return {exc:ex,pcc:pcc,rcc:rcc,stub:st,gb:gb,pb:pb,rows:[
  tkRow("stg_exc","Earthwork excavation","cu.ft",ex.vol,ex.note),
  tkRow("stg_pcc","PCC bed ("+(pcc.th||3)+"\")","cu.ft",pcc.vol,"footing plan × PCC thickness"),
  tkRow("stg_rcc","Footing RCC","cu.ft",rcc.vol,"footing L × W × thickness"),
  tkRow("stg_stub","Column stub (footing top → NGL)","cu.ft",st.vol,st.note),
  tkRow("stg_gb","Grade beam concrete","cu.ft",gb.conc,gb.n+" nos · "+(typeof fi==="function"?fi(gb.len):gb.len.toFixed(2)+" ft")+" · h "+(typeof fi==="function"?fi(stageCfg(doc).gbH):stageCfg(doc).gbH+" ft")),
  tkRow("stg_gbcent","Grade beam centering","sq.ft",gb.cent,gb.note),
  tkRow("stg_pb","Plinth beam concrete","cu.ft",pb.conc,pb.n+" nos · "+pb.sizeTxt+" · "+(typeof fi==="function"?fi(pb.len):pb.len.toFixed(2)+" ft")),
  tkRow("stg_pbcent","Plinth beam shuttering","sq.ft",pb.cent,pb.note)
 ].concat(fw.n?[tkRow("stg_fdnwall","Footing-view walls (length)","r.ft",fw.len,fw.n+" wall(s) drawn in the Footing view (sump / retaining) · length only, not priced")]:[])}}
function withStageSections(Q,doc){var st=stageBasement(doc),secs=[{id:"stage",name:"Stage-wise basement",rows:st.rows}];
 (Q.sections||[]).forEach(function(s){if(s.id!=="ftg")secs.push(s)});
 return {rooms:Q.rooms||[],sections:secs,stage:true,stageQ:st}}

function decorateQty(Q,opt){opt=opt||{};Q=Q||{sections:[],rooms:[]};
 var staged=opt.stage!=null?!!opt.stage:stageCfg().on;
 if(typeof gchTakeoff==="function"){try{var g=gchTakeoff();if(g&&(g.area>0||g.conc>0||g.steel>0)){var wall=(Q.sections||[]).find(function(s){return s.id==="wall"});
   if(wall&&g.brickWas>0)wall.rows.forEach(function(r){if(r.id==="w_vol")r.qty=+(Math.max(0,(+r.qty||0)-g.brickWas).toFixed(2))});
   if(!(Q.sections||[]).some(function(s){return s.id==="gch"}))Q.sections.push(gchSection(g))}}catch(e){}}
 if(staged)Q=withStageSections(Q);return Q}

var STAGE_EST=[{sec:"Stage-wise basement",id:"stg_exc",name:"Earthwork excavation (stage)",unit:"cu.ft",rate:28,src:"stg_exc"},
 {sec:"Stage-wise basement",id:"stg_pcc",name:"PCC bed (stage)",unit:"cu.ft",rate:160,src:"stg_pcc"},
 {sec:"Stage-wise basement",id:"stg_rcc",name:"RCC footing (stage)",unit:"cu.ft",rate:280,src:"stg_rcc"},
 {sec:"Stage-wise basement",id:"stg_stub",name:"RCC column stub to NGL",unit:"cu.ft",rate:310,src:"stg_stub"},
 {sec:"Stage-wise basement",id:"stg_gb",name:"RCC grade beam",unit:"cu.ft",rate:300,src:"stg_gb"},
 {sec:"Stage-wise basement",id:"stg_gbcent",name:"Grade beam centering",unit:"sq.ft",rate:48,src:"stg_gbcent"},
 {sec:"Stage-wise basement",id:"stg_pb",name:"RCC plinth beam",unit:"cu.ft",rate:300,src:"stg_pb"},
 {sec:"Stage-wise basement",id:"stg_pbcent",name:"Plinth beam shuttering",unit:"sq.ft",rate:48,src:"stg_pbcent"}];
function stageEnsureTpl(){if(typeof EST_TPL_DEFAULT==="undefined"||!Array.isArray(EST_TPL_DEFAULT))return;
 STAGE_EST.concat(GCH_EST).forEach(function(r){if(!EST_TPL_DEFAULT.some(function(x){return x.id===r.id}))EST_TPL_DEFAULT.push(Object.assign({},r))})}
stageEnsureTpl();

var _qtyBuild0=typeof qtyBuild==="function"?qtyBuild:null;
if(_qtyBuild0){qtyBuild=function(opt){return decorateQty(_qtyBuild0(),opt||{})}}
if(typeof qtyTableHTML==="function"){qtyTableHTML=function(Q){var escF=typeof esc==="function"?esc:function(s){return String(s)};
 var h='<table class="qtbl"><thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Notes</th></tr></thead><tbody>';
 (Q.sections||[]).forEach(function(s){h+='<tr class="qh"><td colspan="4">'+escF(s.name)+'</td></tr>';(s.rows||[]).forEach(function(r){h+='<tr><td>'+escF(r.name)+'</td><td class="qn">'+escF(qtyCell(r))+'</td><td>'+escF(qtyUnit(r))+'</td><td class="ms">'+escF(r.note||"")+'</td></tr>'})});
 if(Q.rooms&&Q.rooms.length){h+='<tr class="qh"><td colspan="4">Flooring per room</td></tr>';Q.rooms.forEach(function(r){h+='<tr><td>'+escF(r.name)+'</td><td class="qn">'+r.area+'</td><td>sq.ft</td><td>'+escF(r.level||"")+'</td></tr>'})}
 return h+'</tbody></table>'}}
if(typeof estLinesFrom==="function"){var _elf0=estLinesFrom;estLinesFrom=function(Q,tpl,saved){var lines=_elf0(Q,tpl,saved),extra={};
 STAGE_EST.concat(GCH_EST).forEach(function(r){extra[r.id]=1;extra[r.src]=1});
 var on=stageCfg().on;return lines.filter(function(L){if(!extra[L.id]&&!extra[L.src])return true;if(String(L.id||L.src||"").indexOf("gch_")===0)return L.qty>0;return on||L.qty>0})}}

function stagePopupHTML(Q){var on=stageCfg().on,cfg=stageCfg(),gb=gbEffective(),escF=typeof esc==="function"?esc:function(s){return String(s)},fiF=typeof fi==="function"?fi:function(v){return v+" ft"};
 var h='<div class="mt">Quantity takeoff</div>';
 h+='<div class="row"><button class="bb'+(on?"":" on")+'" id="qComb">Combined<small>unchanged totals</small></button><button class="bb'+(on?" on":"")+'" id="qStage">Stage-wise<small>basement sequence</small></button></div>';
 if(on){h+='<div class="ms" style="margin-top:8px"><label><input type="checkbox" id="qGbPb"'+(cfg.gbAlongPb?" checked":"")+'> Grade beam along plinth beam lines (height '+escF(fiF(cfg.gbH))+')</label></div>';
  h+='<div class="ms"><label><input type="checkbox" id="qGbOs"'+(cfg.gbOneSide?" checked":"")+'> Grade beam one-side shuttering (other side against earth)</label></div>';
  if(gb.length){h+='<div class="ms" style="margin-top:6px"><b>Per-beam one-side shuttering</b></div>';gb.forEach(function(g){h+='<div class="ms"><label><input type="checkbox" data-gbos="'+g.i+'"'+(g.oneSide?" checked":"")+'> '+escF(g.id)+' · '+escF(fiF(g.L))+(g.oneSide?" · one-side":" · two-side")+'</label></div>'})}}
 h+='<div class="ms">Volumes in cft and m³. Steel in kg. Combined view keeps previous footing / RCC totals.</div>';
 h+='<div class="qwrap">'+qtyTableHTML(Q)+'</div>';
 h+='<div class="row"><button class="bb" id="qCsv">CSV</button><button class="bb" id="qXls">Excel</button><button class="bb" id="qPdf">PDF</button><button class="bb ok" id="qEst">Estimate</button><button class="bb" id="qX">Close</button></div>';
 return h}
if(typeof qtyPopup==="function"){qtyPopup=function(){function paint(){var Q=qtyBuild();
  function bind(){if($("qX"))$("qX").onclick=closeModal;if($("qEst"))$("qEst").onclick=function(){closeModal();estPopup()};
   if($("qComb"))$("qComb").onclick=function(){stageSet("on",false);if(typeof changed==="function")changed();paint()};
   if($("qStage"))$("qStage").onclick=function(){stageSet("on",true);if(typeof changed==="function")changed();paint()};
   if($("qGbPb"))$("qGbPb").onchange=function(){stageSet("gbAlongPb",this.checked);if(typeof changed==="function")changed();paint()};
   if($("qGbOs"))$("qGbOs").onchange=function(){stageSet("gbOneSide",this.checked);if(typeof changed==="function")changed();paint()};
   document.querySelectorAll("[data-gbos]").forEach(function(inp){inp.onchange=function(){setGbOneSide(+inp.dataset.gbos,inp.checked);if(typeof changed==="function")changed();paint()}});
   if($("qCsv"))$("qCsv").onclick=function(){saveFile(fname("csv").replace(/\.csv$/,"_qty.csv"),new Blob([qtyCSV(Q)],{type:"text/csv"}),"text/csv")};
   if($("qXls"))$("qXls").onclick=function(){var rows=[];Q.sections.forEach(function(s){s.rows.forEach(function(r){rows.push([s.name,r.name,qtyCell(r),qtyUnit(r),r.note||""])})});saveFile(fname("xls").replace(/\.xls$/,"_qty.xls"),new Blob([qtyXLS("Quantities",["Section","Item","Qty","Unit","Notes"],rows)],{type:"application/vnd.ms-excel"}),"application/vnd.ms-excel")};
   if($("qPdf"))$("qPdf").onclick=function(){var rows=[];Q.sections.forEach(function(s){rows.push({0:s.name,1:"",2:"",3:"",bold:true});s.rows.forEach(function(r){rows.push([r.name,qtyCell(r),qtyUnit(r),r.note||""])})});qtyPDF("Quantity takeoff",["Item","Qty","Unit","Notes"],rows)}}
  if($("mbox")&&$("modal")&&$("modal").classList.contains("show")){$("mbox").innerHTML=stagePopupHTML(Q);bind()}
  else{modal(stagePopupHTML(Q),bind);$("mbox").classList.add("wide")}}
 paint()}}
if(typeof qtyDoExport==="function"){var _qde0=qtyDoExport;qtyDoExport=function(kind){var Q=qtyBuild();if(kind==="print"&&typeof qtyPrintHTML==="function"){qtyPrintHTML("Quantity takeoff",qtyTableHTML(Q));return}return _qde0.apply(this,arguments)}}

if(typeof module!=="undefined"&&module.exports)module.exports={fdnCols:fdnCols,fdnBeams:fdnBeams,fdnWalls:fdnWalls,footCols:footCols,pbList:pbList,CFT_M3:CFT_M3,STAGE_WS:STAGE_WS,gbList:gbList,gbEffective:gbEffective,gbNorm:gbNorm,stageCfg:stageCfg,stageSet:stageSet,stageExcavation:stageExcavation,stagePcc:stagePcc,stageFtgRcc:stageFtgRcc,stageStub:stageStub,stageGradeBeams:stageGradeBeams,stagePlinth:stagePlinth,stageBasement:stageBasement,withStageSections:withStageSections,decorateQty:decorateQty,qtyM3:qtyM3,qtyCell:qtyCell,tkRow:tkRow,setGbOneSide:setGbOneSide,tkFtgOf:tkFtgOf,pbLines:pbLines,gchWallQty:gchWallQty,gchTakeoff:gchTakeoff,gchSection:gchSection,gchTypeOf:gchTypeOf};
