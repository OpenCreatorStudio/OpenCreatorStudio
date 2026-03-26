# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

- `npm start` — Dev server on http://localhost:4200
- `npm run build` — Production build
- `npm run watch` — Build with file watching (development config)
- `npm run prettier` — Format code with Prettier

## Architecture

This is an **Angular 21** standalone-component application for AI-powered image generation. It supports multiple AI providers (Google Gemini, OpenAI) and persists data locally via IndexedDB.

### Key Patterns

- **No global store** — State lives in component signals and services. No NgRx.
- **Signal-based forms** — Uses `form()` / `FormField` from `@angular/forms/signals`.
- **IndexedDB persistence** — Two databases via the `idb` library:
  - `open-creator-studio-data`: prompt records, user media metadata (in `DataStorageService`)
  - `open-creator-studio-media`: binary blobs (in `MediaStorageService`)
- **Multi-provider image generation** — `ModelRouterService` dispatches to `GeminiImageService` or `OpenaiImageService` based on selected model. Both implement `ImageGenerationProvider`.
- **Lazy-loaded routes** — Defined in `app.routes.ts`. `/` redirects to `/create`. Route data carries `promptType` to configure the create page for different generation modes.

### Directory Layout

```
src/app/
├── pages/create/           # Main page — orchestrates forms + gallery
│   ├── forms/              # Feature-specific generation forms
│   └── gallery-history/    # Prompt history with generated images
├── pages/home/             # Home/landing page
├── shared-components/      # Reusable UI (media-grid, toolbar, model-provider-select, etc.)
├── services/               # Business logic
│   ├── image-generation/   # Provider pattern: model-router → gemini/openai services
│   ├── data-storage.service.ts   # IndexedDB for prompts/media metadata
│   ├── media-storage.service.ts  # IndexedDB for blob storage
│   └── user-media-upload.service.ts
├── app.routes.ts
├── app.config.ts
└── app.ts                  # Root component
```

### Styling

- **Angular Material 3** with custom theme (rose primary, red tertiary)
- **SCSS** — Variables in `src/app/_variables.scss`, global styles in `src/styles.scss`
- SCSS include path is `src/app` (configured in angular.json), so shared SCSS can be imported without relative paths

### Component Prefix

All components use the `app` prefix.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `computed()` for derived state
- Set `changeDetection: ChangeDetectionStrategy.OnPush` in `@Component` decorator
- Prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Use the `inject()` function instead of constructor injection

## Important

- Never use inline templates / styles. Always use external template files (`templateUrl`).
- Avoid complexity. Find the simplest solution for a problem that works and is maintainable. Avoid over-engineering. Avoid too much css.
