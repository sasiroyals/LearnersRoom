# Homepage redesign: ink wires on dot-grid paper

The home page was rebuilt with the [unslop](https://github.com/heydamir/unslop) skill by Damir Sokolovsky (CC BY 4.0), installed with
`claude plugin install unslop --marketplace heydamir/unslop`. n8n.io was used as inspiration only: the floating navigation, the dotted canvas
and the idea of a workflow canvas. Its branding, layout, copy and colors were not copied.

## 1. Feature inventory (what the site really does)

| Feature | Purpose | Benefit to the student | Where it lives | How the home page shows it |
| --- | --- | --- | --- | --- |
| Lesson player | Runs a short Python program one line at a time (Skulpt) and keeps a snapshot after every line | Shows what the computer holds, instead of asking you to imagine it | `04-tracer.js`, `06-memory-view.js`, `08-trace-lessons.js` | Hero stage: three programs whose names are wired to objects as you step |
| Predictions and checks | Asks for a guess before the key line, plus a recap and a final check | You commit to an answer, so mistakes become lessons | lesson files `predict`, `variants`, `check` | Feature 01: a predict card you can answer |
| Explanations and four views | A plain-English sentence per line, next to code, pseudocode, flowchart and decision tree | The same idea is shown four ways | `05-explain.js`, `08-trace-lessons.js` | Workflow canvas, Lessons tab ("Explain it" box) |
| Practice problems | 119 original problems with tests: Run (examples), Submit (all, hidden too), Step through | You prove you can write it, not only read it | `07-practice.js`, `content/problems` | Feature 02: a replay of the judge on Two sum; Practice tab on the canvas |
| System Design | 32 problems, each with a hop-by-hop simulation, a "Run it yourself" playground and an interview walkthrough | Interview practice you can watch and break | `12-design.js`, `13-play.js`, `content/design` | Workflow canvas System Design tab replays the real URL shortener scenario with its ms times; Feature 03 lists real problems |
| Course map and trophies | 30 Python topics in 4 levels with progress; Java in preview | You can see where you are | `03-outline-nav.js`, `09-home.js` | "From your first variable to design patterns", with a Python / Java preview switch |
| Books | Each course follows named classic texts | You can read along | `09-home.js` | Trust section |
| Accounts | Continue with Google (Cognito) when configured, browser-only otherwise | Keep trophies | `10-auth.js` | Navigation, final call to action, footer |
| Day and dark mode | Toggle remembered in `lr.theme` | Comfort | `11-boot.js` | Unchanged, works on every section |

No feature, statistic, testimonial, logo or integration was invented. Every number on the page is counted from the content at run time.

## 2. Audit of the old homepage (unslop signs)

Light slop: tidy, but anonymous. The template check failed, because swapping the product name left a page that still fit.

- The two strongest features, System Design and the Practice judge, were only a button and one sentence
- The hero had three buttons of equal weight and a "preview" tag
- Four identical stat tiles, then a four-column text row, then two blocks of same-sized cards. The page read as repeated grids.
- The headline was small for a landing page, and the only motion was one small demo
- The header was the app header with nothing to navigate to on the home page
- The course map said "switch language with the tabs at the top", but those tabs are hidden on the home page (a bug, now fixed with a Python / Java preview switch in the section)
- No meta description, a footer `h4` that broke heading order, and no favicon (Lighthouse SEO 90)

## 3. Direction

- **Product:** a place where students watch real Python run one line at a time, then practise and prepare for system design interviews
- **Character:** patient, exact, a little playful
- **World:** a dot-grid notebook where code is wired up in ink
- **Moments:** the hero stage (code wired to memory) and the workflow canvas (Lessons, Practice, System Design)
- **Signature:** the ink wire, meaning the curved reference arrow from the memory view. It joins code to memory, boxes in the canvas, the four beats of a lesson and the steps of a route. There's no other decoration.

Tokens: the existing ramps, blue ink `--ref` as the only accent, highlighter yellow only inside demos, plus one new token, `--dot`, for the dotted canvas.
Type: Bricolage Grotesque for large headlines (now up to 88px), Instrument Sans for the interface, JetBrains Mono for code and meta. Weights 400 to 500.
Motion: one curve (`--ease`). Wires draw once, the token travels once per play, sections rise once when they scroll into view. Nothing loops, and `prefers-reduced-motion` shows final states.

## 4. Sections

1. Floating navigation: Lessons, Practice, System Design, Course map, then Log in, Sign up and the theme toggle. It gets a shadow once you scroll. On narrow screens the links collapse into a menu button (Escape closes it, and Log in moves into the menu).
2. Hero: the headline "See what every line of your code actually does", one primary action (Start the Python course) and one secondary (Try System Design), then the stage. Its first tab shows real screenshots of the URL shortener problem in three steps (watch a request, run it yourself, interview walkthrough), with day and dark versions in `assets/home/`. The last step opens that problem. The other tabs are three real programs (aliasing, copying, a class attribute), and each step draws a wire from the running line to the name it touches.
3. Workflow canvas: three tabs, with clickable boxes that show what each part does and open it. A token travels along the wires, and the Input, Processing and Output stages are labelled. The System Design tab is built from `content/design/url-shortener.toml` (scenario "Open a link (cache miss)"), with times from `sdTime`. Everything is labelled as a demo.
4. Features: three editorial rows (Lessons, Practice, System Design) that alternate sides. Each one says what the feature does, the problem it solves, how it works, why it helps and how to open it, next to a small working demo.
5. How a lesson goes: four beats on one ink wire.
6. Use cases: five situations ("My list changed and I don't know why", and so on). Each shows the real topics, counted lessons and problems, and a button that opens the real place.
7. Course map (existing, with progress and Practice buttons)
8. Trust: counted numbers and the books behind each course
9. Final call to action and footer (Python, Java preview, course map, practice, blank editor, System Design, log in, sign up)

## 5. Files

- `src/index.html`: new home markup, the navigation in the header, a meta description and a favicon
- `src/css/app.css`: the home block was replaced, plus the `--dot` token
- `src/js/09-home.js`: course map and buttons. The old hero demo and stats moved out.
- `src/js/14-home.js` (new): navigation, hero stage, workflow canvas, demos, use cases, stats and reveal
- `index.html`: rebuilt
- `assets/home/*.webp` (new): six System Design screenshots (simulation, playground, deep dives; day and dark), 34 to 47 KB each, lazy-loaded so only the current theme's image downloads
- `README.md`: file table

No dependencies were added.

## 6. Testing

- `python build.py --check` passes, and `python -m pytest` gives 866 passed
- A Playwright click-through passed all 29 checks: every navigation item, CTA, footer link, flow tab and node link, the demo stepping and file tabs, the predict card, the judge, the System Design list, the use cases, the map language switch, the theme toggle, and the phone menu (open, Escape, item, Log in)
- No horizontal overflow at 1920, 1440, 1024, 768, 390 and 320
- No console errors from the home page. The sandbox blocks the Skulpt CDN, so opening a lesson there logs `renderTL ... steps` errors. That happens on the old build too, and not on the live site.
- `npm run test:e2e` needs the Skulpt CDN, so it runs in CI on the pull request

Lighthouse 12.2.1 (default mobile emulation, local `python -m http.server` with no compression):

| | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| Before | 58 | 98 | 96 | 90 |
| After | 57 | 100 | 100 | 100 |

Performance is limited by the single 1.35 MB `index.html` (every lesson, problem and design inlined) on a throttled connection. That's the same before and after. GitHub Pages compresses it, so real numbers will be better, but they weren't measured here.

## 7. Limitations

- The n8n screenshot mentioned in the brief didn't arrive, so n8n was studied from its live page text
- The workflow canvas and the judge are replays labelled as demos. They don't run code, call a server or save progress.
- Java stays labelled as a preview, because only one Java lesson exists
