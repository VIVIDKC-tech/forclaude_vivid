# ENVIRONMENT BIBLE
Kit: `engine3d/lib.js` (box/sph/rcyl/tor/at/grp/plane/floor/holeWall, textures: brick/tile/plaster/text/skyline/skyDome, glow/shaft, outline via inverted hull sized by object size), examples: `heistWorld.js` (museum+city), `world.js/train.js/stall.js/clock.js` (market+train).

1. Design the world FOR THE TOPIC: list locations, the 15–20 props per location, the moving props, the hero prop (e.g. golden watch under dome, street clock with brass bezel).
2. Layout numbers first (write them in comments): floor y, ceiling y, wall x, column spacing, hatch size, pedestal position. Cameras and choreography depend on them.
3. Outlines: thick (0.06–0.1 m) on big silhouettes, thin on small; tint dark (never pure black).
4. Lighting: hemi + key + coloured practicals (lamps, floodlights, alarm lights), light shafts, fog, moon beam; emissive windows for night cities (avoid zip-line/flight paths). Switchable states (power cut, alarm).
5. Real interior logic: doors with holes (holeWall), hatch with hinged lid, rope through the hatch, stairs with correct rise, balcony ring, zip cable between real anchors.
6. Props that move: clock hands tick; lids hinge; handles slide along cables; fireworks are point sprites with gravity.
7. Collision hygiene: every actor path/camera path validated against slabs and walls (audit). Characters never stand inside platforms: keep ramps/steps outside and sills at platform height.
8. Keep texture sizes modest; render at dpr 1 for preview, dpr 1 final (720x1280).
