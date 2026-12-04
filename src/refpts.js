/* ===== Coordinate Picker: R1–R3 markers + compact teal Coordinates overlay =====
   Stored once per drawing on S.meta.rp (not per level, not an element).
   Drawn on every plan; skipped on sheets / PDF / DXF / BOQ. Older files without meta.rp open as empty.
   Dashed guides exist only while the overlay is showing (UI._rpAt); never saved. */
var RP_FT_M=0.3048, RP_TEAL="#0d9488", RP_TEAL_DK="#0f766e", RP_PLACE={draw:1,col:1,meas:1,dim:1,beam:1,rail:1,grid:1,dline:1,sec:1,spot:1,bound:1,cwall:1,proom:1,furn:1,elec:1,open:1,text:1};
function rpFtToM(ft){return ft*RP_FT_M}
function rpFmtDist(ft,unit){var m=rpFtToM(ft);return unit==="cm"?(m*100).toFixed(1)+" cm":m.toFixed(3)+" m"}
function rpLabelRows(pt,refs,unit){if(!pt||!refs||!refs.length)return [];return refs.map(function(r,i){return {k:"R"+(i+1),v:rpFmtDist(Math.hypot(pt.x-r.x,pt.y-r.y),unit||"m")}})}
function rpLabelText(pt,refs,unit){var L=rpLabelRows(pt,refs,unit);return L.length?["COORDINATES"].concat(L.map(function(r){return r.k+"  "+r.v})).join("\n"):""}
function rpLabelHTML(pt,refs,unit){var L=rpLabelRows(pt,refs,unit);if(!L.length)return "";return '<div class="rp-h">COORDINATES<button type="button" class="rp-x" aria-label="Close" title="Close">×</button></div>'+L.map(function(r){return '<div class="rp-r"><span class="rp-dot"></span><span class="rp-k">'+r.k+'</span><span class="rp-v">'+r.v+"</span></div>"}).join("")}
function rpGuides(at,refs){if(!at||!refs||!refs.length||!isFinite(+at.x)||!isFinite(+at.y))return [];return refs.map(function(r){return {x1:+at.x,y1:+at.y,x2:+r.x,y2:+r.y}})}
function rpUnit(){if(UI&&(UI.refUnit==="cm"||UI.refUnit==="m"))return UI.refUnit;var u=(typeof LS!=="undefined")?LS.get("jksp_refunit","m"):"m";if(UI)UI.refUnit=u==="cm"?"cm":"m";return (UI&&UI.refUnit)||"m"}
function rpSetUnit(u){u=u==="cm"?"cm":"m";if(UI)UI.refUnit=u;if(typeof LS!=="undefined")LS.set("jksp_refunit",u)}
function rpSanitize(arr){if(!Array.isArray(arr))return [];var out=[];for(var i=0;i<arr.length&&out.length<3;i++){var p=arr[i];if(!p||!isFinite(+p.x)||!isFinite(+p.y))continue;out.push({x:+p.x,y:+p.y})}return out}
function rpPts(){return (typeof S!=="undefined"&&S&&S.meta)?rpSanitize(S.meta.rp):[]}
function rpStore(arr){if(typeof S==="undefined"||!S)return;S.meta=S.meta||{};var a=rpSanitize(arr);if(!a.length)delete S.meta.rp;else S.meta.rp=a}
function rpReady(){return rpPts().length>=3}
function rpHide(){var had=UI&&UI._rpAt;var el=typeof $==="function"?$("refdist"):null;if(el)el.style.display="none";if(UI)UI._rpAt=null;if(rpShow._t){clearTimeout(rpShow._t);rpShow._t=0}if(had&&typeof render==="function")render()}
function rpBindClose(el){var b=el&&el.querySelector?el.querySelector(".rp-x"):null;if(!b)return;
 b.onpointerdown=function(ev){if(ev){ev.preventDefault();ev.stopPropagation()}};
 b.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation()}rpHide()}}
function rpShow(x,y){if(!rpReady()||typeof $!=="function")return;var el=$("refdist");if(!el||typeof w2s!=="function")return;
 var scr=w2s(x,y);el.innerHTML=rpLabelHTML({x:x,y:y},rpPts(),rpUnit());el.style.display="block";
 el.style.left=Math.max(8,Math.min((typeof CW==="number"?CW:innerWidth)-8,scr.x))+"px";
 el.style.top=Math.max(8,scr.y)+"px";
 UI._rpAt={x:x,y:y};if(rpShow._t){clearTimeout(rpShow._t);rpShow._t=0}rpBindClose(el);if(typeof render==="function")render()}
function rpOnWorld(x,y){if(!rpReady()||(UI&&(UI.clean||UI.elev))||x==null||y==null||!isFinite(x)||!isFinite(y))return;rpShow(x,y)}
function rpFndViewOn(){return (typeof ftgViewOn==="function"&&ftgViewOn())||(typeof fndViewOn==="function"&&fndViewOn())}
function rpSnapAt(w){return typeof snapPick==="function"?snapPick(w):{x:w.x,y:w.y}}
function rpShowSnapped(w){var p=rpSnapAt(w);rpOnWorld(p.x,p.y);return p}
function rpPlaceRef(w){var p=rpSnapAt(w);var pts=rpPts().slice();
 if(pts.length>=3){rpOnWorld(p.x,p.y);toast("Clear resets R1–R3");return p}
 if(typeof snapshot==="function")snapshot();
 pts.push({x:p.x,y:p.y});rpStore(pts);var n=pts.length;
 toast("R"+n+" set"+(p.snap?" (snapped to "+p.snap+")":"")+(n<3?" · tap R"+(n+1):" · place a corner to see distances"));
 if(typeof changed==="function")changed();else{if(typeof updCtx==="function")updCtx();if(typeof render==="function")render()}
 return p}
var RP_PIN_DX=14,RP_PIN_DY=24,RP_PIN_R=12;
function rpPinGeom(q){q=q||{x:0,y:0};return {tx:+q.x,ty:+q.y,hx:+q.x+RP_PIN_DX,hy:+q.y-RP_PIN_DY,r:RP_PIN_R}}
function rpPinPath(P){var d=Math.hypot(P.tx-P.hx,P.ty-P.hy)||1,ang=Math.atan2(P.ty-P.hy,P.tx-P.hx),a=Math.acos(Math.min(0.999,P.r/d));
 g.beginPath();g.moveTo(P.tx,P.ty);g.arc(P.hx,P.hy,P.r,ang-a,ang+a,false);g.closePath()}
function rpDrawGuides(){var at=UI&&UI._rpAt,pts=rpPts();if(!at||!pts.length||!g||(UI&&(UI.clean||UI.elev)))return;
 var a=w2s(at.x,at.y);g.save();g.strokeStyle=RP_TEAL;g.lineWidth=1.35;g.setLineDash([5.5,4]);g.globalAlpha=.92;
 pts.forEach(function(p){var b=w2s(p.x,p.y);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()});
 g.setLineDash([]);g.globalAlpha=1;g.beginPath();g.arc(a.x,a.y,3.6,0,7);g.fillStyle="#fff";g.fill();g.strokeStyle=RP_TEAL;g.lineWidth=1.8;g.stroke();g.restore()}
function rpDrawMarkers(){var pts=rpPts();if(!pts.length||!g||(UI&&(UI.clean||UI.elev)))return;g.save();g.textAlign="center";g.textBaseline="middle";
 pts.forEach(function(p,i){var P=rpPinGeom(w2s(p.x,p.y)),lab="R"+(i+1);
  g.save();g.shadowColor="rgba(13,148,136,.55)";g.shadowBlur=18;g.beginPath();g.arc(P.hx,P.hy,P.r+1,0,7);g.fillStyle="rgba(13,148,136,.35)";g.fill();g.restore();
  g.fillStyle=RP_TEAL;rpPinPath(P);g.fill();g.strokeStyle="rgba(255,255,255,.92)";g.lineWidth=1.35;rpPinPath(P);g.stroke();
  g.fillStyle="#fff";g.font="bold 11px Roboto,Arial";g.fillText(lab,P.hx,P.hy+.4);
  g.strokeStyle=RP_TEAL;g.lineWidth=1.2;g.lineCap="round";g.beginPath();g.moveTo(P.tx-5,P.ty);g.lineTo(P.tx+5,P.ty);g.moveTo(P.tx,P.ty-5);g.lineTo(P.tx,P.ty+5);g.stroke();
  g.beginPath();g.arc(P.tx,P.ty,2,0,7);g.fillStyle="#fff";g.fill();g.strokeStyle=RP_TEAL;g.lineWidth=1.05;g.stroke()});
 g.restore()}
function rpPaintOverlay(){if(UI&&(UI.clean||UI.elev))return;rpDrawGuides();rpDrawMarkers()}
function rpStatus(){var n=rpPts().length;return n>=3?"R1 R2 R3":n===2?"R1 R2 · tap R3":n===1?"R1 · tap R2":"Tap R1"}

if(typeof ICO==="object")Object.assign(ICO,{refpts:'<circle cx="6" cy="18" r="2.4"/><circle cx="12" cy="6" r="2.4"/><circle cx="19" cy="14" r="2.4"/><path d="M6 18 12 6M12 6l7 8" stroke-dasharray="2 2"/>'});
if(typeof TD14==="object")Object.assign(TD14,{refpts:["Coordinate Picker","Pick up to 3 points (R1–R3). Placement clicks then show distance to each (compact Coordinates overlay, not in PDF).","refpts"]});
if(typeof RLAB==="object")Object.assign(RLAB,{refpts:"Coordinate Picker"});
if(typeof HINTS==="object")Object.assign(HINTS,{refpts:"Coordinate Picker: tap R1, then R2, then R3 · when set, tap a point to see distances · Clear resets · unit toggle is m / cm"});
if(typeof PANELS==="object"){PANELS.anno&&PANELS.anno[1]&&PANELS.anno[1].forEach(function(p){if(p[0]==="Dimension"&&p[2].indexOf("refpts")<0)p[2].push("refpts")});
 PANELS.modify&&PANELS.modify[1]&&PANELS.modify[1].forEach(function(p){if(p[0]==="Measure"&&p[2].indexOf("refpts")<0)p[2].push("refpts")});
 if(typeof panelTools==="function"){TABS={};Object.keys(PANELS).forEach(function(k){TABS[k]=[PANELS[k][0],panelTools(k)]})}}

if(typeof toolTap==="function"){var _rpToolTap=toolTap;toolTap=function(w){if(UI.tool==="refpts"){rpPlaceRef(w);return true}return _rpToolTap.apply(this,arguments)}}
if(typeof tapTool==="function"){var _rpTapTool=tapTool;tapTool=function(w){if(UI.tool==="refpts"){rpPlaceRef(w);return}_rpTapTool.apply(this,arguments);if(RP_PLACE[UI.tool]&&rpReady()){var p=typeof snapPick==="function"?snapPick(w):w;rpOnWorld(p.x,p.y);if(typeof osnPlaced==="function"&&p&&p.snap)osnPlaced(p)}}}
if(typeof toolUp==="function"){var _rpToolUp=toolUp;toolUp=function(G,w){var r=_rpToolUp.apply(this,arguments);
 if(r&&G&&G.kind==="boxsel"&&!G.moved&&rpReady()&&rpFndViewOn()&&UI&&UI.tool==="sel")rpShowSnapped(w);
 return r}}
if(typeof tapDraw==="function"){var _rpTapDraw=tapDraw;tapDraw=function(w){_rpTapDraw.apply(this,arguments);var p=UI.chainFree||(UI.chain&&typeof pt==="function"&&pt(UI.chain));if(p)rpOnWorld(p.x,p.y)}}
if(typeof commitStroke==="function"){var _rpCommitStroke=commitStroke;commitStroke=function(start,pv){_rpCommitStroke.apply(this,arguments);var last=pv&&pv.length?pv[pv.length-1].b:start;if(last)rpOnWorld(last.x,last.y)}}
if(typeof commitLine==="function"){var _rpCommitLine=commitLine;commitLine=function(t,a,b){_rpCommitLine.apply(this,arguments);if(b)rpOnWorld(b.x,b.y)}}
if(typeof paint==="function"){var _rpPaint=paint;paint=function(){_rpPaint.apply(this,arguments);try{rpPaintOverlay()}catch(e){}}}
if(typeof onDown==="function"){var _rpOnDown=onDown;onDown=function(e){rpHide();return _rpOnDown.apply(this,arguments)}}
if(typeof setTool==="function"){var _rpSetTool=setTool;setTool=function(t){if(UI&&t!==UI.tool)rpHide();return _rpSetTool.apply(this,arguments)}}
if(typeof setClean==="function"){var _rpSetClean=setClean;setClean=function(on){if(on)rpHide();return _rpSetClean.apply(this,arguments)}}
if(typeof updCtx==="function"){var _rpUpdCtx=updCtx;updCtx=function(){_rpUpdCtx.apply(this,arguments);var c=typeof $==="function"?$("ctx"):null;if(!c||(UI&&UI.clean))return;
 if(UI.tool==="refpts"){var ctl=c.querySelector(".ctl");if(ctl)ctl.classList.add("rp-on")}
 if(UI.tool!=="refpts"&&!rpPts().length)return;
 var h=CDV+'<span class="cnt">'+rpStatus()+'</span>'+cbI("rpunit","","Unit "+(rpUnit()==="cm"?"cm":"m"),"metres (3 decimals) or centimetres (1 decimal)",true)+cbI("rpclear","x","Clear","Clear Coordinate Picker R1–R3",false);
 c.insertAdjacentHTML("beforeend",h);c.querySelectorAll("[data-c]").forEach(function(b){if(b.dataset.c==="rpunit"||b.dataset.c==="rpclear")b.onclick=function(){ctxAction(b.dataset.c)}})}}
if(typeof ctxAction==="function"){var _rpCtxAction=ctxAction;ctxAction=function(k){if(k==="rpunit"){rpSetUnit(rpUnit()==="cm"?"m":"cm");if(UI._rpAt)rpShow(UI._rpAt.x,UI._rpAt.y);updCtx();toast("Coordinate Picker distances in "+(rpUnit()==="cm"?"cm (1 decimal)":"m (3 decimals)"));return}
 if(k==="rpclear"){if(typeof snapshot==="function")snapshot();rpStore([]);rpHide();if(typeof changed==="function")changed();else{if(typeof updCtx==="function")updCtx();if(typeof render==="function")render()}toast("Coordinate Picker cleared");return}
 return _rpCtxAction.apply(this,arguments)}}
if(typeof newDrawing==="function"){var _rpNew=newDrawing;newDrawing=function(){rpHide();return _rpNew.apply(this,arguments)}}
if(typeof document!=="undefined"&&document.addEventListener)document.addEventListener("keydown",function(e){if((e.key==="Escape"||e.key==="Esc")&&UI&&UI._rpAt)rpHide()},true)

if(typeof window!=="undefined"){window.RP={fmt:rpFmtDist,label:rpLabelText,html:rpLabelHTML,rows:rpLabelRows,guides:rpGuides,pin:rpPinGeom,ftToM:rpFtToM,show:rpShow,hide:rpHide,ready:rpReady,pts:rpPts,store:rpStore,sanitize:rpSanitize,unit:rpUnit,setUnit:rpSetUnit,place:rpPlaceRef}}
if(typeof module!=="undefined"&&module.exports)module.exports={rpFmtDist:rpFmtDist,rpLabelText:rpLabelText,rpLabelHTML:rpLabelHTML,rpLabelRows:rpLabelRows,rpGuides:rpGuides,rpPinGeom:rpPinGeom,rpFtToM:rpFtToM,rpSanitize:rpSanitize,rpPts:rpPts,rpStore:rpStore,rpPlaceRef:rpPlaceRef,rpOnWorld:rpOnWorld,rpShow:rpShow,rpHide:rpHide,rpShowSnapped:rpShowSnapped,rpFndViewOn:rpFndViewOn,rpReady:rpReady,RP_FT_M:RP_FT_M,RP_TEAL:RP_TEAL,RP_PIN_DX:RP_PIN_DX,RP_PIN_DY:RP_PIN_DY,RP_PIN_R:RP_PIN_R};
