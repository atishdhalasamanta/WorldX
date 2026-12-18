const ADMIN_APPROVAL_EMAILS = (process.env.APPROVER_ADMIN_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim())
  .filter((email) => email.length > 0);

export { ADMIN_APPROVAL_EMAILS };
