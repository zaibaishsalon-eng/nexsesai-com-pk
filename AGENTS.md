# Architecture Rules

- Keep primary public destinations in `MainNavigation` so landing and workspace navigation remain consistent.
- Manage appearance through the global ThemeProvider and theme registry, with local selection taking precedence over profile defaults, so themes persist and apply consistently across pages.
- Render live theme effects in one noninteractive canvas beneath the application, capped at 24 FPS and 1.5 device pixel ratio, pausing when hidden or reduced motion is requested, to protect readability and performance.