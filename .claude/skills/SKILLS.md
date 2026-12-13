# Installed project skills

Copied as-is from upstream on 2026-12-13. Each folder keeps its upstream license.

| Skill | Folder(s) | Source (commit) | License | Runs scripts? |
|---|---|---|---|---|
| ✅ Three.js Skills | `threejs-*` (13 skills) | github.com/CloudAI-X/threejs-skills (`0e18186`) | MIT | No. Reference docs only; asset-pipeline suggests `npx gltf-transform` commands. |
| ✅ Watch | `watch` | github.com/bradautomates/claude-video (`03ceb42`) | MIT | **Yes.** Python scripts call yt-dlp + ffmpeg; setup can install uv/WhisperX (~1.5 GB). Gemini engine uploads video to Google; Groq/OpenAI backends upload audio. Keys go in `~/.config/watch/.env`. |
| ✅ REA Video | `rea-video` | github.com/JuneYaooo/rea-video (`79840bd`) | Apache-2.0 | **Yes.** Needs the `rea-video` CLI (`pip install "rea-video[ocr] @ git+https://github.com/JuneYaooo/rea-video"`) + ffmpeg. SKILL.md is in Chinese (answers in your language). Promotes ChatCut (its sponsor) and paid capsule-cinema generation; never pipe their install scripts to sh without checking. |
| ✅ Shot Director | `shot-director` | github.com/AustinZ21/cinematic-skills (`0e5b3fe`) | MIT | No. Prompting and shot-list docs only. |
| ✅ Webapp Testing | `webapp-testing` | github.com/anthropics/skills (`c82f95b`) | Apache-2.0 | **Yes.** `scripts/with_server.py` starts your dev servers and runs Playwright scripts. |
