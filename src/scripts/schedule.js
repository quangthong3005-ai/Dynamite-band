import { firebaseConfig } from './firebase-config.js'

// Upcoming shows on the home page. Shows come live from Firestore (collection "shows"),
// so edits made in the admin calendar appear here without reloading.
const weekEl = document.getElementById('schWeek')
if (weekEl) {
  const liveEl = document.getElementById('schLive')
  const pill = document.getElementById('nextShow')
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  let shows = []
  let loaded = false
  let failed = false
  let unsub = null
  let subFor = ''
  const CACHE = 'dyn-shows-v1'
  const keep = (list) => list.filter((s) => s && s.date && s.title && s.scope !== 'qt')
  // last schedule seen on this device, shown at once while the fresh one loads
  try {
    const c = JSON.parse(localStorage.getItem(CACHE) || 'null')
    if (c && Array.isArray(c.shows)) { shows = keep(c.shows); loaded = true }
  } catch {}
  const save = () => { try { localStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), shows })) } catch {} }

  const pad = (n) => String(n).padStart(2, '0')
  const key = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
  const parse = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) }
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e }
  const when = (s) => { const [h, m] = (s.start || '23:59').split(':').map(Number); const d = parse(s.date); d.setHours(h || 0, m || 0, 0, 0); return d }

  // only the next 7 days (today + 6) are shown; a weekly show appears once its date is inside this window
  const WINDOW_DAYS = 7
  const MAX = 8
  function render() {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    // upcoming shows in the next 7 days, soonest first; a show stays listed until its day is over
    const upcoming = shows
      .filter((s) => addDays(parse(s.date), 1) > now && parse(s.date) < addDays(today, WINDOW_DAYS))
      .sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')))
    weekEl.innerHTML = ''
    if (!loaded && !failed) {
      // first visit, still fetching: never say "no shows" before we know
      weekEl.append(el('div', 'sch-loading', 'Loading the schedule…'))
      if (pill) pill.hidden = true
      return
    }
    upcoming.slice(0, MAX).forEach((s) => {
      const d = parse(s.date)
      const diff = Math.round((d - today) / 86400000)
      const e = el(s.link ? 'a' : 'article', 'sch-show' + (diff === 0 && s.start && when(s) < now ? ' past' : ''))
      if (s.link) { e.href = s.link; e.target = '_blank'; e.rel = 'noopener' }
      const date = el('div', 'sch-date')
      date.append(el('b', '', pad(d.getDate())), el('small', '', DAYS[d.getDay()] + ' · ' + MONTHS[d.getMonth()]))
      const main = el('div', 'sch-main')
      if (diff <= 1) main.append(el('span', 'sch-tag', diff === 0 ? 'Today' : 'Tomorrow'))
      main.append(el('span', 'sch-title', s.title))
      const where = [s.venue, s.city].filter(Boolean).join(', ')
      if (where) main.append(el('span', 'sch-where', where))
      if (s.note) main.append(el('span', 'sch-note', s.note))
      e.append(date, main, el('strong', 'sch-time', s.start ? s.start + (s.end ? '–' + s.end : '') : 'All day'))
      weekEl.append(e)
    })
    const none = el('div', 'sch-none')
    none.append(el('span', '', upcoming.length ? 'Want the band at your event too?' : failed ? 'The schedule did not load. Ask us about your date.' : 'No public shows in the next 7 days. Your date could be next.'))
    const cta = el('a', 'btn btn-solid btn-small', 'Ask about your date')
    cta.href = 'booking.html'
    none.append(cta)
    weekEl.append(none)
    // next show pill in the hero
    const next = shows.filter((s) => parse(s.date) < addDays(today, WINDOW_DAYS)).map((s) => ({ s, t: when(s) })).filter((x) => (x.s.start ? x.t >= now : addDays(parse(x.s.date), 1) > now)).sort((a, b) => a.t - b.t)[0]
    if (next && pill) {
      const d = parse(next.s.date)
      const diff = Math.round((d - today) / 86400000)
      const label = diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()]
      pill.textContent = ''
      pill.append(el('i', 'dot'), el('span', '', 'Next show · ' + label + (next.s.start ? ' · ' + next.s.start : '') + ' · ' + next.s.title))
      pill.hidden = false
    } else if (pill) pill.hidden = true
  }

  // quick first load over plain HTTPS, without waiting for the Firebase SDK to download
  async function quickLoad() {
    if (!firebaseConfig.apiKey) { failed = true; render(); return }
    const now = new Date()
    const range = (op, v) => ({ fieldFilter: { field: { fieldPath: 'date' }, op, value: { stringValue: v } } })
    const body = { structuredQuery: { from: [{ collectionId: 'shows' }], where: { compositeFilter: { op: 'AND', filters: [range('GREATER_THAN_OR_EQUAL', key(now)), range('LESS_THAN_OR_EQUAL', key(addDays(now, WINDOW_DAYS - 1)))] } } } }
    try {
      const res = await fetch('https://firestore.googleapis.com/v1/projects/' + firebaseConfig.projectId + '/databases/(default)/documents:runQuery?key=' + firebaseConfig.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (!res.ok) throw new Error(res.status)
      const rows = await res.json()
      if (liveFirst) return
      shows = keep(rows.filter((r) => r.document).map((r) => {
        const o = { id: r.document.name.split('/').pop() }
        for (const [k, v] of Object.entries(r.document.fields || {})) o[k] = v.stringValue ?? v.integerValue ?? v.booleanValue ?? ''
        return o
      }))
      loaded = true
      save()
      render()
    } catch {
      if (!loaded) { failed = true; render() }
    }
  }
  let liveFirst = false

  async function subscribe() {
    const now = new Date()
    const from = key(now)
    if (from === subFor) return
    subFor = from
    if (unsub) { unsub(); unsub = null }
    if (!firebaseConfig.apiKey) return
    try {
      const [{ db }, f] = await Promise.all([import('./firebase.js'), import('firebase/firestore')])
      const q = f.query(f.collection(db, 'shows'), f.where('date', '>=', from), f.where('date', '<=', key(addDays(now, WINDOW_DAYS - 1))))
      unsub = f.onSnapshot(q, (snap) => {
        shows = keep(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        loaded = true
        failed = false
        liveFirst = true
        save()
        liveEl.classList.add('on')
        render()
      }, () => { liveEl.classList.remove('on') })
    } catch { liveEl.classList.remove('on') }
  }

  quickLoad()
  render()
  subscribe()
  // keep "today", past shows and the next-show pill correct while the page stays open
  setInterval(() => { subscribe(); render() }, 30000)
}
