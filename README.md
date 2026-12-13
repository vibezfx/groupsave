# GroupSave

React and TypeScript web app backed by Lovable Cloud. Group organisers create an invitation link or use their own authorised local list. Sharing the link through WhatsApp lets members choose to submit their own number. There is no WhatsApp login or automatic roster access.

## Development

Use the existing project environment for VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. Run npm install, npm run dev and npm run build. Run npx vitest run tests/contacts.test.ts for the file parser. The database migration depends on the template's profiles, user_roles and auth trigger. It was applied to GroupSave Cloud during setup. Do not apply the same migration twice. Run tests/entitlements.sql in a disposable database or SQL editor with auth schema access. It rolls back synthetic records.

## Account and group checks

1. Sign up as an organiser, confirm the email and create a link group. For shared use, configure a public app origin and allow its auth redirects. Private previews require editor access.
2. Open the link with a different account. Check the group name before consenting. Test withdrawal on the same link. It removes the active listing, but cannot revoke downloads.
3. Refresh the organiser's list, verify masking, compare a phonebook file, add a prefix and export a VCF. Verify history, download retry and shared free allowance. The daily counter tracks exported numbers, not phone imports.
4. Local lists are read in memory. Reloading requires selecting the file again. Use the same group to retain its export history. The file flow is a convenience feature, not a paid data source.
5. The private gs.admins table controls access to aggregate totals in Settings. Add only verified owner UUIDs through the database administrator. Nobody is automatically an administrator.

## Payments

The checkout control is off by default. Deploy supabase/functions/groupsave-pay to the linked project. Configure PAYSTACK_SECRET_KEY only on the server, GROUPSAVE_URL as the approved HTTPS callback origin and VITE_GS_PAYMENTS=enabled only after sandbox verification. Check the ₦900 transaction, wrong-user rejection, replay and 168-hour expiry. The callback requires a signed-in buyer. A lost callback requires verification with the original reference. There is no webhook reconciliation yet. Do not take live payments before testing recovery.

## Android

The Android test workflow packages the local web bundle in Capacitor 7. Set VITE_GROUPSAVE_URL to the hosted web origin at build time for external invitation links. No native session data should be committed. For testing, install only your private build and verify compare, permission denial, retry, and direct save on a spare device. Debug signing is temporary. A production build needs stable release signing and a verified download channel. iPhone users can use Safari and Add to Home Screen, then import a VCF.
