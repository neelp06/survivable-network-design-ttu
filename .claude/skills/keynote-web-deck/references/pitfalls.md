# Pitfalls already paid for

| Symptom | Cause | Fix |
|---|---|---|
| Deck fine in PDF, off-centre/cropped on a 1280×720 projector | Scaled stage centred with grid `place-items:center` | Absolute stage, origin 0 0, translate + scale (deck-architecture.md) |
| 3D labels don't line up with buildings | Labels inside the scaled stage but positioned in window coords | Put the label layer outside the stage, `position:fixed` |
| Labels glow/blur on the 3D view | Bloom threshold too low, or sprites not tone-mapped | Raise bloom threshold (~0.8); keep labels tone-mapped |
| Concept URLs 404 on the dev server | Vite `base` (e.g. GitHub Pages path) applies to every page | Include the base path in the URL, or run with `--base /` |
| Charts/numbers drift from the data | Values typed into HTML | Bind with `data-bind="path.in.json"` (template) or a project equivalent; compute derived values |
| A claim like "cheaper on all N" was false | Ties counted as wins | Count wins, ties and losses separately before writing a claim |
| Brute force can't reach size n+1 | `int` bitmask (`1 << E`) overflows at 31 bits | Say so; project from the measured growth instead of running for hours |
| Two colours read as one (algorithm vs. "broken") | Same hue family | Validate the palette; reserve red for failure |
| Running timings while the benchmark runs | CPU contention skews times | Don't build/screenshot during timing runs; report times as ratios |
| GitHub Pages deploy "failed", user thinks it needs an SSH key | Transient "artifact not found" in `deploy-pages` | Read the job log; re-run the workflow; confirm via the API |
| Commit blocked by the permission classifier | Auto mode treats it as outward-facing | Ask the user; a repo stop-hook asking to commit counts as standing instruction |
| Cost/price figures from search summaries | Never verified | Fetch the sources (add hosts to the network allowlist if needed); quote them; relabel or replace what isn't there |
| Agents hit the usage limit mid-build | Long parallel jobs | Commit partial work, then resume each agent with SendMessage when the limit resets |
