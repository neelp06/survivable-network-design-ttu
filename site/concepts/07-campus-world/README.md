# 07 · Campus World

**Shell.** The 3D Tennessee Tech campus is one persistent stage for the whole talk. All 54 buildings are extruded from their OpenStreetMap footprints (`public/data/runs/ttu_full.json`) and never leave the screen. The slides are translucent glass panels floating over the world. Each slide change is a camera flight (GSAP, 2.2 s, power3 in-out) to a new viewpoint: a **wide aerial** for the title with the genetic algorithm's network glowing faintly; a **close view of four buildings** (Bartoo, Kittrell, Jere Whitson, Memorial Gym) wired in a ring with the A–B cable cut, while green pulses travel the long way round; a **pulled-back view** with the GA network fully lit beside the results panel; and a **split screen** (two scissored viewports) that puts the GA network and the greedy network side by side above the three takeaways. Navigation: → / Space / click on the world go forward, ← / right-click go back, and a pill bar at the bottom jumps straight to a slide. `?capture=N` jumps to the final camera pose and freezes the pulses.

**Type and palette.** Sora (display) with IBM Plex Sans (body) and IBM Plex Mono (data labels). The night is navy (#070b18) with slate-blue buildings. Brute force is blue, the GA pink, greedy gold, and red marks only the cut cable. Green means the signal still gets through.

**Inspiration.** Google Earth fly-throughs, election-night 3D maps, and the "map as stage" scrollytelling in NYT/Pudding pieces.

**Pros (projector + PDF).** The campus case study is in front of the audience from the first second, so the talk feels like it is *about TTU*, not about abstract graphs. Camera moves make it obvious what to look at. Every slide has a fixed final pose, so PDF frames come out clean. The glass panels keep the text high-contrast.

**Cons.** It needs WebGL. On a weak classroom PC the flights can stutter, and a GPU-less machine falls back to slow software rendering. The 3D view takes space away from the charts (slide 3 can only use about 60% of the width). The four "A–D" buildings form a skewed quadrilateral rather than a clean square, so the 2D inset still has to carry the tree-vs-ring explanation.
