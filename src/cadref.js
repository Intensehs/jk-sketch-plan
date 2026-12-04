/* ===== v2.3 CAD drawing import: DXF as a background reference layer (trace over it) =====
   Parse (vendor dxf-parser, MIT, bundled) -> flatten LINE / LWPOLYLINE / POLYLINE (bulges = exact arcs) / CIRCLE / ARC /
   ELLIPSE / SPLINE (polyline approx) / TEXT / MTEXT / INSERT (nested blocks, transforms, mirror) / DIMENSION blocks.
   Stored compactly in the drawing file: S.meta.cad = [{id,name,lv,u,k,sc,rot,ox,oy,op,fv,on,lock,snap,layers:[{n,c,on}],e:[...]}]
     e items (CAD units, CAD Y-up): ["L",li,x1,y1,x2,y2] ["A",li,cx,cy,r,a0,a1] (CCW, radians) ["C",li,cx,cy,r] ["T",li,x,y,h,rotDeg,text]
   World (app feet, Y-down): X = (x·cos r − y·sin r)·k·sc + ox ,  Y = −(x·sin r + y·cos r)·k·sc + oy
   lv = level key ("L"+level id, or "fdn" / "gb" / "pb" for the Footing / Grade Beam / Plinth Beam views); fv = a level import also shown under those views.
   Snap: end points (cad-pt), midpoints (cad-mid), circle/arc centres (center) of visible layers feed snapPick (beam,
   column, Picker R1–R3 …), the wall tool (start point, tap chain, stroke end) and the Footing-view hover marker. */
var CAD_MAX=30000,CAD_MAXCH=1500000,CAD_DEPTH=8;
var CAD_UNITS={mm:1/304.8,cm:1/30.48,m:1/0.3048,"in":1/12,ft:1};
var CAD_UNIT_NAMES={mm:"Millimetres (mm)",cm:"Centimetres (cm)",m:"Metres (m)","in":"Inches (in)",ft:"Feet (ft)"};
var CAD_INS={1:"in",2:"ft",4:"mm",5:"cm",6:"m"};
var CAD_ACI={1:"#dc2626",2:"#a16207",3:"#15803d",4:"#0e7490",5:"#1d4ed8",6:"#a21caf",7:"#334155",8:"#6b7280",9:"#9ca3af"};
function cadRd(v){return Math.round(v*1000)/1000}
function cadColor(ci){return CAD_ACI[ci]||"#64748b"}
/* ---------- 2D affine helpers: M=[a,b,c,d,e,f] : (x,y) -> (a x + c y + e, b x + d y + f) ---------- */
var CAD_I=[1,0,0,1,0,0];
function cadMul(M,N){return [M[0]*N[0]+M[2]*N[1],M[1]*N[0]+M[3]*N[1],M[0]*N[2]+M[2]*N[3],M[1]*N[2]+M[3]*N[3],M[0]*N[4]+M[2]*N[5]+M[4],M[1]*N[4]+M[3]*N[5]+M[5]]}
function cadAp(M,x,y){return [M[0]*x+M[2]*y+M[4],M[1]*x+M[3]*y+M[5]]}
function cadInsM(ins,blk){var p=ins.position||{x:0,y:0},sx=ins.xScale!=null?+ins.xScale:1,sy=ins.yScale!=null?+ins.yScale:1,r=(+ins.rotation||0)*Math.PI/180,cs=Math.cos(r),sn=Math.sin(r),
  b=(blk&&blk.position)||{x:0,y:0};
 var R=[cs,sn,-sn,cs,p.x||0,p.y||0],Sc=[sx,0,0,sy,0,0],T=[1,0,0,1,-(b.x||0),-(b.y||0)];return cadMul(R,cadMul(Sc,T))}
function cadIsSim(M){var n1=M[0]*M[0]+M[1]*M[1],n2=M[2]*M[2]+M[3]*M[3],dot=M[0]*M[2]+M[1]*M[3];return Math.abs(n1-n2)<1e-9*Math.max(1,n1)&&Math.abs(dot)<1e-9*Math.max(1,n1)}
function cadDet(M){return M[0]*M[3]-M[1]*M[2]}
function cadSweep(a0,a1){var s=a1-a0;while(s<=1e-12)s+=2*Math.PI;while(s>2*Math.PI+1e-12)s-=2*Math.PI;return s}
/* bulge segment p->q (b>0 = CCW) -> {cx,cy,r,a0,a1} stored CCW */
function cadBulgeArc(p,q,b){var dx=q.x-p.x,dy=q.y-p.y,c=Math.hypot(dx,dy);if(c<1e-12||!b)return null;
 var mx=(p.x+q.x)/2,my=(p.y+q.y)/2,nx=-dy/c,ny=dx/c,h=(c/2)*(1-b*b)/(2*b),cx=mx+nx*h,cy=my+ny*h,r=Math.abs((c/2)*(1+b*b)/(2*b));
 var ap=Math.atan2(p.y-cy,p.x-cx),aq=Math.atan2(q.y-cy,q.x-cx);return b>0?{cx:cx,cy:cy,r:r,a0:ap,a1:aq}:{cx:cx,cy:cy,r:r,a0:aq,a1:ap}}
function cadMtextPlain(s){return String(s||"").replace(/\\P/g," ").replace(/\\[A-Za-z][^;\\{}]*;/g,"").replace(/\\[~]/g," ").replace(/[{}]/g,"").replace(/\\\\/g,"\\").replace(/%%[cC]/g,"Ø").replace(/%%[dD]/g,"°").replace(/%%[pP]/g,"±").trim()}
/* ---------- parse + flatten ---------- */
function cadParser(){if(typeof DxfParser!=="undefined")return DxfParser;if(typeof require==="function"){try{return require("./vendor/dxf-parser.min.js")}catch(e){}}return null}
function cadParseDXF(txt,opt){opt=opt||{};var max=opt.max||CAD_MAX,P=cadParser();if(!P)throw new Error("DXF reader is not available");
 if(/^AC10\d\d/.test(String(txt).slice(0,6)))throw new Error("This looks like a binary DWG file. Save it as DXF first.");
 if(String(txt).slice(0,22)==="AutoCAD Binary DXF")throw new Error("Binary DXF is not supported. Save as ASCII DXF.");
 var d=new P().parseSync(String(txt));if(!d)throw new Error("Not a DXF file");
 var ents=[],counts={},skipped={},LI={},layers=[],truncated=0,tbl=(d.tables&&d.tables.layer&&d.tables.layer.layers)||{};
 function bump(o,k){o[k]=(o[k]||0)+1}
 function lay(n){n=n==null?"0":String(n);if(LI[n]==null){var t=tbl[n]||{};LI[n]=layers.length;layers.push({n:n,c:t.colorIndex!=null?Math.abs(+t.colorIndex):7,on:t.visible!==false,cnt:0})}return LI[n]}
 Object.keys(tbl).forEach(lay);
 function push(e){if(ents.length>=max){truncated++;return}layers[e[1]].cnt++;ents.push(e)}
 function L(li,M,x1,y1,x2,y2){var a=cadAp(M,x1,y1),b=cadAp(M,x2,y2);if(Math.hypot(b[0]-a[0],b[1]-a[1])<1e-9)return;push(["L",li,cadRd(a[0]),cadRd(a[1]),cadRd(b[0]),cadRd(b[1])])}
 function poly(li,M,pts,closed){for(var i=0;i+1<pts.length;i++)L(li,M,pts[i].x,pts[i].y,pts[i+1].x,pts[i+1].y);if(closed&&pts.length>2)L(li,M,pts[pts.length-1].x,pts[pts.length-1].y,pts[0].x,pts[0].y)}
 function arcPts(cx,cy,r,a0,a1,rx,ry,rot){var sw=cadSweep(a0,a1),n=Math.max(8,Math.ceil(sw/(Math.PI/24))),out=[],cs=Math.cos(rot||0),sn=Math.sin(rot||0);
  for(var i=0;i<=n;i++){var t=a0+sw*i/n,x=(rx||r)*Math.cos(t),y=(ry||r)*Math.sin(t);out.push({x:cx+x*cs-y*sn,y:cy+x*sn+y*cs})}return out}
 function A(li,M,cx,cy,r,a0,a1,full){if(!(r>0))return;
  if(!cadIsSim(M)){poly(li,M,arcPts(cx,cy,r,a0,full?a0+2*Math.PI:a1),false);return}
  var c=cadAp(M,cx,cy),s=Math.sqrt(Math.abs(cadDet(M)));
  if(full){push(["C",li,cadRd(c[0]),cadRd(c[1]),cadRd(r*s)]);return}
  var p0=cadAp(M,cx+r*Math.cos(a0),cy+r*Math.sin(a0)),p1=cadAp(M,cx+r*Math.cos(a1),cy+r*Math.sin(a1)),A0=Math.atan2(p0[1]-c[1],p0[0]-c[0]),A1=Math.atan2(p1[1]-c[1],p1[0]-c[0]);
  if(cadDet(M)<0){var t=A0;A0=A1;A1=t}
  push(["A",li,cadRd(c[0]),cadRd(c[1]),cadRd(r*s),+A0.toFixed(6),+A1.toFixed(6)])}
 function T(li,M,x,y,h,rot,s){s=String(s||"").trim();if(!s)return;var p=cadAp(M,x,y),sc=Math.sqrt(Math.abs(cadDet(M))),ang=(+rot||0)+Math.atan2(M[1],M[0])*180/Math.PI;push(["T",li,cadRd(p[0]),cadRd(p[1]),cadRd((+h||2.5)*sc),+ang.toFixed(2),s.slice(0,120)])}
 function flat(list,M,lo,depth){(list||[]).forEach(function(e){if(!e||!e.type)return;var ln=(e.layer==="0"||e.layer==null)&&lo!=null?lo:(e.layer||"0"),li=lay(ln),t=e.type;
   if(depth===0)bump(counts,t);
   var OM=M;if(e.extrusionDirectionZ!=null&&e.extrusionDirectionZ<0)OM=cadMul(M,[-1,0,0,1,0,0]);
   if(t==="LINE"&&e.vertices&&e.vertices.length>=2){L(li,M,e.vertices[0].x,e.vertices[0].y,e.vertices[1].x,e.vertices[1].y)}
   else if((t==="LWPOLYLINE"||t==="POLYLINE")&&e.vertices){if(e.is3dPolygonMesh||e.isPolyfaceMesh){bump(skipped,"Mesh polylines");return}
    var v=e.vertices.filter(function(q){return q&&isFinite(q.x)&&isFinite(q.y)}),n=v.length,cl=!!e.shape;
    for(var i=0;i<(cl?n:n-1);i++){var p=v[i],q=v[(i+1)%n],b=+p.bulge||0;
     if(Math.abs(b)>1e-9){var ar=cadBulgeArc(p,q,b);if(ar)A(li,OM,ar.cx,ar.cy,ar.r,ar.a0,ar.a1,false)}
     else L(li,OM,p.x,p.y,q.x,q.y)}}
   else if(t==="CIRCLE"&&e.center){A(li,OM,e.center.x,e.center.y,+e.radius,0,0,true)}
   else if(t==="ARC"&&e.center){A(li,OM,e.center.x,e.center.y,+e.radius,+e.startAngle||0,+e.endAngle||0,false)}
   else if(t==="ELLIPSE"&&e.center&&e.majorAxisEndPoint){var mx=e.majorAxisEndPoint.x,my=e.majorAxisEndPoint.y,ra=Math.hypot(mx,my),rb=ra*(+e.axisRatio||1),s0=+e.startAngle||0,s1=e.endAngle!=null?+e.endAngle:2*Math.PI;
    poly(li,OM,arcPts(e.center.x,e.center.y,ra,s0,s1,ra,rb,Math.atan2(my,mx)),false)}
   else if(t==="SPLINE"){var sp=(e.fitPoints&&e.fitPoints.length>1?e.fitPoints:e.controlPoints)||[];if(sp.length>1)poly(li,OM,sp,!!e.closed)}
   else if(t==="TEXT"&&e.startPoint){T(li,M,e.startPoint.x,e.startPoint.y,e.textHeight,e.rotation,e.text)}
   else if(t==="MTEXT"&&e.position){var rot=e.rotation;if(rot==null&&e.directionVector)rot=Math.atan2(e.directionVector.y,e.directionVector.x)*180/Math.PI;T(li,M,e.position.x,e.position.y,e.height,rot,cadMtextPlain(e.text))}
   else if(t==="INSERT"){var blk=d.blocks&&d.blocks[e.name];if(!blk){bump(skipped,"Missing block");return}if(depth>=CAD_DEPTH){bump(skipped,"Blocks nested too deep");return}
    var nc=Math.max(1,+e.columnCount||1),nr=Math.max(1,+e.rowCount||1);
    for(var ci=0;ci<nc;ci++)for(var ri=0;ri<nr;ri++){var off=cadAp([Math.cos((+e.rotation||0)*Math.PI/180),Math.sin((+e.rotation||0)*Math.PI/180),-Math.sin((+e.rotation||0)*Math.PI/180),Math.cos((+e.rotation||0)*Math.PI/180),0,0],ci*(+e.columnSpacing||0),ri*(+e.rowSpacing||0));
     var IM=cadMul([1,0,0,1,off[0],off[1]],cadInsM(e,blk));flat(blk.entities,cadMul(M,IM),ln,depth+1)}}
   else if(t==="DIMENSION"){var db=e.block&&d.blocks&&d.blocks[e.block];if(db)flat(db.entities,M,ln,depth+1);else bump(skipped,"Dimensions")}
   else if(depth===0)bump(skipped,t.charAt(0)+t.slice(1).toLowerCase())})}
 flat(d.entities,CAD_I,null,0);
 var ins=d.header&&d.header.$INSUNITS,u=CAD_INS[ins]||null,ex=cadExtents(ents);
 return {units:u,insunits:ins,ver:d.header&&d.header.$ACADVER,layers:layers,e:ents,counts:counts,skipped:skipped,truncated:truncated,ext:ex,guess:u||cadGuessUnits(ex)}}
function cadExtents(E){var x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;function a(x,y){if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y}
 E.forEach(function(e){if(e[0]==="L"){a(e[2],e[3]);a(e[4],e[5])}else if(e[0]==="A"||e[0]==="C"){a(e[2]-e[4],e[3]-e[4]);a(e[2]+e[4],e[3]+e[4])}else if(e[0]==="T")a(e[2],e[3])});
 return isFinite(x0)?{x0:x0,y0:y0,x1:x1,y1:y1,w:x1-x0,h:y1-y0}:{x0:0,y0:0,x1:0,y1:0,w:0,h:0}}
/* no $INSUNITS: a house plan 5–60 m wide -> pick the unit that gives a plausible size in feet */
function cadGuessUnits(ex){var s=Math.max(ex.w,ex.h);if(!(s>0))return "mm";if(s>2000)return "mm";if(s>300)return "cm";if(s>=25)return "ft";return "m"}
/* shrink a huge import: drop text, then cut (keeps lines first) */
function cadShrink(R){var E=R.e,n0=E.length,size=JSON.stringify(E).length,notes=[];
 if(size>CAD_MAXCH){E=E.filter(function(e){return e[0]!=="T"});notes.push("text dropped (file too large)");size=JSON.stringify(E).length}
 if(size>CAD_MAXCH){var keep=Math.floor(E.length*CAD_MAXCH/size);E=E.filter(function(e){return e[0]==="L"}).concat(E.filter(function(e){return e[0]!=="L"})).slice(0,keep);notes.push("cut to "+keep+" of "+n0+" items")}
 return {e:E,notes:notes}}
/* ---------- item <-> world ---------- */
function cadList(){return (typeof S!=="undefined"&&S&&S.meta&&Array.isArray(S.meta.cad))?S.meta.cad:[]}
function cadLvKey(){var h=typeof fdnHost==="function"?fdnHost():null;if(h)return h;var L=S.L&&S.L[S.cur];return "L"+(L&&L.id!=null?L.id:S.cur)}
function cadIsHost(k){return k==="fdn"||k==="gb"||k==="pb"}
/* items of this level; a Ground-Floor import with fv:true also shows under the Footing / Grade Beam / Plinth Beam views */
function cadHere(){var k=cadLvKey(),h=cadIsHost(k);return cadList().filter(function(c){return c&&(c.lv===k||(h&&c.fv&&!cadIsHost(c.lv)))})}
function cadGfKey(){var L=S.L&&S.L[0];return "L"+(L&&L.id!=null?L.id:0)}
function cadXf(c){var r=(+c.rot||0)*Math.PI/180,s=(+c.k||1)*(+c.sc||1),cs=Math.cos(r)*s,sn=Math.sin(r)*s,ox=+c.ox||0,oy=+c.oy||0;
 return function(x,y){return [x*cs-y*sn+ox,-(x*sn+y*cs)+oy]}}
function cadSig(c){return [c.k,c.sc,c.rot,c.ox,c.oy,(c.e||[]).length,(c.layers||[]).map(function(l){return l.on===false?0:1}).join("")].join("|")}
function cadCache(c){var sig=cadSig(c);if(c._cc&&c._cc.sig===sig)return c._cc;
 var X=cadXf(c),s=(+c.k||1)*(+c.sc||1),rot=(+c.rot||0)*Math.PI/180,lay=c.layers||[],by={},pts=[],tx=[],x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 function bb(p){if(p[0]<x0)x0=p[0];if(p[1]<y0)y0=p[1];if(p[0]>x1)x1=p[0];if(p[1]>y1)y1=p[1]}
 function grp(li){return by[li]||(by[li]={L:[],A:[]})}
 (c.e||[]).forEach(function(e){var li=e[1];if(lay[li]&&lay[li].on===false)return;
  if(e[0]==="L"){var a=X(e[2],e[3]),b=X(e[4],e[5]);grp(li).L.push(a[0],a[1],b[0],b[1]);bb(a);bb(b);pts.push(a[0],a[1],0,b[0],b[1],0,(a[0]+b[0])/2,(a[1]+b[1])/2,1)}
  else if(e[0]==="A"||e[0]==="C"){var C=X(e[2],e[3]),r=e[4]*s;
   if(e[0]==="C"){grp(li).A.push(C[0],C[1],r,0,2*Math.PI,1);pts.push(C[0],C[1],2)}
   else{var sw=cadSweep(e[5],e[6]),am=e[5]+sw/2,p0=X(e[2]+e[4]*Math.cos(e[5]),e[3]+e[4]*Math.sin(e[5])),p1=X(e[2]+e[4]*Math.cos(e[6]),e[3]+e[4]*Math.sin(e[6])),pm=X(e[2]+e[4]*Math.cos(am),e[3]+e[4]*Math.sin(am));
    grp(li).A.push(C[0],C[1],r,-(e[5]+rot),-(e[6]+rot),0);pts.push(p0[0],p0[1],0,p1[0],p1[1],0,pm[0],pm[1],1,C[0],C[1],2)}
   bb([C[0]-r,C[1]-r]);bb([C[0]+r,C[1]+r])}
  else if(e[0]==="T"){var p=X(e[2],e[3]);tx.push({x:p[0],y:p[1],h:e[4]*s,r:-((+e[5]||0)*Math.PI/180+rot),s:e[6],li:li});bb(p)}});
 var cc={sig:sig,by:by,pts:pts,tx:tx,bb:{x0:x0,y0:y0,x1:x1,y1:y1}};
 try{Object.defineProperty(c,"_cc",{value:cc,enumerable:false,writable:true,configurable:true})}catch(e){}return cc}
/* ---------- snap ---------- */
var CAD_SNK=["cad-pt","cad-mid","center"];
function cadSnapOn(){return !(typeof S!=="undefined"&&S&&S.meta&&S.meta.cadSnap===false)}
function cadSnapAt(w,R,items){if(!w||!cadSnapOn())return null;items=items||cadHere();var best=null,bp=9,bd=R;
 items.forEach(function(c){if(c.on===false||c.snap===false)return;var cc=cadCache(c),b=cc.bb;if(w.x<b.x0-R||w.x>b.x1+R||w.y<b.y0-R||w.y>b.y1+R)return;var P=cc.pts;
  for(var i=0;i<P.length;i+=3){var dx=P[i]-w.x;if(dx>R||dx<-R)continue;var dy=P[i+1]-w.y;if(dy>R||dy<-R)continue;var d=Math.hypot(dx,dy),k=P[i+2];if(d>R)continue;if(k<bp||(k===bp&&d<bd)){bp=k;bd=d;best={x:P[i],y:P[i+1],snap:CAD_SNK[k]}}}});
 return best}
/* every visible CAD snap point within R of w (used by snapmark.js osnPts so CAD and drawn points are ranked together) */
function cadPtsNear(w,R,items){var out=[];if(!w||!cadSnapOn())return out;items=items||cadHere();
 items.forEach(function(c){if(c.on===false||c.snap===false)return;var cc=cadCache(c),b=cc.bb;if(w.x<b.x0-R||w.x>b.x1+R||w.y<b.y0-R||w.y>b.y1+R)return;var P=cc.pts;
  for(var i=0;i<P.length;i+=3){var dx=P[i]-w.x,dy=P[i+1]-w.y;if(dx>R||dx<-R||dy>R||dy<-R)continue;if(Math.hypot(dx,dy)<=R)out.push({x:P[i],y:P[i+1],snap:CAD_SNK[P[i+2]]})}});
 return out}
function cadHas(){return cadHere().some(function(c){return c.on!==false})}
/* ---------- paint ---------- */
function cadPaint(){if(typeof g==="undefined"||!g||typeof UI==="undefined"||UI.clean||UI.elev||typeof w2s!=="function")return;var items=cadHere();if(!items.length)return;
 var vs=typeof V!=="undefined"?V.s:1,W0=typeof CW==="number"?CW:2000,H0=typeof CH==="number"?CH:2000;
 items.forEach(function(c){if(c.on===false)return;var cc=cadCache(c),b=cc.bb,a=w2s(b.x0,b.y0),z=w2s(b.x1,b.y1);if(z.x<0||a.x>W0||z.y<0||a.y>H0)return;
  g.save();g.globalAlpha=c.op!=null?+c.op:0.6;g.lineWidth=1;g.lineCap="round";
  Object.keys(cc.by).forEach(function(li){var G=cc.by[li],col=cadColor(((c.layers||[])[li]||{}).c);g.strokeStyle=col;g.beginPath();var Lw=G.L;
   for(var i=0;i<Lw.length;i+=4){var p=w2s(Lw[i],Lw[i+1]),q=w2s(Lw[i+2],Lw[i+3]);g.moveTo(p.x,p.y);g.lineTo(q.x,q.y)}
   var Ar=G.A;for(var j=0;j<Ar.length;j+=6){var C=w2s(Ar[j],Ar[j+1]),r=Ar[j+2]*vs;if(r<0.3)continue;if(Ar[j+5]){g.moveTo(C.x+r,C.y);g.arc(C.x,C.y,r,0,2*Math.PI)}else{g.moveTo(C.x+r*Math.cos(Ar[j+3]),C.y+r*Math.sin(Ar[j+3]));g.arc(C.x,C.y,r,Ar[j+3],Ar[j+4],true)}}
   g.stroke()});
  cc.tx.forEach(function(t){var px=t.h*vs;if(px<5||px>400)return;var p=w2s(t.x,t.y);g.save();g.translate(p.x,p.y);g.rotate(t.r);g.fillStyle=cadColor(((c.layers||[])[t.li]||{}).c);g.font=Math.round(px)+"px system-ui,sans-serif";g.textBaseline="alphabetic";g.fillText(t.s,0,0);g.restore()});
  g.restore()});
 if(UI._cadHover&&!(UI.tool==="refpts"&&typeof osnDraw==="function"))cadMark(UI._cadHover)}
function cadMark(p){if(typeof osnDraw==="function"){osnDraw(p);return}var q=w2s(p.x,p.y),r=7;g.save();g.beginPath();
 if(p.snap==="cad-mid"){g.moveTo(q.x,q.y-r*1.15);g.lineTo(q.x+r*1.1,q.y+r*0.85);g.lineTo(q.x-r*1.1,q.y+r*0.85);g.closePath()}else if(p.snap==="center")g.arc(q.x,q.y,r,0,7);else g.rect(q.x-r,q.y-r,2*r,2*r);
 g.strokeStyle="rgba(255,255,255,.95)";g.lineWidth=5;g.stroke();g.strokeStyle="#7c3aed";g.lineWidth=2.4;g.stroke();
 g.font="600 11px system-ui,sans-serif";var t=p.snap==="cad-mid"?"CAD midpoint":p.snap==="center"?"CAD centre":"CAD end";g.lineWidth=3;g.strokeStyle="rgba(255,255,255,.95)";g.strokeText(t,q.x+r+6,q.y-r-4);g.fillStyle="#7c3aed";g.fillText(t,q.x+r+6,q.y-r-4);g.restore()}
var CAD_HOVER_TOOLS={draw:1,wall:1,beam:1,col:1,refpts:1,dim:1,meas:1,dline:1,rail:1,spot:1};
function cadHoverUpd(){if(typeof UI==="undefined")return;var prev=UI._cadHover,next=null;
 if(UI.ptr&&UI.ptr.w&&CAD_HOVER_TOOLS[UI.tool]&&cadHas()&&!(typeof GS!=="undefined"&&GS&&GS.kind!=="press"&&GS.kind!=="stroke")){var R=typeof snapR==="function"?snapR()*1.3:0.5;next=cadSnapAt(UI.ptr.w,R)}
 var k=next?next.snap+next.x+","+next.y:"",pk=prev?prev.snap+prev.x+","+prev.y:"";UI._cadHover=next;if(k!==pk&&typeof render==="function")render()}
/* ---------- hooks: draw under the plan, snap sources ---------- */
if(typeof drawUnderlay==="function"){var _cadDU=drawUnderlay;drawUnderlay=function(){var r=_cadDU.apply(this,arguments);try{cadPaint()}catch(e){}return r}}
function cadWeak(s){return !s||s==="seg"||s==="face"||/edge$/.test(s)}
if(typeof snapPick==="function"){var _cadSnap=snapPick;snapPick=function(w,opt){var r=_cadSnap.apply(this,arguments);try{if(cadHas()&&(!r||cadWeak(r.snap))){var c=cadSnapAt(w,(typeof snapR==="function"?snapR():0.4)*1.3);if(c)return c}}catch(e){}return r}}
if(typeof snapStep==="function"){var _cadStep=snapStep;snapStep=function(cur,tgt,isLast){var r=_cadStep.apply(this,arguments);
 try{if(!isLast||!r||r.pid||!cadHas())return r;var R=typeof snapR==="function"?snapR():0.4,c=cadSnapAt(tgt,R*1.3);if(!c)return r;
  if(UI.ortho===0)return {x:c.x,y:c.y,len:Math.hypot(c.x-cur.x,c.y-cur.y),snap:c.snap};
  var L=Math.hypot(r.x-cur.x,r.y-cur.y);if(L<1e-9)return r;var ux=(r.x-cur.x)/L,uy=(r.y-cur.y)/L,px=c.x-cur.x,py=c.y-cur.y,pr=px*ux+py*uy,perp=Math.abs(px*uy-py*ux);
  if(pr>0&&perp<=R*1.3)return {x:cur.x+ux*pr,y:cur.y+uy*pr,len:pr,snap:c.snap}}catch(e){}return r}}
if(typeof strokeStart==="function"){var _cadSS=strokeStart;strokeStart=function(w,R){var r=_cadSS.apply(this,arguments);try{if(r&&!r.pid&&!r.onSeg&&cadHas()){var c=cadSnapAt(w,(R||snapR())*1.3);if(c)return {x:c.x,y:c.y}}}catch(e){}return r}}
if(typeof tapDraw==="function"){var _cadTD=tapDraw;tapDraw=function(w){var start=false;try{start=!UI.chain&&!UI.chainFree&&!(typeof findPoint==="function"&&findPoint(w.x,w.y,snapR()*1.3))}catch(e){}
 var r=_cadTD.apply(this,arguments);
 try{if(start&&UI.chainFree&&cadHas()){var c=cadSnapAt(w,snapR()*1.3);if(c){UI.chainFree={x:c.x,y:c.y};if(typeof rpOnWorld==="function")rpOnWorld(c.x,c.y);if(typeof render==="function")render()}}}catch(e){}return r}}
if(typeof onMove==="function"){var _cadMove=onMove;onMove=function(e){var r=_cadMove.apply(this,arguments);try{cadHoverUpd()}catch(err){}return r}}
if(typeof setTool==="function"){var _cadSetTool=setTool;setTool=function(t){if(typeof UI!=="undefined")UI._cadHover=null;return _cadSetTool.apply(this,arguments)}}
/* ---------- UI: import dialog ---------- */
var CADI=null;
function cadNum(v,d){var t=String(v==null?"":v).trim();if(!t)return d;var f=typeof parseFI==="function"?parseFI(t):NaN;if(isFinite(f)&&/['"]/.test(t))return f;var n=parseFloat(t);return isFinite(n)?n:d}
function cadLvName(k){if(k==="fdn")return "Footing";if(k==="gb")return "Grade Beam";if(k==="pb")return "Plinth Beam";var L=(S.L||[]).find(function(L){return "L"+L.id===k});return L?L.name:k}
function cadDwgMsg(n){return '<div class="imperr"><b>'+esc(n||"DWG")+' is a DWG file.</b> DWG is a closed binary Autodesk format and cannot be read here.<br>'+
 'AutoCAD: <b>Save As → AutoCAD 2018 DXF (*.dxf)</b>. Revit 2025: <b>File → Export → CAD Formats → DXF</b>. Then import the .dxf here.</div>'}
function cadImportPopup(file){if(typeof modal!=="function")return;
 modal('<div class="mt">CAD drawing import (background)</div><div class="ms">Bring a DXF plan in as a reference layer under your drawing. Trace walls and beams over it; its end points and midpoints snap. Not printed on sheets. Level: <b>'+esc(cadLvName(cadLvKey()))+'</b></div>'+
  '<label class="bb pri" style="display:flex;align-items:center;justify-content:center;cursor:pointer">Choose DXF file (.dxf)<input type="file" id="cadFile" accept=".dxf,.dwg" style="display:none"></label>'+
  '<div id="cadBody"></div><div class="row"><button class="bb" id="cadX">Close</button></div>',function(){$("cadX").onclick=closeModal;$("cadFile").onchange=function(e){var f=e.target.files[0];if(f)cadRead(f)};if(file)cadRead(file)});
 if($("mbox"))$("mbox").classList.add("wide")}
function cadRead(f){var n=f.name||"drawing.dxf",ext=(n.split(".").pop()||"").toLowerCase(),B=$("cadBody");if(!B)return;
 if(ext==="dwg"){B.innerHTML=cadDwgMsg(n);return}
 if(ext!=="dxf"){B.innerHTML='<div class="imperr">Pick a <b>.dxf</b> file (AutoCAD R12–2018 ASCII DXF).</div>';return}
 B.innerHTML='<p class="ms">Reading '+esc(n)+' ('+Math.round((f.size||0)/1024)+' KB)…</p>';
 var r=new FileReader();r.onload=function(){setTimeout(function(){cadReadText(String(r.result),n)},20)};r.readAsText(f)}
function cadReadText(txt,n){var B=$("cadBody");try{var R=cadParseDXF(txt);if(!R.e.length)throw new Error("No drawable lines, arcs or text found");CADI={name:n.replace(/\.dxf$/i,""),R:R};cadShowImport()}
 catch(err){if(B)B.innerHTML=/DWG/.test(String(err.message))?cadDwgMsg(n):'<div class="imperr">Could not read this file: '+esc(err.message||err)+'</div>'}}
function cadShowImport(){var R=CADI.R,B=$("cadBody"),u=R.units||R.guess,cnt=Object.keys(R.counts).map(function(k){return esc(k)+" "+R.counts[k]}).join(" · "),sk=Object.keys(R.skipped).map(function(k){return esc(k)+" ×"+R.skipped[k]}).join(", ");
 var ex=R.ext,k=CAD_UNITS[u]||1,h='<div class="ms"><b>'+esc(CADI.name)+'</b> · '+esc(R.ver||"DXF")+' · '+R.e.length+' items'+(R.truncated?' · <b>'+R.truncated+' more not imported (limit '+CAD_MAX+')</b>':'')+'<br>'+cnt+(sk?'<br>Skipped: '+sk:'')+'</div>';
 h+='<div class="ms">Units in file: <b>'+(R.units?esc(CAD_UNIT_NAMES[R.units]):"not set ($INSUNITS) – guessed")+'</b> · size '+(+ex.w.toFixed(2))+' × '+(+ex.h.toFixed(2))+' units = <span id="cadSz"></span></div>';
 h+='<div class="grid2"><label class="ms">Units <select id="cadU">'+Object.keys(CAD_UNITS).map(function(x){return '<option value="'+x+'"'+(x===u?" selected":"")+'>'+CAD_UNIT_NAMES[x]+'</option>'}).join("")+'</select></label>'+
  '<label class="ms">Scale × <input id="cadSc" value="1" inputmode="decimal" style="width:70px"></label>'+
  '<label class="ms">Rotation ° <input id="cadRot" value="0" inputmode="decimal" style="width:70px"></label>'+
  '<label class="ms">Opacity <input id="cadOp" type="range" min="0.15" max="1" step="0.05" value="0.6"></label></div>'+
  (cadIsHost(cadLvKey())?'':'<label class="ms" style="display:block"><input type="checkbox" id="cadFv"'+(cadLvKey()===cadGfKey()?" checked":"")+'> Also show under the Footing / Grade Beam / Plinth Beam views</label>');
 h+='<div class="ms"><b>Placement</b> <label><input type="radio" name="cadPl" value="orig" checked> CAD 0,0 at drawing 0,0</label> <label><input type="radio" name="cadPl" value="view"> centre of the screen</label> <label><input type="radio" name="cadPl" value="off"> offset</label> '+
  'X <input id="cadOx" value="0" style="width:60px"> Y <input id="cadOy" value="0" style="width:60px"> ft</div>';
 h+='<div class="ms"><b>Layers</b> ('+R.layers.length+')</div><div class="cadlays" style="max-height:150px;overflow:auto;columns:2">'+R.layers.map(function(L,i){return '<label class="ms" style="display:block"><input type="checkbox" data-cl="'+i+'"'+(L.on&&L.cnt?" checked":"")+'> <span style="color:'+cadColor(L.c)+'">■</span> '+esc(L.n)+' <small>('+L.cnt+')</small></label>'}).join("")+'</div>';
 h+='<canvas id="cadPv" width="520" height="220" style="width:100%;max-width:520px;border:1px solid #e2e8f0;border-radius:8px;background:#fff"></canvas>';
 h+='<div class="row"><button class="bb ok" id="cadGo">Import as background</button></div>';
 B.innerHTML=h;
 function upd(){var u2=$("cadU").value,s=cadNum($("cadSc").value,1),kk=(CAD_UNITS[u2]||1)*s;$("cadSz").textContent=(typeof fi==="function"?fi(ex.w*kk)+" × "+fi(ex.h*kk):(ex.w*kk).toFixed(1)+" × "+(ex.h*kk).toFixed(1)+" ft");cadPreview()}
 ["cadU","cadSc","cadRot"].forEach(function(id){$(id).oninput=upd;$(id).onchange=upd});
 B.querySelectorAll("[data-cl]").forEach(function(c){c.onchange=cadPreview});
 $("cadGo").onclick=cadDoImport;upd()}
function cadPreview(){var cv=$("cadPv");if(!cv||!CADI)return;var x=cv.getContext("2d"),R=CADI.R,ex=R.ext,W=cv.width,H=cv.height,pad=10,s=Math.min((W-2*pad)/(ex.w||1),(H-2*pad)/(ex.h||1)),on={};
 document.querySelectorAll("[data-cl]").forEach(function(c){on[c.dataset.cl]=c.checked});x.clearRect(0,0,W,H);x.lineWidth=1;
 function P(px,py){return [pad+(px-ex.x0)*s,H-pad-(py-ex.y0)*s]}
 R.e.forEach(function(e){if(!on[e[1]])return;x.strokeStyle=cadColor(R.layers[e[1]].c);x.beginPath();
  if(e[0]==="L"){var a=P(e[2],e[3]),b=P(e[4],e[5]);x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1])}
  else if(e[0]==="C"){var c=P(e[2],e[3]);x.arc(c[0],c[1],e[4]*s,0,7)}
  else if(e[0]==="A"){var c2=P(e[2],e[3]);x.arc(c2[0],c2[1],e[4]*s,-e[5],-e[6],true)}
  x.stroke()})}
function cadBuildItem(R,o){var lay=R.layers.map(function(L,i){return {n:L.n,c:L.c,on:o.layers?!!o.layers[i]:(L.on!==false)}});
 var E=R.e.filter(function(e){return lay[e[1]].on}),used={};E.forEach(function(e){used[e[1]]=1});
 var map={},nl=[];lay.forEach(function(L,i){if(used[i]){map[i]=nl.length;nl.push({n:L.n,c:L.c,on:true})}});
 E=E.map(function(e){var c=e.slice();c[1]=map[e[1]];return c});var sh=cadShrink({e:E});
 var u=o.u||R.units||R.guess,k=CAD_UNITS[u]||1,sc=o.sc>0?o.sc:1,rot=+o.rot||0,ox=+o.ox||0,oy=+o.oy||0;
 if(o.place==="view"&&o.center){var ex=cadExtents(sh.e),cx=(ex.x0+ex.x1)/2,cy=(ex.y0+ex.y1)/2,X=cadXf({k:k,sc:sc,rot:rot,ox:0,oy:0})(cx,cy);ox=o.center.x-X[0];oy=o.center.y-X[1]}
 return {item:{id:"cad"+Date.now().toString(36),name:o.name||"CAD",lv:o.lv,u:u,k:k,sc:sc,rot:rot,ox:+ox.toFixed(4),oy:+oy.toFixed(4),op:o.op!=null?o.op:0.6,fv:!!o.fv,on:true,lock:false,snap:true,layers:nl,e:sh.e},notes:sh.notes}}
function cadDoImport(){if(!CADI)return;var on={};document.querySelectorAll("[data-cl]").forEach(function(c){on[c.dataset.cl]=c.checked});
 var pl=(document.querySelector('input[name="cadPl"]:checked')||{}).value||"orig",ctr=typeof s2w==="function"?s2w((typeof CW==="number"?CW:800)/2,(typeof CH==="number"?CH:600)/2):{x:0,y:0};
 var B=cadBuildItem(CADI.R,{name:CADI.name,lv:cadLvKey(),u:$("cadU").value,sc:cadNum($("cadSc").value,1),rot:cadNum($("cadRot").value,0),op:+$("cadOp").value,fv:!!($("cadFv")&&$("cadFv").checked),layers:on,place:pl,center:ctr,
  ox:pl==="off"?cadNum($("cadOx").value,0):0,oy:pl==="off"?cadNum($("cadOy").value,0):0});
 if(!B.item.e.length){toast("Nothing to import – turn on at least one layer");return}
 if(typeof snapshot==="function")snapshot();S.meta.cad=cadList().concat([B.item]);CADI=null;closeModal();
 if(typeof changed==="function")changed();if(typeof updCtx==="function")updCtx();cadFitTo(B.item);toast("CAD imported: "+B.item.e.length+" items"+(B.notes.length?" ("+B.notes.join(", ")+")":"")+" · end points and midpoints snap")}
function cadFitTo(c){if(typeof V==="undefined"||typeof CW!=="number")return;var b=cadCache(c).bb;if(!isFinite(b.x0))return;var w=Math.max(b.x1-b.x0,4),h=Math.max(b.y1-b.y0,4),pad=72,tp=UI.noopt?0:48;
 V.s=Math.max(2,Math.min(200,Math.min((CW-2*pad)/w,(CH-2*pad-tp)/h)));V.ox=CW/2-(b.x0+b.x1)/2*V.s;V.oy=(CH+tp)/2-(b.y0+b.y1)/2*V.s;if(typeof render==="function")render()}
/* ---------- UI: manage (opacity, layers, lock, placement, snap, remove) ---------- */
function cadManagePopup(){var here=cadHere(),all=cadList(),h='<div class="mt">CAD background</div><div class="ms">Level: <b>'+esc(cadLvName(cadLvKey()))+'</b>'+(here.some(function(c){return c.lv!==cadLvKey()})?' (incl. '+esc(cadLvName(cadGfKey()))+' import)':'')+' · '+here.length+' here, '+all.length+' in this drawing · <label><input type="checkbox" id="cadSnapAll"'+(cadSnapOn()?" checked":"")+'> snap to CAD</label></div>';
 if(!here.length)h+='<p class="ms">No CAD drawing on this level yet.</p>';
 here.forEach(function(c){var dis=c.lock?" disabled":"";h+='<div class="file" style="display:block;padding:8px 10px" data-cid="'+esc(c.id)+'"><div><b>'+esc(c.name)+'</b> <small>'+c.e.length+' items · '+esc(c.u)+'</small></div>'+
   '<div class="ms"><label><input type="checkbox" data-k="on"'+(c.on!==false?" checked":"")+'> show</label> <label><input type="checkbox" data-k="lock"'+(c.lock?" checked":"")+'> lock</label> <label><input type="checkbox" data-k="snap"'+(c.snap!==false?" checked":"")+'> snap</label> '+(cadIsHost(c.lv)?'':'<label><input type="checkbox" data-k="fv"'+(c.fv?" checked":"")+'> foundation views</label> ')+
   'opacity <input type="range" data-k="op" min="0.15" max="1" step="0.05" value="'+(c.op!=null?c.op:0.6)+'"></div>'+
   '<div class="ms">Units <select data-k="u"'+dis+'>'+Object.keys(CAD_UNITS).map(function(x){return '<option value="'+x+'"'+(x===c.u?" selected":"")+'>'+x+'</option>'}).join("")+'</select> scale <input data-k="sc" value="'+c.sc+'" style="width:56px"'+dis+'> rot° <input data-k="rot" value="'+c.rot+'" style="width:50px"'+dis+'> X <input data-k="ox" value="'+(+(+c.ox).toFixed(3))+'" style="width:62px"'+dis+'> Y <input data-k="oy" value="'+(+(+c.oy).toFixed(3))+'" style="width:62px"'+dis+'> ft <button class="bb" data-k="apply"'+dis+'>Apply</button></div>'+
   '<div class="ms" style="columns:2">'+(c.layers||[]).map(function(L,i){return '<label style="display:block"><input type="checkbox" data-l="'+i+'"'+(L.on!==false?" checked":"")+'> <span style="color:'+cadColor(L.c)+'">■</span> '+esc(L.n)+'</label>'}).join("")+'</div>'+
   '<div class="row"><button class="bb" data-k="fit">Zoom to it</button><button class="bb del" data-k="rm">Remove</button></div></div>'});
 h+='<div class="row"><button class="bb pri" id="cadAdd">Import CAD (DXF)…</button><button class="bb" id="cadMx">Close</button></div>';
 modal(h,function(box){$("cadMx").onclick=closeModal;$("cadAdd").onclick=function(){closeModal();cadImportPopup()};
  $("cadSnapAll").onchange=function(){S.meta.cadSnap=this.checked?undefined:false;if(typeof changed==="function")changed()};
  box.querySelectorAll("[data-cid]").forEach(function(row){var c=cadList().find(function(x){return x.id===row.dataset.cid});if(!c)return;
   function q(k){return row.querySelector('[data-k="'+k+'"]')}
   q("on").onchange=function(){if(typeof snapshot==="function")snapshot();c=cadById(row.dataset.cid);c.on=this.checked;changed()};
   q("lock").onchange=function(){if(typeof snapshot==="function")snapshot();c=cadById(row.dataset.cid);c.lock=this.checked;changed();cadManagePopup()};
   q("snap").onchange=function(){c=cadById(row.dataset.cid);c.snap=this.checked;changed()};if(q("fv"))q("fv").onchange=function(){c=cadById(row.dataset.cid);c.fv=this.checked;changed()};
   q("op").oninput=function(){c=cadById(row.dataset.cid);c.op=+this.value;render()};q("op").onchange=function(){changed()};
   q("apply").onclick=function(){c=cadById(row.dataset.cid);if(c.lock)return;if(typeof snapshot==="function")snapshot();c.u=q("u").value;c.k=CAD_UNITS[c.u]||1;c.sc=cadNum(q("sc").value,1)||1;c.rot=cadNum(q("rot").value,0);c.ox=cadNum(q("ox").value,0);c.oy=cadNum(q("oy").value,0);changed();toast("CAD placement updated")};
   row.querySelectorAll("[data-l]").forEach(function(cb){cb.onchange=function(){c=cadById(row.dataset.cid);c.layers[+cb.dataset.l].on=cb.checked;changed()}});
   q("fit").onclick=function(){closeModal();cadFitTo(cadById(row.dataset.cid))};
   q("rm").onclick=function(){if(!confirm("Remove the CAD background \""+c.name+"\" from this drawing? (Undo brings it back)"))return;if(typeof snapshot==="function")snapshot();S.meta.cad=cadList().filter(function(x){return x.id!==row.dataset.cid});if(!S.meta.cad.length)delete S.meta.cad;changed();if(typeof updCtx==="function")updCtx();cadManagePopup()}})})}
function cadById(id){return cadList().find(function(x){return x.id===id})}
/* entry points: Import popup button, DXF choice, File popup button, option-bar chip */
if(typeof importPopup==="function"){var _cadIP=importPopup;importPopup=function(){_cadIP.apply(this,arguments);var box=typeof $==="function"&&$("mbox");if(!box)return;
 var mt=box.querySelector(".mt");var html='<button class="bb ok" id="impCad" style="width:100%;margin:6px 0">CAD drawing (DXF) as background<small>trace over it · end points and midpoints snap · DWG: save as DXF first</small></button>';
 if(mt)mt.insertAdjacentHTML("afterend",html);else box.insertAdjacentHTML("afterbegin",html);$("impCad").onclick=function(){closeModal();cadImportPopup()}}}
/* some systems report .dxf as "image/vnd.dxf" which the photo underlay route would grab: hand on a text-typed copy */
function cadPlainFile(f){try{if(f&&/^image\//.test(f.type||"")&&typeof File==="function")return new File([f],f.name,{type:"application/dxf"})}catch(e){}return f}
if(typeof impRead==="function"){var _cadIR=impRead;impRead=function(f){var ext=((f&&f.name||"").split(".").pop()||"").toLowerCase(),B=typeof $==="function"&&$("impBody");
 if(ext==="dwg"&&B){B.innerHTML=cadDwgMsg(f.name);return}
 if(ext==="dxf"&&B&&!impRead._walls){B.innerHTML='<div class="ms"><b>'+esc(f.name)+'</b>: how should it come in?</div><div class="grid2"><button class="bb ok" id="impAsBg">Background to trace<small>CAD reference layer, snaps</small></button><button class="bb pri" id="impAsW">Convert to walls<small>walls / doors / windows</small></button></div>';
  $("impAsBg").onclick=function(){closeModal();cadImportPopup(f)};$("impAsW").onclick=function(){impRead._walls=1;try{_cadIR.call(this,cadPlainFile(f))}finally{impRead._walls=0}};return}
 if(ext==="dxf")f=cadPlainFile(f);
 return _cadIR.apply(this,arguments)}}
/* File button opens projectPopup (feat21 sets filePopup=projectPopup after load) */
function cadFileBtn(orig){return function(){orig.apply(this,arguments);var grid=document.querySelector("#mbox .grid2");if(!grid)return;
 grid.insertAdjacentHTML("beforeend",'<button class="bb" id="fiCad">CAD import (DXF)<small>background to trace'+(cadList().length?" · manage":"")+'</small></button>');$("fiCad").onclick=function(){closeModal();if(cadList().length)cadManagePopup();else cadImportPopup()}}}
if(typeof projectPopup==="function")projectPopup=cadFileBtn(projectPopup);else if(typeof filePopup==="function")filePopup=cadFileBtn(filePopup);
if(typeof updCtx==="function"){var _cadCtx=updCtx;updCtx=function(){_cadCtx.apply(this,arguments);try{var c=typeof $==="function"?$("ctx"):null;if(!c||(UI&&UI.clean)||!cadHere().length||typeof cbI!=="function")return;
 c.insertAdjacentHTML("beforeend",(typeof CDV==="string"?CDV:"")+cbI("cadmgr","","CAD","CAD background: opacity, layers, lock, remove",cadHere().some(function(x){return x.on!==false})));
 var b=c.querySelector('[data-c="cadmgr"]');if(b)b.onclick=function(){ctxAction("cadmgr")}}catch(e){}}}
if(typeof ctxAction==="function"){var _cadCA=ctxAction;ctxAction=function(k){if(k==="cadmgr"){cadManagePopup();return}return _cadCA.apply(this,arguments)}}
if(typeof module!=="undefined"&&module.exports)module.exports={cadParseDXF:cadParseDXF,cadBulgeArc:cadBulgeArc,cadBuildItem:cadBuildItem,cadXf:cadXf,cadCache:cadCache,cadSnapAt:cadSnapAt,cadPtsNear:cadPtsNear,cadExtents:cadExtents,cadGuessUnits:cadGuessUnits,cadShrink:cadShrink,cadMtextPlain:cadMtextPlain,CAD_UNITS:CAD_UNITS,cadSweep:cadSweep,cadInsM:cadInsM,cadMul:cadMul,cadAp:cadAp};
