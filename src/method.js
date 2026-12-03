/* ===== Construction method at New drawing (Granite-Concrete Sandwich vs Normal) =====
   S.meta.method = "gch" | "normal". Missing on old files → Normal. Changeable in Drawing details. */
function methodOf(doc){doc=doc||(typeof S!=="undefined"?S:null);var k=doc&&doc.meta&&doc.meta.method;
 if(k==="gch"||k==="granite"||k==="sandwich"||k==="gcs")return "gch";return "normal"}
function methodLabel(k){return k==="gch"?"Granite-Concrete Sandwich Wall":"Normal (brick / solid block)"}
function methodEnsureType(){if(typeof TY==="function")try{TY("wall")}catch(e){}}
function applyMethod(k,opt){opt=opt||{};k=k==="gch"?"gch":"normal";
 if(typeof S==="undefined"||!S)return k;S.meta=S.meta||{};S.meta.method=k;methodEnsureType();
 if(typeof pickType==="function"){if(k==="gch")pickType("wall","wGCH");
  else{var brick=typeof tById==="function"&&tById("wall","w9");if(brick)pickType("wall","w9");
   else if(typeof UI!=="undefined"){delete UI.wt;UI.wth=(S.meta&&S.meta.tout)||9;UI.kind="O"}}}
 else if(typeof UI!=="undefined"){if(k==="gch"){UI.wt="wGCH";UI.wth=9;UI.kind="O"}else{delete UI.wt;UI.wth=(S.meta&&S.meta.tout)||9;UI.kind="O"}}
 if(!opt.silent&&typeof toast==="function")toast("Method: "+methodLabel(k));
 if(!opt.silent&&typeof changed==="function")changed();return k}
function methodChooserHTML(){var escF=typeof esc==="function"?esc:function(s){return String(s)};
 return '<div class="mt">Construction method</div><div class="ms">Sets the default wall type and takeoff rules for this drawing. You can change it later in Drawing details. Existing walls keep their type.</div>'+
  '<div class="grid2"><button class="bb ok" id="mcGch">Granite-Concrete Sandwich Wall<small>interior granite · exterior centering · core RCC</small></button>'+
  '<button class="bb pri" id="mcNrm">Normal<small>brick / solid block</small></button></div>'}
function methodChooser(done){if(typeof modal!=="function"){applyMethod("normal",{silent:true});if(done)done("normal");return}
 modal(methodChooserHTML(),function(){
  if($("mcGch"))$("mcGch").onclick=function(){applyMethod("gch");if(typeof closeModal==="function")closeModal();if(done)done("gch")};
  if($("mcNrm"))$("mcNrm").onclick=function(){applyMethod("normal");if(typeof closeModal==="function")closeModal();if(done)done("normal")}})}
function afterNewDrawing(done){if(typeof S!=="undefined"&&S&&S.meta&&!S.meta.method)S.meta.method=undefined;
 methodChooser(function(k){if(done)done(k)})}

if(typeof curType==="function"){var _ctMeth=curType;curType=function(cat){
 if(cat==="wall"&&methodOf()==="gch"){if(typeof UI!=="undefined"&&UI.wt&&typeof tById==="function"){var t=tById("wall",UI.wt);if(t)return t}
  if(typeof tById==="function"){var g=tById("wall","wGCH");if(g)return g}}
 return _ctMeth.apply(this,arguments)}}
if(typeof newDrawingAsk==="function"){newDrawingAsk=function(){
 (typeof unsavedAsk==="function"?unsavedAsk:function(fn){fn()})(function(){
  if(typeof newDrawing==="function"){newDrawing._skipMethod=1;newDrawing();newDrawing._skipMethod=0}
  if(typeof FIO!=="undefined"){FIO.handle=null;FIO.hname="";FIO.sig=typeof fioSig==="function"?fioSig():null}
  if(typeof crashClear==="function")crashClear();afterNewDrawing()})}}
if(typeof startDialog==="function"){var _sdMeth=startDialog;startDialog=function(){_sdMeth.apply(this,arguments);
 var b=typeof $==="function"&&$("stNew");if(!b)return;
 b.onclick=function(){if(typeof closeModal==="function")closeModal();
  (typeof unsavedAsk==="function"?unsavedAsk:function(fn){fn()})(function(){
   if(typeof newDrawing==="function"){newDrawing._skipMethod=1;newDrawing();newDrawing._skipMethod=0}
   afterNewDrawing()})}}}
if(typeof detailsPopup==="function"){var _detMeth=detailsPopup;detailsPopup=function(){_detMeth.apply(this,arguments);
 var box=typeof $==="function"&&$("mbox");if(!box)return;var k=methodOf();
 var html='<div class="ms" style="margin:10px 0 0"><b>Construction method</b> · default wall type and takeoff</div><div class="row">'+
  '<button class="bb'+(k==="gch"?" on":"")+'" id="dMethG">Granite-Concrete Sandwich</button>'+
  '<button class="bb'+(k!=="gch"?" on":"")+'" id="dMethN">Normal (brick / block)</button></div>';
 var save=box.querySelector("#dOk");if(save&&save.parentNode)save.parentNode.insertAdjacentHTML("beforebegin",html);else box.insertAdjacentHTML("beforeend",html);
 function setK(nk){k=nk;if($("dMethG"))$("dMethG").classList.toggle("on",k==="gch");if($("dMethN"))$("dMethN").classList.toggle("on",k!=="gch")}
 if($("dMethG"))$("dMethG").onclick=function(){setK("gch")};if($("dMethN"))$("dMethN").onclick=function(){setK("normal")};
 var ok=$("dOk");if(ok){var prev=ok.onclick;ok.onclick=function(){if(prev)prev.apply(this,arguments);applyMethod(k,{silent:true})}}}}

if(typeof module!=="undefined"&&module.exports)module.exports={methodOf:methodOf,methodLabel:methodLabel,applyMethod:applyMethod,methodChooserHTML:methodChooserHTML,methodChooser:methodChooser};
