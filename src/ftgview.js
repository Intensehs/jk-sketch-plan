/* ===== v2.1.8/2.1.9 Footing view: interactive foundation plan (session-only UI.ftgView) =====
   Floor chips: Ground Floor / First Floor / … / Footing / Grade Beam / Plinth Beam.
   Auto footings come from Ground Floor columns (not stored). Anything drawn while Footing
   is on lives on S.fdn (see fndview.js) and is painted on top. EW +1′ is computed live
   around auto footings plus every object on the foundation level, merged into loops. */
function ftgViewOn(){return !!(typeof UI!=="undefined"&&UI.ftgView)}
function ftgPlanCols(){return (S&&S.L&&S.L[0]&&S.L[0].cols)||[]}
var FTG_EW_OFF=1, FTG_EW_COL="#b45309";
function ftgEwOff(){return FTG_EW_OFF}
function ftgClosePoly(P){if(!P||P.length<3)return [];var o=P.map(function(p){return {x:+p.x,y:+p.y}});
 if(Math.hypot(o[0].x-o[o.length-1].x,o[0].y-o[o.length-1].y)<1e-9)o.pop();return o.length>=3?o:[]}
function ftgArea(P){if(typeof polyArea==="function")return polyArea(P);var a=0;for(var i=0;i<(P||[]).length;i++){var p=P[i],q=P[(i+1)%P.length];a+=p.x*q.y-q.x*p.y}return a/2}
function ftgOrientCCW(P){P=ftgClosePoly(P);if(P.length<3)return P;return ftgArea(P)<0?P.slice().reverse():P}
function ftgPolyOff(P,d){P=ftgOrientCCW(P);d=d==null?FTG_EW_OFF:+d;var n=P.length;if(n<3||!(d>0))return P.map(function(p){return {x:p.x,y:p.y}});
 var s=1;
 function outN(p,q){var dx=q.x-p.x,dy=q.y-p.y,L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;return {x:dy*s,y:-dx*s}}
 var out=[];
 for(var i=0;i<n;i++){var A=P[(i+n-1)%n],B=P[i],C=P[(i+1)%n],n1=outN(A,B),n2=outN(B,C);
  var mx=n1.x+n2.x,my=n1.y+n2.y,ml=Math.hypot(mx,my)||1,dot=(mx*n1.x+my*n1.y)/ml,sc=d/Math.max(Math.abs(dot),0.2);
  out.push({x:B.x+(mx/ml)*sc,y:B.y+(my/ml)*sc})}
 return out}
function ftgEwPoly(poly){return ftgPolyOff(poly,FTG_EW_OFF)}
function ftgPolySize(P){P=P||[];if(P.length<2)return {w:0,l:0,area:0};
 var e0=Math.hypot(P[1].x-P[0].x,P[1].y-P[0].y),e1=P.length>2?Math.hypot(P[2].x-P[1].x,P[2].y-P[1].y):0;
 var area=typeof polyArea==="function"?Math.abs(polyArea(P)):e0*e1;
 return {w:e0,l:e1,area:area}}
function ftgM(ft){return (ft*0.3048).toFixed(3)}
function ftgEwLabel(it){var P=it&&(it.ew||it.poly||it);var sz=ftgPolySize(P||[]),w=sz.w,l=sz.l,a=sz.area,fiW=typeof fi==="function"?fi(w):w,fiL=typeof fi==="function"?fi(l):l;
 var sq=typeof sqFt==="function"?sqFt(a):(Math.round(a*10)/10);
 return "excavation "+fiW+" × "+fiL+" ("+ftgM(w)+" × "+ftgM(l)+" m) · "+sq+" sq ft ("+(a*0.092903).toFixed(3)+" m²) · EW +1′"}
function ftgLerp(a,b,t){return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}}
function ftgProj(x,y,a,b){if(typeof projSeg==="function")return projSeg(x,y,a,b);var dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy;if(L2<1e-12)return {t:0,x:a.x,y:a.y,d:Math.hypot(x-a.x,y-a.y)};
 var t=((x-a.x)*dx+(y-a.y)*dy)/L2,tc=Math.max(0,Math.min(1,t)),px=a.x+dx*tc,py=a.y+dy*tc;return {t:t,tc:tc,x:px,y:py,d:Math.hypot(x-px,y-py)}}
function ftgSegInt(a,b,c,d){var dx1=b.x-a.x,dy1=b.y-a.y,dx2=d.x-c.x,dy2=d.y-c.y,den=dx1*dy2-dy1*dx2;if(Math.abs(den)<1e-12)return null;
 var t=((c.x-a.x)*dy2-(c.y-a.y)*dx2)/den,u=((c.x-a.x)*dy1-(c.y-a.y)*dx1)/den;
 if(t<-1e-8||t>1+1e-8||u<-1e-8||u>1+1e-8)return null;return {x:a.x+t*dx1,y:a.y+t*dy1,t:t,u:u}}
function ftgKeyXY(x,y){return Math.round(x*1e5)+","+Math.round(y*1e5)}
function ftgInPoly(x,y,P){if(typeof inPoly==="function")return inPoly(x,y,P);var c=false;if(!P)return false;
 for(var i=0,j=P.length-1;i<P.length;j=i++){var a=P[i],b=P[j];if(((a.y>y)!==(b.y>y))&&(x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x))c=!c}return c}
function ftgPolyUnion(polys){var src=[];
 (polys||[]).forEach(function(P){P=ftgOrientCCW(P);if(P.length>=3)src.push(P)});
 if(!src.length)return [];
 if(src.length===1)return [src[0]];
 var edges=[];
 src.forEach(function(P,pi){for(var i=0;i<P.length;i++)edges.push({a:P[i],b:P[(i+1)%P.length],pi:pi})});
 var frags=[];
 edges.forEach(function(e){var ts=[0,1];
  function addT(t){if(t>1e-7&&t<1-1e-7)ts.push(t)}
  edges.forEach(function(f){if(f===e)return;var I=ftgSegInt(e.a,e.b,f.a,f.b);if(I)addT(I.t)});
  src.forEach(function(P){P.forEach(function(p){var q=ftgProj(p.x,p.y,e.a,e.b);if(q&&q.d<1e-6&&q.t>1e-7&&q.t<1-1e-7)addT(q.t)})});
  ts.sort(function(a,b){return a-b});
  var uniq=[],prev=-1;ts.forEach(function(t){if(t-prev>1e-7){uniq.push(t);prev=t}});
  for(var i=0;i<uniq.length-1;i++){var t0=uniq[i],t1=uniq[i+1];if(t1-t0<1e-7)continue;
   frags.push({a:ftgLerp(e.a,e.b,t0),b:ftgLerp(e.a,e.b,t1),pi:e.pi})}});
 function cov(x,y){var n=0;src.forEach(function(P){if(ftgInPoly(x,y,P))n++});return n}
 var keep=frags.filter(function(f){var mx=(f.a.x+f.b.x)/2,my=(f.a.y+f.b.y)/2,dx=f.b.x-f.a.x,dy=f.b.y-f.a.y,L=Math.hypot(dx,dy)||1;
  var nx=-dy/L,ny=dx/L,eps=0.003;return cov(mx+nx*eps,my+ny*eps)>=1&&cov(mx-nx*eps,my-ny*eps)===0});
 if(!keep.length)return src.slice();
 var used=keep.map(function(){return false}),loops=[];
 function findFrom(x,y){var k=ftgKeyXY(x,y);for(var i=0;i<keep.length;i++)if(!used[i]&&ftgKeyXY(keep[i].a.x,keep[i].a.y)===k)return i;return -1}
 for(var s=0;s<keep.length;s++){if(used[s])continue;var loop=[],cur=s,guard=0,startK=ftgKeyXY(keep[s].a.x,keep[s].a.y);
  while(cur>=0&&!used[cur]&&guard++<8000){used[cur]=true;loop.push(keep[cur].a);var endK=ftgKeyXY(keep[cur].b.x,keep[cur].b.y);
   if(endK===startK){cur=-1;break}cur=findFrom(keep[cur].b.x,keep[cur].b.y)}
  if(loop.length>=3){var area=ftgArea(loop);if(area>1e-6)loops.push(loop)}}
 return loops.length?loops:src.slice()}
function ftgBoxPoly(x,y,w,d,rot){var a=(rot||0)*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a),hw=w/2,hd=d/2;
 return [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(function(p){return {x:x+p[0]*cs-p[1]*sn,y:y+p[0]*sn+p[1]*cs}})}
function ftgEwSolids(){var out=[];
 function add(P){P=ftgClosePoly(P);if(P.length>=3)out.push(P)}
 if(typeof ftgPlanItems==="function")ftgPlanItems().forEach(function(it){add(it.poly)});
 if(typeof ftgViewOn==="function"&&ftgViewOn()&&typeof S!=="undefined"){
  (S.segs||[]).forEach(function(s){add(typeof wallPoly==="function"?wallPoly(s):null)});
  (S.cols||[]).forEach(function(c){add(typeof colPoly==="function"?colPoly(c):null)});
  (S.beams||[]).forEach(function(m){add(typeof beamPoly==="function"?beamPoly(m):null)});
  (S.rails||[]).forEach(function(m){add(typeof beamPoly==="function"?beamPoly({a:m.a,b:m.b,w:m.w||3}):null)});
  (S.furn||[]).forEach(function(f){if(typeof fdims==="function"&&typeof fXform==="function"){var D=fdims(f),X=fXform(f);add([X(-D.w/2,-D.d/2),X(D.w/2,-D.d/2),X(D.w/2,D.d/2),X(-D.w/2,D.d/2)])}
   else add(ftgBoxPoly(f.x,f.y,(f.w||3),(f.d||f.h||2),f.rot))});
  (S.stairs||[]).forEach(function(st){if(typeof stairPts==="function")add(stairPts(st));else if(st.pts)add(st.pts)});
  (S.kcs||[]).forEach(function(c){if(typeof kcPoly==="function")add(kcPoly(c))})}
 return out}
function ftgEwLoops(){var solids=ftgEwSolids();if(!solids.length)return [];
 var merged=ftgPolyUnion(solids);return merged.map(function(P){return ftgPolyOff(P,FTG_EW_OFF)}).filter(function(P){return P&&P.length>=3})}
function ftgPlanItems(){var cols=ftgPlanCols(),FT=typeof ftgTypes==="function"?ftgTypes(cols):[],CT=typeof colTypes==="function"?colTypes(cols):[];
 return cols.map(function(c,i){var f=typeof ftgOf==="function"?ftgOf(c):{w:4,l:4,t:1.5,dep:5};
  var poly=typeof ftgPoly==="function"?ftgPoly(c):null;
  if(!poly){var hw=f.w/2,hl=f.l/2;poly=[{x:c.x-hw,y:c.y-hl},{x:c.x+hw,y:c.y-hl},{x:c.x+hw,y:c.y+hl},{x:c.x-hw,y:c.y+hl}]}
  var ew=ftgEwPoly(poly);
  return {c:c,f:f,poly:poly,ew:ew,mark:(typeof markOf==="function"&&FT.length)?markOf(FT,c):("F"+(i+1)),
   colMark:(typeof markOf==="function"&&CT.length)?markOf(CT,c):("C"+(i+1)),cx:c.x,cy:c.y}})}
function ftgSnapR(){return typeof snapR==="function"?snapR()*1.3:0.5}
var FTG_SNAP_PRI={"ftg-pt":0,"ew-pt":0,"col-pt":0,"pt":0,"beam":0,"grid":1,"ftg-mid":2,"ew-mid":2,"beam-mid":2,"ftg-c":3,"col":3,"ftg-edge":4,"ew-edge":4};
function ftgSnapPri(kind){return FTG_SNAP_PRI[kind]!=null?FTG_SNAP_PRI[kind]:5}
function ftgSnapPts(){var out=[],seen={};
 function add(x,y,kind){if(!isFinite(x)||!isFinite(y))return;var k=kind+"@"+Math.round(x*1e6)+","+Math.round(y*1e6);if(seen[k])return;seen[k]=1;out.push({x:x,y:y,snap:kind||"ftg"})}
 function addPoly(P,ptk,midk){P=P||[];P.forEach(function(p){add(p.x,p.y,ptk)});for(var i=0;i<P.length;i++){var a=P[i],b=P[(i+1)%P.length];add((a.x+b.x)/2,(a.y+b.y)/2,midk)}}
 ftgPlanItems().forEach(function(it){
  addPoly(it.poly,"ftg-pt","ftg-mid");
  add(it.cx,it.cy,"ftg-c");
  if(typeof colPoly==="function"&&it.c)colPoly(it.c).forEach(function(p){add(p.x,p.y,"col-pt")})});
 ftgEwLoops().forEach(function(P){addPoly(P,"ew-pt","ew-mid")});
 var cols=ftgPlanCols();
 if(typeof autoGrid==="function"&&cols.length){var G=autoGrid(cols);if(G)G.V.forEach(function(v){G.H.forEach(function(h){add(v.v,h.v,"grid")})})}
 if(typeof gridXs==="function")gridXs().forEach(function(p){add(p.x,p.y,"grid")});
 return out}
function ftgEdgeHit(polys,w,R,kind){R=R==null?ftgSnapR():R;var best=null,bd=R;
 (polys||[]).forEach(function(P){P=P||[];for(var i=0;i<P.length;i++){var a=P[i],b=P[(i+1)%P.length],q=typeof projSeg==="function"?projSeg(w.x,w.y,a,b):null;
  if(!q||!(q.t>0.02&&q.t<0.98)||q.d>=bd)continue;bd=q.d;best={x:q.x,y:q.y,snap:kind||"ftg-edge"}}});
 return best}
function ftgSnapEdges(w,R){R=R==null?ftgSnapR():R;
 var ew=ftgEdgeHit(ftgEwLoops(),w,R,"ew-edge");
 var ft=ftgEdgeHit(ftgPlanItems().map(function(it){return it.poly}),w,R,"ftg-edge");
 if(ew&&ft)return ftgSnapPri(ew.snap)<=ftgSnapPri(ft.snap)&&Math.hypot(ew.x-w.x,ew.y-w.y)<=Math.hypot(ft.x-w.x,ft.y-w.y)?ew:ft;
 return ew||ft}
function ftgSnapPick(pts,w,R){R=R==null?ftgSnapR():R;var best=null,bp=99,bd=R;
 (pts||[]).forEach(function(p){var d=Math.hypot(p.x-w.x,p.y-w.y);if(d>R)return;var pri=ftgSnapPri(p.snap);if(pri<bp||(pri===bp&&d<bd)){bp=pri;bd=d;best=p}});
 return best}
function ftgSnapAt(w,R){R=R==null?ftgSnapR():R;var best=ftgSnapPick(ftgSnapPts(),w,R);if(best)return {x:best.x,y:best.y,snap:best.snap};return ftgSnapEdges(w,R)}
function fdnSnapMerge(w,opt,origFn){opt=opt||{};
 var orig=origFn?origFn.call(this,w,opt):null;
 if(!(ftgViewOn()||(typeof fndViewOn==="function"&&fndViewOn())))return orig;
 var R=typeof snapR==="function"?snapR()*1.3:ftgSnapR(),extras=ftgSnapPts();
 (S.pts||[]).forEach(function(p){extras.push({x:p.x,y:p.y,snap:"pt"})});
 (S.beams||[]).forEach(function(m){if(!m||!m.a||!m.b)return;extras.push({x:m.a.x,y:m.a.y,snap:"beam"},{x:m.b.x,y:m.b.y,snap:"beam"},{x:(m.a.x+m.b.x)/2,y:(m.a.y+m.b.y)/2,snap:"beam-mid"})});
 var vert=ftgSnapPick(extras,w,R);
 if(vert&&ftgSnapPri(vert.snap)<=1)return {x:vert.x,y:vert.y,snap:vert.snap};
 if(orig&&orig.snap)return orig;
 var edge=ftgSnapEdges(w,R);if(edge)return edge;
 if(vert)return {x:vert.x,y:vert.y,snap:vert.snap};
 return orig}
function ftgSnapKindVert(k){return k==="ftg-pt"||k==="ew-pt"||k==="col-pt"||k==="pt"||k==="beam"||k==="grid"}
function drawFtgSnapMark(p){p=p||(typeof UI!=="undefined"?UI.snapHover:null);if(!p||!g||typeof w2s!=="function")return;
 if(typeof osnDraw==="function"){osnDraw(p);return}
 var q=w2s(p.x,p.y),vert=ftgSnapKindVert(p.snap);
 g.save();g.beginPath();if(vert||!p.snap)g.arc(q.x,q.y,10,0,7);else g.rect(q.x-8,q.y-8,16,16);g.strokeStyle="#1c7c43";g.lineWidth=2.5;g.stroke();g.restore()}
function ftgHoverSnap(){if(!(ftgViewOn()||(typeof fndViewOn==="function"&&fndViewOn()))||!UI||!UI.ptr||!UI.ptr.w||typeof snapPick!=="function")return;
 var p=snapPick(UI.ptr.w),next=p&&p.snap?{x:p.x,y:p.y,snap:p.snap}:null,k=next?next.snap+"@"+next.x+","+next.y:"";
 if(k!==UI._snapHoverK){UI._snapHoverK=k;UI.snapHover=next;if(!GS&&typeof render==="function")render()}}
function ftgInside(x,y,P){if(typeof inPoly==="function")return inPoly(x,y,P);var c=false;if(!P)return false;
 for(var i=0,j=P.length-1;i<P.length;j=i++){var a=P[i],b=P[j];if(((a.y>y)!==(b.y>y))&&(x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x))c=!c}return c}
function ftgEdgeDist(w,P){var ed=Infinity;if(!P)return ed;
 for(var i=0;i<P.length;i++){var q=typeof projSeg==="function"?projSeg(w.x,w.y,P[i],P[(i+1)%P.length]):null;if(q&&q.d<ed)ed=q.d}
 return ed}
function ftgEwHitAt(w,R){R=R==null?(typeof snapR==="function"?snapR()*1.4:0.5):R;
 var solids=ftgEwSolids();if(solids.some(function(P){return ftgInside(w.x,w.y,P)}))return null;
 if(typeof roomsInfo==="function"){var RI=roomsInfo();if(RI&&RI.faces&&RI.faces.some(function(f){return f.pts&&ftgInside(w.x,w.y,f.pts)}))return null}
 var loops=ftgEwLoops(),best=null,bd=Math.max(R,FTG_EW_OFF+0.35);
 loops.forEach(function(P,id){var ed=ftgEdgeDist(w,P);if(!(ed<=R||(ftgInside(w.x,w.y,P)&&ed<=FTG_EW_OFF+0.35)))return;if(ed<bd){bd=ed;best={k:"ew",id:id}}});
 return best}
function ftgHitAt(w,R){return ftgEwHitAt(w,R)}
function ftgEwById(id){var L=ftgEwLoops();return L[id]?{id:id,k:"ew",ew:1,poly:L[id]}:null}
function setFtgView(on){if(typeof UI==="undefined")return;on=!!on;
 if(on){if(UI._ftgBack==null&&typeof S!=="undefined")UI._ftgBack=S.cur;UI.ftgView=true;UI.sel=[];UI.pick=null;UI.snapHover=null;
  if(typeof S!=="undefined"&&S.cur!==0){S.cur=0;if(typeof changed==="function")changed()}
  if(UI.clean&&typeof setClean==="function")setClean(false)}
 else{UI.ftgView=false;UI._ftgBack=null;UI.snapHover=null}
 if(typeof updLevelBadge==="function")updLevelBadge();if(typeof updCtx==="function")updCtx();if(typeof render==="function")render()}
function paintFtgEwLoops(loops,selId){if(!g)return;loops=loops||ftgEwLoops();
 loops.forEach(function(P,id){if(!P||!P.length)return;var on=selId!=null&&id===selId;
  g.beginPath();P.forEach(function(p,i){var q=w2s(p.x,p.y);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.closePath();
  if(on){g.fillStyle="rgba(180,83,9,.10)";g.fill()}
  g.strokeStyle=on?"#ea580c":FTG_EW_COL;g.lineWidth=on?2.6:1.5;g.setLineDash(on?[10,4]:[8,5]);g.stroke();g.setLineDash([])})}
function paintFtgLegend(){if(!g)return;var x=16,y=(typeof CH==="number"?CH:400)-28;
 g.save();g.lineWidth=2;g.setLineDash([]);g.strokeStyle="#334155";g.beginPath();g.moveTo(x,y);g.lineTo(x+22,y);g.stroke();
 g.fillStyle="#334155";g.font="600 11px Roboto,Arial";g.textAlign="left";g.textBaseline="middle";g.fillText("Footing",x+28,y);
 g.setLineDash([7,4]);g.strokeStyle=FTG_EW_COL;g.beginPath();g.moveTo(x+92,y);g.lineTo(x+114,y);g.stroke();g.setLineDash([]);
 g.fillStyle=FTG_EW_COL;g.fillText("EW +1′",x+120,y);g.restore()}
function paintFtgRefLayer(){if(!g)return;
 var items=ftgPlanItems(),cols=ftgPlanCols(),selEw=null;
 (UI.sel||[]).forEach(function(r){if(r.k==="ew")selEw=r.id});
 if(typeof autoGrid==="function"&&cols.length){var G=autoGrid(cols);
  if(G&&g){g.save();g.strokeStyle="rgba(14,116,144,.75)";g.lineWidth=1;g.setLineDash([12,4,3,4]);
   function L(a,b){var p=w2s(a.x,a.y),q=w2s(b.x,b.y);g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.stroke()}
   function bub(c,t){var q=w2s(c.x,c.y);g.setLineDash([]);g.beginPath();g.arc(q.x,q.y,12,0,7);g.fillStyle="#fff";g.fill();g.strokeStyle="#0e7490";g.lineWidth=1.5;g.stroke();g.fillStyle="#0e7490";g.font="bold 12px Roboto,Arial";g.textAlign="center";g.textBaseline="middle";g.fillText(t,q.x,q.y+0.5);g.setLineDash([12,4,3,4])}
   var r=24/V.s;G.V.forEach(function(l){L({x:l.v,y:G.y0},{x:l.v,y:G.y1})});G.H.forEach(function(l){L({x:G.x0,y:l.v},{x:G.x1,y:l.v})});
   G.V.forEach(function(l){bub({x:l.v,y:G.y0-r/2},l.n)});G.H.forEach(function(l){bub({x:G.x0-r/2,y:l.v},l.n)});g.restore()}}
 paintFtgEwLoops(null,selEw);
 items.forEach(function(it){var P=it.poly;g.beginPath();P.forEach(function(p,i){var q=w2s(p.x,p.y);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.closePath();
  g.fillStyle="#e2e8f0";g.fill();g.strokeStyle="#334155";g.lineWidth=1.6;g.setLineDash([]);g.stroke()});
 if(typeof visOn!=="function"||visOn("cols"))items.forEach(function(it){var P=typeof colPoly==="function"?colPoly(it.c):[];if(!P.length)return;
  g.beginPath();P.forEach(function(p,i){var q=w2s(p.x,p.y);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.closePath();g.fillStyle="#1f2937";g.fill();g.strokeStyle="#000";g.lineWidth=1.2;g.stroke()});
 g.save();g.textAlign="center";g.textBaseline="middle";
 items.forEach(function(it){var top=Infinity,bot=-Infinity;it.poly.forEach(function(p){top=Math.min(top,p.y);bot=Math.max(bot,p.y)});
  var tm=w2s(it.cx,top),bm=w2s(it.cx,bot),sz=(typeof fi==="function"?fi(it.f.w):it.f.w)+" × "+(typeof fi==="function"?fi(it.f.l):it.f.l);
  g.font="bold 13px Roboto,Arial";g.fillStyle="#0f172a";g.strokeStyle="rgba(255,255,255,.92)";g.lineWidth=4;g.strokeText(it.mark,tm.x,tm.y-12);g.fillText(it.mark,tm.x,tm.y-12);
  g.font="600 11px Roboto,Arial";g.fillStyle="#334155";g.strokeText(sz,bm.x,bm.y+12);g.fillText(sz,bm.x,bm.y+12)});
 g.restore()}
function ftgFitPts(){var out=[];ftgPlanItems().forEach(function(it){(it.poly||[]).forEach(function(p){out.push(p)});out.push({x:it.cx,y:it.cy})});
 ftgEwLoops().forEach(function(P){P.forEach(function(p){out.push(p)})});
 (S.pts||[]).forEach(function(p){out.push(p)});
 (S.cols||[]).forEach(function(c){out.push({x:c.x,y:c.y})});
 (S.beams||[]).forEach(function(m){if(m&&m.a)out.push(m.a);if(m&&m.b)out.push(m.b)});
 return out}
function ftgLvChipsHTML(){if(!S||!S.L)return "";
 var fnd=typeof UI!=="undefined"&&(UI.fndView==="gb"||UI.fndView==="pb");
 return S.L.map(function(L,i){return '<button class="cb lvb'+(!UI.ftgView&&!fnd&&S.cur===i?' on':'')+'" data-c="lv:'+i+'" title="Level '+(typeof lvl==="function"?lvl(typeof lvElev==="function"?lvElev(i):i):i)+'"><span>'+esc(L.name)+'</span></button>'}).join("")+
  '<button class="cb lvb'+(UI.ftgView?' on':'')+'" data-c="lv:ftg" title="Foundation / footing plan"><span>Footing</span></button>'+
  '<button class="cb lvb'+(fnd&&UI.fndView==="gb"?' on':'')+'" data-c="lv:gb" title="Grade beam layout (editable)"><span>Grade Beam</span></button>'+
  '<button class="cb lvb'+(fnd&&UI.fndView==="pb"?' on':'')+'" data-c="lv:pb" title="Plinth beam layout (editable — same data as S106)"><span>Plinth Beam</span></button>'}

if(typeof HINTS==="object")Object.assign(HINTS,{ftgview:"Footing view · full drawing on the foundation level · dashed outline is excavation (EW +1′) · snaps to corners · Coordinate Picker works here"});
if(typeof setLevel==="function"){var _fvSetLevel=setLevel;setLevel=function(i){if(typeof UI!=="undefined"){UI.ftgView=false;UI._ftgBack=null;UI.snapHover=null}return _fvSetLevel.apply(this,arguments)}}
if(typeof setClean==="function"){var _fvSetClean=setClean;setClean=function(on){if(on&&typeof UI!=="undefined"){UI.ftgView=false;UI._ftgBack=null;UI.snapHover=null}return _fvSetClean.apply(this,arguments)}}
if(typeof updLevelBadge==="function"){var _fvBadge=updLevelBadge;updLevelBadge=function(){_fvBadge.apply(this,arguments);if(ftgViewOn()){var b=typeof $==="function"?$("lvBadge"):null;if(b)b.textContent="Footing"}}}
if(typeof drawUnderlay==="function"){var _fvDU=drawUnderlay;drawUnderlay=function(){if(ftgViewOn()&&!(UI&&UI.clean)){paintFtgRefLayer();return}return _fvDU.apply(this,arguments)}}
function ftgSelEwId(){var id=null;(UI.sel||[]).forEach(function(r){if(r.k==="ew")id=r.id});return id}
if(typeof updInfo==="function"){var _fvInfo=updInfo;updInfo=function(RI){if(ftgViewOn()&&!(UI&&UI.clean)){var id=ftgSelEwId(),inf=typeof $==="function"?$("info"):null,loop=id!=null?ftgEwLoops()[id]:null;
  if(inf&&loop){inf.innerHTML=ftgEwLabel({poly:loop});return}}return _fvInfo.apply(this,arguments)}}
if(typeof paint==="function"){var _fvPaint=paint;paint=function(){_fvPaint.apply(this,arguments);
 if(!(ftgViewOn()&&!(UI&&UI.clean)))return;
 try{drawFtgSnapMark();paintFtgLegend();
  var id=ftgSelEwId(),inf=typeof $==="function"?$("info"):null,loop=id!=null?ftgEwLoops()[id]:null;
  if(inf&&loop)inf.innerHTML=ftgEwLabel({poly:loop});
 }catch(e){}}}
if(typeof snapPick==="function"){var _fvSnap=snapPick;snapPick=function(w,opt){return fdnSnapMerge(w,opt,function(a,b){return _fvSnap.call(this,a,b)})}}
if(typeof onMove==="function"){var _fvMove=onMove;onMove=function(e){var r=_fvMove.apply(this,arguments);try{ftgHoverSnap()}catch(err){}return r}}
if(typeof hitOne==="function"){var _fvHit=hitOne;hitOne=function(w){if(!ftgViewOn())return _fvHit.apply(this,arguments);
 var obj=_fvHit.apply(this,arguments);if(obj)return obj;return ftgEwHitAt(w)}}
if(typeof elGet==="function"){var _fvElGet=elGet;elGet=function(r){if(r&&r.k==="ew")return ftgEwById(r.id);return _fvElGet.apply(this,arguments)}}
if(typeof elPts==="function"){var _fvElPts=elPts;elPts=function(r){if(r&&r.k==="ew"){var it=ftgEwById(r.id);return it&&it.poly?it.poly:[]}return _fvElPts.apply(this,arguments)}}
if(typeof drawSelCanvas==="function"){var _fvSelDraw=drawSelCanvas;drawSelCanvas=function(){var hide=ftgViewOn()?(UI.sel||[]).filter(function(r){return r.k==="ew"}):[],keep=UI.sel;
  if(hide.length){UI.sel=keep.filter(function(r){return r.k!=="ew"});try{_fvSelDraw.apply(this,arguments)}finally{UI.sel=keep}}else _fvSelDraw.apply(this,arguments);
  if(!ftgViewOn()||!g||!hide.length)return;
  hide.forEach(function(r){var it=ftgEwById(r.id);if(!it||!it.poly)return;g.save();g.beginPath();it.poly.forEach(function(p,i){var q=w2s(p.x,p.y);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.closePath();
   g.fillStyle="rgba(234,88,12,.18)";g.fill();g.strokeStyle="#ea580c";g.lineWidth=3;g.setLineDash([10,4]);g.stroke();g.setLineDash([]);g.restore()})}}
if(typeof doDelete==="function"){var _fvDel=doDelete;doDelete=function(){if(ftgViewOn()&&(UI.sel||[]).length&&(UI.sel||[]).every(function(r){return r.k==="ew"})){toast("Earthwork border is computed (EW +1′) · not stored");return}
  if(ftgViewOn())UI.sel=(UI.sel||[]).filter(function(r){return r.k!=="ew"});return _fvDel.apply(this,arguments)}}
if(typeof fitAll==="function"){var _fvFit=fitAll;fitAll=function(){if(ftgViewOn()&&!(UI&&UI.clean)){var PTS=ftgFitPts();if(!PTS.length){if(typeof homeView==="function")homeView();if(typeof render==="function")render();return}
  var mx=Infinity,my=Infinity,Mx=-Infinity,My=-Infinity;PTS.forEach(function(p){if(!p||!isFinite(+p.x))return;mx=Math.min(mx,p.x);my=Math.min(my,p.y);Mx=Math.max(Mx,p.x);My=Math.max(My,p.y)});
  if(!isFinite(mx)){if(typeof homeView==="function")homeView();if(typeof render==="function")render();return}
  var w=Math.max(Mx-mx,4),h=Math.max(My-my,4),pad=72,tp=UI.noopt?0:48;V.s=clamp(Math.min((CW-2*pad)/w,(CH-2*pad-tp)/h),2,200);V.ox=CW/2-(mx+Mx)/2*V.s;V.oy=(CH+tp)/2-(my+My)/2*V.s;if(typeof render==="function")render();return}
  return _fvFit.apply(this,arguments)}}
if(typeof updCtx==="function"){var _fvCtx=updCtx;updCtx=function(){_fvCtx.apply(this,arguments);var c=typeof $==="function"?$("ctx"):null;if(!c||!S||!S.L||(UI&&UI.clean))return;
 var lv=c.querySelector('[data-c="lv"]');if(!lv)return;
 var wrap=document.createElement("span");wrap.className="lvchips";wrap.innerHTML=ftgLvChipsHTML();
 lv.parentNode.insertBefore(wrap,lv.nextSibling);lv.remove();
 wrap.querySelectorAll("[data-c]").forEach(function(b){b.onclick=function(){ctxAction(b.dataset.c)}});
 if(ftgViewOn()){var hn=typeof $==="function"?$("hint"):null;if(hn)hn.textContent=HINTS.ftgview||"Footing view"}}}
if(typeof ctxAction==="function"){var _fvAct=ctxAction;ctxAction=function(k){if(k==="lv:ftg"){setFtgView(true);if(typeof fitAll==="function")fitAll();toast("Footing view");return}
 if(k&&k.indexOf("lv:")===0){var rest=k.slice(3);if(!/^\d+$/.test(rest))return _fvAct.apply(this,arguments);var i=+rest;if(typeof UI!=="undefined"){UI.ftgView=false;UI._ftgBack=null}if(typeof setLevel==="function")setLevel(i);if(typeof fitAll==="function")fitAll();return}
 return _fvAct.apply(this,arguments)}}
if(typeof newDrawing==="function"){var _fvNew=newDrawing;newDrawing=function(){if(typeof UI!=="undefined"){UI.ftgView=false;UI._ftgBack=null;UI.snapHover=null}return _fvNew.apply(this,arguments)}}

if(typeof module!=="undefined"&&module.exports)module.exports={ftgViewOn:ftgViewOn,ftgPlanItems:ftgPlanItems,ftgSnapPts:ftgSnapPts,ftgSnapAt:ftgSnapAt,ftgSnapPick:ftgSnapPick,ftgSnapPri:ftgSnapPri,ftgSnapR:ftgSnapR,setFtgView:setFtgView,ftgLvChipsHTML:ftgLvChipsHTML,ftgPlanCols:ftgPlanCols,drawFtgSnapMark:drawFtgSnapMark,ftgEwPoly:ftgEwPoly,ftgPolyOff:ftgPolyOff,ftgEwOff:ftgEwOff,ftgPolySize:ftgPolySize,ftgEwLabel:ftgEwLabel,ftgHitAt:ftgHitAt,ftgEwHitAt:ftgEwHitAt,ftgEwLoops:ftgEwLoops,ftgEwSolids:ftgEwSolids,ftgPolyUnion:ftgPolyUnion,fdnSnapMerge:fdnSnapMerge,FTG_EW_OFF:FTG_EW_OFF,FTG_EW_COL:FTG_EW_COL};
