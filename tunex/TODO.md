# TODO — TuneX Admin Approval Workflow

## Steps
- [ ] Fix `register-request` to create/update `public.profiles` with `role='pending_admin'` and `approval_status='pending'` (and store applicant metadata used in emails).
- [ ] Update Founder/CEO approval request email HTML to include: applicant name, email, phone (if available), registration datetime, organization, role requested; add **Review Request** button linking to `/founder/admin-requests` (no approve/reject links).
- [ ] Add Founder/CEO dashboard page at `/founder/admin-requests` (server-rendered, 403 for non-founder/ceo) listing all pending requests with View Profile / Approve / Reject actions.
- [ ] Wire Approve/Reject buttons to existing API routes (`/api/admin/approve`, `/api/admin/reject`) with proper `target_user_id`.
- [ ] Enforce login protection: block admin login when `approval_status` is `pending` or `rejected`; allow only when `approved`.
- [ ] Prevent duplicate emails + duplicate approvals/rejections with stronger conditional DB updates and audit checks.
- [ ] Ensure existing registration confirmation email remains working.
- [ ] Run lint/build and smoke test the end-to-end flow.

