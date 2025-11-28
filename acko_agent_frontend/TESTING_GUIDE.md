# Authentication Refactor - Testing Guide

## Quick Start

To test the newly refactored authentication flow:

### 1. Start the Development Server

```bash
cd acko_agent_frontend
npm run dev
```

The application should start on `http://localhost:5173` (or the port shown in your terminal).

### 2. Test Scenarios

#### Scenario 1: Default Route Behavior
1. Navigate to `http://localhost:5173/`
2. **Expected**: If not logged in, redirects to `/login`
3. **Expected**: If already logged in, redirects to `/queue`

#### Scenario 2: Login Page
1. Navigate to `http://localhost:5173/login`
2. **Verify**:
   - ✅ Modern card design centered on the page
   - ✅ "Welcome Back" title
   - ✅ Email and password input fields with labels
   - ✅ "Forgot password?" link visible
   - ✅ "Sign In" button
   - ✅ "Don't have an account? Sign up" link at bottom
   - ✅ Global navbar visible at top

3. **Test Login**:
   - Enter valid credentials
   - Click "Sign In"
   - **Expected**: Shows loading spinner, then redirects to `/queue`

4. **Test Invalid Login**:
   - Enter invalid credentials
   - Click "Sign In"
   - **Expected**: Shows error message in red box

#### Scenario 3: Signup Page
1. Navigate to `http://localhost:5173/signup`
2. **Verify**:
   - ✅ Modern card design centered on the page
   - ✅ "Create an Account" title
   - ✅ Full Name, Email, Password, and Confirm Password fields
   - ✅ "Must be at least 6 characters" hint under password
   - ✅ "Create Account" button
   - ✅ "Already have an account? Sign in" link at bottom
   - ✅ Global navbar visible at top

3. **Test Signup**:
   - Enter valid information
   - Click "Create Account"
   - **Expected**: Shows loading spinner, then redirects to `/queue`

4. **Test Validation**:
   - Try password < 6 characters → Should show error
   - Try mismatched passwords → Should show error
   - Try empty name → Should show error

#### Scenario 4: Navigation Between Pages
1. On login page, click "Sign up" link
   - **Expected**: Navigates to `/signup`
2. On signup page, click "Sign in" link
   - **Expected**: Navigates to `/login`

#### Scenario 5: Catch-All Route
1. Navigate to `http://localhost:5173/random-page`
2. **Expected**: Redirects to `/login`

#### Scenario 6: Protected Routes (When Not Authenticated)
1. Try to access `http://localhost:5173/queue`
2. **Expected**: Redirects to `/login`

#### Scenario 7: Protected Routes (When Authenticated)
1. Log in successfully
2. Navigate to `http://localhost:5173/queue`
3. **Expected**: Shows the queue page
4. Check navbar
   - **Expected**: Shows "Welcome, [name]" and "Sign Out" button

#### Scenario 8: Sign Out
1. While logged in, click "Sign Out" in navbar
2. **Expected**: Signs out and redirects to `/login`

### 3. Responsive Design Testing

Test the pages at different screen sizes:

- **Desktop** (≥1024px): Full card width, optimal spacing
- **Tablet** (768px - 1023px): Adjusted padding, card adapts
- **Mobile** (≤767px): Compact design, full-width card

### 4. Visual Checklist

#### Login Page ✓
- [ ] Card is centered horizontally and vertically
- [ ] Card has subtle shadow and border
- [ ] Title is bold and centered
- [ ] Description text is gray and centered
- [ ] Input fields have proper spacing
- [ ] Labels are clear and positioned above inputs
- [ ] Button is full-width and blue
- [ ] Loading state shows spinner animation
- [ ] Error messages appear in light red background
- [ ] Links are blue and underline on hover
- [ ] Navbar visible at top

#### Signup Page ✓
- [ ] Card is centered horizontally and vertically
- [ ] Card has subtle shadow and border
- [ ] Title is bold and centered
- [ ] Description text is gray and centered
- [ ] All 4 input fields visible with labels
- [ ] Password hint text visible
- [ ] Button is full-width and blue
- [ ] Loading state shows spinner animation
- [ ] Error messages appear in light red background
- [ ] Links are blue and underline on hover
- [ ] Navbar visible at top

### 5. Browser Compatibility

Test in:
- [ ] Chrome/Edge (Chromium)
- [ ] Firefox
- [ ] Safari (if on Mac)

### 6. Common Issues & Solutions

#### Issue: Tailwind styles not loading
**Solution**: Restart the dev server and clear browser cache

#### Issue: shadcn/ui components look unstyled
**Solution**: Check that `index.css` has the CSS custom properties (`--primary`, `--border`, etc.)

#### Issue: Navigation not working
**Solution**: Check browser console for routing errors

#### Issue: Forms not submitting
**Solution**: Check browser console for authentication errors, verify backend is running

### 7. Performance Checklist

- [ ] Page loads quickly
- [ ] Form submissions are responsive
- [ ] Loading states appear immediately
- [ ] No layout shifts during loading
- [ ] Smooth transitions and animations

## Notes

- The old `AuthForm.jsx` component is still present but no longer used. It can be safely deleted.
- All authentication logic flows through the `AuthContext` and `authService`.
- Protected routes automatically redirect to `/login` when not authenticated.
- The navbar remains visible on all pages as per requirements.

## Success Criteria

✅ All test scenarios pass  
✅ UI looks modern and professional  
✅ No console errors  
✅ Responsive design works on all screen sizes  
✅ Navigation flows logically  
✅ Error messages are clear and helpful  
✅ Loading states provide good feedback  
✅ Global navbar visible on all pages  

---

**Last Updated**: October 8, 2025

