/* Node tests: parseFI metric suffixes + inch/mm stored fields. Plain numbers and ft-in stay unchanged. */
var p=require("../src/levels.js");
var fails=0;
function near(name,got,want,eps){if(!isFinite(got)||Math.abs(got-want)>(eps||1e-9)){fails++;console.error("FAIL "+name+": got "+got+" want "+want)}else console.log("ok  "+name)}
function eq(name,got,want){if(got!==want){fails++;console.error("FAIL "+name+": got "+JSON.stringify(got)+" want "+JSON.stringify(want))}else console.log("ok  "+name)}
function nan(name,got){if(isFinite(got)){fails++;console.error("FAIL "+name+": expected NaN got "+got)}else console.log("ok  "+name)}

/* existing feet-inch */
near("plain 10 is feet",p.parseFI("10"),10);
near("plain 10.5 is feet",p.parseFI("10.5"),10.5);
near("10'6\"",p.parseFI("10'6\""),10.5);
near("10'-6\"",p.parseFI("10'-6\""),10.5);
near("10 6",p.parseFI("10 6"),10.5);
near("10-6",p.parseFI("10-6"),10.5);
near("9\"",p.parseFI("9\""),9/12);
near("126\"",p.parseFI("126\""),10.5);
near("10'",p.parseFI("10'"),10);
near("negative -3",p.parseFI("-3"),-3);
nan("empty",p.parseFI(""));
nan("junk",p.parseFI("foo"));

/* metric → feet */
near("450cm",p.parseFI("450cm"),450/30.48);
near("450 cm",p.parseFI("450 cm"),450/30.48);
near("450 cms",p.parseFI("450 cms"),450/30.48);
near("450CM",p.parseFI("450CM"),450/30.48);
near("4.5m",p.parseFI("4.5m"),4.5/0.3048);
near("4.5 m",p.parseFI("4.5 m"),4.5/0.3048);
near("4500mm",p.parseFI("4500mm"),4500/304.8);
near("4500 mm",p.parseFI("4500 mm"),4500/304.8);
near("230mm ~ 9in",p.parseFI("230mm"),230/304.8,1e-9);
eq("450cm equals 4.5m",Math.abs(p.parseFI("450cm")-p.parseFI("4.5m"))<1e-9,true);
eq("4500mm equals 4.5m",Math.abs(p.parseFI("4500mm")-p.parseFI("4.5 m"))<1e-9,true);
near("mm not eaten by m",p.parseFI("12mm"),12/304.8);

/* inch-stored: plain number stays inches; suffix converts */
near("beam plain 9 stays inches",p.parseInch("9"),9);
near("beam 9\"",p.parseInch("9\""),9);
near("beam 10'6\"",p.parseInch("10'6\""),126);
near("beam 230mm",p.parseInch("230mm"),230/304.8*12);
near("beam 230 mm",p.parseInch("230 mm"),230/25.4);
near("beam 9in via cm",p.parseInch("22.86cm"),9,1e-6);
function applyBeamW(v){var inch=p.parseInch(v);return (inch>=4&&inch<=36)?inch:NaN}
near("propSet beam.w 9",applyBeamW("9"),9);
near("propSet beam.w 230mm",applyBeamW("230mm"),230/25.4);
near("propSet beam.w 9\"",applyBeamW("9\""),9);
nan("propSet beam.w 450cm out of range",applyBeamW("450cm"));

/* footing length is feet via parseFI */
function applyFtgLen(v){return p.parseFI(v)}
near("footing 4 stays feet",applyFtgLen("4"),4);
near("footing 4'0\"",applyFtgLen("4'0\""),4);
near("footing 1200mm",applyFtgLen("1200mm"),1200/304.8);
near("footing 120 cm",applyFtgLen("120 cm"),120/30.48);

/* mm-stored rebar */
near("rebar plain 12 stays mm",p.parseMM("12"),12);
near("rebar 12mm",p.parseMM("12mm"),12);
near("rebar 1.2cm",p.parseMM("1.2cm"),12);
near("rebar 0.012m",p.parseMM("0.012m"),12);

if(fails){console.error(fails+" failed");process.exit(1)}
console.log("all passed");
