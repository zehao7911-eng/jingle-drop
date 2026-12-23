# Jingle Drop — 3D Christmas Gift Dash

A studio-grade 3D Christmas Day interactive mini-game built with Three.js, real-time planar mirror reflections, 512px Sobel normal-mapped PBR materials, dual-scale HDR Bloom, and procedural Web Audio.

## Highlights
- **Real-Time Mirror Reflections (`js/reflector.js`):** True planar reflections across the wet frosted cobblestone boulevard, frozen skating ponds, and cracked glacial ice lake around the Grand Christmas Tree — reflecting lanterns, garland arches, lit chalets, Santa's 4-reindeer sleigh, and sky fireworks upside-down in real time.
- **Handcrafted European Alpine Architecture (`js/models.js` & `js/textures.js`):** Pitched A-frame gabled cottages with overhanging snow eaves, roof dormers, wooden shutters, covered lantern porches, illustrated warm hearth windows (revealing cozy indoor Christmas trees when delivered!), VIP Golden Clocktowers, alpha-cutout snow-laden spruce branch-frond trees, continuous heightfield alpine mountain ridges, and volumetric lantern light cones.
- **Cinematic Lighting & HDR Post-Processing (`js/postfx.js`):** Deep Nordic twilight contrast paired with 6 dynamically pooled warm amber `PointLight`s, Twilight Aurora PMREM environment reflections, dual-scale HDR Bloom, bokeh snowfall, and Santa Overdrive radial speed lines.
- **Controls:** Mouse / Touch (`Click` or `Tap` to drop gifts) · `C` Switch Camera (`CAM` / `WIDE`) · `M` Mute/Unmute · `WASD`/Arrows + `Space` · `R` Replay.

## Self-Hosted Zero-CDN Stack
- Three.js r170 (`vendor/three.module.min.js`)
- 512px PBR & Normal Map Studio (`js/textures.js`)
- Real-Time Planar Mirror Reflector (`js/reflector.js`)
- Custom HDR Multi-Pass Bloom Compositor (`js/postfx.js`)
- Procedural Web Audio Festive Music Box & Sleigh Bell Engine (`js/audio.js`)
