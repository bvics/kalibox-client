// Mga hakbang ng initial setup ng admin. Ang `key` ay pareho sa SETUP_STEPS ng server.
export const STEPS = [
  { key: 'gym', title: 'Gym information', text: 'This appears on receipts, reports, and the members\' app.' },
  { key: 'prices', title: 'Prices and commission', text: 'Check every amount. You can change them anytime in Settings.' },
  { key: 'payments', title: 'GCash and AUB', text: 'Upload the QR of each account that receives payments. Staff and members will see it when paying.' },
  { key: 'employees', title: 'Coaches and employees', text: 'Add everyone who gets paid. Check Coach for those who teach classes, and enter 0 as the daily rate if they are paid by commission only.' },
  { key: 'schedule', title: 'Weekly schedule', text: 'Add your regular classes. Choose a coach for each one, because a class with no coach has no commission.' },
  { key: 'accounts', title: 'Staff logins', text: 'Give each front desk staff their own login so it is clear who did what. Add a second admin too, so someone can reset your password if you forget it.' },
  { key: 'qr', title: 'Front desk QR', text: 'Members scan this with their phone to check in. Print it and post it where they can easily reach it.' },
  { key: 'device', title: 'Printer and notifications', text: 'These are for the device you are using now. Repeat this on other devices from Printer and Settings.' },
  { key: 'members', title: 'Existing members', text: 'Add the people who already paid before you started using this app, so they are not charged again.' }
]
export const stepsLeft = s => (s?.setup && !s.setup.done ? STEPS.filter(x => !s.setup.steps.includes(x.key)).length : 0)
export const setupPending = s => !!s?.setup && !s.setup.done
