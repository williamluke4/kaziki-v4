# Dark Mode Completion Plan for Kaziki Tasks & Kaziki Social

**Date:** 2026-01-18
**Status:** Systematic review completed
**Scope:** Both Kaziki Tasks and Kaziki Social applications

## Executive Summary

After a comprehensive systematic review of the codebase, I've identified widespread hard-coded colors that break dark mode across both applications. The review found:

- **Kaziki Tasks**: ~20 pages with hard-coded colors
- **Kaziki Social**: Missing ThemeProvider entirely + ~18 pages with hard-coded colors
- **Shared Components**: ~19 components in Tasks with hard-coded colors
- **Total Files Affected**: 50+ files require updates

## Critical Finding: Kaziki Social Has No Theme Provider

**BLOCKER:** Kaziki Social's root layout (`apps/social/src/app/layout.tsx`) does NOT include a ThemeProvider. Dark mode cannot work without this fundamental setup.

### Required: Social App Theme Infrastructure

```tsx
// apps/social/src/app/layout.tsx - NEEDS ThemeProvider wrapper
// apps/social/src/app/providers.tsx - Check if this includes theme support
// apps/social/src/components/theme-provider.tsx - May need to be created
```

## Color Patterns Requiring Dark Mode Variants

### 1. Text Colors
- `text-red-600` → `text-red-600 dark:text-red-400`
- `text-green-600` → `text-green-600 dark:text-green-400`
- `text-blue-600` → `text-blue-600 dark:text-blue-400` (or `dark:text-accent` where accent is defined)
- `text-amber-600` → `text-amber-600 dark:text-amber-400`
- `text-purple-600` → `text-purple-600 dark:text-purple-400`
- `text-slate-600` → `text-muted-foreground` (semantic)
- `text-slate-900` → `text-foreground` (semantic)

### 2. Background Colors
- `bg-slate-50` → `bg-background` (semantic)
- `bg-red-100` → `bg-red-100 dark:bg-red-900/30`
- `bg-green-100` → `bg-green-100 dark:bg-green-900/30`
- `bg-blue-100` → `bg-blue-100 dark:bg-blue-900/30` or `dark:bg-white` (for icon backgrounds)
- `bg-amber-100` → `bg-amber-100 dark:bg-amber-900/30`
- `bg-purple-100` → `bg-purple-100 dark:bg-purple-900/30`

### 3. Border Colors
- `border-red-200` → `border-red-200 dark:border-red-700`
- `border-amber-200` → `border-amber-200 dark:border-amber-700`
- `border-slate-200` → `border` (semantic)

### 4. Special Cases
- Icon backgrounds often use `bg-blue-100 dark:bg-white` pattern
- Buttons with specific colors need `dark:bg-*` and `dark:hover:bg-*` variants
- Alert/warning states should use `dark:bg-red-900/30` or similar transparent variants
- Loading indicators: `border-blue-600 dark:border-accent`

---

## Kaziki Tasks - Detailed File List

### Pages Requiring Updates (20 files)

#### Auth & Onboarding Pages
1. **apps/tasks/src/app/error.tsx**
   - Lines: 10, 12-13, 16
   - Issues: Hard-coded slate colors, no dark mode variants

2. **apps/tasks/src/app/unified-login/page.tsx**
   - Line: 177, 187, 199, 206
   - Issues: Red error text, blue accent colors need dark variants

3. **apps/tasks/src/app/signup/page.tsx**
   - Lines: 245, 309, 312, 365
   - Issues: Red error text, green success text need dark variants

4. **apps/tasks/src/app/auth/social-callback/page.tsx**
   - Lines: 62, 65, 73, 75-76, 80-81, 85, 91, 106, 109
   - Issues: All hard-coded slate colors, no semantic colors used

5. **apps/tasks/src/app/invite/[token]/page.tsx**
   - Lines: 153, 269
   - Issues: Red error text needs dark mode variant

6. **apps/tasks/src/app/page.tsx** (Landing page)
   - Lines: 43, 60, 76, 171, 183, 195, 207, 239-241, 245-247, 250-252, 262-263, 273-275, 279-281, 284-286, 290-292
   - Issues: Extensive use of hard-coded icon background colors, accent colors

7. **apps/tasks/src/app/login/page.tsx**
   - Lines: 382, 438, 484, 529
   - Issues: Red error text needs dark variants

#### Main Application Pages
8. **apps/tasks/src/app/(app)/dashboard/dashboard-client.tsx**
   - Lines: 138-147 (getRateColor and getRateBgColor functions)
   - Lines: 307-308, 338, 358-359, 391, 419, 528, 647, 649, 749-750, 753-754, 770, 772, 774
   - Issues: Hard-coded color utility functions, inline hard-coded colors throughout

9. **apps/tasks/src/app/(app)/my-tasks/my-tasks-client.tsx**
   - Lines: 386, 396, 558, 575
   - Issues: Blue and red text/backgrounds need dark variants

10. **apps/tasks/src/app/(app)/tasks/page.tsx**
    - Needs review for hard-coded colors

11. **apps/tasks/src/app/(app)/calendar/page.tsx**
    - Needs review for hard-coded colors

12. **apps/tasks/src/app/(app)/activity/page.tsx**
    - Needs review for hard-coded colors

13. **apps/tasks/src/app/(app)/departments/page.tsx**
    - Needs review for hard-coded colors

14. **apps/tasks/src/app/(app)/routines/page.tsx**
    - Needs review for hard-coded colors

15. **apps/tasks/src/app/(app)/team/page.tsx**
    - Needs review for hard-coded colors

16. **apps/tasks/src/app/(app)/settings/page.tsx**
    - Needs review for hard-coded colors

#### Admin Pages
17. **apps/tasks/src/app/superadmin/dashboard/page.tsx**
    - Needs review for hard-coded colors

18. **apps/tasks/src/app/superadmin/page.tsx**
    - Needs review for hard-coded colors

#### Utility Pages
19. **apps/tasks/src/app/global-error.tsx**
    - Needs review for hard-coded colors

20. **apps/tasks/src/app/not-found.tsx**
    - Needs review for hard-coded colors

### Components Requiring Updates (19 files)

1. **apps/tasks/src/components/app-layout.tsx**
   - Lines: 186, 239
   - Issues: Red logout text needs dark variant

2. **apps/tasks/src/components/task-card.tsx**
   - Needs review for status indicators, label colors

3. **apps/tasks/src/components/task-edit-modal.tsx**
   - Needs review for form elements, validation states

4. **apps/tasks/src/components/batch-edit-modal.tsx**
   - Needs review for modal styling

5. **apps/tasks/src/components/user-edit-modal.tsx**
   - Needs review

6. **apps/tasks/src/components/section-header.tsx**
   - Needs review

7. **apps/tasks/src/components/pin-pad.tsx**
   - Needs review for button states

8. **apps/tasks/src/components/swipeable-task.tsx**
   - Needs review for swipe actions

9. **apps/tasks/src/components/monthly-calendar-heatmap.tsx**
   - Needs review for heatmap colors

10. **apps/tasks/src/components/weekly-distribution-chart.tsx**
    - Needs review for chart colors

11. **apps/tasks/src/components/inline-create-routine.tsx**
    - Needs review

12. **apps/tasks/src/components/inline-create-department.tsx**
    - Needs review

13. **apps/tasks/src/components/inline-create-label.tsx**
    - Needs review

14. **apps/tasks/src/components/inline-create-user.tsx**
    - Needs review

15. **apps/tasks/src/components/ui/toast.tsx**
    - Needs review for toast variants

16. **apps/tasks/src/components/ui/setup-popover.tsx**
    - Needs review

17-19. **apps/tasks/src/components/demo/*.tsx**
    - Demo components need review

---

## Kaziki Social - Detailed File List

### PRIORITY 1: Theme Infrastructure (BLOCKER)

**MUST DO FIRST:**
1. **apps/social/src/app/layout.tsx**
   - Add ThemeProvider wrapper

2. **apps/social/src/app/providers.tsx**
   - Verify it includes theme support or add it

3. **apps/social/src/components/theme-provider.tsx**
   - Create if missing (copy from Tasks app)

### Pages Requiring Updates (18 files)

#### Auth & Onboarding
1. **apps/social/src/app/signup/page.tsx**
2. **apps/social/src/app/login/page.tsx**
3. **apps/social/src/app/page.tsx** (Landing)
4. **apps/social/src/app/auth/unified-callback/page.tsx**
5. **apps/social/src/app/auth/kaziki-callback/page.tsx**
6. **apps/social/src/app/onboarding/page.tsx**
7. **apps/social/src/app/onboarding/brand/page.tsx**
8. **apps/social/src/app/onboarding/socials/page.tsx**

#### Main Application
9. **apps/social/src/app/dashboard/page.tsx**
10. **apps/social/src/app/dashboard/queue/page.tsx**
11. **apps/social/src/app/post/[id]/page.tsx**

#### Settings
12. **apps/social/src/app/settings/brand/page.tsx**
13. **apps/social/src/app/settings/accounts/page.tsx**
14. **apps/social/src/app/settings/billing/page.tsx**

#### Admin
15. **apps/social/src/app/admin/page.tsx**
16. **apps/social/src/app/admin/users/page.tsx**
17. **apps/social/src/app/admin/users/[id]/page.tsx**
18. **apps/social/src/app/admin/layout.tsx**

### Components Requiring Updates
1. **apps/social/src/components/dashboard/nav.tsx**

---

## Implementation Strategy

### Phase 1: Foundation (Critical - Do First)
**Estimated Time: 2 hours**

1. **Set up Kaziki Social Theme Infrastructure**
   - Create `apps/social/src/components/theme-provider.tsx`
   - Update `apps/social/src/app/providers.tsx`
   - Update `apps/social/src/app/layout.tsx`
   - Test theme toggle works

2. **Add Theme Toggle UI (if missing)**
   - Add theme toggle button to both apps
   - Usually in nav/header component

### Phase 2: Utility Functions & Helpers
**Estimated Time: 1 hour**

3. **Fix Color Utility Functions in Tasks**
   - Update `getRateColor()` in dashboard-client.tsx
   - Update `getRateBgColor()` in dashboard-client.tsx
   - Create reusable dark-mode-aware color helpers

### Phase 3: Systematic Page Updates
**Estimated Time: 8-12 hours**

4. **Tasks App - Auth Pages (5 pages)**
   - error.tsx
   - unified-login/page.tsx
   - signup/page.tsx
   - auth/social-callback/page.tsx
   - invite/[token]/page.tsx

5. **Tasks App - Landing & Login (2 pages)**
   - page.tsx
   - login/page.tsx

6. **Tasks App - Main Application (8 pages)**
   - dashboard/dashboard-client.tsx
   - my-tasks/my-tasks-client.tsx
   - tasks/page.tsx
   - calendar/page.tsx
   - activity/page.tsx
   - departments/page.tsx
   - routines/page.tsx
   - team/page.tsx

7. **Tasks App - Settings & Admin (5 pages)**
   - settings/page.tsx
   - superadmin/dashboard/page.tsx
   - superadmin/page.tsx
   - global-error.tsx
   - not-found.tsx

8. **Social App - All Pages (18 pages)**
   - Follow same systematic approach as Tasks
   - Auth → Landing → Main App → Settings → Admin

### Phase 4: Components
**Estimated Time: 6-8 hours**

9. **Tasks App - Critical Components (10 components)**
   - app-layout.tsx
   - task-card.tsx
   - task-edit-modal.tsx
   - batch-edit-modal.tsx
   - pin-pad.tsx
   - swipeable-task.tsx
   - monthly-calendar-heatmap.tsx
   - weekly-distribution-chart.tsx
   - section-header.tsx
   - user-edit-modal.tsx

10. **Tasks App - Utility Components (9 components)**
    - inline-create-*.tsx (4 files)
    - demo/* (4 files)
    - ui/toast.tsx
    - ui/setup-popover.tsx

11. **Social App - Components**
    - dashboard/nav.tsx
    - Any other components found with hard-coded colors

### Phase 5: Testing & Quality Assurance
**Estimated Time: 4-6 hours**

12. **Visual Testing**
    - Test every page in light mode
    - Test every page in dark mode
    - Test theme toggle works everywhere
    - Check for contrast issues

13. **Component Testing**
    - Test all interactive states (hover, focus, active)
    - Test all color-coded states (success, error, warning, info)
    - Test loading states
    - Test empty states

14. **Edge Cases**
    - Test with system theme preference
    - Test theme persistence
    - Test theme toggle during transitions
    - Test on different screen sizes

---

## Testing Checklist

### For Each Page/Component:

- [ ] All hard-coded `text-*` colors have dark variants
- [ ] All hard-coded `bg-*` colors have dark variants
- [ ] All hard-coded `border-*` colors have dark variants
- [ ] Status colors (red, green, amber) are readable in dark mode
- [ ] Icon backgrounds adapt to theme
- [ ] Loading indicators visible in dark mode
- [ ] Form elements have proper contrast
- [ ] Buttons have proper hover/active states in dark mode
- [ ] Dropdowns/modals/dialogs adapt to theme
- [ ] Error messages readable in dark mode
- [ ] Charts/visualizations work in dark mode

### Global Checks:

- [ ] Theme toggle button works
- [ ] Theme persists across page navigation
- [ ] Theme respects system preference initially
- [ ] No FOUC (Flash of Unstyled Content) on load
- [ ] All SVG icons visible in dark mode
- [ ] All images with transparency look good in dark mode
- [ ] Logos adapt appropriately (if needed)

---

## Common Patterns & Solutions

### Pattern 1: Error/Success Messages
**Before:**
```tsx
<p className="text-red-600">Error message</p>
<p className="text-green-600">Success message</p>
```

**After:**
```tsx
<p className="text-red-600 dark:text-red-400">Error message</p>
<p className="text-green-600 dark:text-green-400">Success message</p>
```

### Pattern 2: Icon Backgrounds
**Before:**
```tsx
<div className="bg-blue-100">
  <Icon className="text-blue-600" />
</div>
```

**After:**
```tsx
<div className="bg-blue-100 dark:bg-white">
  <Icon className="text-blue-600" />
</div>
```

### Pattern 3: Semantic Colors (Preferred)
**Before:**
```tsx
<div className="bg-slate-50">
  <p className="text-slate-900">Content</p>
</div>
```

**After:**
```tsx
<div className="bg-background">
  <p className="text-foreground">Content</p>
</div>
```

### Pattern 4: Utility Functions
**Before:**
```typescript
function getRateColor(rate: number): string {
  if (rate >= 80) return 'text-green-600'
  if (rate >= 60) return 'text-amber-600'
  return 'text-red-600'
}
```

**After:**
```typescript
function getRateColor(rate: number): string {
  if (rate >= 80) return 'text-green-600 dark:text-green-400'
  if (rate >= 60) return 'text-amber-600 dark:text-amber-400'
  return 'text-red-600 dark:text-red-400'
}
```

### Pattern 5: Alert Cards
**Before:**
```tsx
<Card className="border-red-200 bg-red-50">
  <AlertTriangle className="text-red-600" />
</Card>
```

**After:**
```tsx
<Card className="border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/30">
  <AlertTriangle className="text-red-600 dark:text-red-400" />
</Card>
```

---

## Estimated Total Time

- **Phase 1 (Foundation)**: 2 hours
- **Phase 2 (Utilities)**: 1 hour
- **Phase 3 (Pages)**: 8-12 hours
- **Phase 4 (Components)**: 6-8 hours
- **Phase 5 (Testing)**: 4-6 hours

**Total**: 21-29 hours of focused work

---

## Priority Order

1. **BLOCKER**: Social app theme infrastructure
2. **HIGH**: Auth pages (both apps) - users see these first
3. **HIGH**: Landing pages - first impression
4. **HIGH**: Dashboard/main app pages - most used
5. **MEDIUM**: Settings pages
6. **MEDIUM**: Admin pages
7. **LOW**: Demo components (Tasks)
8. **LOW**: Edge case pages (error, not-found)

---

## Notes

- Both apps use Tailwind CSS with dark mode class strategy
- Tasks app has ThemeProvider from next-themes properly set up
- Social app is MISSING ThemeProvider entirely
- Consider creating shared dark mode color utilities
- Consider documenting dark mode color standards for future development
- Test on multiple devices and browsers
- Consider accessibility (WCAG contrast ratios)

---

## Success Criteria

✅ Social app has functional theme toggle
✅ All pages render correctly in light mode
✅ All pages render correctly in dark mode
✅ Theme persists across navigation
✅ No hard-coded colors without dark variants
✅ All interactive states work in both themes
✅ Passes visual review on desktop and mobile
✅ No accessibility contrast issues

---

**Last Updated:** 2026-01-18
**Reviewed By:** Claude Sonnet 4.5
