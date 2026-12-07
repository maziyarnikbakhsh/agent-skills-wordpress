# Component catalogue

All markup must sit inside `<div class="wpui">`. Live versions: `examples/index.html`.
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

## Theming

Override tokens on `.wpui` (e.g. `--wpui-radius: 2px`). `--wpui-primary` defaults to `--wp-admin-theme-color`, so the kit follows the user's admin color scheme automatically.
