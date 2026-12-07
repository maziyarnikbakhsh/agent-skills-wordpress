# Component catalogue

All markup must sit inside `<div class="wpui">`. Live versions: `examples/app.html` (full plugin page) and `examples/index.html` (every component).
Every component is native HTML first; `wpui.js` only enhances. Without JS the forms still submit.

## Layout

```html
<div class="wrap"><div class="wpui">
  <header class="wpui-header">
    <h1>Title</h1>
    <div class="wpui-header__actions"><a class="wpui-btn wpui-btn--primary" href="…">Add new</a></div>
  </header>
  <section class="wpui-card">
    <div class="wpui-card__head"><h2>Section</h2></div>
    <div class="wpui-card__body">…</div>
    <div class="wpui-card__foot">…buttons…</div>
  </section>
</div></div>
```

Helpers: `.wpui-grid` (auto-fit cards), `.wpui-row` (inline flex, wraps), `.wpui-stack` (vertical gap), `.wpui-sr-only`.

## App shell (multi-section plugin page)

Order on screen: **notices → plugin header → sidebar + content**.

```html
<div class="wrap wpui-wrap">
  <hr class="wp-header-end">  <!-- WordPress moves core/other plugins' notices right here -->
  <div class="wpui" data-scheme="light">

    <div class="wpui-notices">  <!-- this plugin's own notices -->
      <div class="wpui-notice wpui-notice--warning" role="status">
        <svg class="wpui-icon wpui-notice__icon" …></svg><p>License expires in 7 days.</p>
        <a class="wpui-btn wpui-btn--sm" href="…">Renew</a>
        <button type="button" class="wpui-notice__close" aria-label="Dismiss">×</button>
      </div>
    </div>

    <header class="wpui-appbar">
      <div class="wpui-brand">
        <span class="wpui-brand__logo" aria-hidden="true">SN</span>   <!-- or <img src="logo.svg" alt=""> -->
        <div class="wpui-brand__text">
          <h1 class="wpui-brand__name">Smart Notify
            <span class="wpui-badge wpui-badge--primary wpui-badge--plain wpui-version">v1.2.0</span></h1>
          <p class="wpui-brand__by">by <a href="https://…">Developer name</a></p>
        </div>
      </div>
      <div class="wpui-appbar__actions">
        <a class="wpui-btn wpui-btn--ghost" href="…">Docs</a>
        <button type="button" class="wpui-btn wpui-btn--icon" data-wpui-scheme-toggle aria-label="Dark mode">…moon…</button>
      </div>
    </header>

    <div class="wpui-app">
      <aside class="wpui-sidebar">
        <nav class="wpui-sidenav" data-wpui-tabs data-wpui-hash aria-label="Plugin sections">
          <div class="wpui-sidenav__group">Settings</div>
          <button type="button" class="wpui-sidenav__item" aria-controls="general"><svg class="wpui-icon" …></svg><span>General</span></button>
          <button type="button" class="wpui-sidenav__item" aria-controls="customers">…<span class="wpui-sidenav__count">57</span></button>
        </nav>
        <div class="wpui-sidenav__footer">…optional upsell / help card…</div>
      </aside>
      <div class="wpui-app__content">
        <section class="wpui-tabpanel" id="general">
          <div class="wpui-page-head">
            <div class="wpui-page-head__text"><h2>General</h2><p>Description.</p></div>
            <div class="wpui-page-head__actions">…</div>
          </div>
          …cards…
        </section>
        <section class="wpui-tabpanel" id="customers" hidden>…</section>
      </div>
    </div>
  </div>
</div>
```

- **Why `<hr class="wp-header-end">`:** WordPress's `common.js` moves every `.notice` / `.updated` / `.error` to just after `.wp-header-end` (or after the first `h1`/`h2` when it is missing). Putting it first in `.wrap` keeps all notices above the plugin header. The kit restyles those core notices lightly (rounded, soft shadow) on the plugin's own screens.
- **Version:** `.wpui-version` keeps `v1.2.0` LTR inside RTL text. Print it from the plugin header constant, not a hard-coded string.
- **Sidebar, client mode** (above): all sections are in the page; `data-wpui-tabs` turns it into a vertical tablist (↑/↓, Home/End), `data-wpui-hash` keeps `#section` in the URL so reloads and links (`admin.php?page=x#customers`) open the right section.
- **Sidebar, server mode:** use links instead of buttons and drop `data-wpui-tabs`:
  `<a class="wpui-sidenav__item" href="admin.php?page=smart-notify&section=customers" aria-current="page">`. Render only the current section. Better for heavy sections or ones with their own forms.
- **Responsive:** under 960px the sidebar becomes a horizontal, scrollable strip (groups and footer hidden) and the active item is scrolled into view.
- Only one `<h1>` on the page (the plugin name); section titles are `<h2>`.

## Buttons

`.wpui-btn` + one of `--primary`, `--danger`, `--ghost`; sizes `--sm`, `--icon` (needs `aria-label`). Disabled: `disabled` attribute (or `aria-disabled="true"` on links).

## Fields

```html
<div class="wpui-field">                       <!-- stacked -->
<div class="wpui-field wpui-field--row">       <!-- label column + control column, stacks < 782px -->
  <label class="wpui-label" for="x">Label <span class="wpui-required" aria-hidden="true">*</span></label>
  <div class="wpui-control">
    <input class="wpui-input wpui-input--md" id="x" aria-describedby="x-help">
    <p class="wpui-help" id="x-help">Help text.</p>
  </div>
</div>
```

- Inputs: `.wpui-input` (+ `--sm` 120px, `--md` 320px), `.wpui-textarea`, `.wpui-select`.
- Error: `aria-invalid="true"` on the control + `<p class="wpui-error-text" id="…">` referenced by `aria-describedby`.
- Prefix/suffix: `.wpui-input-group` > `.wpui-input` + `.wpui-input-group__addon`.
- LTR-only values: add `.wpui-ltr` and `dir="ltr"`.

## Toggle switch

```html
<label class="wpui-switch-label">
  <input type="checkbox" role="switch" class="wpui-switch" name="opt[enabled]" value="1" checked>
  <span>Enable feature</span>
</label>
```

Switch list (label + description, switch on the end side):

```html
<div class="wpui-switch-row">
  <label for="s1"><strong>Page cache</strong><span class="wpui-help">Description</span></label>
  <input type="checkbox" role="switch" class="wpui-switch" id="s1" name="opt[cache]" value="1">
</div>
```

It is a real checkbox: unchecked boxes are not submitted, so add `<input type="hidden" name="opt[cache]" value="0">` **before** it, or treat a missing key as `false` in sanitize.

## Multi-select (chips + search)

```html
<label class="wpui-label" for="roles">Roles</label>
<select class="wpui-multiselect" id="roles" name="opt[roles][]" multiple
        data-placeholder="Choose roles…"   <!-- optional -->
        data-actions                       <!-- optional: "Select all / Clear" row -->
        data-max="3">                      <!-- optional: selection limit -->
  <optgroup label="Core"><option value="post" selected>Post</option>…</optgroup>
</select>
```

- The native `<select>` stays in the DOM (hidden) and is what gets submitted. `change` events fire on it, so other code can listen as usual.
- If code changes the selection programmatically: `select.dispatchEvent(new Event('wpui:sync'))`.
- ARIA: input is `role="combobox"` with `aria-controls` → `role="listbox" aria-multiselectable="true"`, `aria-activedescendant` tracks the highlighted option. The `<label for>` is re-pointed to the search box.
- Keys: ↓/↑ move, Enter toggles, Esc closes, Backspace (empty search) removes the last chip.
- For hundreds of remote options (users, products), load options via REST/AJAX and re-render the `<option>` list, then dispatch `wpui:sync`.

## Checkbox / radio groups

```html
<fieldset class="wpui-field"><legend class="wpui-label">Channels</legend>
  <div class="wpui-choices">            <!-- or wpui-choices wpui-choices--inline -->
    <label class="wpui-check"><input type="checkbox" name="opt[ch][]" value="email"> Email</label>
  </div>
</fieldset>
```

## Segmented control (radio group)

```html
<span class="wpui-label" id="freq-l">Frequency</span>
<div class="wpui-segmented" role="radiogroup" aria-labelledby="freq-l">
  <input type="radio" name="opt[freq]" id="fq-d" value="daily"><label for="fq-d">Daily</label>
  <input type="radio" name="opt[freq]" id="fq-w" value="weekly" checked><label for="fq-w">Weekly</label>
</div>
```

## Tabs

```html
<div class="wpui-tabs" data-wpui-tabs data-wpui-hash aria-label="Settings sections">
  <button type="button" class="wpui-tab" id="tab-general" aria-controls="general">General</button>
  <button type="button" class="wpui-tab" id="tab-adv" aria-controls="advanced">Advanced</button>
</div>
<div class="wpui-tabpanel" id="general">…</div>
<div class="wpui-tabpanel" id="advanced" hidden>…</div>
```

- `data-wpui-hash` keeps the active tab in `location.hash` and restores it on load. The browser does not send the hash in the Referer, so after saving through options.php you land on the first tab; to keep the tab, add a hidden `_wp_http_referer`-style field or switch to server-rendered tabs.
- Server-rendered alternative: separate URLs (`?page=x&tab=advanced`) with `<a class="wpui-tab" aria-selected="true">` links — use this when tabs are separate forms or heavy.
- Event: `wpui:tab` bubbles with `detail.panel`.

## Notices & badges

```html
<div class="wpui-notice wpui-notice--success" role="status"><p>Saved.</p>
  <button type="button" class="wpui-notice__close" aria-label="Dismiss">×</button></div>
<span class="wpui-badge wpui-badge--success">Active</span>   <!-- success | warning | danger | info | (neutral) -->
```

Errors use `role="alert"`. To display Settings API messages in this style, loop `get_settings_errors( 'my_option' )` instead of calling `settings_errors()`.

## Modal

```html
<button type="button" class="wpui-btn" data-wpui-open="confirm">Delete</button>
<dialog class="wpui-modal" id="confirm" aria-labelledby="confirm-title"><form method="dialog">
  <div class="wpui-modal__head"><h2 id="confirm-title">Delete?</h2></div>
  <div class="wpui-modal__body">…</div>
  <div class="wpui-modal__foot">
    <button type="button" class="wpui-btn wpui-btn--ghost" data-wpui-close>Cancel</button>
    <button class="wpui-btn wpui-btn--danger" value="confirm">Delete</button>
  </div>
</form></dialog>
```

Native `<dialog>` gives focus trapping, Esc to close and a backdrop. Read the result from `dialog.returnValue` in a `close` listener. Focus returns to the opener.

## Empty state

`<div class="wpui-empty"><h3>No items</h3><p>…</p><a class="wpui-btn wpui-btn--primary">Create</a></div>`

## Stat cards, avatars, skeleton

```html
<div class="wpui-stats">
  <div class="wpui-stat">
    <div class="wpui-stat__label">Messages sent</div>
    <div class="wpui-stat__value">12,480</div>
    <div class="wpui-stat__delta is-up">↑ 12.5% <span>vs last month</span></div>   <!-- is-up | is-down -->
  </div>
  <div class="wpui-stat" aria-busy="true"><span class="wpui-skeleton" style="width:60%;height:28px"></span></div>
</div>
<div class="wpui-person"><span class="wpui-avatar" style="--h:210" aria-hidden="true">SA</span><div>…name / email…</div></div>
```

`--h` is the avatar hue (0–360); derive it from the user ID for a stable color. Use `<img>` inside `.wpui-avatar` for real photos (`get_avatar_url()`).

## Toasts

- JS: `WPUI.toast( 'Saved.', { type: 'success' | 'error' | 'info', timeout: 3500 } )`.
- From PHP after a redirect: print `<div data-wpui-toast="success" hidden><?php echo esc_html( $msg ); ?></div>` inside `.wpui`; it is shown once on load and removed.
- Toasts are announced politely (`role="status"`). Keep errors that need action as notices, not toasts.

## Unsaved-changes bar

```html
<form action="options.php" method="post" data-wpui-dirty>
  …fields / sections…
  <div class="wpui-savebar" hidden>
    <span class="wpui-savebar__text">Unsaved changes</span>
    <button type="reset" class="wpui-btn wpui-btn--ghost">Discard</button>
    <button type="submit" class="wpui-btn wpui-btn--primary">Save changes</button>
  </div>
</form>
```

Appears on the first `input`/`change`, hides on reset/submit, and warns before leaving the page (`data-wpui-dirty="nowarn"` to disable). Mark controls that are not settings (search boxes, filters) with `data-wpui-ignore-dirty` on them or a wrapper. When the sidebar shows a section outside the form, the bar hides automatically.

## Theming

- Tokens live on `.wpui` (`--wpui-primary`, `--wpui-radius`, `--wpui-font`, …); override them in your own CSS.
- `data-accent="admin"` on `.wpui` uses the user's admin color scheme (`--wp-admin-theme-color`) instead of the default indigo.
- `data-scheme="light" | "dark" | "auto"` on `.wpui`. A `[data-wpui-scheme-toggle]` button switches light/dark and remembers it in `localStorage` (`wpui-scheme`); to sync across devices, also save it to user meta via REST/AJAX and print it server-side.
- Fonts: Inter (Latin) and Vazirmatn (Persian) are referenced by name only — bundle them in the plugin (see `rtl-ltr.md`); otherwise system fonts are used.
