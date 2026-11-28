Continue designing the existing InetelliGrad project using the existing design system, visual identity, colors, Light/Dark modes, responsive behavior, and authentication screens already created.

IMPORTANT:
Do NOT redesign the existing authentication/registration screens.
Keep the existing InetelliGrad design system consistent across all new screens.

InetelliGrad is a graduation project management and collaboration platform for a Faculty of Computers and Information.

The main goal is to connect:
- Students
- Team Leaders
- Doctors / Professors
- Teaching Assistants

For this phase, focus primarily on the PRODUCT EXPERIENCE FROM THE STUDENT AND TEAM LEADER PERSPECTIVE.

==================================================
CORE PRODUCT IDEA
==================================================

A student in their graduation year wants to create a graduation project team and choose specific Doctor and Teaching Assistant supervisors.

A Team Leader can:
- Create a project team
- Choose/request a Doctor
- Choose/request a Teaching Assistant
- Invite specific students
- Share a Team ID so other students can request to join
- Manage team members
- Manage project tasks
- Schedule meetings
- Collaborate with the team
- Manage project files and communication

A normal Student can:
- Join a team using its Team ID
- Wait for Team Leader approval
- View the team after joining
- Communicate with the team
- Access files, channels, tasks, and meetings
- NOT create or assign tasks

Maximum team size:
10 students.

Project team structure:
The project contains 4 technical sections:
- UI/UX
- Frontend
- Backend
- AI

Each section can contain:
1–4 students.

Example:
Youssef = Team Leader + UI/UX.

==================================================
1. STUDENT DASHBOARD
==================================================

Create a modern Student Dashboard showing:

- Welcome message
- Current project/team status
- Team name
- Team ID
- Team Leader status if applicable
- Doctor supervisor
- TA supervisor
- Number of team members
- Progress overview
- Upcoming tasks
- Upcoming meetings
- Recent team activity
- Recent uploaded files

If the student does not belong to a team yet, show a clear onboarding state:
"Create a Team" and "Join a Team".

==================================================
2. CREATE TEAM
==================================================

Create a Team Creation flow for the Team Leader.

Fields:
- Project / Team Name
- Project Description
- Department
- Project Sections

Allow the Team Leader to select:
- UI/UX
- Frontend
- Backend
- AI

Show the required team structure and member limits.

Team rules:
- Maximum 10 students
- Each section: minimum 1 and maximum 4 students

After creation:
- Generate a unique Team ID
- Show Team ID with Copy button
- Allow Team Leader to start inviting members
- Allow Team Leader to select/request Doctor and TA supervisors

==================================================
3. FIND & REQUEST DOCTOR / TA
==================================================

Create a supervisor discovery experience.

Students should be able to browse/search Doctors and TAs.

Use information collected during registration:
- Department
- Interests
- Expertise
- Academic position

Show supervisor cards containing:
- Name
- Role
- Department
- Expertise / Interests
- Short profile
- Availability / project status if appropriate

Allow Team Leader to:
- Search
- Filter
- View profile
- Select Doctor
- Send supervision request
- Select TA
- Send supervision request

Show request statuses:
- Pending
- Accepted
- Rejected

The UI should make it clear that these are supervision REQUESTS and not automatically accepted supervisors.

==================================================
4. AI ASSISTANT
==================================================

Add a persistent AI Assistant button as a floating popup/chat widget.

The AI Assistant helps students with graduation projects.

Example questions:
"I want to build a project in Artificial Intelligence, suggest suitable doctors and TAs."

"I want to build a web project, which supervisors might be suitable?"

"Suggest graduation project ideas."

"Give me project ideas based on my department and interests."

The AI should recommend supervisors based on:
- Student interests
- Department
- Doctor/TA expertise
- Interests selected during registration

The AI should also generate graduation project ideas based on:
- Department
- Interests
- Technologies
- Project type

Design:
- Floating AI button
- Expandable chat popup
- Message history
- Student message
- AI response
- Suggested prompts
- Recommended Doctor/TA cards inside the chat
- Project idea cards inside the chat

Keep the AI assistant visually integrated with InetelliGrad and do not let it dominate the interface.

==================================================
5. JOIN TEAM
==================================================

Create a Join Team flow for normal students.

Student enters:
Team ID

Show:
- Team name
- Project description
- Team Leader
- Current members
- Available sections

Student chooses/request their section if needed.

Button:
"Request to Join"

After submitting:
Status = Pending Approval

Team Leader receives the request and can:
- Accept
- Reject

After acceptance:
The student becomes a team member.

==================================================
6. TEAM PAGE
==================================================

Create the main Team workspace.

Show:
- Team name
- Team ID
- Project description
- Team progress
- Doctor supervisor
- TA supervisor
- Team members
- Technical sections

Team member cards should show:
- Name
- Role
- Section
- Team Leader badge if applicable
- Online/status indicator where appropriate

Show the 4 sections:
- UI/UX
- Frontend
- Backend
- AI

Make it visually clear which students belong to each section.

==================================================
7. TEAM COLLABORATION / SLACK-LIKE WORKSPACE
==================================================

Create a collaboration area inspired by modern team communication tools.

Structure:

Main Team
├── General
├── UI/UX
├── Frontend
├── Backend
└── AI

General channel:
Visible to the entire team.

Section channels:
- UI/UX
- Frontend
- Backend
- AI

Everyone in the team can VIEW all channels, but each section has its own focused workspace.

Features:
- Messages
- Replies
- File uploads
- Video uploads
- Images
- Documents
- Shared files
- Search
- Message timestamps
- User avatars
- Attachments
- Download/open files

Make the collaboration interface feel organized and production-ready, not like a basic chat application.

==================================================
8. TASK MANAGEMENT
==================================================

Create a dedicated Tasks page.

IMPORTANT:
Only the Team Leader can create and assign tasks.

Team Leader can create:
- Task title
- Description
- Assigned student
- Assigned section
- Priority
- Deadline
- Attachments

Task statuses:
- To Do
- In Progress
- Submitted
- Completed
- Overdue

Team Leader can see:
- Who completed the task
- Completion date
- Whether it was completed before/after deadline
- Submitted files
- Progress
- Overdue tasks

Normal team members:
- Can view their assigned tasks
- Can update their own task status
- Can submit/upload their work
- Can view team tasks
- Cannot create or assign tasks

Create useful views:
- All Tasks
- My Tasks
- By Section
- Completed
- Overdue

Include visual progress indicators and deadline states.

==================================================
9. CALENDAR & MEETINGS
==================================================

Create a Team Calendar.

The Team Leader can:
- Create team meetings
- Select date/time
- Add title
- Add description
- Add meeting link/location if needed
- Invite the team

Doctors and TAs can also schedule meetings for the Team Leader/team.

If a Doctor or TA creates a meeting:
- It appears on the Team Leader calendar
- It appears on the team calendar

If the Team Leader cannot attend:
Provide an action:
"Request to Reschedule"

Allow the Team Leader to:
- Accept
- Request another time
- View proposed time
- Send a rescheduling message

Meeting statuses:
- Upcoming
- Accepted
- Pending
- Reschedule Requested
- Completed

Include:
- Monthly calendar view
- Upcoming meetings list
- Meeting details modal
- Notification/reminder states

==================================================
10. NOTIFICATIONS
==================================================

Create a notification center.

Notifications can include:
- Team join request
- Join request accepted/rejected
- Doctor supervision request accepted/rejected
- TA supervision request accepted/rejected
- New team message
- New file uploaded
- New task assigned
- Task submitted
- Task completed
- Task overdue
- New meeting
- Meeting changed
- Reschedule request

Use notification badges and clear unread/read states.

==================================================
11. TEAM LEADER VS NORMAL STUDENT
==================================================

The UI must clearly differentiate permissions.

TEAM LEADER:
- Create team
- Invite students
- Accept/reject join requests
- Request Doctor
- Request TA
- Create tasks
- Assign tasks
- Manage team
- Create meetings
- View team progress

NORMAL STUDENT:
- Join team
- Request to join
- View team
- Communicate
- Upload files
- View tasks
- Update own tasks
- Submit work
- View calendar
- Cannot assign tasks
- Cannot manage team members

Do not create completely separate products for the two roles.
Use the same core workspace with permission-based actions.

==================================================
12. REQUIRED SCREENS
==================================================

Create the complete connected UI for:

1. Student Dashboard
2. Empty Dashboard / No Team
3. Create Team
4. Team Created / Team ID
5. Find Doctors
6. Doctor Profile
7. Find TAs
8. TA Profile
9. Supervisor Request Sent
10. Supervisor Request Status
11. Join Team
12. Join Request Pending
13. Team Leader Join Requests
14. Main Team Workspace
15. Team Members
16. Team Sections
17. Collaboration / General Channel
18. Section Channel
19. File Upload / File Preview
20. Tasks Dashboard
21. Create Task
22. Task Details
23. Task Submission
24. Team Progress
25. Calendar
26. Create Meeting
27. Meeting Details
28. Reschedule Meeting
29. Notifications
30. AI Assistant Popup
31. AI Supervisor Recommendations
32. AI Project Ideas
33. Search / Empty / Error / Loading states

Connect all screens into logical clickable user flows.

==================================================
13. DESIGN SYSTEM
==================================================

Continue using the existing InetelliGrad design system.

LIGHT MODE:
#293681
#4274D9
#95CCDD
#D0E7E6

DARK MODE:
#222831
#393E46
#948979
#DFD0B8

Do not introduce unrelated brand colors.

Maintain:
- Light Mode
- Dark Mode
- Responsive Desktop
- Tablet
- Mobile

Use consistent:
- Typography
- Buttons
- Cards
- Inputs
- Dropdowns
- Modals
- Tables
- Navigation
- Icons
- Badges
- Status indicators
- Validation states

==================================================
14. RESPONSIVE DESIGN
==================================================

Everything must be fully responsive.

Desktop:
- Sidebar navigation
- Multi-column dashboards
- Full team workspace
- Calendar
- Task management

Tablet:
- Adaptive navigation
- Responsive cards
- Collapsible sections

Mobile:
- Single-column layouts
- Mobile navigation
- Collapsible sidebar
- Full-width forms
- Responsive chat
- Responsive task cards
- Responsive calendar
- Touch-friendly controls
- No horizontal scrolling

Do not simply scale desktop down.
Adapt layouts appropriately for each breakpoint.

==================================================
15. UX QUALITY
==================================================

Make InetelliGrad feel like a real production SaaS/EdTech platform.

Prioritize:
- Clear hierarchy
- Simple navigation
- Minimal cognitive load
- Strong empty states
- Loading states
- Error states
- Success states
- Confirmation dialogs
- Permission-aware actions
- Clear feedback after every important action

Use realistic sample data to make the prototype feel complete.

Do not over-design.
Keep the interface clean, modern, academic, and suitable for a Computer Science graduation project.

Most importantly:
Build the screens as ONE CONNECTED PRODUCT, not as unrelated pages.
Reuse existing components aggressively to reduce unnecessary design work and maintain consistency.