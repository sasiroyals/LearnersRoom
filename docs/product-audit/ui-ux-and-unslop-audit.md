# UI / Unslop visual review notes (46 screens, 1440x900 light; shots/key/*)
- System-wide consistency: warm off-white canvas, near-black ink, one orange-red accent, Geist + Geist Mono, 8-12 px radii, hairline borders, black primary button. Same top bar on every learning page. Lesson pages share one three-column pattern (guide | stage + caption + step bar | code/numbers). This is a coherent product, not a template collage.
- Repeated hero pattern: Home, Databases hub (two), SQL home, NoSQL home, AI hub, ML home, LLM home all use "title + stats row + live model card + challenge chips" (7+ screens). Reads as brand at first, as repetition by the third (LR-UNSLOP-002 still applies).
- Home: decorative curve/graph line art + grid behind the hero; headline has an orange underline dot; right card is a real operable model labelled "Teaching model".
- Login/Sign-up: left panel with three bold benefit lines and a decorative fake code snippet `def learn(you): while curious: you.grow()`; "Continue anywhere" contradicts the browser-only footnote.
- Tony: orb/waveform avatar, "Hey, I'm Tony.", six icon cards, large empty area below, input pinned at bottom. Honest sub-page "How Tony works".
- Language toggle (Python | Java) appears in the top bar on Learn, Practice, Drills, Tony and Credits; it has no effect on Tony or Credits and is absent on DSA (where code has its own Python/Java/Pseudocode tabs) => inconsistent placement.
- #/does-not-exist renders Home (no not-found state).
- Interview: second-level nav with 9 topics; Mock interview available for 4 of 9, silently falls back to the list for the other 5.
- SD evolution page ("From one server to millions", 17 steps) uses explicit panels: What changed / Why / How far it goes / What breaks next / Learn the idea -> the best continuity pattern in the product.
- Challenges: "By difficulty / By company" tabs; note "General interview practice. Written for Learners Room and not linked to any company."
- Favicon: "{}" glyph; header mark: rounded black square with an orange arc -> two different marks.
## Responsive review (46 screens x 1440/390/320 x light/dark; data/keyshots_desktop_mobile_small.json)
- Horizontal page overflow: none on any of the 46 screens at 1440, 390 or 320 px.
- 320x568: bottom tab bar has 9 items of about 35 px; labels "Interview" and "My Plan" run together (LR-MOB-001 still open). DSA binary-search canvas shows 8 of 10 cells (72 and 91 clipped). SD concept mode tabs wrap to three lines. Practice header squeezes the search button.
- 390x844 dark: architecture playground parts library is cut on the right (columns after "Storage" clipped: "Me...", "K...", "Cha...") (LR-MOB-002 still open). ML lesson: inputs panel is open by default and fills the first screen before the chart.
- Dark theme is complete and consistent on all checked screens (no unstyled light panels seen).
- Controls under 24 px: LLM playground 62 (word chips), home 18-20 (rig controls), credits 17-18 (inline links, exempt), SQL playground 6, DSA lesson 4.
## More sweep numbers (mobile)
- LLM 390x844: Next fully outside on 270/270 steps (all 77 lessons). SQL: fully visible on 132/479; 36 lessons never; Next moves on 337/401 transitions.
## Consistency matrix (measured, 14 screens, 1440x900; data/consistency.json)
- Constant: font Geist everywhere; primary button ink rgb(15,17,21), radius 8 px, height 38-39 px (Interview 34 px); back link "All <things>" on 9 of 14.
- Page heading h1: 26 px (practice), 28 px (SD concept, SD problem, Tony), 30 px (course, DSA, SQL, NoSQL, ML, LLM lessons), 32 px (challenge, interview), 40 px (Important 150); weight 500 on learning pages, 600 on challenge/interview/Tony; five letter-spacing values; My Plan setup has no h1.
- Previous/next: "Previous" + "Next lesson" (course), "Previous lesson" + "Next lesson" (DSA, SQL, NoSQL, ML, LLM), arrow glyphs only (practice), "Previous" + "Next" (Important 150), none (SD concept/problem use Back/Start inside the beat panel).
- Step player: shared bar on course, DSA, SQL, NoSQL, ML, LLM, SD problem; SD concept "Operate it" uses its own beat panel; primary step label "Run line N" (course) vs "Next step" (others) vs "Start" (SD).
- Step caption size 15 px (course) vs 14 px (others). Tab styles: underline tabs, segmented 10 px, 11 px, 12 px radius variants (5 visual styles for the same control).
- Language toggle in the header: shown on course, practice, Tony; hidden elsewhere.
