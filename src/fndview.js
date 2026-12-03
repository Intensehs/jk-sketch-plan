/* ===== v2.1.9 Foundation host views: Footing / Grade Beam / Plinth Beam =====
   S.fdn, S.gb, S.pb are full level-shaped objects (same keys as S.L[i]) stored on the
   drawing root, NOT in S.L. Floor chips, sheets, 3D and Qty iterate S.L only.
   While a host view is on, LVK getters on S (S.pts, S.segs, …) point at that object so
   existing tools write there unchanged. Missing objects default to empty (old files).
   Root S.gbeams / S.pbeams stay aliases of S.gb.beams / S.pb.beams for takeoff / S106. */
var FND_NAME={gb:"Grade Beam",pb:"Plinth Beam",fdn:"Footing"};
var FND_BLOCK={roof:1,grid:1,sec:1,bound:1};
function fndViewOn(){return !!(typeof UI!=="undefined"&&(UI.fndView==="gb"||UI.fndView==="pb"))}
function fndKind(){return fndViewOn()?UI.fndView:null}
function fndTitle(){return FND_NAME[fndKind()]||""}
function fdnHost(){if(typeof UI==="undefined")return null;if(UI.ftgView)return "fdn";if(UI.fndView==="gb")return "gb";if(UI.fndView==="pb")return "pb";return null}
function fdnHostOn(){return !!fdnHost()}
function fdnKeys(){return (typeof LVK!=="undefined"&&LVK.length)?LVK:["pts","segs","labels","ops","furn","cols","beams","dims","notes","spots","dlines","rails","stairs","kcs","dcircs"]}
function fdnEmptyLevel(name){var L={id:0,name:name||"Footing",h:10,slab:5,ceil:9.5};fdnKeys().forEach(function(k){L[k]=[]});return L}
function fdnNormLevel(L,name){if(!L||typeof L!=="object"||Array.isArray(L))L=fdnEmptyLevel(name);
 fdnKeys().forEach(function(k){if(!Array.isArray(L[k]))L[k]=[]});
 if(!L.name)L.name=name||"Footing";if(!(L.h>0))L.h=10;if(L.slab==null)L.slab=5;if(L.ceil==null)L.ceil=Math.max(7,L.h-0.5);return L}
function fdnHasLevel(L){if(!L)return false;return fdnKeys().some(function(k){return L[k]&&L[k].length})}
function fndEnsure(D){D=D||(typeof S!=="undefined"?S:null);if(!D)return D;
 D.fdn=fdnNormLevel(D.fdn,"Footing");D.gb=fdnNormLevel(D.gb,"Grade Beam");D.pb=fdnNormLevel(D.pb,"Plinth Beam");
 if(Array.isArray(D.gbeams)&&D.gbeams.length&&!(D.gb.beams&&D.gb.beams.length))D.gb.beams=D.gbeams;
 if(Array.isArray(D.pbeams)&&D.pbeams.length&&!(D.pb.beams&&D.pb.beams.length))D.pb.beams=D.pbeams;
 if(Array.isArray(D.gbdims)&&D.gbdims.length&&!(D.gb.dims&&D.gb.dims.length))D.gb.dims=D.gbdims;
 if(Array.isArray(D.pbdims)&&D.pbdims.length&&!(D.pb.dims&&D.pb.dims.length))D.pb.dims=D.pbdims;
 D.gbeams=D.gb.beams;D.pbeams=D.pb.beams;D.gbdims=D.gb.dims;D.pbdims=D.pb.dims;
 return D}
function fdnBind(D){D=fndEnsure(D);var key=fdnHost();if(!D||!key||!D[key])return fdnUnbind(D);
 var src=D[key];
 fdnKeys().forEach(function(k){Object.defineProperty(D,k,{configurable:true,enumerable:false,get:function(){return src[k]},set:function(v){src[k]=Array.isArray(v)?v:[]}})});
 return D}
function fdnUnbind(D){if(!D||!Array.isArray(D.L))return D;
 fdnKeys().forEach(function(k){Object.defineProperty(D,k,{configurable:true,enumerable:false,get:function(){return D.L[D.cur][k]},set:function(v){D.L[D.cur][k]=v}})});
 return D}
function fndBind(D){return fdnBind(D)}
function fndUnbind(D){return fdnUnbind(D)}
function fndHasContent(D){D=D||(typeof S!=="undefined"?S:null);if(!D)return false;
 return fdnHasLevel(D.fdn)||fdnHasLevel(D.gb)||fdnHasLevel(D.pb)||!!(D.gbeams&&D.gbeams.length)||!!(D.pbeams&&D.pbeams.length)}
function fdnScanMaxId(D,mx){mx=mx||0;if(!D)return mx;
 ["fdn","gb","pb"].forEach(function(key){var L=D[key];if(!L)return;fdnKeys().forEach(function(k){(L[k]||[]).forEach(function(x){if(x&&x.id>mx)mx=x.id})})});
 return mx}
function pbRunsAsBeams(){var pb=typeof pbCfg==="function"?pbCfg():{w:9,d:12},runs=typeof pbRuns==="function"?pbRuns(0):[];
 return runs.map(function(m,i){return {id:-(i+1),a:{x:m.a.x,y:m.a.y},b:{x:m.b.x,y:m.b.y},w:pb.w,d:pb.d,L:m.L}})}
function pbLayoutBeams(){fndEnsure();if(S.pb&&S.pb.beams&&S.pb.beams.length)return S.pb.beams;if(S.pbeams&&S.pbeams.length)return S.pbeams;return pbRunsAsBeams()}
function fndSeedPBeams(){fndEnsure();if(S.pb.beams.length)return 0;var pb=typeof pbCfg==="function"?pbCfg():{w:9,d:12},runs=typeof pbRuns==="function"?pbRuns(0):[],n=0;
 runs.forEach(function(m){if(!(m.L>=0.3))return;S.pb.beams.push({id:typeof nid==="function"?nid():(S.pb.beams.length+1),a:{x:m.a.x,y:m.a.y},b:{x:m.b.x,y:m.b.y},w:pb.w,d:pb.d,wov:1});n++});
 S.pbeams=S.pb.beams;return n}
function fndDefDepth(k){if(k==="gb")return 36;var p=typeof pbCfg==="function"?pbCfg():{d:12};return +p.d||12}
function fndDefWidth(k){if(k==="pb"){var p=typeof pbCfg==="function"?pbCfg():{w:9};return +p.w||9}return 9}
function fndExit(silent){if(typeof UI==="undefined")return;
 var had=UI.fndView||UI.ftgView;UI.fndView=null;UI.ftgView=false;UI._ftgBack=null;
 if(UI._fndBeamSz){UI.beamSz=UI._fndBeamSz;UI._fndBeamSz=null}
 if(typeof S!=="undefined")fdnUnbind(S);UI.sel=[];UI.pick=null;UI.snapHover=null;
 if(!silent&&had){if(typeof updLevelBadge==="function")updLevelBadge();if(typeof updCtx==="function")updCtx();if(typeof render==="function")render()}}
function setFndView(kind,opt){opt=opt||{};if(typeof UI==="undefined")return;kind=kind==="gb"||kind==="pb"?kind:null;
 if(!kind){fndExit(!!opt.silent);return}
 UI.ftgView=false;UI._ftgBack=null;UI.sel=[];UI.pick=null;UI.chain=null;UI.chainFree=null;UI.snapHover=null;
 UI.fndView=kind;
 if(typeof S!=="undefined"){if(S.cur!==0)S.cur=0;fndEnsure(S);fdnBind(S);
  if(kind==="pb"&&S.pb&&!S.pb.beams.length){if(typeof snapshot==="function")snapshot();fndSeedPBeams()}}
 if(UI.clean&&typeof setClean==="function")setClean(false);
 UI._fndBeamSz=UI.beamSz?UI.beamSz.slice():null;UI.beamSz=[fndDefWidth(kind),fndDefDepth(kind)];
 if(typeof setTool==="function"&&(UI.tool==="roof"||UI.tool==="grid"||UI.tool==="sec"||UI.tool==="bound"||!UI.tool))setTool("beam");
 if(typeof updLevelBadge==="function")updLevelBadge();if(typeof updCtx==="function")updCtx();if(typeof render==="function")render()}
function fndRefPts(){var out=[],seen={};
 function add(x,y,kind){if(!isFinite(x)||!isFinite(y))return;var k=kind+"@"+Math.round(x*1e6)+","+Math.round(y*1e6);if(seen[k])return;seen[k]=1;out.push({x:x,y:y,snap:kind||"col"})}
 if(typeof ftgSnapPts==="function")ftgSnapPts().forEach(function(p){add(p.x,p.y,p.snap)});
 (S.pts||[]).forEach(function(p){add(p.x,p.y,"pt")});
 (S.beams||[]).forEach(function(m){add(m.a.x,m.a.y,"beam");add(m.b.x,m.b.y,"beam");add((m.a.x+m.b.x)/2,(m.a.y+m.b.y)/2,"beam-mid")});
 return out}
function fndSnapAt(w,R){R=R==null?(typeof ftgSnapR==="function"?ftgSnapR():(typeof snapR==="function"?snapR()*1.3:0.5)):R;
 var pts=fndRefPts(),best=typeof ftgSnapPick==="function"?ftgSnapPick(pts,w,R):null;
 if(best)return {x:best.x,y:best.y,snap:best.snap};
 if(typeof ftgSnapEdges==="function"){var e=ftgSnapEdges(w,R);if(e)return e}
 return null}
function fndFitPts(){var out=[];
 if(typeof ftgFitPts==="function")out=ftgFitPts();
 (S.pts||[]).forEach(function(p){out.push(p)});
 (S.cols||[]).forEach(function(c){out.push({x:c.x,y:c.y})});
 (S.beams||[]).forEach(function(m){out.push(m.a,m.b)});
 (S.dims||[]).forEach(function(m){if(m.a)out.push(m.a);if(m.b)out.push(m.b)});
 return out}
function paintFndRef(){if(!g)return;
 var items=typeof ftgPlanItems==="function"?ftgPlanItems():[],cols=typeof ftgPlanCols==="function"?ftgPlanCols():((S.L[0]&&S.L[0].cols)||[]);
 if(typeof autoGrid==="function"&&cols.length){var G=autoGrid(cols);
  if(G){g.save();g.strokeStyle="rgba(148,163,184,.7)";g.lineWidth=1;g.setLineDash([10,4,2,4]);
   function L(a,b){var p=w2s(a.x,a.y),q=w2s(b.x,b.y);g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.stroke()}
   function bub(c,t){var q=w2s(c.x,c.y);g.setLineDash([]);g.beginPath();g.arc(q.x,q.y,11,0,7);g.fillStyle="rgba(255,255,255,.9)";g.fill();g.strokeStyle="#94a3b8";g.lineWidth=1.2;g.stroke();g.fillStyle="#64748b";g.font="bold 11px Roboto,Arial";g.textAlign="center";g.textBaseline="middle";g.fillText(t,q.x,q.y+0.5);g.setLineDash([10,4,2,4])}
   var r=24/V.s;G.V.forEach(function(l){L({x:l.v,y:G.y0},{x:l.v,y:G.y1})});G.H.forEach(function(l){L({x:G.x0,y:l.v},{x:G.x1,y:l.v})});
   G.V.forEach(function(l){bub({x:l.v,y:G.y0-r/2},l.n)});G.H.forEach(function(l){bub({x:G.x0-r/2,y:l.v},l.n)});g.restore()}}
 g.save();g.globalAlpha=0.55;
 items.forEach(function(it){var P=it.poly;if(!P||!P.length)return;g.beginPath();P.forEach(function(p,i){var q=w2s(p.x,p.y);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.closePath();
  g.fillStyle="#e2e8f0";g.fill();g.strokeStyle="#94a3b8";g.lineWidth=1.2;g.setLineDash([5,4]);g.stroke();g.setLineDash([])});
 items.forEach(function(it){var P=typeof colPoly==="function"?colPoly(it.c):[];if(!P.length)return;
  g.beginPath();P.forEach(function(p,i){var q=w2s(p.x,p.y);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.closePath();g.fillStyle="#cbd5e1";g.fill();g.strokeStyle="#64748b";g.lineWidth=1;g.setLineDash([]);g.stroke()});
 g.restore()}
function fdnToolBlocked(t){return !!(t&&FND_BLOCK[t])}
function fdnBlockHint(t){var nm=FND_NAME[fdnHost()]||"this view";
 if(t==="roof")return "Roof is building-wide — not edited in "+nm;
 if(t==="grid")return "Grids are drawing-wide (they would show on floor plans) — not placed in "+nm;
 if(t==="sec")return "Section lines are drawing-wide — not placed in "+nm;
 if(t==="bound")return "Site boundary is drawing-wide — not edited in "+nm;
 return t+" is not available in "+nm}

if(typeof HINTS==="object")Object.assign(HINTS,{
 gbview:"Grade Beam · full drawing view (beams default 3'-0\" deep) · Ground Floor columns & footings are reference",
 pbview:"Plinth Beam · same stored beams as S106 / takeoff · Ground Floor columns & footings are reference",
 ftgview:"Footing view · full drawing on the foundation level · dashed outline is excavation (EW +1′) · Coordinate Picker works here"});
if(typeof curLv==="function"){var _fdnCurLv=curLv;curLv=function(){var k=fdnHost();if(k&&typeof S!=="undefined"&&S[k])return S[k];return _fdnCurLv.apply(this,arguments)}}
if(typeof withLevel==="function"){var _fdnWL=withLevel;withLevel=function(i,fn){var bound=fdnHost();if(bound&&typeof S!=="undefined")fdnUnbind(S);try{return _fdnWL(i,fn)}finally{if(bound&&typeof S!=="undefined")fdnBind(S)}}}
if(typeof docify==="function"){var _fndDocify=docify;docify=function(D){D=_fndDocify.apply(this,arguments);fndEnsure(D);if(fdnHost())fdnBind(D);return D}}
if(typeof setLevel==="function"){var _fndSetLevel=setLevel;setLevel=function(i){if(typeof UI!=="undefined"){UI.fndView=null;UI.ftgView=false;UI._ftgBack=null;UI._fndBeamSz=null;UI.snapHover=null;if(typeof S!=="undefined")fdnUnbind(S)}return _fndSetLevel.apply(this,arguments)}}
if(typeof setFtgView==="function"){var _fndSetFtg=setFtgView;setFtgView=function(on){if(on){if(typeof UI!=="undefined"){UI.fndView=null;UI._fndBeamSz=null}if(typeof S!=="undefined")fdnUnbind(S)}
  else if(typeof S!=="undefined")fdnUnbind(S);
  var r=_fndSetFtg.apply(this,arguments);
  if(on&&typeof S!=="undefined"){fndEnsure(S);if(S.cur!==0)S.cur=0;fdnBind(S)}
  return r}}
if(typeof setClean==="function"){var _fndSetClean=setClean;setClean=function(on){if(on)fndExit(true);return _fndSetClean.apply(this,arguments)}}
if(typeof newDrawing==="function"){var _fndNew=newDrawing;newDrawing=function(){fndExit(true);return _fndNew.apply(this,arguments)}}
if(typeof openDrawing==="function"){var _fndOpen=openDrawing;openDrawing=function(){fndExit(true);return _fndOpen.apply(this,arguments)}}
if(typeof updLevelBadge==="function"){var _fndBadge=updLevelBadge;updLevelBadge=function(){_fndBadge.apply(this,arguments);var k=fdnHost();if(k){var b=typeof $==="function"?$("lvBadge"):null;if(b)b.textContent=FND_NAME[k]||k}}}
if(typeof drawUnderlay==="function"){var _fndDU=drawUnderlay;drawUnderlay=function(){if(fndViewOn()&&!(UI&&UI.clean)){paintFndRef();return}return _fndDU.apply(this,arguments)}}
if(typeof paint==="function"){var _fndPaint=paint;paint=function(){_fndPaint.apply(this,arguments);
 if(fndViewOn()&&!(UI&&UI.clean)&&typeof drawFtgSnapMark==="function")drawFtgSnapMark()}}
if(typeof snapPick==="function"){var _fndSnap=snapPick;snapPick=function(w,opt){if(typeof fdnSnapMerge==="function")return fdnSnapMerge(w,opt,function(a,b){return _fndSnap.call(this,a,b)});
 if(fndViewOn()){var h=fndSnapAt(w);if(h)return {x:h.x,y:h.y,snap:h.snap}}return _fndSnap.apply(this,arguments)}}
if(typeof fitAll==="function"){var _fndFit=fitAll;fitAll=function(){if(fdnHostOn()&&!(UI&&UI.clean)){var PTS=fndFitPts();if(!PTS.length){if(typeof homeView==="function")homeView();if(typeof render==="function")render();return}
  var mx=Infinity,my=Infinity,Mx=-Infinity,My=-Infinity;PTS.forEach(function(p){if(!p||!isFinite(p.x))return;mx=Math.min(mx,p.x);my=Math.min(my,p.y);Mx=Math.max(Mx,p.x);My=Math.max(My,p.y)});
  if(!isFinite(mx)){if(typeof homeView==="function")homeView();if(typeof render==="function")render();return}
  var w=Math.max(Mx-mx,4),h=Math.max(My-my,4),pad=72,tp=UI.noopt?0:48;V.s=clamp(Math.min((CW-2*pad)/w,(CH-2*pad-tp)/h),2,200);V.ox=CW/2-(mx+Mx)/2*V.s;V.oy=(CH+tp)/2-(my+My)/2*V.s;if(typeof render==="function")render();return}
  return _fndFit.apply(this,arguments)}}
if(typeof updCtx==="function"){var _fndCtx=updCtx;updCtx=function(){_fndCtx.apply(this,arguments);if(!fndViewOn())return;
 var hn=typeof $==="function"?$("hint"):null;if(hn)hn.textContent=HINTS[UI.fndView==="pb"?"pbview":"gbview"]||fndTitle()}}
if(typeof ctxAction==="function"){var _fndAct=ctxAction;ctxAction=function(k){if(k==="lv:gb"){setFndView("gb");if(typeof fitAll==="function")fitAll();toast("Grade Beam view");return}
 if(k==="lv:pb"){setFndView("pb");if(typeof fitAll==="function")fitAll();toast("Plinth Beam view");return}
 return _fndAct.apply(this,arguments)}}
if(typeof setTool==="function"){var _fndSetTool=setTool;setTool=function(t){if(fdnHostOn()&&fdnToolBlocked(t)){toast(fdnBlockHint(t));return}return _fndSetTool.call(this,t)}}
if(typeof copyLevel==="function"){var _fndCopy=copyLevel;copyLevel=function(){if(fdnHostOn()){toast("Copy floor is for floor plans — switch to a floor chip first");return}return _fndCopy.apply(this,arguments)}}
if(typeof beamDDef==="function"){var _fndBeamD=beamDDef;beamDDef=function(cb){if(fndViewOn()){var z=UI&&UI.beamSz,d=z&&+z[1];return d>0?d:fndDefDepth(UI.fndView)}return _fndBeamD.apply(this,arguments)}}
if(typeof beamWidthAt==="function"){var _fndBeamW=beamWidthAt;beamWidthAt=function(a,b){if(fndViewOn()&&typeof beamManOn==="function"&&beamManOn())return _fndBeamW.apply(this,arguments);
 if(UI&&UI.fndView==="pb"&&typeof beamManOn==="function"&&!beamManOn()){var wall=0;
  if(typeof withLevel==="function"&&typeof wallThAlong==="function")wall=withLevel(0,function(){return wallThAlong(a,b)});
  else if(typeof wallThAlong==="function")wall=wallThAlong(a,b);
  return wall||fndDefWidth("pb")}
 return _fndBeamW.apply(this,arguments)}}
if(typeof buildSheetSet==="function"){var _fndBSS=buildSheetSet;buildSheetSet=function(){var k=fdnHost();if(k&&typeof S!=="undefined")fdnUnbind(S);try{return _fndBSS.apply(this,arguments)}finally{if(k&&typeof S!=="undefined")fdnBind(S)}}}
if(typeof open3D==="function"){var _fnd3=open3D;open3D=function(){fndExit(true);return _fnd3.apply(this,arguments)}}
if(typeof qtyBuild==="function"){var _fndQty=qtyBuild;qtyBuild=function(){if(typeof S!=="undefined")fndEnsure(S);var k=fdnHost();if(k&&typeof S!=="undefined")fdnUnbind(S);try{return _fndQty.apply(this,arguments)}finally{if(k&&typeof S!=="undefined")fdnBind(S)}}}
if(typeof qtySteel==="function"){var _fndStl=qtySteel;qtySteel=function(){if(typeof S!=="undefined")fndEnsure(S);var k=fdnHost();if(k&&typeof S!=="undefined")fdnUnbind(S);try{return _fndStl.apply(this,arguments)}finally{if(k&&typeof S!=="undefined")fdnBind(S)}}}
if(typeof autoBeams==="function"){var _fndAuto=autoBeams;autoBeams=function(){if(!fndViewOn())return _fndAuto.apply(this,arguments);
 if(!S||!S.L||!S.L[0]||!S.L[0].segs||!S.L[0].segs.length){toast("Draw walls on Ground Floor first");return}
 snapshot();var n=0,done={};
 (S.L[0].segs||[]).forEach(function(s){var r=typeof wallRun==="function"?withLevel(0,function(){return wallRun(s)}):null;if(!r)return;var k=r.ids.slice().sort().join(",");if(done[k])return;done[k]=1;
  var a=S.L[0].pts.filter(function(p){return p.id===r.a})[0],b=S.L[0].pts.filter(function(p){return p.id===r.b})[0];
  if(!a||!b)return;
  if(S.beams.some(function(m){return (Math.hypot(m.a.x-a.x,m.a.y-a.y)<0.1&&Math.hypot(m.b.x-b.x,m.b.y-b.y)<0.1)||(Math.hypot(m.a.x-b.x,m.a.y-b.y)<0.1&&Math.hypot(m.b.x-a.x,m.b.y-a.y)<0.1)}))return;
  var bm=addBeam({x:a.x,y:a.y},{x:b.x,y:b.y});if(bm&&UI.fndView==="pb"&&!bm.wov){var p=pbCfg();bm.w=p.w;bm.d=p.d;bm.wov=1}n++});
 changed();toast(n+" "+fndTitle().toLowerCase()+"s from Ground Floor walls")}}

if(typeof module!=="undefined"&&module.exports)module.exports={fndViewOn:fndViewOn,fndKind:fndKind,fndTitle:fndTitle,fndEnsure:fndEnsure,fndBind:fndBind,fndUnbind:fndUnbind,fdnBind:fdnBind,fdnUnbind:fdnUnbind,fdnHost:fdnHost,fdnHostOn:fdnHostOn,fdnEmptyLevel:fdnEmptyLevel,fdnNormLevel:fdnNormLevel,fdnScanMaxId:fdnScanMaxId,fndHasContent:fndHasContent,pbRunsAsBeams:pbRunsAsBeams,pbLayoutBeams:pbLayoutBeams,fndSeedPBeams:fndSeedPBeams,setFndView:setFndView,fndExit:fndExit,fndRefPts:fndRefPts,fndSnapAt:fndSnapAt,fndFitPts:fndFitPts,fndDefDepth:fndDefDepth,fndDefWidth:fndDefWidth,fdnToolBlocked:fdnToolBlocked,FND_NAME:FND_NAME,FND_BLOCK:FND_BLOCK};
