# Test Script Documentation

## Overview

The test scripts (`test-api.sh` and `test-api.ps1`) create **REAL data** in your database that will appear in your frontend application. This is NOT mock data - it's actual database records that persist and can be viewed in the UI.

## What Data Gets Created

When you run the test script, it creates:

1. **Real Courses** - Created by Admin, visible in:
   - `/courses` - Courses list page
   - `/ta-dashboard` - TA dashboard
   - `/student-dashboard` - Student dashboard

2. **Real Sheets** - Created by TA, visible in:
   - `/courses/[courseId]` - Course detail page (Sheets tab)
   - `/sheets/[sheetId]` - Sheet detail page
   - `/ta-dashboard` - TA dashboard

3. **Real Questions** - Created by TA, visible in:
   - `/sheets/[sheetId]` - Sheet detail page
   - Questions are linked to sheets

4. **Real Sessions** - Created by TA with auto-generated OTP, visible in:
   - `/courses/[courseId]` - Course detail page (Sessions tab)
   - `/ta-dashboard` - TA dashboard
   - `/student-dashboard` - Student dashboard (if active)
   - `/sessions/[sessionId]` - Session detail page

5. **Real Submissions** - Created by Student, visible in:
   - Analytics pages (`/analytics`)
   - Session analytics
   - Question analytics

6. **Real Analytics Data** - All analytics endpoints return real data from these submissions:
   - Session analytics
   - Question analytics
   - Participation data
   - Top students
   - Submission heatmap
   - Time to solve data

## How to Run

### Windows (PowerShell)
```powershell
.\test-api.ps1
```

### Linux/Mac (Bash)
```bash
./test-api.sh
```

## Prerequisites

1. **Backend must be running** on `http://localhost:5656`
2. **Database must be set up** and connected
3. **Users must exist** with these credentials:
   - Admin: `admin@example.com` / `12345678`
   - TA: `TA@example.com` / `12345678`
   - Student: `student@example.com` / `12345678`

## Data Flow

```
Test Script → Backend API → Database → Frontend
```

1. Script calls backend APIs (POST/GET requests)
2. Backend saves data to PostgreSQL database
3. Frontend fetches data from backend APIs
4. Data appears in UI components

## Where to View the Data

After running the script, you can view the created data in:

### For TAs/Admins:
- **TA Dashboard**: `/ta-dashboard`
  - Shows all courses
  - Shows all sessions
  - Links to analytics

- **Courses Page**: `/courses`
  - Lists all courses
  - Click to view course details

- **Course Detail**: `/courses/[courseId]`
  - Shows sheets (My Sheets / Public Sheets tabs)
  - Shows sessions
  - Shows performance analytics

- **Analytics Page**: `/analytics`
  - Select a session to view analytics
  - Shows real statistics from submissions

### For Students:
- **Student Dashboard**: `/student-dashboard`
  - Shows active sessions
  - Shows available courses

- **Session Detail**: `/sessions/[sessionId]`
  - Shows sheets in the session
  - Allows joining with OTP

## Key Features Tested

✅ **Auto-generated OTP**: When TA creates a session, a 6-digit OTP is automatically generated

✅ **OTP Validation**: Students must provide the correct OTP to join a session

✅ **TA Cloning**: TAs can clone sheets from each other (if sheet is public)

✅ **Real Analytics**: All analytics endpoints return real data from the database:
- Session analytics (total submissions, participants, average score)
- Question analytics (accuracy, attempts per question)
- Participation data (submissions over time)
- Top students (ranked by score)
- Submission heatmap (submissions by hour)
- Time to solve data (per question)

## Important Notes

1. **Data Persistence**: All data created by the script persists in your database until you delete it manually

2. **No Mock Data**: Everything is real - courses, sheets, questions, sessions, and submissions are all stored in PostgreSQL

3. **Frontend Integration**: The frontend automatically fetches this data using the same APIs the script uses:
   - `courseService.getAllCourses()` → `GET /courses`
   - `sessionService.getAllSessions()` → `GET /sessions`
   - `sheetService.getMySheets()` → `GET /sheets?courseId=...`
   - `analyticsService.getSessionAnalytics()` → `GET /analytics/sessions/:id`

4. **Refresh Required**: After running the script, refresh your frontend to see the new data

## Troubleshooting

If data doesn't appear in the frontend:

1. **Check Backend**: Ensure backend is running on port 5656
2. **Check Database**: Verify database connection is working
3. **Check Authentication**: Make sure you're logged in with the correct role
4. **Check Console**: Look for errors in browser console
5. **Check Network**: Verify API calls are successful in browser DevTools

## Script Output

The script will output:
- Success messages for each step
- IDs of created resources (courses, sheets, questions, sessions)
- Auto-generated OTP for sessions
- Analytics data summaries

All of this data is **REAL** and will appear in your frontend!
