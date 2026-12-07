# 1.14.1 — Escape at a summoned menu (2026-12-07)

The owner checked directly summoned menus and ordinary navigation on Omarchy 4.6.0-1 and reported no defects. Individual desktop checklist scenarios were not reported separately. This is not a claim of broader compatibility. Trusted rows are unchanged.

- Escape at the menu a summon opened now closes the launcher, after the existing handling of insert mode and a typed search. In a menu entered below it, Escape goes back a level as before.
- Ordinary navigation, from Home and through menus entered by hand, is unchanged.

# 1.14.0 — Open a named menu from a summon (2026-12-07)

Omarchy 4.6.0-1 is the target for focused qualification of this release. This is not a claim of complete compatibility or of finalized live desktop acceptance. Trusted rows are unchanged.

- A summon can name a menu to open directly with an optional `menu` field, such as `omarchy-shell shell summon omarctalia.launcher '{"menu":"setup.default.dictation"}'`. The supported IDs are `root`, `system`, `setup.default.dictation` and `trigger.capture.screenrecord`; see the README.
- The menu opens as if entered from Home, with Back returning through each parent menu. Summoning while the launcher is open switches it to the new menu in place. Nothing runs on open.
- An unknown ID, invalid JSON, or a hidden, blocked or disabled menu opens Home with a short notice. An empty payload or `{}` opens Home as before.
- The manifest author and the copyright holder in `LICENSE` are now DaphnisDuck. Upstream attribution is unchanged.

# 1.13.1 — Stable release for Omarchy 4.5.0-3 (2026-12-06)

A stable release for Omarchy 4.5.0-3, the version it was tested on, after tester build 1.13.1-test.1. 1 Omarchy 4.5 row is withdrawn: 346 rows are trusted.

- Every Remove action, Remove Plugin, Setup › Reset and the five Update › Config resets show only while they, and every menu above them, match Omarchy's stock menu. If a custom menu renames, moves, aliases or changes the icon of one, it is hidden from browsing and every search. Those that match run as before, with Omarchy's own prompts.
- Remove › LM Studio is hidden, and the broker refuses it, until what its removal deletes is decided. Install PHP, Laravel and Symfony stay held. Removing PHP is still available.
- When the broker refuses a selected action, such as a Disabled row or a stale choice, it now shows a notification instead of failing silently. Nothing runs, and the notification leaves out the reason.
- VM results the launcher can't open (Shutting down, Crashed, Suspended, Unknown or another state) say "Check in virt-manager" instead of "Open console".
- Other changes since 1.13.0 are tests, CI and internal cleanup, with no visible effect.

# 1.13.0 — Update › Kernel (2026-11-30)

1 more Omarchy 4.5 row is trusted: 347 rows are trusted, and Blocked rows go from 12 to 11.

- Update › Kernel lists the installed kernels, with the one Limine boots by default ticked when Omarchy can tell which it is. As in Omarchy's menu, it shows only when more than one kernel is installed.
- Picking one runs `omarchy-kernel set NAME`, as Omarchy's menu does. It asks for your password on screen if the system's polkit rules require it, then makes that kernel the first boot entry, and the change takes effect after a restart. It refuses while Direct Boot is on, and restores the old boot order if the switch fails.
- The broker accepts only an installed kernel's package name from a fresh `omarchy-kernel list`.
- The policy rules can now read one arithmetic form, `(( $(COMMAND | wc -l) > N ))`, where COMMAND is a reviewed Check command. Kernel's condition uses it, with the newly approved `omarchy-kernel list`.

# 1.12.0 — Setup › Language (2026-11-29)

1 more Omarchy 4.5 row is trusted: 346 rows are trusted, and Blocked rows go from 13 to 12.

- Setup › Language lists Omarchy's 50 languages by their own names, with the current one ticked. Searching a language's English name, such as `danish`, also finds it.
- Picking one runs `omarchy-language CODE`, as Omarchy's menu does. It may ask for your password on screen to generate the language's locale the first time. Then it switches Omarchy's menus and sets `LANG` for apps started from then on, and restarts the shell.
- The broker accepts only a code from a fresh `omarchy-language list`, in the form `da` or `zh-CN`. This is the second Provider, after Font.
- Font now leaves out a listed name it could never set (one starting with `-`, or with a tab or control character) instead of showing a row that would be refused.

# 1.11.1 — Stricter reading of menu commands (2026-11-29)

No row changes: 345 rows are still trusted and 13 Blocked.

- The policy rules now refuse a command word that bash would read differently from the plain text they would otherwise pass on:
  - outside quotes, `~`, `*`, `?`, `[ ]`, `{ }`, `( )`, `$` and backslashes;
  - an unbalanced quote;
  - any whitespace other than spaces and tabs, and control characters;
  - an action that is only a `$'…'` word.
- A leading `$HOME/` or `~/` is still accepted as `"$HOME/x"` or `~/x`, which bash expands the way the broker does. It is refused unquoted (`$HOME/x`, which bash would also split and glob), where bash would keep it literal (`'$HOME/x'`, `"~/x"`, inside `$'…'`), and inside a command run in a floating terminal.

# 1.11.0 — Stacked clock formats (2026-11-29)

4 more Omarchy 4.5 rows are trusted. Blocked rows in the 4.5 menu go from 17 to 13.

- Appearance › Menu Bar › Bar Indicators › Clock: the 4 stacked formats (14 — 30, 2 — 30 PM, 03 May W18 '26 and 14 30). They show only while the bar is on the left or right, and the current one is ticked.
- The policy rules now read bash's `$'…'` quoting, which these rows use for line breaks. Only the escapes the menu uses are accepted (`\n`, `\'`, `\"` and `\\`), and only as a command's last word or the whole value a checkmark compares with. The tests check the result against bash itself.
- This uses a new Check command argument list, `omarchy-bar get omarchy.clock verticalFormat`.

# 1.10.0 — Omarchy 4.5's Install and Remove rows (2026-11-29)

18 more Omarchy 4.5 rows are trusted. Blocked rows in the 4.5 menu go from 35 to 17.

- Install: Microsoft (Outlook, Word, Excel, PowerPoint, Teams and OneDrive as web apps), Notion, Slack, Amp Desktop and Claude Desktop. Each row is dimmed once its app is installed.
- Remove: 1Password, the Microsoft web apps, Amp Desktop, ChatGPT Desktop, Claude Desktop, Grok Bot, LM Studio and Ollama, and the Dictation menu with Superwhisper and Voxtype. Each row shows only while its app is installed. Most removals also delete the app's settings and data; Superwhisper keeps its preferences, history and models. LM Studio and Ollama delete every model they downloaded.
- Setup › Security › SSH Agent and Remove › Service › SSH Agent, which turn Omarchy's graphical SSH agent (`gcr-ssh-agent`) on and off. Only the one that applies is shown. This uses a new Check command argument list, `systemctl --user -q is-enabled gcr-ssh-agent.socket`.
- The Remove › Dictation row is updated to Omarchy 4.5, where it opens a menu rather than running a command.

# 1.9.0 — Omarchy 4.5's Defaults, Typing and Git rows (2026-11-29)

17 more Omarchy 4.5 rows are trusted. Blocked rows in the 4.5 menu go from 52 to 35.

- Setup › Defaults › Agent: the 12 coding agents Omarchy 4.5 added (Amp, Antigravity, Command Code, DeepSeek Harness, Devin CLI, Freebuff, Kilo, Kimi, Kiro CLI, MiniMax Code, Ori and Qwen Code). They run the already-approved `omarchy-default-agent` with a new argument. Each is a mise tool Omarchy itself declares, so an agent that isn't installed yet is installed the same way as the 13 agents already approved.
- Setup › Defaults › Dictation: Superwhisper and Voxtype. Choosing one opens its Omarchy installer in a terminal, and the current backend shows a checkmark. This uses a new Check command, `omarchy-default-dictation` with no arguments.
- Setup › Typing: Keyboard Layouts and Input Methods, which open Omarchy's own pickers.
- Setup › Config: Git, which asks for your commit name and email in a terminal and offers to sign in to GitHub.
- The last 2 policy entries with no row in the 4.5 menu are removed: `setup.default.agent.gemini` (Omarchy 4.5 treats `gemini` as Antigravity) and `install.ai.dictation`, which the Dictation rows replace.

# 1.8.1 — One selection bar (2026-11-29)

Menus show one highlighted row again. Nothing else changes.

- Menus showed two selection bars when the pointer rested over a row. The row under the pointer got a hover colour, and with Omarchy 4.5's default theme that colour is the same as the highlight's: the menu text colour at 8% opacity, with no border.
- Now, as in Omarchy's menu, there is only one highlight, and moving the pointer moves it. A pointer resting over a menu that has just opened or changed, or after an arrow key, doesn't take the highlight until it moves. The pointer never highlights a Disabled row.

# 1.8.0 — Omarchy 4.5's Appearance menu (2026-11-29)

33 more Omarchy 4.5 rows are trusted. Blocked rows in the 4.5 menu go from 85 to 52.

- Appearance: the Theme picker; the bar background (Opaque, Glassy, Clear); ten clock formats for a top or bottom bar; window corners (Theme, Sharp, Rounded) and transparency (Opaque, Transparent, Glassy); the Dock menu on floating workspaces, with auto-hide and its four positions; the default workspace layout (Tiling, Scrolling, Floating); and Animations On/Off. Each choice shows a checkmark on the current setting, as in Omarchy's menu.
- Trigger: Clipboard History.
- Each new command was read before approval. Their conditions use new Check commands, approved by exact arguments: `omarchy-bar background`, `omarchy-bar position`, `omarchy-bar get omarchy.clock format`, `omarchy-dock autohide`, `omarchy-dock position`, `omarchy-hyprland-corners`, `omarchy-hyprland-window-transparency`, `omarchy-hyprland-workspace-layout-current`, `omarchy-hyprland-workspace-layout-default` and the `no-animations` Hyprland toggle.
- The four stacked clock formats for a side bar stay Blocked rows. Their commands use bash's `$'…'` quoting, which the policy rules now refuse instead of misreading.
- 20 policy entries with no row in the 4.5 menu are removed: the Omarchy 4.0 `style` menu and its rows, and `trigger.toggle.workspace-layout`.

# 1.7.0 — Omarchy 4.5's renamed toggles (2026-11-28)

28 more Omarchy 4.5 rows are trusted. Blocked rows in the 4.5 menu go from 113 to 85.

- Omarchy 4.5 renamed or split many toggles into On and Off rows. These rows keep the command already approved for them and get their new conditions: Hide/Show Bar and Battery % (Appearance › Top Bar), Window Gaps and 1-Window Ratio (Appearance › Windows), Stay Awake, Notifications, Nightlight, Screensaver and Crash Capture (Trigger › Toggle), and the laptop display, display mirroring, hybrid GPU, touchpad and touchscreen (Trigger › Hardware). Each shows only the row that applies.
- Their conditions use Check commands that were read and approved by exact arguments: `omarchy-hyprland-toggle-enabled`, more `omarchy-toggle-enabled` flags, `omarchy-bar get omarchy.power showPercentage`, `omarchy-shell notifications isDnd`, `omarchy-toggle-nightlight --status` and `grep -q` on `/etc/supergfxd.conf`.
- The policy rules now read a double quote inside a single-quoted contains pattern, such as `*'"enabled":true'*`, as the literal character bash sees.
- 16 policy entries with no row in the 4.5 menu are removed: the 14 toggles these rows replace, and the compound `style.background` and `style.unlock`.

# 1.6.11 — Glossary terms throughout comments and docs (2026-11-28)

Nothing the launcher does changes; only comments, docstrings and documentation do.

- Comments, docstrings, the README, `SECURITY.md` and `UPSTREAM.md` write the glossary's terms as it defines them: Menu row, Command policy, Policy check, Trusted row, Blocked row, Disabled row, Check command, Block reason, App row and Provider.
- Text the launcher, broker, tests or tools print is unchanged, including the "blocked menu rows" log line that `VALIDATION.md` quotes. Where "policy check" means a guard's typed check rather than the glossary's Policy check, it is left lowercase, as is the DNS provider.

# 1.6.10 — Glossary names in a test and comments (2026-11-28)

Nothing the launcher does changes.

- The listing tests' helpers `menuOf` and `loopMenu` are renamed `catalogOf` and `loopCatalog`, after the `catalog` parameter of `Listing.js` they build. This finishes an item deferred in 1.6.1.
- Comments write "Menu row", "Provider", "Policy check" and "Command policy" as the glossary defines them: above `MenuCatalog.isVisible`, and in three comments in `PolicyCheck.js`. The comment above `MenuCatalog.refreshAppRows` no longer calls Apps a Provider, which the glossary says it is not.

# 1.6.9 — Tests for VM search replies and broker mode names (2026-11-28)

Nothing the launcher does changes.

- New catalog tests run VM search against a fake broker. A valid list is shown. A reply is rejected whole, leaving no VM results, when it is malformed, not a list, has more than 128 rows, or has a row with another kind, a bad name, a bad UUID or another connection. A reply past 64 KiB is also rejected.
- A security test checks that no Provider is named like one of the broker's own modes, which the broker matches first.
- The catalog's `mergeAppRows`, which reads the desktop entries and restarts the availability checks, is renamed `refreshAppRows`, so it is no longer confused with the model's `mergeAppRows`. A duplicate assignment in the availability checks is gone.

# 1.6.8 — Installer settings that are not dropped silently (2026-11-28)

The launcher itself is unchanged.

- If your installed plugin has a setting (`viModeEnabled`, `customMenuPath` or `connectionUri`) in a form the installer cannot read, for example a hand edit with single quotes, the upgrade keeps the default as before but now prints a warning naming the setting, its file and the backup holding your previous file.
- The installer refuses to install a release whose files no longer declare one of these settings, so a renamed property cannot drop them.
- The three settings are carried over by one table and one loop in `install.py`. A setting with an invalid value still stops the install.
- `docs/adr/0004` records why the settings stay in the plugin's files rather than a separate settings file.

# 1.6.7 — Escape goes back a level (2026-11-28)

- Escape now goes back one level, to the menu you came from with its search and selection, and closes the launcher only at the top level. Inside a menu, a typed search is cleared first, as in Omarchy's menu. With vi controls on, Escape while typing still returns to normal mode first. Before, Escape closed the launcher from any menu.

# 1.6.6 — Safer Provider loading and an honest icon resolver (2026-11-28)

What each menu and search lists, and what selecting a row does, are unchanged.

- Fix: Provider loading no longer writes its state in place. A write the QML engine dropped could make a Provider load twice, or skip reloading the fonts menu on entry or retrying after a failure.
- Provider loading has one path: one test for whether a menu still needs its rows, and one step that starts the next queued load. The Apps menu has its own `appsLive` flag, since it is not a Provider, and the menu's revision counter is named `menuRevision` for what it versions.
- Queued Provider loads now run in the order they were asked for; a request no longer overtakes menus already waiting in the brief moment between one load finishing and the next starting. A menu whose Provider is not supported no longer holds up the menus queued behind it.
- New catalog tests run the real Provider process against a fake broker: a second load waits behind the first, a reply for an older menu is ignored, a failed load is retried on the next visit, and entering the fonts menu reloads it while searching does not.
- The icon resolver takes only the icon name. Its unused parameters, the per-row theme lookup whose result was thrown away, a retry that could not change anything, and two unused members are gone. Icons are still only bounded broker PNGs (see `SECURITY.md`).
- Comments now say exactly what the broker checks again before an action (see `docs/adr/0002`).

# 1.6.5 — One set of check answers (2026-11-28)

Nothing the launcher does changes.

- The catalog keeps its check answers in one `answers` property, `{when, checked, disabled}`, as the broker's answers are parsed and as the listing takes them. It replaces `whenResults`, `checkedResults` and `disabledResults`, whose names were built from strings and reused the glossary's word "Result" for answers.
- The launcher passes those answers straight to the listing, and takes the broker's path from the catalog instead of working it out again (see `docs/adr/0001`).
- Parameters that held answers are named for them. The glossary gains Answer.

# 1.6.4 — Dead code removed, one visibility rule (2026-11-28)

Nothing the launcher does changes.

- Remove the upstream search and routing helpers from `MenuModel.js`, which the launcher never ran, along with `depthFor` and `childCount` (about 150 lines). Omarchy 4.5's own copies have already changed, so keeping ours no longer kept the file close to upstream. `UPSTREAM.md` records what was removed.
- Remove nine `MenuCatalog.qml` functions that only passed calls on to `MenuModel.js` and that nothing called.
- Whether a row is visible is now decided in one place, `Listing.js`. Upstream's `isVisible` moved there with the same logic, reading rows through the listing's catalog, and its duplicate check for blocked rows is gone.

# 1.6.3 — Catalog logic out of QML (2026-11-28)

What each menu and search lists, which apps are shown, and what selecting a row does are unchanged.

- New `AppCatalog.js` holds the pure part of checking installed apps: copying their metadata, packing the IDs into bounded batches, validating the broker's replies, and choosing which app rows to list and what to warn about. `MenuCatalog.qml` keeps the queries, the watchdog and the state between them.
- `PolicyCheck.parseAnswers` turns the broker's check answers into the `when`, `checked` and `disabled` maps, next to the table of condition tags it reads.
- The two copies of the first-load menu recovery are now one function.
- Node tests cover answer parsing, the batch limits and reply budget, reply validation (including an app ID of `__proto__`) and which app rows are listed. The listing tests build their app rows with the real code. Every QML test is kept.
- The installer adds `AppCatalog.js` and records the new file set, so older backups still restore.
- The glossary gains App row.

# 1.6.2 — One provider table (2026-11-28)

What each menu and search lists, and what selecting a row does, is unchanged.

- Font rows now carry the font they set as data (their choice), not packed into their action text. The launcher builds them in `MenuModel.js`, which now holds the one table of providers. Their description comes from that table, no longer from a rule keyed by menu ID.
- The broker keeps each provider's list, current and set commands in one table. It still checks that a choice appears in a freshly queried list.
- Remove the power-profiles provider. Omarchy 4.5's menu has no row that uses it and the command policy trusts none, so it could never run. Omarchy now offers power profiles in its power panel.
- A test checks that the broker, the launcher and the command policy name the same providers. Node tests build font rows with the real code, not a copy.
- The glossary gains Provider and Choice.

# 1.6.1 — One listing module (2026-11-27)

What each menu and search lists is unchanged, except for one fix.

- Fix: a link is now hidden unless the menu it finally leads to is shown, including menus inside a blocked or hidden menu. Such links used to lead to an empty menu.
- The broker now refuses an action for a disabled row itself, by evaluating that row's reviewed `disabled` check, so the launcher is no longer the only safeguard.
- `Listing.js` now decides what a menu and search list: which rows are shown, search scope and order, and the app, virtual machine, web address and calculator results. Each result also carries the request selecting it makes: entering a menu (links already resolved), copying a calculation, opening a virtual machine, or a broker operation with its value. The launcher now only draws results and carries out requests.
- A blocked or hidden menu hides everything beneath it everywhere, not only in search.
- Node tests check every listing against a snapshot recorded from the 1.6.0 launcher, with no QML needed. Tests of what is listed moved from the UI tests to Node, and the UI tests now check one end-to-end dispatch for each kind of request.
- The catalog's test of check answers uses a fake broker instead of this machine's state.
- A test checks that the installer and the test runner list the same runtime files.

# 1.6.0 — Omarchy 4.5 conditions and disabled rows (2026-11-27)

Requires Omarchy 4.5 or later. On Omarchy 4.5.0-3, 245 rows are trusted and 113 blocked (161 and 197 in 1.5.3).

- Restore 84 rows whose command was already approved, now with their Omarchy 4.5 conditions. They include Suspend, Hibernate, the default browser, terminal and editor choices, and most Install and Remove rows. Factory reset now appears on Btrfs, and touchpad haptics on a Dell XPS.
- Support Omarchy 4.5's `disabled` field. Rows such as Install for software already present stay listed, dimmed and ticked, and cannot be selected.
- New typed checks follow bash exactly: `all` and `any` for `&&` and `||`, and comparisons of a command's output. Check commands are approved per exact argument list.
- A check that cannot be answered now reports nothing rather than "false". The broker runs each distinct check command once per evaluation: 1.85 s here, down from 2.9 s.
- Selecting a default browser, terminal or editor that is not installed now installs it in a terminal, as in Omarchy's own menu.
- Held after review: Install PHP, Laravel and Symfony. Omarchy 4.5 fetches PHP from a third-party GitHub repository instead of Arch packages.
- Add `tools/policy_rules.py`, the shared reviewed rules, and `tools/propose_policy.py`, which drafts condition updates for review.
- Show the running version in the launcher header, so you can tell which code the shell has loaded. The count of blocked rows now reaches the shell log (it was logged at a level the shell drops).
- Clean-ups from the 1.5.2 and 1.5.3 code reviews: glossary wording, clearer names, and one shared table of policy fields and block reasons.

# 1.5.3 — Fixes from the 1.5.2 code review (2026-11-27)

- A menu row that links to Apps (`"target": "apps"`) loads again. In 1.5.2 it stopped the whole menu loading, because Apps still counted as a command row when links were checked.
- Write the 1.5.2 installer file set out literally, and test that a changed file list is recorded as a new set.
- Correct a stale description of the command policy in `UPSTREAM.md`.
- Release process: run the Matt Pocock code review before every release.

# 1.5.2 — One command policy and a policy check (2026-11-27)

The menu works as in 1.5.1: the same 161 rows are trusted and 197 blocked on Omarchy 4.5.0-3.

- Keep the command policy in one file. QML now reads `CommandPolicy.json` and `CommandPolicy.js` is removed, so each approval is written once. If the policy can't be read, menu commands stay hidden and the launcher reports it.
- Judge menu rows in one module, `PolicyCheck.js`, which gives each blocked row a reason. The native Apps exception moved there from `MenuModel.js`.
- Treat Omarchy 4.5's `disabled` field as a condition the policy must match. Rows that use it stay hidden until it is supported, rather than becoming selectable for software that is already installed.
- Log how many rows are hidden when that number changes, and add `tools/compatibility-report.cjs` to list blocked rows with their reasons.
- Test against a saved Omarchy 4.5 menu and a recorded list of trusted rows, and check that every policy entry's command and conditions match its reviewed text.
- The installer lists every released file set. Upgrades remove the old `CommandPolicy.js` and keep it in the backup, and backups from 1.0 onward restore. 1.0 backups were previously rejected.

# 1.5.1 — First Omarchy 4.5 compatibility fixes (2026-11-27)

- Show Apps on Omarchy 4.5 without a personal-menu override. The launcher lists applications itself and now ignores the dock action Omarchy 4.5 added to that row.
- Restore Logout, Reboot and Shutdown through Omarchy 4.5's `omarchy-system` command.
- Restore the Appearance category, with Font, bar position and About/screensaver branding rows reviewed under their new IDs.
- Use Omarchy's qualified theme colors, which Qt 6.12's own `Color` type had replaced, so launcher colors follow the theme again.
- Describe Omarchy 4.5's new and renamed menu rows.
- Test that the QML and broker policy copies match. Other changed Omarchy 4.5 rows stay hidden pending review.

# 1.5.0 — Desktop-entry availability (2026-10-08)

- Filter Apps/search using the effective desktop definition's generic TryExec requirement.
- Preserve XDG override/masking semantics and nested desktop IDs; support bounded Stow-style links.
- Resolve executable names only in the constrained application PATH; never execute metadata.
- Add bounded per-ID metadata lookup and generation-safe asynchronous refresh.
- Preserve app snapshots during refresh and healthy results beside anomalous metadata; failed queries retain unchecked candidates with a diagnostic.
- Match GLib empty/duplicate-key behavior without over-validating unrelated fields.
- Cover availability, provenance, resource/security limits, shared/fallback discovery and unchanged dispatch.

# 1.4.1 — Security and preference fixes

- Render menu and application text as plain text so markup cannot trigger resource loads.
- Preserve the configured VM connection during upgrades.
- Restore snapshots from older runtime file sets while retaining strict validation.
- Apply an external timeout to icon discovery.

# 1.4.0 — Open web URLs

- Recognize HTTP/HTTPS URLs and www. addresses in search.
- Open the selected URL in the default browser with one literal argument to xdg-open.
- Preserve query strings and fragments; reject unsupported schemes and embedded credentials.

# 1.3.0 — Virtual machine search

- Find local libvirt VMs by name or `vm`, with their current status shown.
- Start stopped guests, resume paused guests, and open running guests in virt-manager without restarting.
- Bound read-only discovery and validate local connection URIs and domain UUIDs before explicit launch actions.

# 1.2.1 — Dotfiles custom-menu support

- Allow an explicit real custom-menu path without following symlinks or relaxing file checks.
- Preserve this preference during local-installer upgrades.

# 1.2.0 — Search calculator

- Show arithmetic answers directly in search, including powers, percentages, parentheses, sqrt and abs.
- Enter or click copies the answer using Qt's clipboard and closes the launcher.
- Use a bounded arithmetic parser with no eval or shell execution; preserve ordinary application searches.

# 1.1.3 — Application search priority

- Rank matching applications before menu commands and categories, so searching Chromium puts the application before default-browser settings.

# 1.1.2 — Menu input and installer filesystem boundaries

- Read shared menus through a bounded no-follow helper with owner/type checks and a hard deadline.
- Replace FileView reads with periodic refresh requests, preserving last-good menus.
- Retain directory descriptors throughout installation, snapshots and restore; bound file reads and fsync publication.
- Add symlink, FIFO, file-growth, deadline, target-swap and backup-swap regression tests.

# 1.1.1 — Filesystem and resource boundaries

- Validate icon files beneath approved roots without following symlinks; pass bounded PNG snapshots to Qt.
- Cap scan bytes, records, visits, depth and image size; stop producers on overflow.
- Bound combined helper output and kill/reap process groups on overflow or timeout.
- Remove the hidden-menu-items warning while retaining command restrictions.

# 1.1.0 — Marketplace security review

- Stop evaluating shared menu strings as shell programs.
- Add a fixed command policy and typed Python broker; pin executable paths and sanitize child environment.
- Replace shell icon scanning with filesystem APIs.
- Hide unsupported or modified executable menu entries (see SECURITY.md).
- Add regression checks for menu injection and ambient PATH/startup hooks.

# Changes

## 1.0.0

- Display the title “Omarctalia Launcher”.
- Bundle the menu model and fix description-only overrides, JSONC parsing, schema validation, and menu hierarchy validation.
- Keep the working menu on configuration errors; show status messages for failed loads/lookups.
- Bound provider, availability and icon scans; preserve working data, reject obsolete results, and support retries.
- Cache and debounce icon scans instead of scanning on every summon.
- Report unsuccessful command exits through a detached supervisor.
- Add repeatable model, QML/key-event, failure-recovery, installer and rollback tests, including test-runner failure detection.
- Add a dependency check, setting-preserving installer, verified backups, and rollback conflict protection.

## 0.2.4

Working development baseline: category navigation, descriptions and search, optional vi controls, live theme colors, and installed-icon fallback.
