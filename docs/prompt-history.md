# Prompt History — NBA Scout

This document records the product briefs and iteration prompts that defined **NBA Scout**. Read in order, they specify the system that shipped: a Cloudflare-native basketball intelligence demo with computer-vision overlays, cited scout chat, team-colored HUD, and a recruiting-ready README.

Use this sequence (or an equivalent) to recreate the product from an empty repository.

---

## Formula (condensed)

```
Empty repo
  → Cloudflare-max plan (Workers, DO, Workflows, D1, KV, Workers AI / Llama 3.3, ESPN-shaped data, open CV)
  → Feasible recording-first MVP (~30s licensed possession)
  → Implement + push to GitHub
  → YOLO / ByteTrack player + ball overlays + startup-pitch README
  → Futuristic HUD (sticky tags, make/miss) + modern UI + React Flow architecture
  → Packaging (Cloudflare product table, cost comparison, labeled demo video, architecture screenshot)
  → Ball result tint (green make / red miss) + final polish
  → Ship
```

---

## 1. Platform discovery

**Prompt.** Explain how the Cloudflare Cursor plugin works and what it can do for a new project.

**Intent.** Establish that the build will be Cloudflare-first before locking product scope.

---

## 2. Master product brief

**Prompt (formalized).**

> Build a very strong, well-coded recruiting project that maximizes the Cloudflare platform and on-platform AI. Do **not** wire a paid frontier LLM. Prefer **Llama 3.3 on Workers AI**, plus **Workflows**, chat-based user input, and durable **memory/state**. Connect an ESPN-style feed and a fine-tuned open-source computer-vision model so the product can view and query live (or live-shaped) basketball data. Architecture must be clear and reproducible. Include strong visuals and a recruiter-grade README. UI should feel modern and Robinhood-like, but in **Cloudflare orange**. For the MVP, use a short, legally usable NBA clip. Leverage as much of Cloudflare as possible.

**What this locked in.**

| Requirement | Ship target |
| --- | --- |
| Edge app | Workers + Static Assets |
| State / chat | Durable Objects (`GameRoom`, `ScoutAgent`) |
| Data | D1 schema, KV binding, match fixtures |
| Jobs | Workflows skeleton for ESPN ingest |
| Model path | Workers AI (Llama 3.3), demo-grounded answers first |
| Vision | Open CV pipeline on a directed possession reel |
| UX | Dark orange UI, replay + live + architecture |
| Narrative | README a recruiter can finish in one pass |

---

## 3. Research, innovation, and recruiter clarity

**Prompt.** Do more state-of-the-art research; refine the plan ~10×; make it more innovative. Improve the README and interactive architecture diagram so a recruiter gets a full picture after one read.

**Prompt.** Assess the plan — make it smoother and actually feasible.

**Prompt.** Are we ready to build? If not, optimize the plan end-to-end.

**What this locked in.** Recording-first scope; interactive architecture as a first-class surface; cut anything that blocks a credible local demo.

---

## 4. Recording-first MVP constraints

**Prompt.** Get data and recruiting packaging ready for a plot around a **~30 second** clip. The live-analytics system should look excellent on that possession. Edge-case CV quality can be imperfect; this is an MVP for recruiters, not a research bake-off.

**Prompt.** Continue.

**Prompt.** Expect to cut corners so the final looks good — this is a mini recruiting project. Overall architecture and idea matter most; curated “cheats” that improve the final presentation are encouraged.

**Prompt.** Stay at MVP level: waive long builds, ship skeletons, and document room-to-grow next steps in architecture/README.

**What this locked in.**

- Directed BARD / E-BARD possession (three clips fused to ESPN plays)
- Fixture-backed Worker routes for a reliable demo path
- Skeletons for Workflows / live DO / Workers AI bindings
- Presentation quality over perfect generalization

---

## 5. Build, track, and pitch

**Prompt.** Implement the approved plan (do not edit the plan file). Complete all todos.

**Prompt.** Commit to personal GitHub.

**Prompt.** While testing: add open CV that tracks **all players and the ball** live as they move; commit so the README can be reviewed.

**Prompt.** Rewrite the README as a short, sweet modern **startup pitch deck** for this space (not a dense paper).

**What this locked in.** YOLOv8n + ByteTrack overlays; pitch-style README; public repo on GitHub.

---

## 6. Futuristic HUD and UI craft

**Prompt.** Brainstorm more futuristic UX — e.g. player tags.

**Prompt.** Add a green symbol for makes and a red symbol for misses.

**Prompt.** Say when the app is up; modernize the UI — it feels clunky/tacky.

**Prompt.** Keep player name tags on whenever possible; remove the “Demo ready” chrome.

**Prompt.** On Architecture, include a really strong diagram using the best open-source diagramming library.

**Prompt.** Branding: not “NBA Scout Cloudflare” — **“NBA Scout built on Cloudflare.”**

**Prompt.** Commit with message `mvp ready`.

**What this locked in.**

- Sticky jersey-style nameplates + team sampling
- Make ✓ / miss ✕ on callouts, timeline, and tags
- Flatter modern UI (Space Grotesk / IBM Plex Sans)
- React Flow architecture map
- Header brand line: *NBA Scout · built on Cloudflare*

---

## 7. Trajectory vision and public packaging

**Prompt.** Brainstorm ways to promote the visual analytics feed: clearer **ball trail** and **player trajectories** (where they are going on the court). Explain the architecture diagram so it is more intuitive — it is too condensed.

**Prompt.** README must include a Cloudflare **platform product overview** (which products, why). Explain how Cloudflare is cheaper and easier than other providers. Change overlay team colors: white gradient borders for the white-jersey side, black–red faded borders for the Pistons. Store a labeled replay video and inject it into the README (current README has no real video).

**Prompt.** Remove anything on GitHub that leaks development process or that AI was used. Avoid dense AI-generated citation piles and science-paper documentation; keep that local if needed.

**Prompt.** Include a screenshot of the architecture diagram in the README.

**Prompt.** Remove the long Nets–Pistons possession recap block from the README.

**What this locked in.** Product-facing public docs; Cloudflare product + cost narrative; team HUD colors; `docs/demo.mp4` / `docs/demo.gif`; `docs/architecture.png`.

---

## 8. Media quality, color parity, and cost depth

**Prompt.** Can we actually link a video in the README? Only a picture shows.

**Prompt.** Push to GitHub — nothing visible yet.

**Prompt.** Demo video is laggy — raise frame rate and quality, make it bigger. Team colors appear on the baked video but not on the live replay — fix that.

**Prompt.** Make “Why Cloudflare” more detailed with a more professional cost comparison vs other providers. Keep red/green make–miss notifications; also make the **ball** turn red/green after a miss/make.

**Prompt.** When done, commit to GitHub for feedback.

**What this locked in.**

- 60fps · 1280×720 labeled reel + clearer MP4 link from README
- Live overlay team colors aligned with baked demo
- Expanded cost comparison table (Workers / D1 / DO / Workers AI vs typical AWS / multi-vendor stacks)
- Ball + trail tint: orange in flight → green on make → red on miss

---

## Reproduction checklist

1. `npm install && npm run setup && npm run dev`
2. Open [http://localhost:5173/replay](http://localhost:5173/replay)
3. Open [http://localhost:5173/architecture](http://localhost:5173/architecture)
4. Regenerate README media: `cv/.venv/bin/python cv/render_demo.py`

---

## Appendix — Source chat prompts

Verbatim user prompts from the build session (lightly ordered). Formal sections above are the cleaned product briefs derived from these inputs.

1. Show me how the Cloudflare plugin works  
2. Develop a strong plan for this project — maximize Cloudflare + AI; recruiting project; Llama 3.3 on Workers AI; Workflows; chat; memory/state; ESPN feed; fine-tuned open CV; modern Robinhood-orange UI; short NBA clip; well architected  
3. More SOTA research; refine; more innovative; stronger README + interactive diagram for recruiters  
4. Assess the plan — smoother and more feasible  
5. Ready to build or not? Optimize end-to-end if not  
6. Have data/recruiting ready for a ~30s clip; look good on that clip; CV can be MVP-quality for recruiters  
7. Continue  
8. Cut corners to make it look good — architecture is the main point; cheating for the final look is OK  
9. MVP: waive slow pieces; skeletons + room to improve in README/architecture  
10. Implement the plan as specified; do not edit the plan file; finish all todos  
11. Also commit to my personal GitHub  
12. Testing looks good — also implement open CV tracking all players + ball live; commit for README review  
13. README as a short modern startup pitch deck  
14. Looks great — brainstorm more futuristic ideas (e.g. player tags)  
15. Green or red symbol for misses (and makes)  
16. Tell me when it’s up; make the UI more modern — less clunky/tacky  
17. Player name tags always on if possible; remove “Demo ready”  
18. Architecture: really nice diagram using the best open-source diagram software  
19. Branding: “NBA Scout built on Cloudflare”  
20. Commit with message `mvp ready`  
21. Brainstorm ball trail + player court trajectory; make architecture explanation more intuitive  
22. README: Cloudflare product overview + cheaper/easier vs other providers; white gradient / Pistons black–red overlays; store labeled replay video in README  
23. Remove development-process / AI-meta / dense science docs from GitHub (local OK)  
24. Architecture screenshot in README  
25. Remove the Nets–Pistons recap block from README  
26. Link a real video in the README (not only a still/GIF)  
27. Push to GitHub so assets are visible  
28. Video laggy — higher rate/quality/bigger; colors on video but not live replay  
29. More detailed Why Cloudflare + professional cost comparison; ball turns red/green on miss/make  
30. Commit to GitHub for feedback  
