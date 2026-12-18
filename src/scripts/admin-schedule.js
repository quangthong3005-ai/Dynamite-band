import { db } from './firebase.js'
import { collection, query, where, onSnapshot, doc, setDoc, addDoc, deleteDoc, getDocs, writeBatch, serverTimestamp } from 'firebase/firestore'

const $ = (id) => document.getElementById(id)
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const pad = (n) => String(n).padStart(2, '0')
const key = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
const parse = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) }
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e }

let view = new Date(); view.setDate(1)
let shows = []
let unsub = null
let unsubUp = null
let signedIn = false
let editingId = null
let selected = ''
let editing = null // the show as it was when the form opened

// Weekly series: each week is its own show document, linked by the same seriesId.
// The public site needs no change, because it already lists shows by date.
const MAX_WEEKS = 52
function weeklyDates(fromKey, untilKey, max = MAX_WEEKS) {
  const out = []
  if (!fromKey || !untilKey) return out
  const d = parse(fromKey)
  for (let i = 0; i < max; i++) {
    d.setDate(d.getDate() + 7)
    const k = key(d)
    if (k > untilKey) break
    out.push(k)
  }
  return out
}
const plusWeeks = (k, n) => { const d = parse(k); d.setDate(d.getDate() + 7 * n); return key(d) }
async function seriesDocs(seriesId) {
  const snap = await getDocs(query(collection(db, 'shows'), where('seriesId', '==', seriesId)))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

window.addEventListener('admin-state', (e) => {
  signedIn = e.detail.ok
  if (unsub) { unsub(); unsub = null }
  if (unsubUp) { unsubUp(); unsubUp = null }
  $('calLive').classList.remove('on')
  if (signedIn) subscribe(); else draw()
})

// grid starts on the Monday on or before the 1st and covers 6 weeks
function gridStart() { const d = new Date(view.getFullYear(), view.getMonth(), 1); const off = (d.getDay() + 6) % 7; d.setDate(d.getDate() - off); return d }

function subscribe() {
  if (unsub) unsub()
  const start = gridStart(); const end = new Date(start); end.setDate(end.getDate() + 41)
  unsub = onSnapshot(query(collection(db, 'shows'), where('date', '>=', key(start)), where('date', '<=', key(end))),
    (snap) => { shows = snap.docs.map((d) => ({ id: d.id, ...d.data() })); $('calLive').classList.add('on'); draw() },
    () => { $('calLive').classList.remove('on') })
  // upcoming list (next 60 days from today); one listener only
  if (unsubUp) return
  const t = new Date(); const t2 = new Date(); t2.setDate(t2.getDate() + 60)
  unsubUp = onSnapshot(query(collection(db, 'shows'), where('date', '>=', key(t)), where('date', '<=', key(t2))), (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')))
    const box = $('calUpcoming'); box.innerHTML = ''
    if (!list.length) box.append(el('p', 'text-stone-400 text-sm', 'No shows in the next 60 days.'))
    list.forEach((s) => {
      const d = parse(s.date)
      const b = el('button', 'cal-up'); b.type = 'button'
      b.append(el('b', '', DOW[(d.getDay() + 6) % 7] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3) + (s.start ? ' · ' + s.start : '')), el('span', '', s.title + (s.venue ? ' – ' + s.venue : '')), ...(s.seriesId ? [el('i', 'cal-weekly', 'Weekly')] : []))
      b.addEventListener('click', () => { view = new Date(d.getFullYear(), d.getMonth(), 1); subscribe(); openForm(s) })
      box.append(b)
    })
  })
}

function draw() {
  $('calTitle').textContent = MONTHS[view.getMonth()] + ' ' + view.getFullYear()
  const g = $('calGrid'); g.innerHTML = ''
  DOW.forEach((d) => g.append(el('div', 'cal-dow', d)))
  const start = gridStart(); const today = key(new Date())
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(d.getDate() + i)
    const k = key(d)
    const cell = el('div', 'cal-cell' + (d.getMonth() !== view.getMonth() ? ' out' : '') + (k === today ? ' today' : '') + (k === selected ? ' sel' : ''))
    cell.tabIndex = 0; cell.setAttribute('role', 'button'); cell.setAttribute('aria-label', 'Add show on ' + k)
    const num = el('div', 'cal-num'); num.append(el('span', '', String(d.getDate())), el('span', '', '+'))
    cell.append(num)
    const list = shows.filter((s) => s.date === k).sort((a, b) => (a.start || '').localeCompare(b.start || ''))
    list.slice(0, 3).forEach((s) => {
      const c = el('button', 'cal-chip ' + (s.scope || 'band') + (s.seriesId ? ' weekly' : ''), (s.seriesId ? '↻ ' : '') + (s.start ? s.start + ' ' : '') + s.title); c.type = 'button'; c.title = s.title + (s.seriesId ? ' (weekly)' : '')
      c.addEventListener('click', (ev) => { ev.stopPropagation(); openForm(s) })
      cell.append(c)
    })
    if (list.length > 3) cell.append(el('span', 'cal-more', '+' + (list.length - 3) + ' more'))
    const add = () => openForm({ date: k })
    cell.addEventListener('click', add)
    cell.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); add() } })
    g.append(cell)
  }
}

function openForm(s) {
  editingId = s.id || null
  selected = s.date || ''
  $('shTitle').value = s.title || ''; $('shDate').value = s.date || ''; $('shCity').value = s.city || ''
  $('shStart').value = s.start || ''; $('shEnd').value = s.end || ''; $('shVenue').value = s.venue || ''
  $('shNote').value = s.note || ''; $('shLink').value = s.link || ''
  $('shScope').value = s.scope || 'band'; $('shKind').value = s.kind || 'band'; $('shWith').value = s.with || ''
  editing = editingId ? { ...s } : null
  $('shRepeat').checked = false
  $('shUntil').value = s.date ? plusWeeks(s.date, 8) : ''
  $('shUntilWrap').hidden = true
  $('shRepeatInfo').textContent = ''
  $('shRepeatBox').hidden = !!s.seriesId
  $('shSeriesBox').hidden = !s.seriesId
  $('shSeriesAll').checked = true
  $('shSeriesInfo').textContent = ''
  if (s.seriesId) {
    seriesDocs(s.seriesId).then((list) => {
      const later = list.filter((x) => x.date > s.date).length
      $('shSeriesInfo').textContent = later ? later + ' later show' + (later > 1 ? 's' : '') + ' in this series.' : 'This is the last show in the series.'
    }).catch(() => {})
  }
  $('shDelete').hidden = !editingId
  $('shSave').textContent = editingId ? 'Save changes' : 'Add show'
  $('calForm').hidden = false
  $('shMsg').textContent = ''
  draw()
  $('calForm').scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  $('shTitle').focus()
}
function closeForm() { $('calForm').hidden = true; editingId = null; editing = null; selected = ''; draw() }

function repeatInfo() {
  const on = $('shRepeat').checked
  $('shUntilWrap').hidden = !on
  if (!on) { $('shRepeatInfo').textContent = ''; return }
  const n = weeklyDates($('shDate').value, $('shUntil').value).length
  $('shRepeatInfo').textContent = n
    ? 'Adds ' + n + ' more show' + (n > 1 ? 's' : '') + ', same day and time each week, until ' + $('shUntil').value + '. Max ' + MAX_WEEKS + ' weeks.'
    : 'Pick an end date at least one week after the show date.'
}
$('shRepeat').addEventListener('change', () => { if (!$('shUntil').value && $('shDate').value) $('shUntil').value = plusWeeks($('shDate').value, 8); repeatInfo() })
$('shUntil').addEventListener('input', repeatInfo)
$('shDate').addEventListener('input', repeatInfo)

$('calForm').addEventListener('submit', async (e) => {
  e.preventDefault()
  const data = {
    title: $('shTitle').value.trim(), date: $('shDate').value, city: $('shCity').value.trim(), start: $('shStart').value,
    end: $('shEnd').value, venue: $('shVenue').value.trim(), note: $('shNote').value.trim(), link: $('shLink').value.trim(),
    scope: $('shScope').value, kind: $('shKind').value, with: $('shWith').value.trim(),
  }
  const btn = $('shSave'); btn.disabled = true
  try {
    let msg = 'Saved. The website is updated.'
    if (editing && editing.seriesId && $('shSeriesAll').checked) {
      // change this show and every later one in the series; each keeps its own date
      const { date, ...rest } = data
      const later = (await seriesDocs(editing.seriesId)).filter((x) => x.date > editing.date)
      const batch = writeBatch(db)
      batch.set(doc(db, 'shows', editingId), data, { merge: true })
      later.forEach((x) => batch.set(doc(db, 'shows', x.id), rest, { merge: true }))
      await batch.commit()
      msg = 'Saved this show and ' + later.length + ' later show' + (later.length === 1 ? '' : 's') + ' in the series.'
    } else if ($('shRepeat').checked) {
      const dates = weeklyDates(data.date, $('shUntil').value)
      if (!dates.length) { $('shRepeatInfo').textContent = 'Pick an end date at least one week after the show date.'; return }
      // skip weeks that already have a show with the same title, so nothing is doubled
      const snap = await getDocs(query(collection(db, 'shows'), where('date', '>=', dates[0]), where('date', '<=', dates[dates.length - 1])))
      const taken = new Set(snap.docs.map((d) => d.data()).filter((x) => (x.title || '').trim().toLowerCase() === data.title.toLowerCase()).map((x) => x.date))
      const first = editingId ? doc(db, 'shows', editingId) : doc(collection(db, 'shows'))
      const seriesId = first.id
      const batch = writeBatch(db)
      batch.set(first, editingId ? { ...data, seriesId } : { ...data, seriesId, createdAt: serverTimestamp() }, { merge: true })
      const todo = dates.filter((k) => !taken.has(k))
      todo.forEach((k) => batch.set(doc(collection(db, 'shows')), { ...data, date: k, seriesId, createdAt: serverTimestamp() }))
      await batch.commit()
      msg = 'Saved. Added ' + todo.length + ' weekly show' + (todo.length === 1 ? '' : 's') + (taken.size ? ' (skipped ' + taken.size + ' week' + (taken.size === 1 ? '' : 's') + ' that already had it)' : '') + '.'
    } else if (editingId) await setDoc(doc(db, 'shows', editingId), data, { merge: true })
    else await addDoc(collection(db, 'shows'), { ...data, createdAt: serverTimestamp() })
    const d = parse(data.date)
    if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) { view = new Date(d.getFullYear(), d.getMonth(), 1); subscribe() }
    $('shMsg').textContent = msg
    editingId = null; editing = null; $('calForm').hidden = true; selected = ''; draw()
  } catch { $('shMsg').textContent = 'Could not save. Check that the Firestore rules are published.' } finally { btn.disabled = false }
})
$('shDelete').addEventListener('click', async () => {
  if (!editingId) return
  if (editing && editing.seriesId && $('shSeriesAll').checked) {
    const later = (await seriesDocs(editing.seriesId)).filter((x) => x.date > editing.date)
    if (!confirm('Delete this show and the ' + later.length + ' later show' + (later.length === 1 ? '' : 's') + ' in this weekly series? Earlier shows stay.')) return
    const batch = writeBatch(db)
    batch.delete(doc(db, 'shows', editingId))
    later.forEach((x) => batch.delete(doc(db, 'shows', x.id)))
    await batch.commit()
  } else {
    if (!confirm('Delete this show?')) return
    await deleteDoc(doc(db, 'shows', editingId))
  }
  closeForm()
})
$('shCancel').addEventListener('click', closeForm)
const move = (n) => { view = new Date(view.getFullYear(), view.getMonth() + n, 1); if (signedIn) subscribe(); else draw() }
$('calPrev').addEventListener('click', () => move(-1))
$('calNext').addEventListener('click', () => move(1))
$('calToday').addEventListener('click', () => { view = new Date(); view.setDate(1); if (signedIn) subscribe(); else draw() })
draw()
