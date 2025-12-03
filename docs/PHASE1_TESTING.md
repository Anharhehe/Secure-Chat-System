# Phase 1: Testing & Validation Guide

## Test Cases

### 1. User Registration Tests

#### TC-1.1: Valid Registration
**Objective:** Register a new user with valid credentials

**Steps:**
1. Navigate to `/register`
2. Enter username: `testuser1`
3. Enter email: `testuser1@example.com`
4. Enter password: `TestPass123!`
5. Enter password confirm: `TestPass123!`
6. Click "Sign Up"

**Expected Result:**
- User created in database
- JWT token generated and stored
- Redirect to dashboard
- Auth log entry: `SIGNUP` with status `SUCCESS`

**Actual Result:** _______________

---

#### TC-1.2: Duplicate Username
**Objective:** Prevent registration with existing username

**Steps:**
1. Register user with username `testuser1`
2. Try to register another user with same username
3. Use different email

**Expected Result:**
- Error message: "User already exists with that email or username"
- No new user created
- Auth log entry: `SIGNUP` with status `FAILED`

**Actual Result:** _______________

---

#### TC-1.3: Duplicate Email
**Objective:** Prevent registration with existing email

**Steps:**
1. Register user with email `test@example.com`
2. Try to register another user with same email
3. Use different username

**Expected Result:**
- Error message: "User already exists with that email or username"
- No new user created

**Actual Result:** _______________

---

#### TC-1.4: Invalid Email Format
**Objective:** Reject invalid email addresses

**Steps:**
1. Try to register with email: `invalidemail`
2. Try to register with email: `test@`
3. Try to register with email: `@example.com`

**Expected Result:**
- Error message: "Please enter a valid email address"
- Registration blocked

**Actual Result:** _______________

---

#### TC-1.5: Short Password
**Objective:** Enforce minimum password length

**Steps:**
1. Try to register with password: `Pass123`
2. Try to register with password: `123`

**Expected Result:**
- Error message: "Password must be at least 8 characters"
- Registration blocked

**Actual Result:** _______________

---

#### TC-1.6: Password Mismatch
**Objective:** Ensure password confirmation matches

**Steps:**
1. Enter password: `TestPass123!`
2. Enter password confirm: `TestPass456!`
3. Click "Sign Up"

**Expected Result:**
- Error message: "Passwords do not match"
- Registration blocked

**Actual Result:** _______________

---

#### TC-1.7: Missing Fields
**Objective:** Require all registration fields

**Steps:**
1. Leave username empty, fill others
2. Leave email empty, fill others
3. Leave password empty, fill others

**Expected Result:**
- Error message: "All fields are required"
- Registration blocked

**Actual Result:** _______________

---

### 2. User Login Tests

#### TC-2.1: Valid Login with Username
**Objective:** Login with correct username and password

**Steps:**
1. Navigate to `/login`
2. Enter username: `testuser1`
3. Enter password: `TestPass123!`
4. Click "Login"

**Expected Result:**
- JWT token generated
- Redirect to dashboard
- Auth log entry: `LOGIN_SUCCESS` with status `SUCCESS`
- `lastLogin` timestamp updated

**Actual Result:** _______________

---

#### TC-2.2: Valid Login with Email
**Objective:** Login using email instead of username

**Steps:**
1. Navigate to `/login`
2. Enter username: `testuser1@example.com`
3. Enter password: `TestPass123!`
4. Click "Login"

**Expected Result:**
- JWT token generated
- Redirect to dashboard
- Auth log entry: `LOGIN_SUCCESS` with status `SUCCESS`

**Actual Result:** _______________

---

#### TC-2.3: Invalid Password
**Objective:** Reject login with incorrect password

**Steps:**
1. Enter username: `testuser1`
2. Enter password: `WrongPassword123!`
3. Click "Login"

**Expected Result:**
- Error message: "Invalid credentials"
- No token generated
- Auth log entry: `LOGIN_ATTEMPT` with status `FAILED`
- `loginAttempts` incremented

**Actual Result:** _______________

---

#### TC-2.4: Non-existent User
**Objective:** Reject login for non-existent user

**Steps:**
1. Enter username: `nonexistentuser`
2. Enter password: `TestPass123!`
3. Click "Login"

**Expected Result:**
- Error message: "Invalid credentials"
- Auth log entry: `LOGIN_ATTEMPT` with status `FAILED`

**Actual Result:** _______________

---

#### TC-2.5: Missing Credentials
**Objective:** Require both username and password

**Steps:**
1. Leave username empty, enter password
2. Leave password empty, enter username

**Expected Result:**
- Error message: "Please provide username and password"
- Login blocked

**Actual Result:** _______________

---

#### TC-2.6: Account Lockout (5 Failed Attempts)
**Objective:** Lock account after 5 failed login attempts

**Steps:**
1. Try to login with wrong password 5 times
2. Try to login with correct password

**Expected Result:**
- After 5 failed attempts: "Account is locked. Please try again later"
- Auth log entries: 5x `LOGIN_ATTEMPT` FAILED, then `ACCOUNT_LOCKED`
- `lockUntil` timestamp set to 2 hours from now
- Cannot login even with correct password

**Actual Result:** _______________

---

#### TC-2.7: Account Unlock After Timeout
**Objective:** Automatically unlock account after 2 hours

**Steps:**
1. Lock account (5 failed attempts)
2. Wait 2 hours (or modify timestamp in DB)
3. Try to login with correct password

**Expected Result:**
- Login succeeds
- `loginAttempts` reset to 0
- `lockUntil` removed

**Actual Result:** _______________

---

### 3. Authentication Token Tests

#### TC-3.1: Token Generation
**Objective:** Verify JWT token is generated on login

**Steps:**
1. Login successfully
2. Check localStorage for token
3. Decode token using jwt.io

**Expected Result:**
- Token stored in localStorage
- Token contains userId
- Token expiration set to 30 days
- Token algorithm: HS256

**Actual Result:** _______________

---

#### TC-3.2: Token in API Requests
**Objective:** Verify token is sent in API requests

**Steps:**
1. Login successfully
2. Make request to protected endpoint (GET /api/auth/me)
3. Check request headers

**Expected Result:**
- Authorization header contains: `Bearer <token>`
- Request succeeds with 200 status
- Returns current user data

**Actual Result:** _______________

---

#### TC-3.3: Missing Token
**Objective:** Reject requests without token

**Steps:**
1. Clear localStorage token
2. Try to access protected endpoint

**Expected Result:**
- Error: "Not authorized to access this route"
- Status code: 401

**Actual Result:** _______________

---

#### TC-3.4: Invalid Token
**Objective:** Reject requests with invalid token

**Steps:**
1. Modify token in localStorage
2. Try to access protected endpoint

**Expected Result:**
- Error: "Not authorized to access this route"
- Status code: 401

**Actual Result:** _______________

---

### 4. Logout Tests

#### TC-4.1: Successful Logout
**Objective:** Logout and clear session

**Steps:**
1. Login successfully
2. Click "Logout" button
3. Try to access protected route

**Expected Result:**
- Token removed from localStorage
- Redirect to login page
- Auth log entry: `LOGOUT` with status `SUCCESS`
- Cannot access dashboard

**Actual Result:** _______________

---

#### TC-4.2: Token Cleared After Logout
**Objective:** Verify token is removed from storage

**Steps:**
1. Login successfully
2. Check localStorage has token
3. Logout
4. Check localStorage is empty

**Expected Result:**
- Token removed from localStorage
- User data removed from localStorage

**Actual Result:** _______________

---

### 5. Authentication Logs Tests

#### TC-5.1: View Auth Logs
**Objective:** Retrieve authentication logs

**Steps:**
1. Login successfully
2. Make request: `GET /api/auth/logs`
3. Check response

**Expected Result:**
- Status code: 200
- Returns array of auth logs
- Logs sorted by timestamp (newest first)
- Each log contains: userId, username, action, status, ipAddress, timestamp

**Actual Result:** _______________

---

#### TC-5.2: Filter Logs by Action
**Objective:** Filter logs by action type

**Steps:**
1. Make request: `GET /api/auth/logs?action=LOGIN_SUCCESS`
2. Check response

**Expected Result:**
- Only logs with action `LOGIN_SUCCESS` returned
- Other actions filtered out

**Actual Result:** _______________

---

#### TC-5.3: Filter Logs by Status
**Objective:** Filter logs by success/failure status

**Steps:**
1. Make request: `GET /api/auth/logs?status=FAILED`
2. Check response

**Expected Result:**
- Only failed logs returned
- Successful logs filtered out

**Actual Result:** _______________

---

#### TC-5.4: Pagination
**Objective:** Test pagination of logs

**Steps:**
1. Make request: `GET /api/auth/logs?limit=10&skip=0`
2. Make request: `GET /api/auth/logs?limit=10&skip=10`
3. Compare results

**Expected Result:**
- First request returns first 10 logs
- Second request returns next 10 logs
- No duplicate logs between requests
- Total count provided in response

**Actual Result:** _______________

---

### 6. HTTPS/SSL Tests

#### TC-6.1: HTTPS Connection
**Objective:** Verify HTTPS is enabled

**Steps:**
1. Navigate to https://localhost:3000
2. Check browser security indicator
3. Check certificate details

**Expected Result:**
- Connection is HTTPS
- Certificate is self-signed (for development)
- No mixed content warnings
- Secure indicator in browser

**Actual Result:** _______________

---

#### TC-6.2: API HTTPS Connection
**Objective:** Verify API uses HTTPS

**Steps:**
1. Open browser DevTools
2. Make API request
3. Check request URL and protocol

**Expected Result:**
- API requests use HTTPS
- All requests to https://localhost:5000/api

**Actual Result:** _______________

---

### 7. Security Tests

#### TC-7.1: Password Not Logged
**Objective:** Verify passwords are not logged

**Steps:**
1. Register with password: `TestPass123!`
2. Check logs/combined.log
3. Search for password

**Expected Result:**
- Password not found in logs
- Only hashed version stored in database

**Actual Result:** _______________

---

#### TC-7.2: IP Address Logging
**Objective:** Verify IP addresses are logged

**Steps:**
1. Login successfully
2. Check auth log entry
3. Verify ipAddress field

**Expected Result:**
- IP address logged for each auth attempt
- IP address matches client IP
- Can track login locations

**Actual Result:** _______________

---

#### TC-7.3: User Agent Logging
**Objective:** Verify browser/client information is logged

**Steps:**
1. Login from different browsers
2. Check auth logs
3. Compare userAgent fields

**Expected Result:**
- Different userAgent for each browser
- Can identify client type (Chrome, Firefox, etc.)

**Actual Result:** _______________

---

### 8. Error Handling Tests

#### TC-8.1: Server Error Handling
**Objective:** Verify graceful error handling

**Steps:**
1. Stop MongoDB
2. Try to login
3. Check error message

**Expected Result:**
- Error message: "Server Error" or similar
- No sensitive information leaked
- Status code: 500
- Error logged in logs/error.log

**Actual Result:** _______________

---

#### TC-8.2: Validation Error Messages
**Objective:** Verify clear validation error messages

**Steps:**
1. Try various invalid inputs
2. Check error messages

**Expected Result:**
- Clear, user-friendly error messages
- No technical jargon
- Guidance on how to fix

**Actual Result:** _______________

---

## Performance Tests

### PT-1: Login Response Time
**Steps:**
1. Login and measure response time
2. Repeat 10 times
3. Calculate average

**Expected Result:** < 500ms average

**Actual Result:** _______________

---

### PT-2: Registration Response Time
**Steps:**
1. Register and measure response time
2. Repeat 5 times
3. Calculate average

**Expected Result:** < 1000ms average

**Actual Result:** _______________

---

### PT-3: Log Retrieval Performance
**Steps:**
1. Create 1000 log entries
2. Query logs with pagination
3. Measure response time

**Expected Result:** < 200ms for paginated queries

**Actual Result:** _______________

---

## Test Summary

| Test Case | Status | Notes |
|-----------|--------|-------|
| TC-1.1 | ☐ Pass ☐ Fail | |
| TC-1.2 | ☐ Pass ☐ Fail | |
| TC-1.3 | ☐ Pass ☐ Fail | |
| TC-1.4 | ☐ Pass ☐ Fail | |
| TC-1.5 | ☐ Pass ☐ Fail | |
| TC-1.6 | ☐ Pass ☐ Fail | |
| TC-1.7 | ☐ Pass ☐ Fail | |
| TC-2.1 | ☐ Pass ☐ Fail | |
| TC-2.2 | ☐ Pass ☐ Fail | |
| TC-2.3 | ☐ Pass ☐ Fail | |
| TC-2.4 | ☐ Pass ☐ Fail | |
| TC-2.5 | ☐ Pass ☐ Fail | |
| TC-2.6 | ☐ Pass ☐ Fail | |
| TC-2.7 | ☐ Pass ☐ Fail | |
| TC-3.1 | ☐ Pass ☐ Fail | |
| TC-3.2 | ☐ Pass ☐ Fail | |
| TC-3.3 | ☐ Pass ☐ Fail | |
| TC-3.4 | ☐ Pass ☐ Fail | |
| TC-4.1 | ☐ Pass ☐ Fail | |
| TC-4.2 | ☐ Pass ☐ Fail | |
| TC-5.1 | ☐ Pass ☐ Fail | |
| TC-5.2 | ☐ Pass ☐ Fail | |
| TC-5.3 | ☐ Pass ☐ Fail | |
| TC-5.4 | ☐ Pass ☐ Fail | |
| TC-6.1 | ☐ Pass ☐ Fail | |
| TC-6.2 | ☐ Pass ☐ Fail | |
| TC-7.1 | ☐ Pass ☐ Fail | |
| TC-7.2 | ☐ Pass ☐ Fail | |
| TC-7.3 | ☐ Pass ☐ Fail | |
| TC-8.1 | ☐ Pass ☐ Fail | |
| TC-8.2 | ☐ Pass ☐ Fail | |
| PT-1 | ☐ Pass ☐ Fail | |
| PT-2 | ☐ Pass ☐ Fail | |
| PT-3 | ☐ Pass ☐ Fail | |

**Total Tests:** 34
**Passed:** ___
**Failed:** ___
**Pass Rate:** ____%

## Conclusion

All test cases should pass before moving to Phase 2. Document any failures and create bug fixes before proceeding.
