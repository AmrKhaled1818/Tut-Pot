# Cypress Test Setup Requirements

## ⚠️ Important: Run Test Script First!

The Cypress tests expect test data to exist in your database. **You must run the test script first** to create this data.

## Setup Steps

### 1. Create Test Data
```powershell
# From project root
.\test-api.ps1  # Windows
# or
./test-api.sh   # Linux/Mac
```

This creates:
- Users (admin@example.com, TA@example.com, student@example.com)
- Course: "Test Course - Data Structures"
- Sheets: "Test Sheet - Arrays and Strings", "Public Sheet - Linked Lists"
- Questions: "Two Sum Problem", "Binary Search MCQ"
- Session: "Test Session - Arrays Practice"
- Submissions: Test submissions from student

### 2. Verify User Roles

**Important:** Make sure your users have the correct roles in the database:

- `admin@example.com` should have role `ADMIN` or `TA`
- `TA@example.com` should have role `TA`
- `student@example.com` should have role `STUDENT`

If users have wrong roles, the tests will fail. You can:
- Re-register users with correct roles
- Or update the database directly
- Or modify the test script to create users with correct roles

### 3. Start Services

**Terminal 1 - Backend:**
```powershell
cd backend
npm run start:dev
```

**Terminal 2 - Frontend:**
```powershell
cd frontend
npm run dev
```

### 4. Run Cypress Tests

```powershell
cd frontend
npm run cypress:open
```

## Test Behavior

The tests are now **resilient** to missing data:
- ✅ They check if data exists before asserting
- ✅ They log warnings if test data is missing
- ✅ They verify login works even if redirects differ
- ✅ They handle role-based access correctly

## Common Issues

### Issue: Admin redirects to student-dashboard
**Cause:** User has STUDENT role in database instead of ADMIN
**Fix:** 
1. Check database: `SELECT * FROM users WHERE email = 'admin@example.com';`
2. Update role: `UPDATE users SET role = 'ADMIN' WHERE email = 'admin@example.com';`
3. Or re-register with correct role

### Issue: "Test Course - Data Structures" not found
**Cause:** Test script hasn't been run
**Fix:** Run `.\test-api.ps1` first

### Issue: Analytics page redirects
**Cause:** User doesn't have ADMIN/TA role
**Fix:** Ensure user role is correct in database

## Test Data Verification

To verify test data exists, you can:

1. **Check in frontend:**
   - Login and navigate to `/courses`
   - You should see "Test Course - Data Structures"

2. **Check in backend:**
   ```sql
   SELECT * FROM courses WHERE name LIKE '%Test Course%';
   SELECT * FROM sheets WHERE title LIKE '%Test Sheet%';
   SELECT * FROM sessions WHERE title LIKE '%Test Session%';
   ```

3. **Check via API:**
   ```powershell
   # Login first to get token
   $response = Invoke-RestMethod -Uri "http://localhost:5656/auth/login" -Method Post -Body (@{email="admin@example.com";password="12345678"} | ConvertTo-Json) -ContentType "application/json"
   $token = $response.token
   
   # Get courses
   Invoke-RestMethod -Uri "http://localhost:5656/courses" -Headers @{Authorization="Bearer $token"}
   ```

## Next Steps

1. ✅ Run test script to create data
2. ✅ Verify user roles are correct
3. ✅ Start backend and frontend
4. ✅ Run Cypress tests
5. ✅ Tests should pass (or skip gracefully if data missing)
