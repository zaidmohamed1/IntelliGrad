# InetelliGrad --- Additional UI Update

Continue the EXISTING InetelliGrad project. Do not redesign existing
screens or change the current design system. Reuse the existing
components, colors, typography, Light/Dark Mode, responsive behavior,
navigation and chat components.

## 1. Supervisor Team Requests

Add a complete notification/request flow for Doctors and Teaching
Assistants.

When a Team Leader requests a Doctor or TA to supervise their team, the
supervisor receives a notification.

The notification should show: - Team name - Project type - Project
title - Team Leader - Number of team members - Project roles/sections -
Short project description - Project validation status - Request date

Actions: - Accept - Reject - View Team / View Details

Create the related UI states: - New request notification - Request
details - Accept confirmation - Reject confirmation - Accepted -
Rejected - Pending

After accepting, the team becomes one of the supervisor's assigned
teams.

Keep the maximum at 3 assigned teams per supervisor.

## 2. Doctor ↔ TA Private Chat

Add a separate private conversation between the assigned Doctor and
Teaching Assistant for each team.

Inside the Team workspace, provide a dedicated: "Doctor & TA Chat"

This chat is ONLY between the Doctor and the TA assigned to that team.

It must be separate from the main Team Chat.

The Doctor/TA private chat should: - Show previous messages - Allow both
participants to send messages - Support file attachments - Show
timestamps - Show online/read states where appropriate - Preserve
conversation history

Do not mix this conversation with the student Team Chat.

Recommended Team communication structure:

Team Chat → Entire team + supervisors

Doctor & TA Chat → Doctor + assigned TA only

## 3. Permissions

Keep the existing messaging rules:

-   Students/Team Members communicate through Team Chat.
-   Team Leader can communicate with the assigned TA.
-   Assigned TA can communicate directly with the Doctor.
-   Doctor and TA can communicate with each other through the private
    Doctor & TA Chat.
-   The AI Assistant remains unavailable to Doctors and TAs.

## 4. UX

Use the existing InetelliGrad design system.

Make the new request notifications and Doctor ↔ TA chat feel like native
parts of the existing product.

Do not redesign unrelated screens.

Keep everything fully responsive on Desktop, Tablet and Mobile.
