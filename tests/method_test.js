/* Node tests: New-file construction method chooser. Old drawings default to Normal. */
var fails=0;
function eq(name,got,want){if(got!==want){fails++;console.error("FAIL "+name+": got "+JSON.stringify(got)+" want "+JSON.stringify(want))}else console.log("ok  "+name)}
function has(name,ok){if(!ok){fails++;console.error("FAIL "+name)}else console.log("ok  "+name)}

global.S={meta:{name:"old file"},L:[{segs:[],cols:[],pts:[]}],cur:0};
global.UI={};
global.toast=function(){};
global.changed=function(){};
global.pickType=function(cat,id){UI.wt=id;UI.lastPick=id};
global.tById=function(cat,id){return id==="wGCH"?{id:"wGCH",ctor:"gch",th:9}:id==="w9"?{id:"w9",th:9}:null};
global.TY=function(){return [{id:"w9",th:9},{id:"wGCH",ctor:"gch",th:9}]};
global.curType=function(cat){return UI.wt?tById(cat,UI.wt):tById("wall","w9")};

var m=require("../src/method.js");

eq("old file without method is Normal",m.methodOf(S),"normal");
eq("missing meta is Normal",m.methodOf({}),"normal");
eq("null doc is Normal",m.methodOf(null),"normal");
S.meta.method="gch";eq("stored gch",m.methodOf(S),"gch");
S.meta.method="granite";eq("alias granite → gch",m.methodOf(S),"gch");
S.meta.method="sandwich";eq("alias sandwich → gch",m.methodOf(S),"gch");
S.meta.method="normal";eq("stored normal",m.methodOf(S),"normal");
S.meta.method="brick";eq("unknown → normal",m.methodOf(S),"normal");

eq("label gch",m.methodLabel("gch"),"Granite-Concrete Sandwich Wall");
has("label normal mentions brick",/brick/.test(m.methodLabel("normal")));

S.meta={};UI={};
m.applyMethod("gch",{silent:true});
eq("apply stores gch",S.meta.method,"gch");
eq("apply picks hybrid type",UI.wt,"wGCH");
m.applyMethod("normal",{silent:true});
eq("apply stores normal",S.meta.method,"normal");
eq("apply picks brick 9\"",UI.wt,"w9");

var html=m.methodChooserHTML();
has("chooser title",html.indexOf("Construction method")>=0);
has("chooser granite option",html.indexOf("Granite-Concrete Sandwich Wall")>=0);
has("chooser normal option",html.indexOf("Normal")>=0&&html.indexOf("brick")>=0);
has("chooser granite button id",html.indexOf('id="mcGch"')>=0);
has("chooser normal button id",html.indexOf('id="mcNrm"')>=0);

/* wrapped curType prefers hybrid when method is gch */
S.meta.method="gch";delete UI.wt;
var ct=curType("wall");
eq("curType under gch is hybrid",ct&&ct.id,"wGCH");
S.meta.method="normal";UI.wt="w9";
eq("curType under normal is brick",curType("wall").id,"w9");

if(fails){console.error(fails+" failed");process.exit(1)}
console.log("all passed");
