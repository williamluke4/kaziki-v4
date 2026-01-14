# Implementation Plan: Remaining Features

## Feature 1: New Invite Flow

### Current Flow (to be replaced)
1. Admin creates invite with role + departments (no name)
2. System generates Invite record with token
3. User clicks link → enters their name → sets PIN
4. User account created

### New Flow (to be implemented)
1. Admin creates user account with name + role + departments
2. System creates User with null pinHash + inviteToken
3. Admin shares link with user
4. User clicks link → sees their name → sets PIN only
5. User can now log in normally

---

### Step 1: Schema Changes
**File: `/prisma/schema.prisma`**

Modify the User model:
```prisma
model User {
  id             String    @id @default(uuid())
  organisationId String
  name           String
  pinHash        String?   // CHANGE: Make optional (null = pending user)
  email          String?
  role           UserRole  @default(user)
  isActive       Boolean   @default(true)
  permissions    Json      @default("{}")
  inviteToken    String?   @unique  // NEW: Token for pending users
  inviteExpiresAt DateTime?          // NEW: Expiry for invite
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt
  // ... relations unchanged
}
```

After schema change:
```bash
npx prisma migrate dev --name add_user_invite_fields
```

---

### Step 2: Create Pending User API
**File: `/src/app/api/users/route.ts`**

Add POST endpoint:
```typescript
export async function POST(request: NextRequest) {
  // 1. Verify admin/canManageUsers permission
  // 2. Extract: name, role, departmentIds from body
  // 3. Generate inviteToken (uuid)
  // 4. Set inviteExpiresAt (7 days from now)
  // 5. Create User with:
  //    - name
  //    - role
  //    - permissions (from DEFAULT_PERMISSIONS)
  //    - pinHash: null
  //    - inviteToken
  //    - inviteExpiresAt
  // 6. Create UserDepartment records for departmentIds
  // 7. Return user with inviteToken
}
```

---

### Step 3: Update Invite Validate Endpoint
**File: `/src/app/api/invites/validate/[token]/route.ts`**

Modify to check BOTH:
1. Invite table (existing flow - keep for backwards compat)
2. User table by inviteToken (new flow)

```typescript
export async function GET(request, { params }) {
  const { token } = await params

  // First, check for pending user
  const pendingUser = await prisma.user.findFirst({
    where: {
      inviteToken: token,
      pinHash: null,  // Must be pending
      inviteExpiresAt: { gt: new Date() }
    },
    include: { organisation: true }
  })

  if (pendingUser) {
    return NextResponse.json({
      success: true,
      data: {
        type: 'pending_user',  // NEW: Indicates skip name step
        userName: pendingUser.name,
        organisation: { id: pendingUser.organisation.id, name: pendingUser.organisation.name },
        role: pendingUser.role
      }
    })
  }

  // Fall back to existing Invite check
  const invite = await prisma.invite.findUnique({ where: { token } })
  // ... existing logic
}
```

---

### Step 4: Update Invite Accept Endpoint
**File: `/src/app/api/invites/accept/route.ts`**

Modify to handle BOTH flows:

```typescript
export async function POST(request: NextRequest) {
  const { token, name, pin } = await request.json()

  // Validate PIN
  if (pin.length < 4 || pin.length > 6 || !/^\d+$/.test(pin)) {
    return error
  }

  // Check for pending user first (new flow)
  const pendingUser = await prisma.user.findFirst({
    where: {
      inviteToken: token,
      pinHash: null,
      inviteExpiresAt: { gt: new Date() }
    },
    include: { organisation: true }
  })

  if (pendingUser) {
    // NEW FLOW: Just set PIN, clear invite token
    const pinHash = await hashPin(pin)
    const user = await prisma.user.update({
      where: { id: pendingUser.id },
      data: {
        pinHash,
        inviteToken: null,
        inviteExpiresAt: null
      }
    })

    // Create JWT token and return
    // ... same as existing
  }

  // EXISTING FLOW: Create new user from Invite record
  const invite = await prisma.invite.findUnique({ where: { token } })
  // ... existing logic (name required here)
}
```

---

### Step 5: Update Invite Page
**File: `/src/app/invite/[token]/page.tsx`**

Modify to skip name step for pending users:

```typescript
interface InviteData {
  type?: 'pending_user' | 'invite'  // NEW
  userName?: string  // NEW: Pre-filled for pending users
  organisation: { id: string; name: string }
  role: string
}

// In validateInvite():
if (data.success) {
  setInviteData(data.data)
  if (data.data.type === 'pending_user') {
    setName(data.data.userName)  // Pre-fill name
    setStep('pin')  // Skip to PIN directly
  } else {
    setStep('details')
  }
}

// In handlePinComplete():
// Only send name if it's the old flow
body: JSON.stringify({
  token,
  name: inviteData?.type === 'pending_user' ? undefined : name,
  pin
})
```

---

### Step 6: Update Team Page Modal
**File: `/src/app/(app)/team/page.tsx`**

Change modal from creating Invite to creating pending User:

Current modal fields: role, departments (checkboxes)
New modal fields: name (text), role (select), departments (checkboxes)

```typescript
const [newMemberName, setNewMemberName] = useState('')

const handleCreateMember = async () => {
  const response = await fetch('/api/users', {
    method: 'POST',
    body: JSON.stringify({
      name: newMemberName,
      role: selectedRole,
      departmentIds: selectedDepts
    })
  })

  const data = await response.json()
  if (data.success) {
    // Generate invite URL from user's inviteToken
    const inviteUrl = `${window.location.origin}/invite/${data.data.inviteToken}`
    setNewInviteLink(inviteUrl)

    // Add to users list (with "Pending" indicator)
    setUsers([...users, { ...data.data, isPending: true }])
  }
}
```

Also update the users list to show "Pending" badge for users without pinHash.

---

### Step 7: Show Pending Status in Users List
**File: `/src/app/api/users/route.ts` (GET)**

Include whether user is pending:
```typescript
data: users.map(user => ({
  ...user,
  isPending: !user.pinHash  // NEW
}))
```

**File: `/src/app/(app)/team/page.tsx`**

Show pending badge:
```tsx
{user.isPending && (
  <Badge variant="outline" className="text-amber-600 border-amber-300">
    Pending
  </Badge>
)}
```

---

### Files to Modify (Invite Flow)
| File | Change |
|------|--------|
| `/prisma/schema.prisma` | Add inviteToken, inviteExpiresAt to User; make pinHash optional |
| `/src/app/api/users/route.ts` | Add POST to create pending users |
| `/src/app/api/invites/validate/[token]/route.ts` | Check User table first |
| `/src/app/api/invites/accept/route.ts` | Handle pending user flow |
| `/src/app/invite/[token]/page.tsx` | Skip name step for pending users |
| `/src/app/(app)/team/page.tsx` | New modal with name field, show pending badge |

---

## Feature 2: Calendar Page Restructure

### Current State
- Shows only calendar feeds management
- Event types can be created inline when adding feeds
- No calendar grid visible
- No internal events

### Target State
- Calendar grid always visible (custom-built, Monday start)
- "Calendar Settings" button → modal with event types + feeds management
- "Add Event" button → create internal events
- Display both feed events and internal events on calendar

---

### Step 1: Create Events API
**New File: `/src/app/api/events/route.ts`**

```typescript
// GET: Fetch events for a date range
export async function GET(request: NextRequest) {
  const start = request.nextUrl.searchParams.get('start')
  const end = request.nextUrl.searchParams.get('end')

  const events = await prisma.event.findMany({
    where: {
      organisationId: session.organisationId,
      OR: [
        { startDate: { gte: start, lte: end } },
        { endDate: { gte: start, lte: end } },
        { AND: [{ startDate: { lte: start } }, { endDate: { gte: end } }] }
      ]
    },
    include: { eventType: true, user: true }
  })

  return events
}

// POST: Create internal event
export async function POST(request: NextRequest) {
  const { eventTypeId, title, description, startDate, endDate, allDay } = await request.json()

  // Validate
  // Create event
  // Return event
}
```

**New File: `/src/app/api/events/[id]/route.ts`**

```typescript
// PUT: Update event
// DELETE: Delete event
```

---

### Step 2: Build Custom Calendar Component
**New File: `/src/components/calendar-grid.tsx`**

A simple, custom-built month calendar:

```typescript
interface CalendarGridProps {
  events: Event[]
  currentMonth: Date
  onMonthChange: (date: Date) => void
  onEventClick: (event: Event) => void
  onDateClick: (date: Date) => void
}

export function CalendarGrid({ events, currentMonth, onMonthChange, onEventClick, onDateClick }: CalendarGridProps) {
  // Generate days for current month view
  // Week starts Monday (weekStartsOn: 1)
  // Show events as colored dots/bars on days
  // Navigation: < Month Year >
}
```

Key features:
- 7 columns (Mon-Sun)
- 5-6 rows depending on month
- Days from previous/next month shown in lighter color
- Events shown as colored bars (multi-day) or dots (single day)
- Click day to add event
- Click event to view/edit

---

### Step 3: Restructure Calendar Page
**File: `/src/app/(app)/calendar/page.tsx`**

New layout:
```
┌─────────────────────────────────────────────────────┐
│ Calendar                                            │
│ Manage your calendar and events          [Settings] [Add Event] │
├─────────────────────────────────────────────────────┤
│                                                     │
│         < January 2026 >                            │
│  Mon   Tue   Wed   Thu   Fri   Sat   Sun           │
│ ┌─────┬─────┬─────┬─────┬─────┬─────┬─────┐        │
│ │     │     │  1  │  2  │  3  │  4  │  5  │        │
│ ├─────┼─────┼─────┼─────┼─────┼─────┼─────┤        │
│ │  6  │  7  │  8  │  9  │ 10  │ 11  │ 12  │        │
│ │ ▬▬▬ │ ▬▬▬ │ ▬▬▬ │     │     │     │     │        │
│ ├─────┼─────┼─────┼─────┼─────┼─────┼─────┤        │
│ │ ... │     │     │     │     │     │     │        │
│ └─────┴─────┴─────┴─────┴─────┴─────┴─────┘        │
│                                                     │
│ Legend: ● Guest Stay  ● Off Day  ● Maintenance     │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

### Step 4: Calendar Settings Dialog
Move existing feeds + event types management into a settings dialog:

```typescript
// Settings dialog contains two tabs/sections:
// 1. Event Types - list, add, edit, delete
// 2. Calendar Feeds - list, add, edit, delete, sync

<Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
  <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
    <DialogHeader>
      <DialogTitle>Calendar Settings</DialogTitle>
    </DialogHeader>

    {/* Event Types Section */}
    <div>
      <h3>Event Types</h3>
      {/* List of event types with edit/delete */}
      {/* Add new event type button */}
    </div>

    {/* Calendar Feeds Section */}
    <div>
      <h3>External Feeds</h3>
      {/* List of feeds with sync/edit/delete */}
      {/* Add new feed button */}
    </div>
  </DialogContent>
</Dialog>
```

---

### Step 5: Add Event Dialog

```typescript
<Dialog open={addEventOpen} onOpenChange={setAddEventOpen}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Add Event</DialogTitle>
    </DialogHeader>
    <form onSubmit={handleCreateEvent}>
      {/* Event Type (required) */}
      <Select value={eventTypeId} onValueChange={setEventTypeId}>
        {eventTypes.map(et => (
          <SelectItem key={et.id} value={et.id}>
            <span style={{ color: et.color }}>●</span> {et.name}
          </SelectItem>
        ))}
      </Select>

      {/* Title (required) */}
      <Input value={title} onChange={...} placeholder="Event name" />

      {/* Description (optional) */}
      <Textarea value={description} onChange={...} placeholder="Details (optional)" />

      {/* Date Selection */}
      {/* Single date OR date range picker */}
      <div>
        <Label>Start Date</Label>
        <Input type="date" value={startDate} onChange={...} />
      </div>
      <div>
        <Label>End Date (optional for multi-day)</Label>
        <Input type="date" value={endDate} onChange={...} />
      </div>

      <Button type="submit">Create Event</Button>
    </form>
  </DialogContent>
</Dialog>
```

---

### Step 6: Fetch and Display Events

```typescript
// In calendar page:
const [events, setEvents] = useState<Event[]>([])
const [currentMonth, setCurrentMonth] = useState(new Date())

useEffect(() => {
  fetchEvents()
}, [currentMonth])

const fetchEvents = async () => {
  const start = startOfMonth(currentMonth)
  const end = endOfMonth(currentMonth)

  const response = await fetch(
    `/api/events?start=${start.toISOString()}&end=${end.toISOString()}`
  )
  const data = await response.json()
  if (data.success) setEvents(data.data)
}
```

---

### Calendar Grid Implementation Details

```typescript
// /src/components/calendar-grid.tsx

import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isSameDay, format,
  addMonths, subMonths
} from 'date-fns'

interface Event {
  id: string
  title: string
  startDate: string
  endDate: string
  eventType: { id: string; name: string; color: string }
}

interface CalendarGridProps {
  events: Event[]
  currentMonth: Date
  onMonthChange: (date: Date) => void
  onEventClick?: (event: Event) => void
  onDayClick?: (date: Date) => void
}

export function CalendarGrid({ events, currentMonth, onMonthChange, onEventClick, onDayClick }: CalendarGridProps) {
  // Get all days to display (including prev/next month padding)
  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 }) // Monday
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd })

  // Group into weeks
  const weeks: Date[][] = []
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7))
  }

  // Get events for a specific day
  const getEventsForDay = (day: Date) => {
    return events.filter(event => {
      const start = new Date(event.startDate)
      const end = new Date(event.endDate)
      return day >= start && day <= end
    })
  }

  return (
    <div className="bg-white rounded-lg border">
      {/* Header with navigation */}
      <div className="flex items-center justify-between p-4 border-b">
        <Button variant="ghost" onClick={() => onMonthChange(subMonths(currentMonth, 1))}>
          <ChevronLeft />
        </Button>
        <h2 className="text-lg font-semibold">
          {format(currentMonth, 'MMMM yyyy')}
        </h2>
        <Button variant="ghost" onClick={() => onMonthChange(addMonths(currentMonth, 1))}>
          <ChevronRight />
        </Button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 border-b">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
          <div key={day} className="p-2 text-center text-sm font-medium text-slate-500">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="divide-y">
        {weeks.map((week, weekIdx) => (
          <div key={weekIdx} className="grid grid-cols-7 divide-x">
            {week.map((day, dayIdx) => {
              const dayEvents = getEventsForDay(day)
              const isCurrentMonth = isSameMonth(day, currentMonth)
              const isToday = isSameDay(day, new Date())

              return (
                <div
                  key={dayIdx}
                  className={`min-h-[80px] p-1 cursor-pointer hover:bg-slate-50 ${
                    !isCurrentMonth ? 'bg-slate-50 text-slate-400' : ''
                  }`}
                  onClick={() => onDayClick?.(day)}
                >
                  <div className={`text-sm ${isToday ? 'bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center' : ''}`}>
                    {format(day, 'd')}
                  </div>
                  <div className="mt-1 space-y-1">
                    {dayEvents.slice(0, 3).map(event => (
                      <div
                        key={event.id}
                        className="text-xs truncate rounded px-1"
                        style={{
                          backgroundColor: event.eventType.color + '20',
                          color: event.eventType.color
                        }}
                        onClick={(e) => {
                          e.stopPropagation()
                          onEventClick?.(event)
                        }}
                      >
                        {event.title}
                      </div>
                    ))}
                    {dayEvents.length > 3 && (
                      <div className="text-xs text-slate-500">
                        +{dayEvents.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
```

---

### Files to Create/Modify (Calendar)

| File | Change |
|------|--------|
| `/src/app/api/events/route.ts` | NEW: GET (list), POST (create) |
| `/src/app/api/events/[id]/route.ts` | NEW: PUT (update), DELETE |
| `/src/components/calendar-grid.tsx` | NEW: Custom calendar component |
| `/src/app/(app)/calendar/page.tsx` | Restructure: add grid, settings dialog, add event dialog |

---

## Implementation Order

### Phase 1: New Invite Flow
1. Schema migration (pinHash optional, add inviteToken fields)
2. Add POST to `/api/users`
3. Update validate endpoint
4. Update accept endpoint
5. Update invite page
6. Update team page modal
7. Test full flow

### Phase 2: Calendar Restructure
1. Create events API endpoints
2. Build CalendarGrid component
3. Restructure calendar page layout
4. Move feeds/event types to settings dialog
5. Add "Add Event" dialog
6. Wire up event fetching and display
7. Test full flow

---

## Testing Checklist

### Invite Flow
- [ ] Admin can enter name, role, departments to create pending user
- [ ] Invite link is generated and can be copied
- [ ] Pending user appears in team list with "Pending" badge
- [ ] User clicking link sees their name, only needs to set PIN
- [ ] After setting PIN, user can log in normally
- [ ] Old invite links (without name) still work (backwards compat)

### Calendar
- [ ] Calendar grid displays even when empty
- [ ] Weeks start on Monday
- [ ] Can navigate between months
- [ ] Settings button opens dialog with event types and feeds
- [ ] Can add/edit/delete event types from settings
- [ ] Can add/edit/delete feeds from settings
- [ ] "Add Event" button opens event creation dialog
- [ ] Event creation requires: type, title, dates
- [ ] Events display on calendar with correct colors
- [ ] Multi-day events span across days
- [ ] Can click event to view/edit details
