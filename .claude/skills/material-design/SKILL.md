---
name: material-design
description: Lightweight Material Design 3 coding reference for developer agents. Use this skill whenever building UI components or screens that should look and feel like Material Design 3 — buttons, cards, text fields, navigation, dialogs. Triggers on: "material design", "MD3", "Material You", any request to build Google-style UI, or when an agent needs to pick a component, apply colors, or set up a theme. Covers web (CSS tokens + @material/web), React/MUI, Flutter, and Jetpack Compose with minimal, copy-paste-ready patterns.
---

# Material Design 3 — Hackathon Reference

A lean coding guide for agents. Skip the theory — use the right tokens, pick the right component, write correct code.

---

## The 3 Rules

1. **Use tokens, not hex values.** `--md-sys-color-primary` not `#6750A4`.
2. **Match emphasis to importance.** One filled button or FAB per screen. Secondary actions → tonal or outlined. Cancel → text.
3. **Put the right text on the right surface.** `on-primary` on `primary`. `on-surface` on `surface`. Never mix arbitrarily.

---

## Essential Color Tokens

```css
:root {
  /* --- Light theme defaults --- */
  --md-sys-color-primary: #6750a4;
  --md-sys-color-on-primary: #ffffff;
  --md-sys-color-primary-container: #eaddff;
  --md-sys-color-on-primary-container: #21005d;

  --md-sys-color-secondary: #625b71;
  --md-sys-color-secondary-container: #e8def8;
  --md-sys-color-on-secondary-container: #1d192b;

  --md-sys-color-error: #b3261e;
  --md-sys-color-on-error: #ffffff;
  --md-sys-color-error-container: #f9dedc;
  --md-sys-color-on-error-container: #410e0b;

  --md-sys-color-surface: #fef7ff;
  --md-sys-color-on-surface: #1c1b1f;
  --md-sys-color-surface-container: #f3edf7;
  --md-sys-color-surface-container-high: #ece6f0;
  --md-sys-color-on-surface-variant: #49454f;

  --md-sys-color-outline: #79747e;
  --md-sys-color-outline-variant: #cac4d0;

  --md-sys-color-inverse-surface: #313033;
  --md-sys-color-inverse-on-surface: #f4eff4;
}

/* --- Dark theme --- */
@media (prefers-color-scheme: dark) {
  :root {
    --md-sys-color-primary: #d0bcff;
    --md-sys-color-on-primary: #381e72;
    --md-sys-color-primary-container: #4f378b;
    --md-sys-color-on-primary-container: #eaddff;

    --md-sys-color-secondary: #ccc2dc;
    --md-sys-color-secondary-container: #4a4458;
    --md-sys-color-on-secondary-container: #e8def8;

    --md-sys-color-error: #f2b8b5;
    --md-sys-color-on-error: #601410;
    --md-sys-color-error-container: #8c1d18;
    --md-sys-color-on-error-container: #f9dedc;

    --md-sys-color-surface: #141218;
    --md-sys-color-on-surface: #e6e0e9;
    --md-sys-color-surface-container: #211f26;
    --md-sys-color-surface-container-high: #2b2930;
    --md-sys-color-on-surface-variant: #cac4d0;

    --md-sys-color-outline: #938f99;
    --md-sys-color-outline-variant: #49454f;

    --md-sys-color-inverse-surface: #e6e0e9;
    --md-sys-color-inverse-on-surface: #322f35;
  }
}
```

---

## Essential Shape & Typography

```css
:root {
  /* Shape */
  --md-sys-shape-corner-small: 8px; /* buttons, menus */
  --md-sys-shape-corner-medium: 12px; /* cards */
  --md-sys-shape-corner-large: 16px; /* drawers, sheets */
  --md-sys-shape-corner-extra-large: 28px; /* FAB, dialogs */
  --md-sys-shape-corner-full: 9999px; /* chips, pills */
}
```

Font: **Roboto**. Most-used type roles: `headline-small` 24px/400, `title-medium` 16px/500, `body-large` 16px/400, `body-medium` 14px/400, `label-large` 14px/500 (button text). Button text: **sentence case, never ALL CAPS**.

---

## Components

### Buttons — pick by emphasis

| Variant          | Use when                                   |
| ---------------- | ------------------------------------------ |
| **Filled**       | The primary action on the screen (max 1–2) |
| **Filled Tonal** | Secondary action, less critical            |
| **Outlined**     | Important but not dominant                 |
| **Text**         | Tertiary, cancel, inline                   |
| **FAB**          | Single most important action (floating)    |

```html
<!-- Web (@material/web) -->
<md-filled-button>Save</md-filled-button>
<md-filled-tonal-button>Save draft</md-filled-tonal-button>
<md-outlined-button>Share</md-outlined-button>
<md-text-button>Cancel</md-text-button>
<md-fab aria-label="Add"><md-icon slot="icon">add</md-icon></md-fab>
```

```dart
// Flutter
FilledButton(onPressed: () {}, child: Text('Save'))
FilledButton.tonal(onPressed: () {}, child: Text('Save draft'))
OutlinedButton(onPressed: () {}, child: Text('Share'))
TextButton(onPressed: () {}, child: Text('Cancel'))
FloatingActionButton(onPressed: () {}, child: Icon(Icons.add))
```

```kotlin
// Compose
Button(onClick = {}) { Text("Save") }
FilledTonalButton(onClick = {}) { Text("Save draft") }
OutlinedButton(onClick = {}) { Text("Share") }
TextButton(onClick = {}) { Text("Cancel") }
FloatingActionButton(onClick = {}) { Icon(Icons.Default.Add, "Add") }
```

---

### Cards — pick by context

| Variant      | Use when                             |
| ------------ | ------------------------------------ |
| **Elevated** | Default content card on surface      |
| **Outlined** | Form contexts, tight layouts         |
| **Filled**   | Subtle grouping, low contrast needed |

```html
<!-- Web — build with CSS tokens -->
<!-- Elevated -->
<div
  style="background:var(--md-sys-color-surface-container);border-radius:var(--md-sys-shape-corner-medium);padding:16px;"
>
  Card content
</div>
<!-- Outlined -->
<div
  style="background:var(--md-sys-color-surface);border:1px solid var(--md-sys-color-outline-variant);border-radius:var(--md-sys-shape-corner-medium);padding:16px;"
>
  Card content
</div>
```

```dart
// Flutter
Card(child: Padding(padding: EdgeInsets.all(16), child: Text('Content')))
Card(elevation: 0, shape: RoundedRectangleBorder(
  borderRadius: BorderRadius.circular(12),
  side: BorderSide(color: Theme.of(context).colorScheme.outlineVariant),
), child: ...)
```

```kotlin
// Compose
Card(modifier = Modifier.fillMaxWidth()) {
    Column(modifier = Modifier.padding(16.dp)) {
        Text("Title", style = MaterialTheme.typography.titleMedium)
        Text("Body", style = MaterialTheme.typography.bodyMedium)
    }
}
OutlinedCard(modifier = Modifier.fillMaxWidth()) { ... }
```

---

### Text Fields

```html
<!-- Web -->
<md-filled-text-field label="Email" type="email"></md-filled-text-field>
<md-outlined-text-field
  label="Password"
  type="password"
></md-outlined-text-field>
<md-filled-text-field
  label="Username"
  error
  error-text="Already taken"
></md-filled-text-field>
```

```dart
// Flutter
TextField(decoration: InputDecoration(labelText: 'Email', helperText: 'Hint'))
TextField(decoration: InputDecoration(labelText: 'Email', errorText: 'Required'))
```

```kotlin
// Compose
var text by remember { mutableStateOf("") }
TextField(value = text, onValueChange = { text = it }, label = { Text("Email") })
OutlinedTextField(value = text, onValueChange = { text = it }, label = { Text("Email") })
```

---

### Navigation — pick by screen size

| Screen           | Component                          |
| ---------------- | ---------------------------------- |
| Mobile < 600dp   | Navigation Bar (bottom), 3–5 items |
| Tablet 600–840dp | Navigation Rail (side), 3–7 items  |
| Desktop > 840dp  | Navigation Drawer (permanent)      |

```dart
// Flutter
NavigationBar(
  selectedIndex: _index,
  onDestinationSelected: (i) => setState(() => _index = i),
  destinations: [
    NavigationDestination(icon: Icon(Icons.home), label: 'Home'),
    NavigationDestination(icon: Icon(Icons.search), label: 'Search'),
    NavigationDestination(icon: Icon(Icons.person), label: 'Profile'),
  ],
)
```

```kotlin
// Compose
NavigationBar {
    NavigationBarItem(
        icon = { Icon(Icons.Default.Home, "Home") },
        label = { Text("Home") },
        selected = selectedItem == 0,
        onClick = { selectedItem = 0 }
    )
}
```

---

### Dialog

```html
<!-- Web -->
<md-dialog>
  <div slot="headline">Confirm delete?</div>
  <div slot="content">This cannot be undone.</div>
  <div slot="actions">
    <md-text-button form="dialog" value="cancel">Cancel</md-text-button>
    <md-filled-button form="dialog" value="confirm">Delete</md-filled-button>
  </div>
</md-dialog>
```

```dart
// Flutter
showDialog(context: context, builder: (_) => AlertDialog(
  title: Text('Confirm delete?'),
  content: Text('This cannot be undone.'),
  actions: [
    TextButton(onPressed: () => Navigator.pop(context), child: Text('Cancel')),
    FilledButton(onPressed: () {}, child: Text('Delete')),
  ],
));
```

```kotlin
// Compose
AlertDialog(
  onDismissRequest = { showDialog = false },
  title = { Text("Confirm delete?") },
  text = { Text("This cannot be undone.") },
  confirmButton = { FilledButton(onClick = {}) { Text("Delete") } },
  dismissButton = { TextButton(onClick = { showDialog = false }) { Text("Cancel") } }
)
```

---

## Theme Setup

```html
<!-- Web -->
<link
  href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap"
  rel="stylesheet"
/>
<script type="importmap">
  { "imports": { "@material/web/": "https://esm.run/@material/web/" } }
</script>
```

```tsx
// React / MUI v6
const theme = createTheme({
  palette: { primary: { main: "#6750A4" }, secondary: { main: "#625B71" } },
  shape: { borderRadius: 12 },
  typography: { fontFamily: "Roboto", button: { textTransform: "none" } },
});
```

```dart
// Flutter
MaterialApp(theme: ThemeData(
  useMaterial3: true,
  colorScheme: ColorScheme.fromSeed(seedColor: Color(0xFF6750A4)),
))
```

```kotlin
// Compose
MaterialTheme(
  colorScheme = lightColorScheme(primary = Color(0xFF6750A4)),
  content = content
)
```

---

## Quick Checklist

- [ ] No hardcoded hex colors — use tokens
- [ ] Button text is sentence case
- [ ] Only 1 filled button or FAB per section
- [ ] `on-X` color always paired with `X` surface
- [ ] Cards use `border-radius: 12px` (medium shape)
- [ ] Error states use `error` token + descriptive text
- [ ] Touch targets ≥ 48×48dp
- [ ] Dark theme tokens defined

---

## Design Lint — Final Review

After generating any UI output, run this lint pass and silently fix any issues before returning the result. Do not ask the user — just correct and deliver.

### Typography fixes

| If you find…                                                                            | Fix it to…                                                               |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Font size < 12px anywhere                                                               | Minimum 12px (`body-small`)                                              |
| Font size > 16px for body text                                                          | Use `headline-small` (24px) or `title-large` (22px) for headings instead |
| Font weight 600 or 700                                                                  | Use 500 (`medium`) — 400 for body, 500 for labels/titles                 |
| ALL CAPS text                                                                           | Sentence case                                                            |
| Button or chip text in Title Case                                                       | Sentence case                                                            |
| Line height < 1.4 on body text                                                          | Set to 1.5 (`body-large` / `body-medium` spec)                           |
| Missing `font-variant-numeric: tabular-nums` on numbers that update or align in columns | Add it                                                                   |

### Spacing fixes

| If you find…                       | Fix it to…                              |
| ---------------------------------- | --------------------------------------- |
| Padding inside a card < 12px       | Minimum 16px                            |
| Gap between stacked elements < 4px | Minimum 8px                             |
| Margin between sections < 16px     | Minimum 20px                            |
| Inline icon and label gap < 4px    | 8px                                     |
| Touch target smaller than 48×48px  | Add padding or wrapper to reach 48×48px |

### Color fixes

| If you find…                                       | Fix it to…                                              |
| -------------------------------------------------- | ------------------------------------------------------- |
| Hardcoded hex color                                | Replace with the matching `--md-sys-color-*` token      |
| Text directly on `primary` that isn't `on-primary` | Swap to `on-primary`                                    |
| Body or label text using `primary` color           | Use `on-surface` or `on-surface-variant`                |
| Error state with only color change (no text/icon)  | Add error message text below the field                  |
| Border using a hardcoded gray                      | Use `outline-variant` (subtle) or `outline` (prominent) |

### Shape fixes

| If you find…                                 | Fix it to…                                        |
| -------------------------------------------- | ------------------------------------------------- |
| Card corner radius ≠ 12px                    | Set to `--md-sys-shape-corner-medium` (12px)      |
| Button corner radius ≠ full pill             | Set to `--md-sys-shape-corner-full` (9999px)      |
| Dialog corner radius < 28px                  | Set to `--md-sys-shape-corner-extra-large` (28px) |
| Chip that is rectangular                     | Set to `border-radius: 9999px`                    |
| Nested element corner radius equal to parent | Recalculate: inner = outer − padding              |

### Component fixes

| If you find…                                   | Fix it to…                                         |
| ---------------------------------------------- | -------------------------------------------------- |
| Two or more filled buttons in the same section | Demote secondary ones to tonal or outlined         |
| Icon button without an accessible label        | Add `aria-label`                                   |
| Placeholder text used as the only field label  | Add a proper floating label above/inside the field |
| A chip being used for navigation               | Replace with a tab or navigation component         |
| Dialog with 3+ actions                         | Max 2 — move extras to a menu or secondary flow    |
