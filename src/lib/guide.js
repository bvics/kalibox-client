/*
| In-app guide. Ang laman ay nasa src/guide/*.md: ang bawat "## " ay isang paksa.
| Suportado lang: talata, "- ", "1. ", **makapal**, at ![caption](images/…).
*/
const TEXT = import.meta.glob('../guide/*.md', { query: '?raw', import: 'default' })
const IMAGES = import.meta.glob('../guide/images/*.webp', { query: '?url', import: 'default', eager: true })
const PHONE = /gabay-(login|register|member-(pass|menu|classes|load))\.webp$/ // kuha sa cellphone

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const plain = s => s.replace(/\*\*/g, '')
// "a **b** c" → [['a ', false], ['b', true], [' c', false]]
const inline = s => s.split('**').map((t, i) => [t, i % 2 === 1]).filter(([t]) => t)

function parse (md, set) {
  const topics = []; let t = null
  for (const line of md.split(/\r?\n/)) {
    let m
    if ((m = line.match(/^## (.+)/))) { t = { id: `${set}-${slug(m[1])}`, title: m[1], blocks: [], text: m[1] }; topics.push(t) } else if (!t || !line.trim()) continue
    else if ((m = line.match(/^!\[(.*)\]\(images\/(.+)\)/))) {
      const phone = PHONE.test(m[2])
      t.blocks.push({ type: 'img', src: IMAGES[`../guide/images/${m[2]}`], caption: m[1], phone, w: phone ? 585 : 1180, h: phone ? 1140 : 760 })
    } else {
      m = line.match(/^(?:(\d+)\.|-) (.+)/)
      const type = !m ? 'p' : m[1] ? 'ol' : 'ul'; const body = m ? m[2] : line; const last = t.blocks.at(-1)
      if (m && last?.type === type) last.items.push(inline(body)); else t.blocks.push({ type, items: [inline(body)] })
      t.text += ` ${plain(body)}`
    }
  }
  return topics
}

// Admin: sarili niyang gabay at ang pang-staff, dahil kaya niya ang dalawa
export async function loadGuide (role) {
  const sets = { Owner: [['admin', 'Para sa admin'], ['staff', 'Araw-araw sa front desk']], Staff: [['staff', '']], Member: [['member', '']] }[role] || []
  return Promise.all(sets.map(async ([set, title]) => ({ title, topics: parse(await TEXT[`../guide/${set}.md`](), set) })))
}

// Paksang bubuksan ng "Paano ito?" sa bawat page
const HELP = {
  Member: { '/pass': 'mag-check-in-sa-gym', '/schedule': 'sumali-sa-class', '/wallet': 'magpa-load-ng-wallet', '/password': 'palitan-ang-password-at-kulay-ng-app' },
  Staff: {
    '/dashboard': 'araw-araw-na-gagawin', '/desk': 'mag-check-in-ng-member', '/records': 'payment-records', '/members': 'gumawa-ng-account-ng-member', '/members/registrations': 'i-approve-ang-mga-nag-register', '/members/:id': 'profile-ng-member',
    '/classes': 'classes', '/classes/:id': 'classes', '/topups': 'load-ng-wallet', '/cash': 'buksan-ang-kaha', '/expenses': 'gastos-at-galaw-ng-cash', '/attendance': 'attendance-ng-empleyado', '/reports': 'report-ng-araw', '/printer': 'printer-ng-resibo'
  },
  Owner: { '/dashboard': 'dashboard', '/reports': 'mga-report', '/audit': 'audit-trail', '/settings': 'unang-setup', '/attendance?payroll': 'payroll', '/attendance?employees': 'mga-empleyado' }
}
export function helpLink (role, route) {
  const path = route.matched[0]?.path
  const own = HELP[role]?.[`${path}?${route.query.tab}`] || HELP[role]?.[path]
  if (own) return `/guide/${{ Owner: 'admin', Staff: 'staff', Member: 'member' }[role]}-${own}`
  const shared = role === 'Owner' && HELP.Staff[path]
  return shared ? `/guide/staff-${shared}` : '/guide'
}
