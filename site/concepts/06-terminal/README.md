# 06 · Terminal — the talk is a shell session

**Shell.** One full-screen terminal window with a title bar on top and a **tmux status bar** at the bottom whose windows are the slides (`1:title 2:question 3:results 4:conclusion`; click one to jump). Each slide is a command the presenter "runs": `cat title.txt` / `./team --list`, `cat question.txt` / `./survive square.txt --cut C-D`, `./benchmark --runs 723 --plot`, `./conclude --summary` / `./campus ttu_full.json`. The command types itself out, then its output prints block by block. The first → while a command is still running finishes it instantly, and the next → moves on, so the presenter is never stuck waiting. Output sits in TUI panels with box-drawing title tabs (`┤ title.txt ├`). The tree/ring demo is drawn as ASCII box art (`[A]━━━[B]`); clicking a cable cuts it and the shell prints `✗ FAIL` or `✓ OK D → A → B → C`. The runtime chart is a crisp SVG line plot with glyph markers (◆ ● ■). Extra cost is drawn as block-character bars (█ with eighth-blocks), and the campus comparison uses the same bars. `?capture=N` prints everything at once with a static cursor.

**Type and color.** JetBrains Mono throughout (118 px title, 40–62 px headlines, 22–30 px output). Phosphor palette on near-black #0b100d: text #dcf7e2, prompt and GA phosphor green, brute force cyan, greedy amber, red for a cut cable. Faint scanlines are the only CRT effect, kept subtle for legibility.

**Motion.** Typing (≈30–70 ms per character with jitter) and stepped line-by-line reveals of the output, like a terminal flushing its buffer.

**Inspiration.** tmux/htop/lazygit TUIs, live-coding talks, and the CSC course's own command-line tools.

**Projector + PDF.** Pros: dark background with bright mono text projects well, and the "run the experiment live" idea fits an algorithms class. Block-character bars stay readable at any size, and the captured PDF pages look like finished terminal output. Cons: monospace fits fewer words per line, so text has to be terse. Someone who doesn't use terminals may find the metaphor slightly in-jokey. Typing animation adds a beat to every slide, though the skip-on-first-click behavior mitigates it.

Files: `index.html`, `style.css`, `main.js`, `data.js` (loads `data/benchmark.json`).
