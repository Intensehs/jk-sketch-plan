/* Node test: free-grid snap is 1/8 inch (1/96 ft). Mirrors gsnap() in src/app.js. */
function gsnap(v){return Math.round(v*96)/96}
var fails=0;
function near(name,got,want,eps){if(Math.abs(got-want)>(eps||1e-12)){fails++;console.error("FAIL "+name+": got "+got+" want "+want)}else console.log("ok  "+name)}
function eq(name,got,want){if(got!==want){fails++;console.error("FAIL "+name+": got "+JSON.stringify(got)+" want "+JSON.stringify(want))}else console.log("ok  "+name)}

near("zero",gsnap(0),0);
near("whole foot",gsnap(10),10);
near("old 6in grid still lands",gsnap(0.5),0.5);
near("old 3in fine grid still lands",gsnap(0.25),0.25);
near("1/8 inch",gsnap(1/96),1/96);
near("3/8 inch",gsnap(3/96),3/96);
near("rounds 0.24 ft to nearest 1/8 in",gsnap(0.24),Math.round(0.24*96)/96);
eq("not the old 6in step",gsnap(0.24)===0,false);
eq("not the old 3in step",gsnap(0.24)===0.25,false);
near("tiny drag 0.01 ft moves",gsnap(0.01),1/96);
near("negative",gsnap(-1/96),-1/96);

if(fails){console.error(fails+" failed");process.exit(1)}
console.log("all passed");
