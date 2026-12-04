/* ===== OSNAP-style snapping + snap markers for the Coordinate Picker / reference lines =====
   Corner / endpoint  -> small SQUARE      Midpoint -> small TRIANGLE
   Centre -> circle   Grid / on-edge -> X
   Candidates (current level, also inside the Footing / Grade Beam / Plinth Beam views where S.* is the host level):
   wall corners + edge midpoints + centre-line vertices/midpoint, column corners / edge midpoints / centre, beam & rail
   end points + midpoints (and their corners), slab / roof outline, grid crossings; in the foundation views also the
   footing outlines and the earthwork +1' border (via ftgSnapPts / ftgSnapEdges).
   Same screen radius as before (snapR()*1.3). Priority: corner > grid > midpoint > centre; within one class the nearest wins,
   so a corner beats a midpoint even when the midpoint is closer. Nothing in range -> the old snapPick result. */
var OSN_PRI={corner:0,grid:1,mid:2,center:3,edge:4};
function osnKind(s){if(!s)return "plain";
 if(/(^|-)mid$/.test(s)||s==="mid")return "mid";
 if(s==="col"||s==="ftg-c"||s==="center")return "center";
 if(s==="grid")return "grid";
 if(s==="ftg-edge"||s==="ew-edge"||s==="seg"||s==="face"||s==="edge")return "edge";
 return "corner"}
function osnLabel(k){return k==="corner"?"Corner":k==="mid"?"Midpoint":k==="center"?"Centre":k==="grid"?"Grid":k==="edge"?"On edge":""}
function osnR(){return typeof snapR==="function"?snapR()*1.3:0.5}
function osnFnd(){return (typeof ftgViewOn==="function"&&ftgViewOn())||(typeof fndViewOn==="function"&&fndViewOn())}
function osnPolyPts(P,out,ck,mk,minEdge){P=P||[];if(P.length<3)return;
 P.forEach(function(p){if(p&&isFinite(p.x)&&isFinite(p.y))out.push({x:p.x,y:p.y,snap:ck})});
 for(var i=0;i<P.length;i++){var a=P[i],b=P[(i+1)%P.length];if(!a||!b)continue;
  if(minEdge&&Math.hypot(b.x-a.x,b.y-a.y)<minEdge)continue;out.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,snap:mk})}}
function osnLine(a,b,out,ek,mk){if(!a||!b||a.x==null||b.x==null)return;out.push({x:a.x,y:a.y,snap:ek},{x:b.x,y:b.y,snap:ek},{x:(a.x+b.x)/2,y:(a.y+b.y)/2,snap:mk})}
function osnPts(w,R){var out=[],D=typeof S!=="undefined"?S:null;if(!D)return out;
 /* imported CAD (DXF) end points / midpoints / centres near the pointer rank with the drawn ones (cadref.js) */
 if(w&&typeof cadPtsNear==="function"){try{cadPtsNear(w,R||osnR()).forEach(function(p){out.push(p)})}catch(e){}}
 if(osnFnd()&&typeof ftgSnapPts==="function"){try{ftgSnapPts().forEach(function(p){out.push({x:p.x,y:p.y,snap:p.snap})})}catch(e){}}
 (D.pts||[]).forEach(function(p){out.push({x:p.x,y:p.y,snap:"pt"})});
 try{if(typeof gridXs==="function"&&D.grids&&D.grids.length)gridXs().forEach(function(p){out.push({x:p.x,y:p.y,snap:"grid"})})}catch(e){}
 (D.cols||[]).forEach(function(c){out.push({x:c.x,y:c.y,snap:"col"});if(typeof colPoly==="function")osnPolyPts(colPoly(c),out,"col-pt","col-mid")});
 try{if(typeof colsFromBelow==="function"&&!osnFnd())colsFromBelow(D.cur).forEach(function(gh){out.push({x:gh.c.x,y:gh.c.y,snap:"col"})})}catch(e){}
 (D.segs||[]).forEach(function(s){try{var a=typeof pt==="function"?pt(s.a):null,b=typeof pt==="function"?pt(s.b):null;
   if(a&&b)out.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,snap:"wall-mid"});
   var P=typeof wallPoly==="function"?wallPoly(s):null;if(P)osnPolyPts(P,out,"wall-pt","wall-mid",0.5)}catch(e){}});
 (D.beams||[]).forEach(function(m){if(!m||!m.a||!m.b)return;osnLine(m.a,m.b,out,"beam","beam-mid");if(typeof beamPoly==="function")osnPolyPts(beamPoly(m),out,"beam-pt","beam-mid",0.5)});
 (D.rails||[]).forEach(function(m){osnLine(m&&m.a,m&&m.b,out,"beam","beam-mid")});
 if(!osnFnd()){try{var RP=typeof roofPlanPoly==="function"?roofPlanPoly():null;if(RP&&RP.length>=3)osnPolyPts(RP,out,"slab-pt","slab-mid")}catch(e){}}
 return out}
function osnPick(pts,w,R){var best=null,bp=99,bd=R;
 pts.forEach(function(p){if(!isFinite(p.x)||!isFinite(p.y))return;var d=Math.hypot(p.x-w.x,p.y-w.y);if(d>R)return;var pri=OSN_PRI[osnKind(p.snap)];
  if(pri<bp||(pri===bp&&d<bd)){bp=pri;bd=d;best=p}});
 return best}
/* the Picker's snap: marker kind is in .kind ("corner" | "mid" | "center" | "grid" | "edge" | "") */
function osnapAt(w){var R=osnR(),best=osnPick(osnPts(w,R),w,R);
 if(best)return {x:best.x,y:best.y,snap:best.snap,kind:osnKind(best.snap)};
 if(osnFnd()&&typeof ftgSnapEdges==="function"){var e=ftgSnapEdges(w,R);if(e)return {x:e.x,y:e.y,snap:e.snap,kind:"edge"}}
 var base=typeof snapPick==="function"?snapPick(w):{x:w.x,y:w.y};
 return {x:base.x,y:base.y,snap:base.snap,kind:base.snap?osnKind(base.snap):""}}
/* ---- drawing ---- */
function osnDraw(p,opt){opt=opt||{};if(!p||typeof g==="undefined"||!g||typeof w2s!=="function")return;
 var k=p.kind||osnKind(p.snap);if(!p.snap&&!p.kind)k="";
 var q=w2s(p.x,p.y),r=opt.placed?9:7,col=k==="grid"||k==="edge"?"#b45309":"#15803d";
 g.save();g.lineJoin="miter";
 function shape(){g.beginPath();
  if(k==="mid"){g.moveTo(q.x,q.y-r*1.15);g.lineTo(q.x+r*1.1,q.y+r*0.85);g.lineTo(q.x-r*1.1,q.y+r*0.85);g.closePath()}
  else if(k==="center"){g.arc(q.x,q.y,r,0,7)}
  else if(k==="grid"||k==="edge"){g.moveTo(q.x-r,q.y-r);g.lineTo(q.x+r,q.y+r);g.moveTo(q.x+r,q.y-r);g.lineTo(q.x-r,q.y+r)}
  else{g.rect(q.x-r,q.y-r,2*r,2*r)}}
 shape();g.strokeStyle="rgba(255,255,255,.95)";g.lineWidth=opt.placed?6:5;g.stroke();
 shape();if(opt.placed&&k!=="grid"&&k!=="edge"){g.fillStyle="rgba(21,128,61,.28)";g.fill()}
 g.strokeStyle=col;g.lineWidth=opt.placed?3:2.4;g.stroke();
 var t=osnLabel(k);if(t){g.font="600 11px system-ui,sans-serif";g.textAlign="left";g.textBaseline="middle";var tx=q.x+r+7,ty=q.y-r-5;
  g.lineWidth=3;g.strokeStyle="rgba(255,255,255,.95)";g.strokeText(t,tx,ty);g.fillStyle=col;g.fillText(t,tx,ty)}
 g.restore()}
function osnPlaced(p){if(typeof UI==="undefined"||!p||!isFinite(p.x))return;
 UI._osnPlaced={x:p.x,y:p.y,snap:p.snap,kind:p.kind||osnKind(p.snap)};clearTimeout(osnPlaced._t);
 osnPlaced._t=setTimeout(function(){UI._osnPlaced=null;if(typeof render==="function")render()},1500);if(typeof render==="function")render()}
function osnPaint(){if(typeof UI==="undefined"||UI.clean||UI.elev)return;
 if(UI.tool==="refpts"&&!osnFnd()&&UI.snapHover)osnDraw(UI.snapHover);
 if(UI._osnPlaced)osnDraw(UI._osnPlaced,{placed:true})}
/* ---- hover / finger-down preview (Coordinate Picker tool) ---- */
function osnHover(){if(typeof UI==="undefined")return;
 if(UI.tool!=="refpts"||(typeof GS!=="undefined"&&GS&&GS.kind!=="press")||!UI.ptr||!UI.ptr.w){if(UI._osnHov){UI._osnHov=null;if(UI.tool==="refpts"||!osnFnd())UI.snapHover=null;if(typeof render==="function")render()}return}
 var p=osnapAt(UI.ptr.w),next=p.snap?{x:p.x,y:p.y,snap:p.snap,kind:p.kind}:null,key=next?next.kind+"@"+next.x.toFixed(5)+","+next.y.toFixed(5):"";
 if(key!==UI._osnKey){UI._osnKey=key;UI._osnHov=next;UI.snapHover=next;if(typeof render==="function")render()}}
if(typeof onMove==="function"){var _osnMove=onMove;onMove=function(e){var r=_osnMove.apply(this,arguments);try{osnHover()}catch(err){}return r}}
if(typeof onDown==="function"){var _osnDown=onDown;onDown=function(e){var r=_osnDown.apply(this,arguments);
 try{if(UI.tool==="refpts"&&typeof lp==="function"&&typeof s2w==="function"){var p=lp(e);UI.ptr={sx:p.x,sy:p.y,w:s2w(p.x,p.y),type:e.pointerType};UI._osnKey="";osnHover()}}catch(err){}return r}}
if(typeof onUp==="function"){var _osnUp=onUp;onUp=function(e){var r=_osnUp.apply(this,arguments);
 try{if(UI.tool==="refpts"&&e&&e.pointerType!=="mouse"&&UI._osnHov){UI._osnHov=null;UI._osnKey="";UI.snapHover=null;if(typeof render==="function")render()}}catch(err){}return r}}
if(typeof setTool==="function"){var _osnSetTool=setTool;setTool=function(t){if(typeof UI!=="undefined"&&t!=="refpts"&&UI._osnHov){UI._osnHov=null;UI._osnKey="";if(!osnFnd())UI.snapHover=null}return _osnSetTool.apply(this,arguments)}}
if(typeof paint==="function"){var _osnPaint=paint;paint=function(){_osnPaint.apply(this,arguments);try{osnPaint()}catch(e){}}}
/* the Picker uses the OSNAP pick; placed / shown points flash the marker */
if(typeof rpSnapAt==="function"){rpSnapAt=function(w){return osnapAt(w)}}
if(typeof rpPlaceRef==="function"){var _osnPlace=rpPlaceRef;rpPlaceRef=function(w){var p=_osnPlace.apply(this,arguments);if(p)osnPlaced(p);return p}}
if(typeof rpShowSnapped==="function"){var _osnShowSn=rpShowSnapped;rpShowSnapped=function(w){var p=_osnShowSn.apply(this,arguments);if(p)osnPlaced(p);return p}}
if(typeof HINTS==="object")Object.assign(HINTS,{refpts:"Coordinate Picker: snaps to corners (square) and midpoints (triangle) · hover or hold your finger to preview · tap R1, R2, R3 · when set, tap a point to see distances · Clear resets"});
if(typeof module!=="undefined"&&module.exports)module.exports={osnKind:osnKind,osnLabel:osnLabel,osnPts:osnPts,osnPick:osnPick,osnapAt:osnapAt,osnDraw:osnDraw,OSN_PRI:OSN_PRI,osnR:osnR};
