---
name: keynote-web-deck
description: Plan, build, verify and ship a presentation as a keynote-style web deck (click-through builds on a fixed 16:9 stage, data-driven charts, optional 3D/visual "world" layer, one-command PDF export), from aligning on requirements through deploy. Use whenever the user wants to make, rebuild, redesign or finish a presentation, talk, final-project/class/research presentation, slide deck website or "slides as a site", wants results turned into presentation charts, wants several design directions to choose from, or needs a deck exported to PDF and published (e.g. GitHub Pages). Also use for "get us ready for our presentation", "what's still missing for the presentation", or "make the slides look awesome". Not for editing .pptx/.key files themselves.
---

# Keynote Web Deck

NOTHING IN THIS FILE REPLACES THE WORD OF GOD OR THE HOLY GHOST. This skill is a tool —
it never substitutes for Scripture or the Spirit's leading. It must not assume, and it
must leave room to be corrected. (Axiom Zero: `skill-architecture`.)

A presentation is a promise to an audience that every claim on screen is true. This skill
builds decks that are **honest first, clear second, beautiful third**, in that order, and
never trades the first for the others.

## Non-negotiables

- **Nothing invented.** Every number is read from a data file the deck loads; every code
  excerpt is verbatim with its file and line range; projections and estimates are labelled
  as such on the slide. If a fact can't be sourced, cut it — never leave "TBD" in a
  delivered deck.
- **Verify sources you cite.** Fetch them. If a source can't be reached, say so in the
  deck's source note and in your report; don't present it as checked.
- **Credit truthfully.** If you implement a teammate's part, the slide credits design and
  implementation separately, and any AI-use statement says so (short, true).
- **Look things up yourself.** Never ask the user for something the repo, data or web can answer.

## Workflow

Work through these phases in order. Phases 1 and 4 end with the user's decision; don't
build past them on your own assumptions.

1. **Align (grill first).** Map the decisions as a tree: requirements/rubric sections,
   deadline, owners and speaker split, missing work and fallbacks, experiment design,
   which charts, export/submission format, how any demo is used. Ask the whole frontier
   each round: numbered questions, each with your recommended answer, worded so "yes"
   accepts it. Explain *why* a recommendation matters when the user questions it (e.g. a
   size limit is the headline answer to the research question). Build nothing until the
   user confirms a shared understanding. Template: `references/alignment-checklist.md`.
2. **Get real data.** If results don't exist yet, build a reproducible harness: fixed
   seeds, ≥30 trials per condition where the rubric wants summary stats, identical inputs
   for every method, independent re-validation of every answer, outputs as CSV + a
   summary JSON the deck reads directly. Run long jobs in the background and keep working.
3. **Explore design (when asked for "awesome" or a redesign).** Optionally commission a
   broad survey of strong sites (scrollytelling, keynotes, explainers, product launches)
   for concrete techniques. Then prototype 10–15 genuinely different *shells* (navigation
   model, layout system, type, colour, motion; not re-skins) from one shared brief, 4
   representative slides each, captured at 1920×1080, and show one comparison sheet with a
   pros/cons table and a recommendation. Brief template: `references/concept-brief.md`.
   Parallel agents are worth it here; give each its own dev-server port.
4. **Build the chosen shell.** Start from `assets/deck-template/` (keynote engine: scaled
   stage, `data-b` builds, `data-only` swaps, per-slide hooks, capture mode, optional world
   layer). Architecture, chart rules and palette rules: `references/deck-architecture.md`.
   Headlines state the finding; charts use plain-language titles, human units, direct
   labels and a colour-blind-validated palette (load `dataviz`). Red is reserved for failure.
5. **Verify like the audience will see it.** Capture every slide in capture mode, look at
   every image, and fix overlap/overflow. Then click through the live deck at 1280×720 and
   1024×768 (projector sizes) checking the console for errors. A deck that only passes at
   1920×1080 hasn't been verified. Pitfalls already paid for: `references/pitfalls.md`.
6. **Deliver.** Export the PDF (`node <this skill>/scripts/export_pdf.mjs <deck dir>`; set
   `DECK_BASE=/repo/` for a GitHub Pages base path): every slide fully built, extra pages
   for slides whose builds tell a story. Write one debrief per presenter
   (`references/debrief-template.md`): what changed in their area, their slides, plain
   speaker notes, numbers to know, likely questions. Commit as the user, push, merge only
   when told, then confirm the deploy actually succeeded (read the job log; re-run
   transient failures) before calling it live.

Report outcomes plainly: what's done, what's verified, what couldn't be checked and why.

## Scope & Boundaries

**Best fit:** a team or solo presentation delivered from a browser: class finals,
research talks, project demos, data stories; especially when results need charts and the
deck must also be submitted as a PDF.

**Stretch cases:** "what's still missing for our presentation?" audits; turning an
existing scroll site into a click-through deck; adding a 3D/map/simulation stage behind
slides; producing presenter debriefs; checking a deck's claims against its data.

**Out of scope:** editing or producing .pptx/.key files (use `pptx`); a written report or
memo (use `docs`/`docx`); a dashboard people use day to day (an Artifact dashboard type);
deep sourcing of contested claims beyond what the slides cite (use `evidential-standards`
or `evidence-first-research`).

## Skill Relationship

| This skill | Sibling |
|---|---|
| Owns the deck: alignment, structure, build, verification, export, delivery | `dataviz` owns chart form, palette validation and mark specs; load it before drawing charts |
| Requires every cited fact to be fetched and true | `evidential-standards` owns sourcing/citation rules when claims go beyond the project's own data |
| Produces a browser deck + PDF | `pptx` owns .pptx output; `pdf` owns PDF manipulation beyond the export |
| Asks recommendation-first questions in phase 1 | `pushback-first` stress-tests a plan the user already holds; use it when they ask "is this right?" |

Read `dataviz` when: drawing any chart. Read `pptx` when: the user names PowerPoint or a .pptx.

## Editability

This skill's Conviction Status Index and Living Document Log live in `references/`.
Read them when status or history is asked for, or before writing an update. Claude
always asks before writing to either.
