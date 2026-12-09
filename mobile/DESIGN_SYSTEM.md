# Shrota mobile design system

Version 2 look: black top bar, orange (`#F26722`) only where something is tappable or active, dark theme only.
Font: Mukta (English and Marathi). Everything lives in two places:

| Where | What |
|-------|------|
| `src/theme/tokens.ts` | Colour, type, spacing, radius, size, shadow, motion. The only place a number or hex value is written. |
| `src/ui/` | Every shared component. One import: `import { Screen, Text, Button, BookCard } from '../ui'`. |

See every component on a device: debug build, then `adb shell am start -a android.intent.action.VIEW -d shrota://dev/gallery`.

## Rules

1. **Reuse before you build.** Look in `src/ui/index.ts` first. Need a variation? Add a prop to the existing component, do not make a sibling. (There is exactly one `BookCard`, one `Button`, one `TextField`.)
2. **No raw values in screens or components.** No hex colours, no font sizes, no magic spacing: use `Text variant=...`, `color`, `space`, `radius`, `size` from `src/theme`. `npm run check:design` enforces this inside `src/ui` and reports what is left in screens.
3. **Text is always `<Text>`** with a `variant` chosen by meaning (title, body, caption), never by size.
4. **Every screen is `<Screen header={...}>`**. It handles the dark background, status bar, black header and the bottom padding for the floating tab bar and mini player.
5. **Orange means "you can tap this" or "this is active".** One primary `Button` per view. Everything else is `outline` or `secondary`.
6. **Badges come from one rule:** `<BookTags>` / `bookTagKind`. With the `payments` flag off no Free / Prime / Subscriber / Owned badge is shown anywhere. Never pick a `Tag` by hand for a book.
7. **Accessibility is built in, keep it:** tappable things are at least 44 px, icon-only buttons need a `label`, `Text` caps font scaling at 1.3x.
8. **Lists of the same thing use the same component:** books are `BookCard` (rails and grids) or `BookRow` (lists); authors, narrators and publishers are `PersonCard`; settings and menus are `ListGroup` + `ListRow`.
9. **Loading, empty and error states are components** (`Skeleton`, `EmptyState`, `ErrorState`): every list screen needs all three.

## Adding something new

1. Is it really missing, or is it a new prop? (Most of the time it is a prop.)
2. Put it in `src/ui`, build it only from tokens and existing components, export it from `index.ts`.
3. Add it to `DesignGalleryScreen` so it can be seen and checked.

## Legacy

`useTheme().colors` and `src/theme/colors.ts` remain only so old screens keep working while they are moved over. They now return the new palette. Delete them once no screen reads them. Old card components in `src/components/cards`, `AudioBookCard`, `ExploreCard`, `Carousel` and `DefaultBookCover` are replaced by `BookCard`, `BookRow`, `RailSection` and `Cover`; remove each as the last screen using it is migrated.
