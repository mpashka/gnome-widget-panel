# @tag:ui-testing @tag:widget-app-notifications
"""A minimal StatusNotifierItem — a stand-in tray app for UI tests.

usage: python3 -I sni-item.py <id> <Active|Passive> <pixmap|themed> [option=value ...]

options:
  icon-after=MS          start with no icon at all; after MS ms the icon
                         appears and NewIcon is emitted (a slow app)
  status-after=MS:STATUS after MS ms the Status becomes STATUS and NewStatus
                         is emitted (e.g. 500:NeedsAttention, 500:Passive)
  calls=FILE             append the name of every method called on the item
                         to FILE, one per line
  menu=LABEL             serve a com.canonical.dbusmenu at /MenuBar with one
                         item called LABEL (its activation logs `MenuEvent`)

Exports /StatusNotifierItem on the session bus and registers it with the
StatusNotifierWatcher, again whenever the watcher reappears (as Qt apps do
when ubuntu-appindicators is re-enabled after a screen unlock). A `pixmap`
item sends its icon as IconPixmap with an empty IconName, like Telemost: red,
and a green AttentionIconPixmap. A `themed` item sends IconName
`dialog-information-symbolic` and AttentionIconName `dialog-warning-symbolic`.
It names a menu path, so the indicator goes through ubuntu-appindicators'
ready-then-mapped wait like a real app; without `menu=` nothing is served there.
Exits with the bus (the test session ends).
"""
import sys

import gi
gi.require_version('Gio', '2.0')
from gi.repository import Gio, GLib

item_id, status, kind = sys.argv[1], sys.argv[2], sys.argv[3]
options = dict(arg.split('=', 1) for arg in sys.argv[4:])
pixmap = kind == 'pixmap'
XML = '''<node><interface name="org.kde.StatusNotifierItem">
<property name="Category" type="s" access="read"/><property name="Id" type="s" access="read"/>
<property name="Title" type="s" access="read"/><property name="Status" type="s" access="read"/>
<property name="IconName" type="s" access="read"/><property name="IconPixmap" type="a(iiay)" access="read"/>
<property name="AttentionIconName" type="s" access="read"/>
<property name="AttentionIconPixmap" type="a(iiay)" access="read"/>
<property name="IconThemePath" type="s" access="read"/>
<property name="ItemIsMenu" type="b" access="read"/><property name="Menu" type="o" access="read"/>
<method name="Activate"><arg type="i" direction="in"/><arg type="i" direction="in"/></method>
<method name="SecondaryActivate"><arg type="i" direction="in"/><arg type="i" direction="in"/></method>
<method name="ContextMenu"><arg type="i" direction="in"/><arg type="i" direction="in"/></method>
<method name="Scroll"><arg type="i" direction="in"/><arg type="s" direction="in"/></method>
<signal name="NewIcon"/><signal name="NewStatus"><arg type="s"/></signal>
</interface></node>'''
SIZE = 64


def solid(argb):
    return GLib.Variant('a(iiay)', [(SIZE, SIZE, bytes(argb * SIZE * SIZE))])


EMPTY_PIXMAPS = GLib.Variant('a(iiay)', [])
icon = {
    'IconName': GLib.Variant('s', '' if pixmap else 'dialog-information-symbolic'),
    'IconPixmap': solid([255, 255, 0, 0]) if pixmap else EMPTY_PIXMAPS,
}
no_icon = {'IconName': GLib.Variant('s', ''), 'IconPixmap': EMPTY_PIXMAPS}
props = {
    'Category': GLib.Variant('s', 'ApplicationStatus'),
    'Id': GLib.Variant('s', item_id),
    'Title': GLib.Variant('s', item_id),
    'Status': GLib.Variant('s', status),
    **(no_icon if 'icon-after' in options else icon),
    'AttentionIconName': GLib.Variant('s', '' if pixmap else 'dialog-warning-symbolic'),
    'AttentionIconPixmap': solid([255, 0, 255, 0]) if pixmap else EMPTY_PIXMAPS,
    'IconThemePath': GLib.Variant('s', ''),
    'ItemIsMenu': GLib.Variant('b', False),
    'Menu': GLib.Variant('o', '/MenuBar'),  # a menu path, as real apps have: without one the indicator never becomes ready
}
bus = Gio.bus_get_sync(Gio.BusType.SESSION)
iface = Gio.DBusNodeInfo.new_for_xml(XML).interfaces[0]


def on_call(conn, sender, path, interface, method, params, invocation):
    if 'calls' in options:
        with open(options['calls'], 'a') as log:
            log.write(method + '\n')
    invocation.return_value(None)


bus.register_object('/StatusNotifierItem', iface, on_call,
                    lambda conn, sender, path, name, prop: props[prop], None)

MENU_XML = '''<node><interface name="com.canonical.dbusmenu">
<property name="Version" type="u" access="read"/><property name="TextDirection" type="s" access="read"/>
<property name="Status" type="s" access="read"/><property name="IconThemePath" type="as" access="read"/>
<method name="GetLayout"><arg type="i" direction="in"/><arg type="i" direction="in"/><arg type="as" direction="in"/>
<arg type="u" direction="out"/><arg type="(ia{sv}av)" direction="out"/></method>
<method name="GetGroupProperties"><arg type="ai" direction="in"/><arg type="as" direction="in"/>
<arg type="a(ia{sv})" direction="out"/></method>
<method name="Event"><arg type="i" direction="in"/><arg type="s" direction="in"/><arg type="v" direction="in"/>
<arg type="u" direction="in"/></method>
<method name="AboutToShow"><arg type="i" direction="in"/><arg type="b" direction="out"/></method>
<signal name="LayoutUpdated"><arg type="u"/><arg type="i"/></signal>
</interface></node>'''
MENU_PROPS = {
    'Version': GLib.Variant('u', 3),
    'TextDirection': GLib.Variant('s', 'ltr'),
    'Status': GLib.Variant('s', 'normal'),
    'IconThemePath': GLib.Variant('as', []),
}


def menu_entry_props(entry_id):
    if entry_id == 0:
        return {'children-display': GLib.Variant('s', 'submenu')}
    return {'label': GLib.Variant('s', options['menu']), 'enabled': GLib.Variant('b', True),
            'visible': GLib.Variant('b', True)}


def on_menu_call(conn, sender, path, interface, method, params, invocation):
    if method == 'GetLayout':
        child = GLib.Variant('(ia{sv}av)', (1, menu_entry_props(1), []))
        invocation.return_value(GLib.Variant('(u(ia{sv}av))', (1, (0, menu_entry_props(0), [child]))))
    elif method == 'GetGroupProperties':
        ids = params.unpack()[0]
        invocation.return_value(GLib.Variant('(a(ia{sv}))', ([(i, menu_entry_props(i)) for i in ids],)))
    elif method == 'AboutToShow':
        invocation.return_value(GLib.Variant('(b)', (False,)))
    else:
        if method == 'Event' and 'calls' in options:
            with open(options['calls'], 'a') as log:
                log.write('MenuEvent\n')
        invocation.return_value(None)


if 'menu' in options:
    bus.register_object('/MenuBar', Gio.DBusNodeInfo.new_for_xml(MENU_XML).interfaces[0], on_menu_call,
                        lambda conn, sender, path, name, prop: MENU_PROPS[prop], None)


def emit(signal, params=None):
    bus.emit_signal(None, '/StatusNotifierItem', 'org.kde.StatusNotifierItem', signal, params)


def later(ms, action):
    def run():
        action()
        return False
    GLib.timeout_add(int(ms), run)


if 'icon-after' in options:
    later(options['icon-after'], lambda: (props.update(icon), emit('NewIcon')))
if 'status-after' in options:
    ms, new_status = options['status-after'].split(':', 1)
    later(ms, lambda: (props.update(Status=GLib.Variant('s', new_status)),
                       emit('NewStatus', GLib.Variant('(s)', [new_status]))))


def register():
    try:
        bus.call_sync('org.kde.StatusNotifierWatcher', '/StatusNotifierWatcher',
                      'org.kde.StatusNotifierWatcher', 'RegisterStatusNotifierItem',
                      GLib.Variant('(s)', ['/StatusNotifierItem']), None, 0, -1, None)
        return False
    except GLib.Error:
        return True  # the watcher is not ready yet; retry


Gio.bus_watch_name_on_connection(
    bus, 'org.kde.StatusNotifierWatcher', Gio.BusNameWatcherFlags.NONE,
    lambda *args: GLib.timeout_add(200, register), None)
GLib.MainLoop().run()
