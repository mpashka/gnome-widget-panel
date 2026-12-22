// @ts-nocheck
// @tag:presets
//
// The "Preset" group of the preferences window. A module of its own so that
// tests/prefs/ can build it outside the preferences process.

import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';

import {
    NO_PRESET,
    activatePreset,
    choosePresetForMonitors,
    deleteStoredPreset,
    loadPresetStore,
    renameStoredPreset,
    restorePresetStore,
    saveAsNewPreset,
} from './presetStore.js';
import {presetForMonitors} from './presets.js';


// First on the page: everything below it is saved into the active preset,
// so which one that is must be visible before anything is changed.
export function addPresetGroup(page, window, settings) {
    const group = new Adw.PreferencesGroup({
        title: 'Preset',
        description:
            'Changes below are saved into the active preset. Switch ' +
            'presets here or from the panel handle’s menu.',
    });
    page.add(group);

    let rows = [];
    let syncing = false;
    const rebuild = () => {
        for (const row of rows)
            group.remove(row);
        rows = [];
        const store = loadPresetStore(settings);
        const entries = [{id: NO_PRESET, name: 'No preset'}, ...store.presets];

        const activeRow = new Adw.ComboRow({
            title: 'Active preset',
            model: Gtk.StringList.new(entries.map(e => e.name)),
        });
        syncing = true;
        activeRow.selected = Math.max(
            0,
            entries.findIndex(e => e.id === store.active)
        );
        syncing = false;
        activeRow.connect('notify::selected', () => {
            if (syncing)
                return;
            const entry = entries[activeRow.selected];
            if (entry)
                activatePreset(settings, entry.id);
        });
        rows.push(activeRow);

        const monitors = settings.get_string('monitor-set');
        if (monitors && store.presets.length > 0)
            rows.push(monitorsRow(settings, store, monitors));

        for (const preset of store.presets)
            rows.push(presetRow(window, settings, preset));

        const addRow = new Adw.ButtonRow({
            title: 'New preset from current',
            start_icon_name: 'list-add-symbolic',
        });
        addRow.connect('activated', () => saveAsNewPreset(settings));
        rows.push(addRow);

        for (const row of rows)
            group.add(row);
    };
    rebuild();

    const changedIds = ['presets', 'monitor-set'].map(key =>
        settings.connect(`changed::${key}`, rebuild)
    );
    group.connect('destroy', () =>
        changedIds.forEach(id => settings.disconnect(id))
    );
}


// The monitors connected now, and the preset they switch on.
function monitorsRow(settings, store, monitors) {
    const entries = [{id: NO_PRESET, name: 'Not chosen'}, ...store.presets];
    const bound = presetForMonitors(store, monitors);
    const row = new Adw.ComboRow({
        title: 'Preset for these monitors',
        subtitle: monitors,
        model: Gtk.StringList.new(entries.map(e => e.name)),
        selected: entries.findIndex(e => e.id === (bound?.id ?? NO_PRESET)),
    });
    row.connect('notify::selected', () =>
        choosePresetForMonitors(settings, entries[row.selected].id, monitors)
    );
    return row;
}


function presetRow(window, settings, preset) {
    const row = new Adw.EntryRow({
        title: preset.monitors.length
            ? `Name — switches on with ${preset.monitors.join(', ')}`
            : 'Name',
        text: preset.name,
        show_apply_button: true,
    });
    row.connect('apply', () => {
        const name = row.text.trim();
        if (name && name !== preset.name)
            renameStoredPreset(settings, preset.id, name);
    });
    const deleteButton = new Gtk.Button({
        icon_name: 'user-trash-symbolic',
        tooltip_text: 'Delete preset',
        valign: Gtk.Align.CENTER,
        css_classes: ['flat'],
    });
    deleteButton.connect('clicked', () => {
        const before = deleteStoredPreset(settings, preset.id);
        const toast = new Adw.Toast({
            title: `Preset “${preset.name}” deleted`,
            button_label: 'Undo',
        });
        toast.connect('button-clicked', () => restorePresetStore(settings, before));
        window.add_toast(toast);
    });
    row.add_suffix(deleteButton);
    return row;
}
