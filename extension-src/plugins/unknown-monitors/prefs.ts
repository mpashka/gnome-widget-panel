// @ts-nocheck
// @tag:widget-unknown-monitors

import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';

const CHOICES = [
    {id: 'ask', label: 'Show a question mark'},
    {id: 'no-preset', label: 'Switch to No preset'},
];


export function fillWidgetPreferences({window, options, save}) {
    const page = new Adw.PreferencesPage({
        title: 'Unknown monitors',
        icon_name: 'dialog-question-symbolic',
    });
    window.add(page);

    const group = new Adw.PreferencesGroup({
        title: 'Monitors without a preset',
        description:
            'What to do when monitors are connected that no preset is chosen '
            + 'for. With the question mark the current preset stays; click the '
            + 'mark to choose a preset for these monitors.',
    });
    page.add(group);

    const row = new Adw.ComboRow({
        title: 'When they appear',
        model: Gtk.StringList.new(CHOICES.map(choice => choice.label)),
        selected: Math.max(
            0,
            CHOICES.findIndex(choice => choice.id === options?.onUnknown)
        ),
    });
    row.connect('notify::selected', () =>
        save({...options, onUnknown: CHOICES[row.selected].id})
    );
    group.add(row);
}
