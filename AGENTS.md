# Site design

- Treat visual changes as design system changes. Start with the [design system](README.md#design-system), shared tokens and React components. Apply a change once to the shared pattern and check every place that uses it. Avoid page-specific overrides for shared elements.
- Keep the header visually identical across pages. Use the current portrait with the RSS and appearance controls. Social links belong under the homepage bio.
- When changing layout, verify both themes at phone and desktop widths. Use the build and browser checks in the README, and extend them for new shared behavior.
