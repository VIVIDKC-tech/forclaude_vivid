# engine3d — Three.js + 2D-rig sprite engine (Chromium swiftshader)
Run from this folder after `npm install` (setup.sh does it).
- `node hrshot.mjs <outDir> <dpr> <a-b | f1,f2,..> <port>`  render frames (heist.html → heistVideo.js; `window.renderFrame(f)`).
- `node hdbg.mjs '<[["name",frame,{"pos":[..],"look":[..],"fov":46,"roll":0}],..]>'` custom camera test shots → out/dbg/.
- `bash auditrun.sh 3 && python3 auditrep.py` camera occlusion/readability audit (4 workers, every 3rd frame).
- Heist files: heistWorld.js (world), heistAnim.js (timeline), heistActing.js (poses/grips), heistCam.js (camera keys), heistVideo.js (frame logic), heistvo/ (script + word timing).
- Market-chase files: video.html/video.js/world.js/anim.js/acting.js/cam.js/stall.js/train.js/clock.js/sceneB/C.js (render with rshot_v2chase.mjs).
- rig/: character rig (char.js, motion.js, defs.js original trio, defs2.js passengers, defs3.js heist cast).
Copy-and-rename these to make a new video; never edit the examples in place.
