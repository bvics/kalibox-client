# Admin Guide

For the owner of KALIBOX. Admins can also do everything in the Staff Guide. This guide covers what only an admin can do.

## Initial setup

![Initial setup](images/gabay-start.webp)

The first time an admin logs in, the app opens **Initial setup**. Follow the steps in order:

1. **Gym information:** name, address, and contact number.
2. **Prices and commission:** check every amount.
3. **GCash and AUB:** upload the QR of each account.
4. **Coaches and employees:** add them and check **Coach** for those who teach.
5. **Weekly schedule:** add your classes and choose their coaches.
6. **Staff logins:** one login for each staff member, and a second admin.
7. **Front desk QR:** print it and post it.
8. **Printer and notifications:** for the device you are using.
9. **Existing members:** add those who already paid, with their expiration dates.

Your progress is saved after each step. Press **Continue later** to leave, then open **Initial setup** in the menu to go on. Press **Skip for now** to come back to a step, or **We do not need this** if it does not apply to your gym.

When every step is done, press **Finish setup**. It disappears from the menu, but you can open it again from this page.

## Gym and prices

![Settings](images/gabay-settings.webp)

1. Open **Settings** and enter the gym name, address, and contact number.
2. Check the prices: **Annual membership, first year**, **Membership renewal**, then the **Member** and **Non-member** price for daily, student daily, monthly, and student monthly. A member is someone whose annual membership is active. If daily visits are free for members, set their daily rate to **0**.
3. In **Reminder before expiration**, enter how many days before expiration the warning should appear.
4. In **Maximum staff discount**, enter the limit in %. If it is **0**, only admins can give discounts.
5. Press **Save**.

The first-year price is for people who have never been members. Everyone else pays the renewal price, even if their membership expired long ago.

New prices only apply to future check-ins. Past payments do not change.

## Coach commission

1. In **Attendance and payroll**, **Employees**, add each coach and check **Coach**. If they are paid by commission only, enter **0** as the daily rate.
2. In **Classes**, **Weekly schedule**, choose the coach of each class.
3. In **Settings**, check the amounts under **Coach commission**: monthly client, student, and regular client.

The coach earns a fixed amount for each client marked as attended, for every class, even if the client has not paid yet. A student on a monthly plan counts as a monthly client. Regular means a daily client who is not a student, member or not.

A class with no coach chosen has no commission. Walk-ins count only if staff added them to the class. Staff cannot see commissions.

## Gym GCash and AUB

![GCash in Settings](images/gabay-settings-gcash.webp)

GCash and AUB each have their own section. For each one:

1. Enter the number and account name.
2. In the GCash or AUB app, open the QR for receiving money and save the picture.
3. Press **Upload QR**, choose the picture, then **Save**.

Members will see it when they load their wallet, and it appears at the front desk for GCash and AUB payments.

## Admin and staff accounts

![Admins and staff](images/gabay-settings-staff.webp)

**To add one:** at the bottom of **Settings**, choose the account type, enter the name, username, and temporary password, then press **Add**. They will change the password at first login. Give each staff member their own account so it is clear who did what.

**Forgot password:** press **Reset password** and give them the new temporary password.

**No longer works here:** press **Deactivate**. They can no longer log in, but their records stay.

All admins have equal access. Add a second admin so someone can reset your password if you forget it.

## Existing gym members

![Existing member](images/gabay-dating-member.webp)

For people who paid for a membership before the gym started using the app:

1. In **Members**, press **Add member** and enter the name and mobile number.
2. In **Current expiration**, enter the date their annual membership ends. If they have a monthly plan, enter its date in **Monthly plan until**.
3. Press **Save** and give them the temporary password.

If they registered on their own, open their profile, press **Edit**, and enter the date there.

No payment is recorded, so this is not counted as income. When they renew, they pay the renewal price, and 1 year is added to this date if it has not passed yet.

Only an admin can set these. Each date can no longer be changed once the member pays for it in the app.

## Dashboard

![Admin dashboard](images/gabay-admin-dashboard.webp)

See today's income, the expected cash in the drawer, gym visits, and anything that needs attention. It also shows this month's income, expenses, and net, plus graphs of recent days.

## Past days

Only admins can see past records. Change the date in **Payment records**, **Cash drawer**, **Expenses**, **Attendance**, and **Report**.

You can also edit or void an old payment. If it was paid in cash, the cash drawer for that day must be open.

## Cash drawer and owner's money

![Closed cash drawer](images/gabay-kaha-sarado.webp)

- **History:** a list of each day and whether it was balanced, short, or over.
- **Reopen:** for a closed day that needs a correction. Enter the reason, make the correction, then close it again.
- **Money in from owner:** your personal money added to the drawer. This is not income.
- **Money out to owner:** money you took. This is not an expense.

If you paid a bill with your own money, record it under **Expenses** and choose **Owner's money** in **Paid from**.

## Employees

![New employee](images/gabay-empleyado-bago.webp)

In **Attendance and payroll**, choose **Employees**, then **Add employee**. Enter the position and daily rate. Check **Coach** if they teach classes.

This is separate from a login account. An employee, such as a utility worker, does not need an account.

## Payroll

![Salary payment](images/gabay-payroll-bayad.webp)

1. Make sure attendance is complete under **Daily**.
2. In **Payroll**, choose the **From** and **To** dates.
3. For a coach, press **Commission** to see the clients in each class.
4. Press **Pay** next to the employee.
5. Enter any **Additions** (e.g. holiday) and **Deductions** (e.g. cash advance, SSS), and what they are for.
6. Choose where the money came from, then press **Record as paid**.
7. Press **Payslip** to print it.

How pay is calculated: Present counts as one day and Half Day as half. OT is the daily rate ÷ 8 × 1.25 per hour. Leave and days off are unpaid; enter them under Additions if they will be paid. Commission is added automatically.

The app does not calculate SSS, PhilHealth, Pag-IBIG, or taxes. Enter these under Deductions.

Days and class attendance that are already paid are locked. If something is wrong, **Void** the salary first, correct the attendance, then pay again. Staff cannot see whose salary it is.

## Reports

![Month to Date](images/gabay-report-mtd.webp)

- **End of Day:** a summary of one day.
- **Month to Date:** one month, or choose **Custom** for your own dates.
- **Year to Date:** each month of the year.

Each report has **Excel**, **PDF**, and **Print**.

When reading the reports:

- **Net** = income − expenses.
- Wallet load is not income until it is used.
- Discounts are already deducted from income, and voided payments are not included.
- Money the owner put in or took out is not counted as income or expenses.

## Audit trail

![Audit trail](images/gabay-audit.webp)

Every void, edit, discount, deletion, password reset, and settings change is recorded here: who did it, when, the previous value, and the reason. Only admins can see it, it cannot be changed in the app, and it is kept for 2 years.

Check it weekly. Use **Type** or **By** to narrow it down.

## Back up your data

![Backup](images/gabay-backup.webp)

There is no automatic backup, so save a copy at least once a week and before any big change.

1. Open **Settings** and go to **Backup**.
2. Press **Back up now** and wait until it says the backup is saved. Do not close the app while it is working.
3. Find the file in the **Downloads** of your device. Its name starts with **kalibox-backup** and has the date and time.
4. Keep another copy somewhere else, such as a USB drive or your own Google Drive, in case the device is lost.

- The file has everything in the app: members and pictures, payments, wallet, check-ins, classes, cash drawer, expenses, employees, payroll, and settings.
- The records and routines in the members' **My Training** page are included, but locked so that no one can read them from the file. Only the member can see them in the app.
- It contains personal information. Do not send it to anyone except RDT Systems.
- It is for restoring the system and cannot be opened like a document. To read or print records, use the Excel and PDF buttons in **Reports**.
- If data is ever lost, send the latest file to RDT Systems to restore it. Anything recorded after that backup will not be included.
- Every backup is recorded in the **Audit trail**.

## Notifications

In **Settings**, turn on **Push notifications** on each device that should receive alerts. On iPhone, add the app to the Home Screen first.

## Troubleshooting

- **Forgot your password:** ask another admin, or RDT Systems, to reset it.
- **The cash drawer does not balance:** check Payment records for a wrong payment method, and Expenses for anything not recorded.
- **Wrong payment amount:** void it and charge again. Only the payment method, reference, and walk-in name can be edited.
- **The app takes long to open:** wait up to one minute.
