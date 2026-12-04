# CTAK BIM Module (web)

Static, offline-capable web version of CTAK BIM Module (formerly JK Sketch Plan; CTAK Construction).
Open `index.html` from any static host. Everything is in one file (three.js, dxf-parser inlined); no backend, no WebAssembly.

- Drawing tools of v1.4 (walls, doors, windows, levels, structure, annotate, modify), 3D view (all levels stacked, elevations, sections, mouse / one-finger orbit)
- CAD drawing import (unreleased, `src/cadref.js`): Import / File → "CAD drawing (DXF) as background". ASCII DXF R12–2018 (LINE, LWPOLYLINE/POLYLINE with bulge arcs, CIRCLE, ARC, ELLIPSE/SPLINE as polylines, TEXT/MTEXT, nested/mirrored/rotated INSERT blocks, DIMENSION blocks, layers). `$INSUNITS` mm/cm/m/in/ft with a unit override, scale, rotation and placement (CAD 0,0 / centre of screen / offset). Shown under the plan on the current level (Ground Floor imports optionally also under the Footing / Grade Beam / Plinth Beam views), with opacity, layer on/off, lock, snap on/off and remove (option-bar "CAD" chip). End points, midpoints and circle centres snap for walls, beams, columns and the Coordinate Picker. Stored in the drawing file as `S.meta.cad` (max 30 000 items / ~1.5 MB; text dropped first). DWG: save as DXF from AutoCAD, or Revit 2025 File → Export → CAD Formats → DXF.
- v2.2.0: Qty Takeoff Combined / Stage-wise toggle (basement build order: excavation with working space incl. Footing-view walls/beams and grade beams, PCC, footing RCC, stub, grade beam, plinth beam; footing/grade/plinth counted once), footings placed only in the Footing view count in Combined, Granite-centering hybrid wall (`wGCH`), New File construction-method chooser (`S.meta.method`).
- v2.1.9: Footing is a full drawing view on a separate foundation level (`S.fdn`, not in `S.L`) so floor plans / sheets / 3D / takeoff stay unchanged. Auto footings still follow Ground Floor columns; a live EW +1′ outline wraps every object and merges overlapping borders. Grade Beam and Plinth Beam chips after Footing; Plinth Beam is the same stored layout as S106. Coordinate Picker shows R1–R3 distances on a plain tap once three refs are set. Old files open unchanged.
- v2.1.8: Coordinate Picker (R1–R3) with compact m/cm overlay, 1/8" snap, and drawing-wide reference points on every floor. Footing view tab (interactive foundation plan). Align accepts a column as the reference, either tap order. Typed sizes accept 450cm / 4.5m / 4500mm (display stays feet-inches).
- v2.1.7: Beam default size is the thickness of the wall it sits on by 18 inch depth (Width = wall thickness is on by default; 9 inch fallback when there is no wall). Existing drawings are unchanged.
- v2.1.6: Added Elevation Design with wall projection, offset lines, sill/lintel levels, and an elevation element library (frames, balconies, louvers, cladding, lights, porch, gate). Each window can be Plain, Sunshade, or Box frame.
- Export PDF / DXF / PNG as browser downloads (Share button on phones)
- Import IFC (IFC2x3 / IFC4) and DXF exported from Revit -> editable walls, doors, windows, levels
- Installable PWA, works offline after the first visit. Drawings are stored in this browser (localStorage).

## Source
Readable sources are in `src/` (`shell.html` + `*.js`). Every tool is marked with a `/* Stage: ... */` comment (drawing tools, modify, annotate, structure, levels, 3D view, import, export). `src/build.py` inlines them into `index.html`.

## Themes
Top bar button **Dark / Light** (tooltip "Theme") switches between the default light theme and a classic dark theme; the choice is saved in this browser (`jksp_theme`). Exports always use print colours.

## Android APK
Release APKs live in `releases/`. They must be zipaligned and signed with APK Signature Scheme v1 + v2 + v3 (`apksigner`, not `jarsigner` alone). Android 11+ rejects `targetSdk >= 30` packages that only have JAR (v1) signing.

```bash
export JKSP_KEYSTORE=/path/to/jksp.keystore   # PKCS12, alias jksp; do not commit
export JKSP_STOREPASS=...                     # do not commit
scripts/sign_apk.sh unsigned.apk releases/CTAK_BIM_Module_v2.1.8.apk
```

The script strips any previous JAR signature, runs `zipalign -p 4`, then `apksigner sign --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true`, and verifies. Needs Android SDK build-tools on `PATH` or `ANDROID_HOME`. Keep `jksp_*` web storage keys unchanged.
