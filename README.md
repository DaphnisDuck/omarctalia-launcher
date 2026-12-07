# Omarctalia Launcher

**Your Omarchy desktop, a few keystrokes away.**

A Noctalia-inspired, keyboard-first launcher that brings application search, familiar Omarchy menus, quick calculations, and more into one cohesive experience.

Navigate with arrow keys or optional modal vi bindings. Find your apps first, access native system actions, and enjoy a launcher that follows your Omarchy theme.

![Omarctalia Launcher searching for "spotify": the Spotify app and a terminal music player are listed first, followed by Omarchy's Spotify install row](screenshots/search.png)

**App-first search.** Matching applications appear before menu commands and categories.

Version **1.14.1** targets Omarchy **4.6.0-1** for focused qualification; this is not a claim of complete compatibility or of finalized live desktop acceptance. Version 1.13.1 was qualified on Omarchy **4.5.0-3** with Quickshell **0.3.2** and Qt **6.12.0**. Rows with commands that haven't been reviewed yet stay hidden; see `SECURITY.md`. Source: https://github.com/DaphnisDuck/omarctalia-launcher.

## Screenshots

![Home in normal mode: Apps, Learn, Appearance, Trigger and Setup categories, each with a short description, and vi key hints in the footer](screenshots/home.png)

**Home.** Omarchy's categories with descriptions, navigable with arrow keys or vi bindings.

![Appearance › Font menu listing installed fonts, with a check mark beside the current desktop font](screenshots/provider.png)

**Native menus.** Live lists such as desktop fonts, with the current choice marked.

![Calculator result: the expression (12 + 8) / 5 typed into search with the answer 4 shown first](screenshots/calculator.png)

**Calculator.** Type an expression and press Enter to copy the answer.

## Use

```sh
omarchy-shell shell summon omarctalia.launcher '{}'
```

Home presents Omarchy's categories. Typing searches descendants of the current category, with paths and descriptions in the results. Matching applications appear before menu commands and categories. Application descriptions come from their desktop entries; menu descriptions live in `MenuDescriptions.js`. Existing explicit menu descriptions take precedence.

| Key | Normal mode | Insert mode |
| --- | --- | --- |
| `j` / `k` | Select down / up | Type text |
| `h` / `l` | Back / open selection | Type text |
| `i` or `/` | Start searching | Type text |
| Up / Down | Select a result | Select a result |
| Enter | Open selection | Open selection |
| Alt+Left | Back | Back |
| Backspace | Back | Edit text |
| Escape | In a menu, clear the search, then go back; close at the top level | Return to normal mode; keep query |
| `q` | Close | Type text |

Clicking an item opens it. Clicking outside closes the launcher. Opening a category returns to normal mode when vi controls are enabled.

### Open a menu directly

A summon can name the menu to open with an optional `menu` field:

```sh
omarchy-shell shell summon omarctalia.launcher '{"menu":"setup.default.dictation"}'
```

| `menu` | Opens |
| --- | --- |
| `root` | Home |
| `system` | System |
| `setup.default.dictation` | Dictation |
| `trigger.capture.screenrecord` | Screen Recording |

IDs are case-sensitive, and other fields are ignored. The menu opens as if you had entered it from Home: the search is cleared, the first row is selected, and vi controls start in normal mode. Back returns through each parent menu with the menu you came from selected. Escape closes the launcher at the summoned menu, as in Omarchy's own menu, after leaving insert mode and clearing a search; in a menu opened from it, Escape goes back a level. Once Back has moved above the summoned menu, Escape works as usual. Summoning while the launcher is open switches it to the new menu in place. Nothing is run on open; a row runs only when you select it.

The first summon after the shell starts may wait briefly for the menu to load. Later summons use the menu's current availability while its checks refresh, so a menu whose condition has only just become true may open Home; summon again to retry. A later summon replaces one still waiting, and closing the launcher or moving to another menu cancels it. If the payload is not JSON, names an unknown ID, or names a menu that is hidden, blocked or disabled, the launcher opens Home and shows a short notice in its status line and the shell log. An empty payload or `{}` opens Home as before.

Launcher versions 1.13.1 and earlier ignore `menu` and always open Home. If another tool binds keys to these menus, check the installed launcher version (`version` in its `manifest.json`) and keep the stock Omarchy menu command for older versions. A successful `omarchy-shell` summon only means the shell accepted the request. It does not confirm that the menu opened.

### Application availability

Apps/search retains Quickshell's application names, IDs, keywords and ordering.
A bounded read-only helper checks the effective desktop definition's `TryExec`.
Absent or empty `TryExec` leaves existing visibility unchanged; `Exec` is never
tested as a substitute. Duplicate keys/repeated groups follow GLib's last-value
behavior; unrelated localized strings do not need to pass extra validation.

`TryExec` is one literal executable filename, not a command. An absolute filename
must resolve to an executable regular file accessible to the current user. A name
without `/` is looked up only in `/usr/bin`, matching the launch environment.
Spaces and desktop-entry string escaping are supported; there is no argument
splitting, shell interpretation, variable expansion or field-code expansion.
Relative paths containing `/` are deliberately unsupported. Missing/non-executable
targets are omitted quietly. Invalid or unverifiable definitions affect only their
own IDs and produce a diagnostic, not an instruction to retry permanent errors.

Definitions follow XDG application-directory precedence, including user overrides,
hidden masking and nested desktop IDs. An unavailable override never selects a
lower definition. Invalid XDG path elements and unusable application roots are
skipped only for absence, non-directory or inaccessible roots; root identity/race
errors stop the ID lookup instead of falling through. Non-contributing prefix
siblings cannot poison a valid same-root definition; unrelated trees are not scanned. Bounded symlinks support Stow-managed
registrations. See [SECURITY.md](SECURITY.md#desktop-application-availability) for limits.

Checks refresh on opening and desktop-model changes through both discovery paths.
The last published snapshot stays usable while revalidating; on first discovery,
existing unfiltered candidates are shown until the check completes. Duplicate
in-flight refreshes are coalesced and stale replies discarded. Search does not
query the filesystem per keystroke. If a query fails, its unchecked candidates keep
their pre-feature visibility with a diagnostic; completed batches retain their
results. This is an advisory availability hint, not an execution security boundary.
There is no polling or PATH watcher: reopening checks executable changes even when
the desktop model is unchanged. Selection still dispatches through
`uwsm-app -- gtk-launch <desktop-id>`; checks do not guarantee launch success.

To disable vi controls, set this near the top of the **installed** `Launcher.qml`:

```qml
property bool viModeEnabled: false
```

Typing then searches immediately. Inside a menu, Escape clears the search, then goes back a level; at the top level it closes the launcher. The installer preserves this setting. Other source edits are backed up but not automatically merged during upgrades.

## Dotfiles-managed custom menus

If your custom menu is symlinked, set `customMenuPath` near the top of the installed `MenuCatalog.qml` to its actual absolute filename, for example:

```qml
property string customMenuPath: "/home/you/dotfiles/omarchy-menu.jsonc"
```

The default empty value uses `~/.config/omarchy/extensions/omarchy-menu.jsonc`. The configured path must have no symlink components; the same ownership, permission, regular-file, size and deadline checks apply. This is an explicit setting in your plugin code, not a path supplied by shared menu data. The optional local installer preserves it during upgrades.

## Open URLs

Paste or type an `https://` or `http://` URL and select **Open in browser**. Enter or a click passes the URL to your default browser through `xdg-open`. Addresses beginning with `www.` automatically use HTTPS. Ordinary app names and bare domains are not reinterpreted as URLs; add `https://` for a bare domain. Local file links, other protocols, and URLs containing embedded credentials are not supported.

## Virtual machines

Type a VM's name into search, or `vm` to find all matching virtual machines. Results show the VM's status. Enter or a click starts a stopped VM and opens its virt-manager console; running VMs open without restarting, and paused VMs resume. Other transitional/error states require attention in virt-manager. Discovery never starts a VM.

This optional feature needs virt-manager, its Python libvirt bindings, and permission to access the local libvirt connection. The default is `qemu:///system`; `qemu:///session` is also supported by setting `connectionUri` in `VirtualMachines.qml`. An empty connection disables VM search. Remote connections are not supported. No privilege escalation or permission changes are performed by the launcher. Discovery refreshes on opening, at most once every ten seconds; unavailable connections contribute no results. VM results appear in global and Apps searches, ahead of configuration commands.

## Calculator

Press `/` or `i` to search, then type an expression such as `(12 + 8) / 5`, `20% * 150`, or `sqrt(144)`. The answer appears first; Enter or a click copies just the answer and closes the launcher. With vi mode disabled, type directly.

Supports `+`, `-`, `*`, `/`, `^` or `**`, parentheses, unary signs, percentages, scientific notation, `pi`, `e`, `sqrt()` and `abs()`. An optional leading `=` explicitly requests calculation. `%` divides the preceding value by 100: `100 + 20%` is `100.2`; use `100 * 1.2` for a 20% increase. Results display up to 12 significant digits using floating-point arithmetic. Incomplete or invalid expressions cannot be copied as results. Expressions are parsed locally with fixed limits; no JavaScript evaluation or shell execution is used.

## Theme integration

Colors bind to Omarchy's shared `qs.Commons.Color.menu` object. Themes and user `shell.toml` overrides update the card, text, selection, borders, overlay, search field, Back button and scrollbar. App icons retain their own artwork.

## Command security and compatibility

Shared menu files are treated as untrusted data. Their action, condition, and provider strings are compared with a bundled compatibility policy and never evaluated as shell programs. Supported actions use fixed argument lists through a Python broker. Guards use typed package, file, command-presence, and specific system-query operations. Unknown or changed executable fields are hidden; labels, descriptions, icons, and navigation can still be customized.

This changes upstream compatibility: new or changed Omarchy commands require a reviewed policy update. See `SECURITY.md` for the current unsupported entries and execution boundary. The plugin continues to read menu presentation data and application entries live.

External processes start through absolute `/usr/bin` paths. Child processes receive a system-only PATH with shell startup hooks removed. Icon scanning uses bounded Python filesystem traversal without following symlinks. Only validated PNG snapshots beneath configured icon roots reach the image loader; other icons use the existing placeholder. App launching is an explicit user action and uses the selected desktop-entry ID through gtk-launch; installed desktop entries remain executable application definitions.

Menu files are read by an isolated helper, with owner/type checks, no symlink following and a 128 KiB limit per file. Changes are checked every second while open, every ten seconds while closed, and on opening. Malformed or unsafe menus retain the previous working menu. Queries have time and output limits. Icon indexing is cached and preserves its previous results after failure. Unsuccessful selected commands produce a notification. These checks cannot guarantee that an application window appeared or detect every later crash.

## Standard Omarchy installation

Install with Omarchy's plugin manager:

```sh
omarchy plugin add https://github.com/DaphnisDuck/omarctalia-launcher --enable
```

The repository root contains the manifest and runtime files. No build step or custom installer is required for this route. Python 3 is a runtime dependency; Node.js is needed only for tests.

Open the launcher with the command in **Use** above. To bind Super+Space, add this to `~/.config/hypr/bindings.lua`:

```lua
hl.unbind("SUPER + SPACE")
o.bind("SUPER + SPACE", "Omarctalia Launcher", "omarchy-shell shell summon omarctalia.launcher '{}'")
```

This replaces the stock Super+Space menu binding. Save, then run `hyprctl reload` and `hyprctl configerrors`.

Update a standard Git installation with:

```sh
omarchy plugin update omarctalia.launcher
```

Save any local QML edits before updating. The vi-setting preservation described below belongs to the custom installer, not Omarchy's Git updater.

Remove the plugin with:

```sh
omarchy plugin remove omarctalia.launcher
```

Also remove any launcher keybinding you added (including its `hl.unbind` if restoring the default). Removal does not edit your keybindings. Backups made by the custom installer remain in its documented backup directory.

## Local install or upgrade

Requires Python 3.9+, Quickshell, coreutils `timeout`, `uwsm-app`, `gtk-launch`, `xdg-open`, `notify-send`, `pacman`, and the installed Omarchy commands and theme interface. Executables must be available under `/usr/bin`. Testing also needs Node.js and QtTest.

From this source folder:

```sh
python3 install.py --check
python3 tests/run.py
python3 install.py
```

Default destination: `~/.config/omarchy/plugins/omarctalia.launcher/`.

The installer copies only runtime files, preserves the vi switch, custom menu path and VM connection (a setting it cannot read in your installed file keeps its default, with a warning naming the backup), publishes complete files by descriptor-relative rename, fsyncs files and directories, and verifies their contents. Installation and backup paths must contain no symlinks. Existing files are bounded to 2 MiB and must be regular, single-link files owned by the current user, without group/world write access. Existing unrelated files are left alone. Backups are stored outside the watched plugin folder at `${XDG_STATE_HOME:-~/.local/state}/omarctalia-launcher/backups/`. An installation failure triggers rollback.

For a new installation, enable the plugin through Omarchy's plugin menu. After installing or updating, restart the shell with `omarchy-restart-shell`. The shell notices changed plugin files and reloads the plugin, but it can keep running code it has already loaded. The version in the launcher header shows which code is running.

## Roll back

The installer prints the exact snapshot directory. Restore it from this source folder:

```sh
python3 install.py --restore /absolute/path/to/snapshot
```

Restore validates the backup and refuses to overwrite files edited after the installation. Save those edits before using `--force`. Known historical runtime file lists are supported; files introduced after a snapshot are preserved because that snapshot has no evidence about their contents. Legacy timestamped backups from earlier development remain in the installed folder.

## Tests and maintenance

`python3 tests/run.py` checks model parsing, menu recovery, rejection of untrusted executable fields, typed action dispatch, poisoned PATH/startup hooks, icons and caching, UI navigation/search, vi modes, theme changes, and installation/rollback. External action dispatch is mocked in UI tests; no real applications or menu actions are launched. Guard checks query system state; `SECURITY.md` describes the one check that also tidies its own files. Policy tests use a saved Omarchy menu in `tests/fixtures/`, so an Omarchy upgrade does not change their results. To see which rows a new Omarchy menu blocks, run `node tools/compatibility-report.cjs`.

Live Wayland focus, multiple displays, suspend/resume, and login-session behavior still need normal desktop use. Keep the stock Omarchy menu reachable, and rerun the suite after major Omarchy/Quickshell upgrades. The dependency check catches missing interfaces; it is not a guarantee of compatibility with future releases.

## Source layout

- `Launcher.qml`: window, keyboard handling, drawing, and carrying out requests.
- `MenuCatalog.qml`: menu files, the broker queries for check answers, app availability and Providers, and the state between them.
- `AppCatalog.js`: the App rows listed under Apps, and the availability checks that decide which apps they include.
- `MenuModel.js`: bundled parser/model with local fixes.
- `MenuDescriptions.js`: editable menu descriptions.
- `IconResolver.qml`: icon lookup and cached fallback.
- `command-broker.py`: typed guards, Providers, icon enumeration and selected action dispatch.
- `CommandPolicy.json`: the reviewed Command policy, read by both QML and the broker.
- `PolicyCheck.js`: the Policy check, which judges each Menu row against the Command policy.
- `Listing.js`: the listing for the current menu and search, and the request each result makes when selected.
- `tools/compatibility-report.cjs`: lists the rows a given Omarchy menu has blocked, and why (not installed).
- `tools/policy_rules.py` and `tools/propose_policy.py`: the reviewed translation from menu text to policy entries, and a tool that drafts condition updates for review (not installed).
- `install.py` and `tests/`: repeatable installation, rollback and validation.

See `UPSTREAM.md` and `LICENSE-OMARCHY` for the Omarchy-derived code's provenance and license.

## License

Original Omarctalia code is available under the MIT license in `LICENSE`. Omarchy-derived code retains its upstream MIT notice in `LICENSE-OMARCHY`; see `UPSTREAM.md`. Application icons are loaded from the user’s installed system and are not bundled in this repository.
