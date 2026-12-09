# Accessibility (axe-core, WCAG 2.0/2.1/2.2 A+AA rules; 46 screens at 1440x900 light; data/axe_desktop_light.json)
- 2 screens with zero violations (login, signup). 10 rules failing overall:
  color-contrast (serious): 362 nodes on 11 screens: Important 150 list 150, practice list 119, challenges 66 (the Easy/Medium/Hard pills), lesson-java 11 (line numbers #95979e, ratio 2.91), dsa 4+4 ... (was 333 nodes).
  label-content-name-mismatch (serious): 90 nodes on 44 screens (header tabs whose aria-label differs from visible text, e.g. "AI and ML" vs aria-label "AI and Machine Learning").
  aria-required-parent (critical): 36 nodes (LLM playground heat-map cells with role but no row parent).
  nested-interactive (serious): 18 nodes on 12 screens (focusable parts inside the rig SVG).
  aria-allowed-attr (critical): 12 nodes on 3 screens (role=tab buttons with aria-pressed, SD problem scenario chips).
  target-size (serious, WCAG 2.2 2.5.8): 6 nodes (SQL playground table buttons 78x17 px).
  scrollable-region-focusable (serious): 4 nodes on 3 screens (#co-code, DSA code).
  aria-required-children (critical): 4 nodes on 4 screens (.ds-ltabs tablist with non-tab children).
  aria-prohibited-attr (serious): 2; definition-list (serious): 1 (dl with p child).
- Source/crawl facts: no skip link; document.title constant on 4,070 routes; main nav is role=tablist with role=tab buttons; 100 SQL problem pages with 2 h1; 15 routes without h1.
- Positive: every step player is a labelled group with a slider (keyboard arrows, Home/End), aria-live captions, prefers-reduced-motion honoured (auto-play is skipped when "calm"), dialog semantics on search, visible focus styles (to confirm), sr-only "(opens in a new tab)".
- NOT tested: screen-reader runs (NVDA/VoiceOver), full keyboard-only walkthroughs of every module, 200% zoom/reflow beyond 320 px width, cognitive accessibility with users.
- Keyboard check (Tab x 14-22 on Home, a course lesson, a DSA lesson): every stop showed a visible outline. On Home the Tab order is brand, search, Log in, Sign up, theme, Start learning, then the rig parts: the nine section tabs (Learn ... Tony) are never reached by Tab because the nav is a tablist with no selected tab on Home (LR-A11Y-001). On lesson pages only the selected section tab is in the Tab order (others by arrow keys). ArrowRight advances a lesson step. The step track is a focusable slider "Jump to a step".
- Dark theme (46 screens, 1440x900): same rule set; color-contrast drops to 26 nodes on 6 screens (lesson-java 11, llm-play 5, dsa 4+4); 2 clean screens.
- Mobile 390x844 light (46 screens): 19 clean screens; color-contrast 361; target-size 36 (home rig controls 15, SQL playground 6); aria-required-parent 36; button-name (critical) 32 nodes on 11 screens (see examples in data/axe_mobile_light.json); nested-interactive 18; label-content-name-mismatch 16.
- Scans performed: 138 (46 screens x desktop light, desktop dark, mobile light).
