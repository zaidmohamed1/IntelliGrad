Continue the EXISTING InetelliGrad project. Do not redesign existing screens or change the current design system. Reuse all existing components, colors, typography, Light/Dark Mode and responsive behavior.

1. DOCTOR & TA EXPERIENCE

Add role-specific dashboards for Doctors and Teaching Assistants.

Each supervisor can manage up to 3 teams.

Dashboard:
- Welcome/header
- Assigned teams
- Each team displayed as a compact card
- Team name
- Project type
- Doctor/TA
- Team members count
- Project progress
- Task progress
- Project validation status
- Upcoming meetings
- Recent activity
- Quick "View Team" action

Clicking a team opens its full Team Details page.

Team Details:
- Team overview
- Team members
- Project roles: UI/UX, Frontend, Backend, AI
- Project information
- Project validation status
- Tasks
- Files
- Team calendar
- Team chat

Doctors and TAs can:
- View all assigned teams
- Create and assign tasks to any student or project role in their assigned teams
- Set deadlines and priorities
- Review submitted work
- View task progress
- Enter each team's chat and communicate with the team
- View uploaded files
- Schedule meetings

2. MESSAGING PERMISSIONS

Keep messaging permission-aware:

Doctor:
- Can communicate with assigned teams
- Direct messages to the Doctor can ONLY be sent by the assigned Teaching Assistant

Teaching Assistant:
- Can communicate with assigned teams
- Direct messages to the TA can ONLY be sent by the Team Leader

Make these permissions clear in the UI without making the experience confusing.

3. AI ASSISTANT

Do NOT show the floating AI Assistant/chat to Doctors or Teaching Assistants.

The AI Assistant remains available only for Students and Team Leaders.

4. REMOVE ACADEMIC LEVEL

Remove the "Academic Level" field completely from the registration and profile flow wherever it currently appears.

Do not replace it with another field.

5. CREATE TEAM — PROJECT TYPE & PROJECT ROLES

Update the existing Create Team flow.

Do NOT ask the Team Leader to choose detailed technologies or frameworks.

The Team Leader should first choose:

"What type of project are you building?"

Show simple project type cards:

- Web Application
- Mobile Application
- AI / Machine Learning
- Desktop Application
- IoT
- Other

After selecting the project type, automatically suggest the relevant PROJECT ROLES / JOB TITLES for that type of project.

Examples:

Web Application:
- UI/UX Designer
- Frontend Developer
- Backend Developer

Mobile Application:
- UI/UX Designer
- Mobile Developer
- Backend Developer

AI / Machine Learning:
- UI/UX Designer
- Backend Developer
- AI / ML Engineer

Desktop Application:
- UI/UX Designer
- Desktop Developer
- Backend Developer

IoT:
- UI/UX Designer
- Backend Developer
- IoT Engineer
- AI / ML Engineer

These are PROJECT ROLES, not technology selections.

The Team Leader should use these roles to organize and assign team members.

Each project role can have 1–4 students.

Maximum total team size: 10 students.

Keep the flow simple:

Project Type
→ Suggested Project Roles
→ Project Information
→ Create Team

Do NOT ask the user to select React, Node.js, Flutter, Python, databases, frameworks, or other detailed technologies during Create Team.

Technology details can be added later inside the Project Details / Project Idea workflow.

Make the selected project type and project roles visible later in:
- Team Overview
- Project Details
- Team Members
- Tasks

6. PROJECT IDEA & AI VALIDATION

The Team Leader should be able to submit the project's idea after creating the team.

Project Idea fields:
- Project Title
- Project Description
- Problem Statement
- Proposed Solution
- Project Type
- Project Roles

The Team Leader can:
- Save Draft
- Submit for AI Validation
- Edit
- Resubmit

Validation states:
- Draft
- Submitted
- Analyzing
- Approved
- Needs Revision
- Rejected

Show a clear AI analyzing state.

The exact AI validation criteria are NOT defined yet, so do not hard-code specific criteria.

If approved:
- Show "Project Idea Approved"
- Allow the Team Leader to continue to the Project Workspace

If revision/rejection:
- Show AI feedback
- Allow "Edit Project Idea"
- Allow "Resubmit"

7. TEAM WORKSPACE

After the project is approved, the Team Leader and team members can access the full Project Workspace.

Include:
- Project Overview
- Team Members
- General Channel
- UI/UX Channel
- Frontend Channel
- Backend Channel
- AI Channel
- Tasks
- Files
- Calendar
- Project Progress

Everyone on the team can view all project channels.

Only authorized users should be able to create or assign tasks according to their role.

8. RESPONSIVE DESIGN

Everything must remain fully responsive across:
- Desktop
- Tablet
- Mobile

Do not simply scale the desktop layout down.
Adapt layouts, navigation, cards, forms, dashboards, chat, tasks and calendar appropriately for smaller screens.

9. IMPORTANT

Keep the entire InetelliGrad experience visually consistent.

Reuse existing components aggressively.

Do not redesign unrelated existing screens.

Do not introduce unrelated colors or styles.

The result should feel like ONE connected production-ready academic platform.