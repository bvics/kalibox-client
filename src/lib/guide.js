/*
| In-app guide. Ang laman ay nasa src/guide/*.md: ang bawat "## " ay isang paksa.
| Suportado lang: talata, "- ", "1. ", **makapal**, at ![caption](images/…).
*/
const TEXT = import.meta.glob('../guide/*.md', { query: '?raw', import: 'default' })
const IMAGES = import.meta.glob('../guide/images/*.webp', { query: '?url', import: 'default', eager: true })
const PHONE = /gabay-(install|started|login|register|member-(pass|menu|classes|load|hours|records|progress|routines|waiver))\.webp$/ // kuha sa cellphone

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
  const sets = { Owner: [['admin', 'For admins'], ['staff', 'Daily front desk work']], Staff: [['staff', '']], Member: [['member', '']] }[role] || []
  return Promise.all(sets.map(async ([set, title]) => ({ title, topics: parse(await TEXT[`../guide/${set}.md`](), set) })))
}

// Paksang bubuksan ng "Paano ito?" sa bawat page
const HELP = {
  Member: { '/pass': 'check-in-at-the-gym', '/schedule': 'join-a-class', '/waiver': 'agree-to-the-waiver', '/gym': 'gym-hours-and-rules', '/training': 'track-your-personal-records', '/training?routines': 'plan-your-routines', '/wallet': 'load-your-wallet', '/password': 'change-your-password-and-theme' },
  Staff: {
    '/dashboard': 'daily-routine', '/desk': 'check-in-a-member', '/records': 'payment-records', '/members': 'create-a-member-account', '/members/registrations': 'approve-registrations', '/members/:id': 'member-profile',
    '/classes': 'classes', '/classes/:id': 'classes', '/topups': 'wallet-load', '/cash': 'open-the-cash-drawer', '/expenses': 'expenses-and-cash-movements', '/attendance': 'employee-attendance', '/reports': 'daily-report', '/settings': 'membership-waiver', '/printer': 'receipt-printer'
  },
  Owner: { '/start': 'initial-setup', '/dashboard': 'dashboard', '/reports': 'reports', '/audit': 'audit-trail', '/settings': 'gym-and-prices', '/attendance?payroll': 'payroll', '/attendance?employees': 'employees' }
}
export function helpLink (role, route) {
  const path = route.matched[0]?.path
  const own = HELP[role]?.[`${path}?${route.query.tab}`] || HELP[role]?.[path]
  if (own) return `/guide/${{ Owner: 'admin', Staff: 'staff', Member: 'member' }[role]}-${own}`
  const shared = role === 'Owner' && HELP.Staff[path]
  return shared ? `/guide/staff-${shared}` : '/guide'
}
