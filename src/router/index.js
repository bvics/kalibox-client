import { createRouter, createWebHistory } from 'vue-router'
import { setupPending } from '../lib/setup'
import { useSession } from '../stores/session'

const staff = { role: 'staff' }
const member = { role: 'member' }
const sup = { role: 'super' }
const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', redirect: () => { const s = useSession(); return s.isSuper ? '/super/accounts' : s.isOwner ? (setupPending(s.settings) && !s.viewer ? '/start' : '/dashboard') : s.isStaff ? '/desk' : '/pass' } },
    { path: '/login', component: () => import('../views/LoginView.vue'), meta: { open: true } },
    { path: '/register', component: () => import('../views/RegisterView.vue'), meta: { open: true } },
    { path: '/setup', component: () => import('../views/SetupView.vue'), meta: { open: true } },
    { path: '/password', component: () => import('../views/PasswordView.vue') },
    { path: '/guide/:topic?', component: () => import('../views/GuideView.vue'), beforeEnter: () => (useSession().isSuper ? '/' : true) },
    { path: '/dashboard', component: () => import('../views/staff/DashboardView.vue'), meta: staff },
    { path: '/start', component: () => import('../views/staff/StartView.vue'), meta: { ...staff, admin: true } },
    { path: '/desk', component: () => import('../views/staff/DeskView.vue'), meta: staff },
    { path: '/records', component: () => import('../views/staff/RecordsView.vue'), meta: staff },
    { path: '/members', component: () => import('../views/staff/MembersView.vue'), meta: staff },
    { path: '/members/registrations', component: () => import('../views/staff/RegistrationsView.vue'), meta: staff },
    { path: '/members/:id', component: () => import('../views/staff/MemberView.vue'), meta: staff },
    { path: '/classes', component: () => import('../views/staff/ClassesView.vue'), meta: staff },
    { path: '/classes/:id', component: () => import('../views/staff/RosterView.vue'), meta: staff },
    { path: '/topups', component: () => import('../views/staff/TopUpsView.vue'), meta: staff },
    { path: '/cash', component: () => import('../views/staff/CashView.vue'), meta: staff },
    { path: '/expenses', component: () => import('../views/staff/ExpensesView.vue'), meta: staff },
    { path: '/attendance', component: () => import('../views/staff/AttendanceView.vue'), meta: staff },
    { path: '/alerts', component: () => import('../views/staff/AlertsView.vue'), meta: staff },
    { path: '/reports', component: () => import('../views/staff/ReportsView.vue'), meta: staff },
    { path: '/audit', component: () => import('../views/staff/AuditView.vue'), meta: { ...staff, admin: true } },
    { path: '/printer', component: () => import('../views/staff/PrinterView.vue'), meta: staff },
    { path: '/settings', component: () => import('../views/staff/SettingsView.vue'), meta: staff },
    { path: '/pass', component: () => import('../views/member/PassView.vue'), meta: member },
    { path: '/schedule', component: () => import('../views/member/ScheduleView.vue'), meta: member },
    { path: '/gym', component: () => import('../views/member/GymView.vue'), meta: member },
    { path: '/waiver', component: () => import('../views/member/WaiverView.vue'), meta: member },
    { path: '/training', component: () => import('../views/member/TrainingView.vue'), meta: member },
    { path: '/wallet', component: () => import('../views/member/WalletView.vue'), meta: member },
    { path: '/super/accounts', component: () => import('../views/super/AccountsView.vue'), meta: sup },
    { path: '/super/usage', component: () => import('../views/super/UsageView.vue'), meta: sup },
    { path: '/super/log', component: () => import('../views/super/LogView.vue'), meta: sup },
    { path: '/super/clear', component: () => import('../views/super/ClearView.vue'), meta: sup },
    { path: '/:x(.*)*', redirect: '/' }
  ]
})
router.beforeEach(async to => {
  const s = useSession()
  await s.restore().catch(() => {})
  if (to.meta.open) return s.user && to.path !== '/setup' ? '/' : true
  if (!s.user) return '/login'
  if (s.user.mustChangePassword && to.path !== '/password') return '/password'
  if (s.user.waiverDue && !s.user.mustChangePassword && to.path !== '/waiver') return '/waiver'
  const mine = s.isSuper ? 'super' : s.isStaff ? 'staff' : 'member'
  if (to.meta.role && to.meta.role !== mine) return '/'
  if (to.meta.admin && !s.isOwner) return '/'
})
export default router
