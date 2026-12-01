# Design-concept brief template (phase 3)

Copy into the project (e.g. `site/concepts/BRIEF.md`), fill the brackets, and give every
concept agent the same file. Shared facts + a fixed slide set is what makes the concepts
comparable.

```markdown
# Design concept brief

Goal: N fundamentally different presentation *shells* for [talk], so [user] can pick one
(or mix) before the full deck is rebuilt. A shell is the whole structure: navigation model,
layout system, type, colour, motion and how data is shown. Not a re-skin.

## Audience and setting
[who], presented live on a projector (1920×1080 or 1280×720), presenter clicks forward;
also exported to PDF, so every slide must reach a still, final state.

## Build each concept as
- `site/concepts/NN-slug/index.html` (+ optional style.css / main.js). Bare imports via the
  dev server: [list allowed packages]. Charts: hand-written SVG. Google Fonts allowed.
- Exactly 4 slides, `data-slide="1".."4"`:
  1. Title: [exact title, course, team and roles]
  2. The Question: [the core idea, and a visual way to show it]
  3. Results: [which charts, from which data file]
  4. Conclusion: [the takeaways]
- `README.md`: name, one-paragraph description of the shell, inspiration, pros/cons for
  projector + PDF.
- Arrow keys / click navigate; `?capture=N` shows slide N final with no animation.

## Facts you may use (nothing else; never invent numbers)
- [bullet list of verified facts with their exact wording/rounding]
- Data files: [paths and what is in them]

## Rules
- No placeholder text, invented data, or imitation of real brands/logos/seals.
- Body text ≥ 22px at 1920×1080, high contrast.
- Only create files in your concept folders and the screenshot folder.

## Screenshots
Dev server on your own port; URL includes the site's base path
(e.g. `http://localhost:<port>/<base>/concepts/NN-slug/?capture=N`). Capture 1920×1080,
save `build/concepts/NN-slug-N.png`, look at each and fix overlap/overflow.
```

## Shell ideas that proved distinct
Keynote (huge type, click builds) · scrollytelling (pinned graphic morphs) · editorial
(light magazine pages) · Swiss grid · blueprint sheets · terminal session · persistent 3D
"world" stage with camera moves · explorable (a toy per slide) · bento grid · poster
(full-bleed colour, giant numbers) · collegiate/conference · race/journey metaphor ·
hybrids of two favourites.

## Comparison deliverable
One overview image (rows = concepts, 4 thumbnails each) + one PDF page per concept, and a
table: shell · best at · watch out for. End with a recommendation (a hybrid is often best:
one shell for pacing, another for the signature slides).
