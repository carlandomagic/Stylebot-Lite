## Version 2.0.2 (December 2026)

- Replace the oversized font picker with a simple editable font-family field.
- Remove font previews, installed-font detection, category browsing, autocomplete and recent-font tracking while retaining automatic Google Fonts imports.

## Version 2.0.1 (December 2026)

- Prevent malformed saved URL regular expressions from interrupting style matching.
- Restore page layout styles safely when the docked editor releases reserved space, preserving page-authored changes.
- Recover the style-saving queue after a failed storage write so later edits can still save.
- Handle unavailable tabs and content-script loading failures without unhandled errors or leaving the page hidden.
- Reject unsuccessful HTTP responses when checking Google Fonts or loading imported CSS.

## Version 1.0.9 (December 2026)

- Tighten Basic tab control spacing so Border and Effects options remain readable in narrow editor panels.
- Make the docked editor sit flush against the left or right screen edge while retaining its vertical inset.

