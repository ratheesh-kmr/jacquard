# Jacquard.Ai — Role Workspaces & Permissions

## Workspaces
- **Admin**: `/app/admin`
- **Manager**: `/app/manager`
- **Creator**: `/app/creator`
- `/` remains the public landing page. After login, users are redirected to their role's workspace.
- Visiting another role's workspace or an unauthorized page redirects to the user's own workspace.

## Permissions Matrix
Source of truth: `shared/permissions.js`.

| Feature / Route | Admin | Manager | Creator |
| --- | --- | --- | --- |
| Dashboard (`""`, `dashboard`) | Full | Pending approvals, schedule, performance, failures | Own drafts, feedback, statuses |
| Content Studio (`studio`, `content`) | Full | Full | Own content only |
| Blog Manager (`blog`) | Full | Full | Own content only |
| Calendar (`calendar`) | Full (schedule & retry) | Full (schedule & retry) | View only (403 on reschedule/retry) |
| Approvals (`approvals`) | Cannot approve own content | Approve/reject | No access (403) |
| Analytics (`analytics`) | All | All | Own analytics |
| Integrations (`integrations`) | Full (connect, reconnect, disconnect) | View & reconnect only (403 on disconnect) | No access (403) |
| Brand Settings (`brand`) | Edit | Edit | Read only |
| Comments (`comments`) | Full | Full | No access (403) |
| A/B Results (`ab-results`) | Full | Full | No access (403) |
| Weekly Report (`reports`) | Full | Full | No access (403) |
| AI Usage Log (`ai-usage`) | Full | No access (403) | No access (403) |
| Team (`team`) | Full | No access (403) | No access (403) |
| Profile & Notifications | Full | Full | Full |
