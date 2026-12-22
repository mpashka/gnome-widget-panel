# Gnome Action widget

A panel button that runs a configurable GNOME shell action — windows overview,
all applications or show-desktop. Formerly the "Activities" button, whose id
still resolves via an alias. Back to the [plugins index](../index.md).

- [`README.md`](README.md) — widget behaviour: the three actions, backward compatibility with `activities`, why there is no workspaces-only action, and the options.
- [`index.ts`](index.ts) — plugin entrypoint; builds the `St.Button` and wires the click to the selected action in a guarded switch.
- [`prefs.ts`](prefs.ts) — per-widget settings UI: an `Adw.ComboRow` for `action`, an icon-picker row for `icon` and an `Adw.EntryRow` for `text`.
