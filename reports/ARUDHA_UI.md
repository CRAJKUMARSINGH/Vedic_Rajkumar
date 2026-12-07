# ARUDHA_UI.md — Arudha Surface Lighthouse Audit

## Status: Pending

Lighthouse mobile audit must be run from a Node-capable terminal after the
arudha chart sections are built:

```bash
VITE_ARUDHA_IMAGE_AXIS=true npm run build
npx lighthouse http://localhost:4173/jaimini --form-factor=mobile --output=json
```

## Budget

Performance ≥ 90. No regression from pre-arudha Jaimini page baseline.

## Record results here when run

| Run date | Performance | Accessibility | Best Practices | Notes |
|----------|-------------|---------------|----------------|-------|
| (pending) | — | — | — | Flag on, arudha sections visible |
