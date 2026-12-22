// @ts-nocheck
// @tag:widget-app-notifications
//
// Turns an item's icon properties into a GIcon for an St.Icon.

import Cogl from 'gi://Cogl';
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import St from 'gi://St';

import {isCancelled} from './sniHost.js';
import {
    chooseIcon,
    pickPixmap,
    pickThemedIconFile,
    pixmapComplete,
    themedIconFileNames,
} from './sniPixmap.js';

Gio._promisify(Gio.File.prototype, 'query_info_async', 'query_info_finish');
Gio._promisify(Gio.File.prototype, 'enumerate_children_async', 'enumerate_children_finish');
Gio._promisify(Gio.FileEnumerator.prototype, 'next_files_async', 'next_files_finish');
Gio._promisify(Gio.FileEnumerator.prototype, 'close_async', 'close_finish');

// Theme directories are shallow (`hicolor/22x22/apps/x.png`); the bounds keep a
// mistaken `IconThemePath` such as `/` from walking the disk.
const THEME_SEARCH_DEPTH = 4;
const THEME_SEARCH_MAX_DIRECTORIES = 200;
const ENUMERATE_BATCH = 64;


/** The icon to show for `state` (an SniHost item state) at `size` pixels, or null when it sends none. */
export async function loadItemIcon(state, size, cancellable) {
    const choice = chooseIcon({
        status: state.status,
        iconName: state.iconName,
        hasIconPixmap: state.iconPixmap !== null,
        attentionIconName: state.attentionIconName,
        hasAttentionPixmap: state.attentionIconPixmap !== null,
    });
    if (choice.name)
        return namedIcon(choice.name, state.iconThemePath, size, cancellable);
    if (choice.pixmap === 'IconPixmap')
        return pixmapIcon(state.iconPixmap, size);
    if (choice.pixmap === 'AttentionIconPixmap')
        return pixmapIcon(state.attentionIconPixmap, size);
    return null;
}


async function namedIcon(name, themePath, size, cancellable) {
    if (name.startsWith('/'))
        return new Gio.FileIcon({file: Gio.File.new_for_path(name)});
    if (themePath) {
        const path = await findThemedIconFile(themePath, name, size, cancellable);
        if (path)
            return new Gio.FileIcon({file: Gio.File.new_for_path(path)});
    }
    return new Gio.ThemedIcon({name});
}


// Pixmaps are ARGB32 in network byte order, which is Cogl's ARGB_8888 as is.
function pixmapIcon(pixmaps, size) {
    const sizes = [];
    for (let i = 0; i < pixmaps.n_children(); i++) {
        const entry = pixmaps.get_child_value(i);
        sizes.push({
            width: entry.get_child_value(0).unpack(),
            height: entry.get_child_value(1).unpack(),
        });
    }
    const index = pickPixmap(sizes, size);
    if (index < 0)
        return null;
    const {width, height} = sizes[index];
    const bytes = pixmaps.get_child_value(index).get_child_value(2).get_data_as_bytes();
    if (!pixmapComplete(width, height, bytes.get_size()))
        return null;
    const content = new St.ImageContent({
        preferred_width: width,
        preferred_height: height,
    });
    // Shell 48 added the Cogl context argument.
    const coglContext = content.set_bytes.length === 6
        ? [global.stage.context.get_backend().get_cogl_context()]
        : [];
    content.set_bytes(...coglContext, bytes, Cogl.PixelFormat.ARGB_8888, width, height, width * 4);
    return content;
}


async function findThemedIconFile(themePath, name, size, cancellable) {
    // Most apps (libappindicator with a file icon, Electron) put the file
    // straight into the theme path.
    for (const fileName of themedIconFileNames(name)) {
        const file = Gio.File.new_for_path(GLib.build_filenamev([themePath, fileName]));
        if (await fileExists(file, cancellable))
            return file.get_path();
    }
    const found = [];
    await collectIconFiles(
        Gio.File.new_for_path(themePath),
        themedIconFileNames(name),
        found,
        cancellable
    );
    return pickThemedIconFile(found, name, size);
}


async function fileExists(file, cancellable) {
    try {
        await file.query_info_async(
            'standard::type',
            Gio.FileQueryInfoFlags.NONE,
            GLib.PRIORITY_DEFAULT,
            cancellable
        );
        return true;
    } catch (e) {
        if (isCancelled(e))
            throw e;
        return false;
    }
}


// Breadth-first, so the bounds cut the deepest directories first.
async function collectIconFiles(root, fileNames, found, cancellable) {
    let level = [root];
    let visited = 0;
    for (let depth = 0; depth < THEME_SEARCH_DEPTH && level.length > 0; depth++) {
        const next = [];
        for (const directory of level) {
            if (++visited > THEME_SEARCH_MAX_DIRECTORIES)
                return;
            for (const info of await listDirectory(directory, cancellable)) {
                const child = directory.get_child(info.get_name());
                if (info.get_file_type() === Gio.FileType.DIRECTORY)
                    next.push(child);
                else if (fileNames.includes(info.get_name()))
                    found.push(child.get_path());
            }
        }
        level = next;
    }
}


async function listDirectory(directory, cancellable) {
    let enumerator;
    try {
        enumerator = await directory.enumerate_children_async(
            'standard::name,standard::type',
            Gio.FileQueryInfoFlags.NONE,
            GLib.PRIORITY_DEFAULT,
            cancellable
        );
    } catch (e) {
        if (isCancelled(e))
            throw e;
        return [];
    }
    const infos = [];
    try {
        for (;;) {
            const batch = await enumerator.next_files_async(
                ENUMERATE_BATCH,
                GLib.PRIORITY_DEFAULT,
                cancellable
            );
            if (batch.length === 0)
                break;
            infos.push(...batch);
        }
    } finally {
        enumerator.close_async(GLib.PRIORITY_DEFAULT, null).catch(() => {});
    }
    return infos;
}
