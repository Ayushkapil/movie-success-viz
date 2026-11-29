# Future ideas (out of scope for the build)

Anything beyond the five fixed views goes here instead of into the site.

## Ideas

- **Director effect:** does a director's track record predict a film's success?
- **World map of box office:** where films earn their revenue.
- **Build-your-own-chart:** let readers pick encodings and see how the story changes.
- **Cross-view genre linking:** select a genre once and highlight it in views 01, 03,
  and 05. This was the Phase 5 stretch goal and was not built.

## Deferred from the build

- **Linting.** There is no ESLint setup; TypeScript in strict mode is the only static
  check. Adding ESLint means new dev dependencies, so it needs the team's go-ahead.
- **View 04 as SVG.** The ranking chart is drawn in HTML, so `npm run figures` exports it
  as PNG only. An SVG version would need the chart redrawn in SVG.
- **Differences from the brief.** `docs/METHODS.md` section 9 lists where the code and the
  brief disagree. The team should either accept each one or have the code changed.
