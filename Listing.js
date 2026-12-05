// Omarctalia listing: the ordered Results shown for the current menu and
// search, and the Request each Result makes when selected. Pure logic with no
// QML or I/O, so it runs in the launcher and in Node tests alike. Callers pass
// the helpers it needs:
//   {model: MenuModel, describe: MenuDescriptions.describe,
//    calculate: Calculator.calculate, normalizeUrl: UrlSearch.normalize}
//
// A `catalog` here is the catalog's judged Menu rows and `when` answers:
//   {model: MenuModel, items, itemOrder, when}

function catalogRow(catalog, id) {
  return catalog.model.item(catalog.items, id)
}

// Whether a Menu row's own conditions allow it here: not a Blocked row, its
// `when` holds, and a menu, or the menu a link leads to (through any `when` on
// the way), has something to show. A Provider menu fills on demand, so it
// counts as having something. `depth` bounds the search below a menu.
function visibleHere(catalog, row, depth) {
  if (!row || row.policyBlocked) return false
  var when = catalog.when
  if (row.when && (!when || when[row.id] !== true)) return false
  if (row.kind !== "menu" && row.kind !== "link") return true
  if (row.provider) return true

  var guard = depth || 0
  if (guard >= 32) return false

  var target = row
  var hops = 0
  while (target && target.kind === "link" && hops++ < 32) {
    target = catalogRow(catalog, target.target)
    if (target && target.when && (!when || when[target.id] !== true)) return false
  }
  if (!target || target.kind !== "menu") return false
  if (target.provider) return true
  var order = Array.isArray(catalog.itemOrder) ? catalog.itemOrder : []
  for (var i = 0; i < order.length; i++) {
    var child = catalogRow(catalog, order[i])
    if (child && child.parent === target.id && visibleHere(catalog, child, guard + 1)) return true
  }
  return false
}

// The row a link finally leads to (never itself a link), or null if the link
// leads nowhere or round in a cycle.
function linkDestination(catalog, row) {
  var seen = ({})
  while (row && row.kind === "link") {
    if (seen[row.id]) return null
    seen[row.id] = true
    row = catalogRow(catalog, row.target)
  }
  return row || null
}

// The row a shown Menu row leads to (the row itself, or a link's destination),
// or null when it is not shown. Its own conditions must allow it, no menu above
// it may be blocked or hidden (a Blocked row hides everything beneath it), and
// a link is shown only if the row it leads to is itself shown.
function shownDestination(catalog, row) {
  if (!visibleHere(catalog, row)) return null
  var parent = catalogRow(catalog, row.parent)
  for (var depth = 0; parent && parent.id !== "root" && depth < 32; depth++) {
    if (!visibleHere(catalog, parent)) return null
    parent = catalogRow(catalog, parent.parent)
  }
  if (row.kind !== "link") return row
  var destination = linkDestination(catalog, row)
  return destination && shownDestination(catalog, destination)
}

function isShown(catalog, row) {
  return shownDestination(catalog, row) !== null
}

// A Disabled row: its `disabled` condition holds or has no answer yet.
function isDisabled(row, disabledAnswers) {
  return Boolean(row && row.disabled && (!disabledAnswers || disabledAnswers[row.id] !== false))
}

// What selecting a Result asks for, or null when it asks for nothing (a
// Disabled row, or a calculation that failed). `broker` Requests name the
// broker operation and its value; the broker runs only reviewed commands,
// validates the value and refuses a Disabled row's action, but does not check
// `when` again (docs/adr/0002). `destination` is the ID of the menu a menu or
// link Result opens.
function requestFor(result, destination) {
  if (result.disabled || result.kind === "calculator-error") return null
  if (result.kind === "calculator") return {type: "copy", value: result.value}
  if (result.kind === "menu" || result.kind === "link") return {type: "enter", menu: destination}
  if (result.kind === "vm") return {type: "vm-open", uri: result.uri, uuid: result.uuid}
  if (result.kind === "url") return {type: "broker", mode: "url", value: result.url}
  if (result.kind === "app") return {type: "broker", mode: "app", value: result.appId}
  if (result.choice) return {type: "broker", mode: result.choice.provider, value: result.choice.value}
  return {type: "broker", mode: "action", value: result.id}
}

// The Listing for one menu and search. `input` holds the catalog's items and
// itemOrder (with App rows merged in), the activeMenu, the raw search text,
// the condition answers ({when, checked, disabled}) and the virtual machines.
function build(input, helpers) {
  var model = helpers.model
  var answers = input.answers || ({})
  var catalog = {model: model, items: input.items || ({}), itemOrder: input.itemOrder || [], when: answers.when}
  var activeMenu = input.activeMenu || "root"
  var text = String(input.query || "")
  var query = text.toLowerCase().trim()
  var terms = query.split(/\s+/)
  var matches = function(haystack) { return terms.every(function(term) { return haystack.indexOf(term) !== -1 }) }
  var results = []
  var destinations = ({})
  for (var i = 0; i < catalog.itemOrder.length; i++) {
    var row = catalogRow(catalog, catalog.itemOrder[i])
    var destination = row && row.id !== "root" ? shownDestination(catalog, row) : null
    if (!destination) continue
    if (!query && row.parent !== activeMenu) continue
    if (query && !model.isDescendantOf(catalog.items, row.id, activeMenu)) continue
    var description = helpers.describe(row)
    var path = model.parentPathFor(catalog.items, row.id)
    var haystack = [row.label, description, row.id, path, (row.aliases || []).join(" ")].join(" ").toLowerCase()
    if (query && !matches(haystack)) continue
    var disabled = isDisabled(row, answers.disabled)
    destinations[row.id] = destination.id
    results.push({id: row.id, name: model.labelFor(row, answers.checked, disabled), kind: row.kind, disabled: disabled,
                  target: row.target, appId: row.appId || "", action: row.action, choice: row.choice,
                  icon: row.appIcon || "", glyph: row.icon || "", iconFont: row.iconFont || "",
                  comment: query ? [path, description].filter(function(v) { return v }).join(" · ") : description,
                  order: row.order || 0})
  }
  if (query && (activeMenu === "root" || activeMenu === "apps")) {
    var machines = input.machines || []
    for (var m = 0; m < machines.length; m++) {
      var machine = machines[m]
      if (!matches((machine.name + " virtual machine vm").toLowerCase())) continue
      // Only states the broker opens promise a console; it checks the state again when selected.
      var verb = machine.state === "Stopped" ? "Start and open console" : machine.state === "Paused" ? "Resume and open console"
        : machine.state === "Running" || machine.state === "Busy" ? "Open console" : "Check in virt-manager"
      results.push({id: machine.id, kind: "vm", name: machine.name, uuid: machine.uuid, uri: machine.uri,
                    glyph: "▣", comment: "Virtual machine · " + machine.state + " · " + verb, order: 0})
    }
  }
  results.sort(function(a, b) {
    if (query) {
      var aLaunchable = a.kind === "app" || a.kind === "vm"
      var bLaunchable = b.kind === "app" || b.kind === "vm"
      if (aLaunchable !== bLaunchable) return aLaunchable ? -1 : 1
      var aStarts = a.name.toLowerCase().indexOf(query) === 0
      var bStarts = b.name.toLowerCase().indexOf(query) === 0
      if (aStarts !== bStarts) return aStarts ? -1 : 1
    }
    if (a.kind === "app" && b.kind === "app") return a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
    return a.order - b.order
  })
  var webUrl = helpers.normalizeUrl(text)
  if (webUrl) results.unshift({id: "web-url", kind: "url", name: "Open in browser", url: webUrl, glyph: "↗", comment: webUrl})
  var calculation = helpers.calculate(text)
  if (calculation) results.unshift({id: "calculator-result", kind: calculation.error ? "calculator-error" : "calculator",
    name: calculation.error || calculation.value, value: calculation.value || "", glyph: "=",
    comment: calculation.error ? "Calculator · + − × / ^ % and parentheses" : "Calculator · Enter or click to copy"})
  for (var r = 0; r < results.length; r++) results[r].request = requestFor(results[r], destinations[results[r].id])
  return results
}

if (typeof module !== "undefined") {
  module.exports = {visibleHere: visibleHere, linkDestination: linkDestination, isShown: isShown, isDisabled: isDisabled,
                    requestFor: requestFor, build: build}
}
