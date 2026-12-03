/* ===== v2.1.8 Footing view: interactive S105-style foundation plan (session-only UI.ftgView) =====
   Floor chips in the option bar: Ground Floor / First Floor / … / Footing.
   Draws footings on ground-floor columns with sizes, marks and grids. Coordinate Picker (S.meta.rp)
   is drawing-wide and still snaps here. Not written into saved files. */
function ftgViewOn(){return !!(typeof UI!=="undefined"&&UI.ftgView)}
function ftgPlanCols(){return (typeof stCols==="function"?stCols():(S&&S.L&&S.L[0]&&S.L[0].cols)||[])||[]}
function ftgPlanItems(){var cols=ftgPlanCols(),FT=typeof ftgTypes==="function"?ftgTypes(cols):[],CT=typeof colTypes==="function"?colTypes(cols):[];
 return cols.map(function(c,i){var f=typeof ftgOf==="function"?ftgOf(c):{w:4,l:4,t:1.5,dep:5};
  var poly=typeof ftgPoly==="function"?ftgPoly(c):null;
  if(!poly){var hw=f.w/2,hl=f.l/2;poly=[{x:c.x-hw,y:c.y-hl},{x:c.x+hw,y:c.y-hl},{x:c.x+hw,y:c.y+hl},{x:c.x-hw,y:c.y+hl}]}
  return {c:c,f:f,poly:poly,mark:(typeof markOf==="function"&&FT.length)?markOf(FT,c):("F"+(i+1)),
   colMark:(typeof markOf==="function"&&CT.length)?markOf(CT,c):("C"+(i+1)),cx:c.x,cy:c.y}})}
function ftgSnapPts(){var out=[],seen={};
 function add(x,y,kind){var k=Math.round(x*96)+","+Math.round(y*96);if(seen[k])return;seen[k]=1;out.push({x:x,y:y,snap:kind||"ftg"})}
 ftgPlanItems().forEach(function(it){var P=it.poly||[];add(it.cx,it.cy,"ftg-c");
  P.forEach(function(p){add(p.x,p.y,"ftg-pt")});
  for(var i=0;i<P.length;i++){var a=P[i],b=P[(i+1)%P.length];add((a.x+b.x)/2,(a.y+b.y)/2,"ftg-mid")}});
 return out}
function ftgSnapAt(w,R){R=R==null?(typeof snapR==="function"?snapR()*1.3:0.5):R;var best=null,bd=R;
 ftgSnapPts().forEach(function(p){var d=Math.hypot(p.x-w.x,p.y-w.y);if(d<bd){bd=d;best=p}});return best}
function setFtgView(on){if(typeof UI==="undefined")return;on=!!on;
 if(on){if(UI._ftgBack==null&&typeof S!=="undefined")UI._ftgBack=S.cur;UI.ftgView=true;UI.sel=[];UI.pick=null;
  if(typeof S!=="undefined"&&S.cur!==0){S.cur=0;if(typeof changed==="function")changed()}
  if(UI.clean&&typeof setClean==="function")setClean(false)}
 else{UI.ftgView=false;var back=UI._ftgBack;UI._ftgBack=null;
  if(back!=null&&typeof S!=="undefined"&&back!==S.cur&&typeof setLevel==="function"){/* leave via floor chip uses setLevel */}}
 if(typeof updLevelBadge==="function")updLevelBadge();if(typeof updCtx==="function")updCtx();if(typeof render==="function")render()}
function paintFtgView(){if(!g)return;g.setTransform(DPR,0,0,DPR,0,0);g.fillStyle="#ffffff";g.fillRect(0,0,CW,CH);
 if(typeof drawGrid==="function")drawGrid();
 var items=ftgPlanItems(),cols=ftgPlanCols();
 if(typeof autoGrid==="function"&&cols.length){var G=autoGrid(cols);
  if(G&&g){g.save();g.strokeStyle="rgba(14,116,144,.75)";g.lineWidth=1;g.setLineDash([12,4,3,4]);
   function L(a,b){var p=w2s(a.x,a.y),q=w2s(b.x,b.y);g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.stroke()}
   function bub(c,t){var q=w2s(c.x,c.y);g.setLineDash([]);g.beginPath();g.arc(q.x,q.y,12,0,7);g.fillStyle="#fff";g.fill();g.strokeStyle="#0e7490";g.lineWidth=1.5;g.stroke();g.fillStyle="#0e7490";g.font="bold 12px Roboto,Arial";g.textAlign="center";g.textBaseline="middle";g.fillText(t,q.x,q.y+0.5);g.setLineDash([12,4,3,4])}
   var r=24/V.s;G.V.forEach(function(l){L({x:l.v,y:G.y0},{x:l.v,y:G.y1})});G.H.forEach(function(l){L({x:G.x0,y:l.v},{x:G.x1,y:l.v})});
   G.V.forEach(function(l){bub({x:l.v,y:G.y0-r/2},l.n)});G.H.forEach(function(l){bub({x:G.x0-r/2,y:l.v},l.n)});g.restore()}}
 items.forEach(function(it){var P=it.poly;g.beginPath();P.forEach(function(p,i){var q=w2s(p.x,p.y);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.closePath();
  g.fillStyle="#e2e8f0";g.fill();g.strokeStyle="#334155";g.lineWidth=1.6;g.setLineDash([]);g.stroke()});
 if(typeof visOn!=="function"||visOn("cols"))items.forEach(function(it){var P=typeof colPoly==="function"?colPoly(it.c):[];if(!P.length)return;
  g.beginPath();P.forEach(function(p,i){var q=w2s(p.x,p.y);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.closePath();g.fillStyle="#1f2937";g.fill();g.strokeStyle="#000";g.lineWidth=1.2;g.stroke()});
 g.save();g.textAlign="center";g.textBaseline="middle";
 items.forEach(function(it){var top=Infinity,bot=-Infinity;it.poly.forEach(function(p){top=Math.min(top,p.y);bot=Math.max(bot,p.y)});
  var tm=w2s(it.cx,top),bm=w2s(it.cx,bot),sz=(typeof fi==="function"?fi(it.f.w):it.f.w)+" × "+(typeof fi==="function"?fi(it.f.l):it.f.l);
  g.font="bold 13px Roboto,Arial";g.fillStyle="#0f172a";g.strokeStyle="rgba(255,255,255,.92)";g.lineWidth=4;g.strokeText(it.mark,tm.x,tm.y-12);g.fillText(it.mark,tm.x,tm.y-12);
  g.font="600 11px Roboto,Arial";g.fillStyle="#334155";g.strokeText(sz,bm.x,bm.y+12);g.fillText(sz,bm.x,bm.y+12)});
 g.restore();if(typeof scaleBar==="function")scaleBar();
 var inf=typeof $==="function"?$("info"):null;if(inf)inf.innerHTML=items.length?(items.length+" footing"+(items.length>1?"s":"")+" · tap a pit · Coordinate Picker works here"):"Place columns on Ground Floor — footings follow them";
 if(!items.length){g.font="600 14px Roboto,Arial";g.fillStyle="#64748b";g.textAlign="center";g.fillText("Place columns on Ground Floor — footings follow them",CW/2,CH/2)}}
function ftgFitPts(){var out=[];ftgPlanItems().forEach(function(it){(it.poly||[]).forEach(function(p){out.push(p)});out.push({x:it.cx,y:it.cy})});return out}
function ftgLvChipsHTML(){if(!S||!S.L)return "";
 return S.L.map(function(L,i){return '<button class="cb lvb'+(!UI.ftgView&&S.cur===i?' on':'')+'" data-c="lv:'+i+'" title="Level '+(typeof lvl==="function"?lvl(typeof lvElev==="function"?lvElev(i):i):i)+'"><span>'+esc(L.name)+'</span></button>'}).join("")+
  '<button class="cb lvb'+(UI.ftgView?' on':'')+'" data-c="lv:ftg" title="Foundation / footing plan"><span>Footing</span></button>'}

if(typeof HINTS==="object")Object.assign(HINTS,{ftgview:"Footing view · footings on columns with sizes, marks and grids · Coordinate Picker works here"});
if(typeof setLevel==="function"){var _fvSetLevel=setLevel;setLevel=function(i){if(typeof UI!=="undefined"){UI.ftgView=false;UI._ftgBack=null}return _fvSetLevel.apply(this,arguments)}}
if(typeof setClean==="function"){var _fvSetClean=setClean;setClean=function(on){if(on&&typeof UI!=="undefined"){UI.ftgView=false;UI._ftgBack=null}return _fvSetClean.apply(this,arguments)}}
if(typeof updLevelBadge==="function"){var _fvBadge=updLevelBadge;updLevelBadge=function(){_fvBadge.apply(this,arguments);if(ftgViewOn()){var b=typeof $==="function"?$("lvBadge"):null;if(b)b.textContent="Footing"}}}
if(typeof paint==="function"){var _fvPaint=paint;paint=function(){if(ftgViewOn()&&!(UI&&UI.clean)){try{paintFtgView();if(typeof drawSelCanvas==="function")drawSelCanvas()}catch(e){_fvPaint.apply(this,arguments)}return}_fvPaint.apply(this,arguments)}}
if(typeof snapPick==="function"){var _fvSnap=snapPick;snapPick=function(w,opt){if(ftgViewOn()){var h=ftgSnapAt(w);if(h)return h;var gs=typeof gsnap==="function"?gsnap:function(v){return Math.round(v*96)/96};return {x:gs(w.x),y:gs(w.y)}}return _fvSnap.apply(this,arguments)}}
if(typeof hitOne==="function"){var _fvHit=hitOne;hitOne=function(w){if(ftgViewOn()){var R=(typeof snapR==="function"?snapR():0.5)*1.4,best=null,bd=R;
  ftgPlanItems().forEach(function(it){var d=(typeof inPoly==="function"&&inPoly(w.x,w.y,it.poly))?0:Math.hypot(it.cx-w.x,it.cy-w.y);if(d<bd){bd=d;best={k:"col",id:it.c.id}}});
  return best}return _fvHit.apply(this,arguments)}}
if(typeof fitAll==="function"){var _fvFit=fitAll;fitAll=function(){if(ftgViewOn()&&!(UI&&UI.clean)){var PTS=ftgFitPts();if(!PTS.length){if(typeof homeView==="function")homeView();if(typeof render==="function")render();return}
  var mx=Infinity,my=Infinity,Mx=-Infinity,My=-Infinity;PTS.forEach(function(p){mx=Math.min(mx,p.x);my=Math.min(my,p.y);Mx=Math.max(Mx,p.x);My=Math.max(My,p.y)});
  var w=Math.max(Mx-mx,4),h=Math.max(My-my,4),pad=72,tp=UI.noopt?0:48;V.s=clamp(Math.min((CW-2*pad)/w,(CH-2*pad-tp)/h),2,200);V.ox=CW/2-(mx+Mx)/2*V.s;V.oy=(CH+tp)/2-(my+My)/2*V.s;if(typeof render==="function")render();return}
  return _fvFit.apply(this,arguments)}}
if(typeof updCtx==="function"){var _fvCtx=updCtx;updCtx=function(){_fvCtx.apply(this,arguments);var c=typeof $==="function"?$("ctx"):null;if(!c||!S||!S.L||(UI&&UI.clean))return;
 var lv=c.querySelector('[data-c="lv"]');if(!lv)return;
 var wrap=document.createElement("span");wrap.className="lvchips";wrap.innerHTML=ftgLvChipsHTML();
 lv.parentNode.insertBefore(wrap,lv.nextSibling);lv.remove();
 wrap.querySelectorAll("[data-c]").forEach(function(b){b.onclick=function(){ctxAction(b.dataset.c)}});
 if(ftgViewOn()){var hn=typeof $==="function"?$("hint"):null;if(hn)hn.textContent=HINTS.ftgview||"Footing view"}}}
if(typeof ctxAction==="function"){var _fvAct=ctxAction;ctxAction=function(k){if(k==="lv:ftg"){setFtgView(true);if(typeof fitAll==="function")fitAll();toast("Footing view");return}
 if(k&&k.indexOf("lv:")===0){var i=+k.slice(3);if(typeof UI!=="undefined"){UI.ftgView=false;UI._ftgBack=null}if(typeof setLevel==="function")setLevel(i);if(typeof fitAll==="function")fitAll();return}
 return _fvAct.apply(this,arguments)}}
if(typeof newDrawing==="function"){var _fvNew=newDrawing;newDrawing=function(){if(typeof UI!=="undefined"){UI.ftgView=false;UI._ftgBack=null}return _fvNew.apply(this,arguments)}}

if(typeof module!=="undefined"&&module.exports)module.exports={ftgViewOn:ftgViewOn,ftgPlanItems:ftgPlanItems,ftgSnapPts:ftgSnapPts,ftgSnapAt:ftgSnapAt,setFtgView:setFtgView,ftgLvChipsHTML:ftgLvChipsHTML,ftgPlanCols:ftgPlanCols};
