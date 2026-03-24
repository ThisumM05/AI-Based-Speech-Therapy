# User Management & Therapist-Patient Assignment System

## Overview
A complete access control system that allows administrators to assign specific therapists to specific patients, ensuring therapists only see their assigned patients.

## What Was Implemented

### 1. Database Layer
**New Table: `patient_therapist_assignments`**
- `id` - Primary key
- `patient_id` - Foreign key to users table (patient)
- `therapist_id` - Foreign key to users table (therapist)
- `assigned_by` - Foreign key to users table (admin who made assignment)
- `assigned_at` - Timestamp of assignment
- `notes` - Optional notes field

**Location:** `backend/models/PatientTherapistAssignment.js`

### 2. Backend API Endpoints

#### Admin Assignment Management Routes (`/api/v1/admin`)
1. **GET /assignments** - Get all therapist-patient assignments with user details
2. **POST /assign-therapists** - Assign one or more therapists to a patient
   - Body: `{ patientId, therapistIds: [] }`
3. **DELETE /assignments/:patientId/:therapistId` - Remove a specific assignment

**Location:** `backend/routes/admin.routes.js` (lines 440-614)

#### Modified Therapist Routes
- **GET /patients** - Now filters patients based on assignments
  - Admins see all patients
  - Therapists only see assigned patients

**Location:** `backend/routes/therapist.routes.js`

### 3. Frontend Components

#### User Management Page (`UserManagement.jsx`)
**Features:**
- View all users (patients, therapists, admins)
- Filter users by role
- Search users by name or email
- See which therapists are assigned to each patient
- Assign/unassign therapists via modal interface

**Location:** `frontend/src/pages/UserManagement.jsx`

**Route:** `/admin/users`

#### Modal Features:
- Select multiple therapists for a patient
- Visual checkboxes for easy selection
- Save button to commit assignments
- Cancel button to discard changes

### 4. Navigation Updates
- **App.jsx**: Added route `/admin/users` → `<UserManagement />`
- **AdminSidebar.jsx**: Already has "User Management" link with users icon

## Database Setup

### Table Creation Status
✅ Table `patient_therapist_assignments` created successfully  
⚠️ Unique index requires manual creation (permission issue)

### Manual Index Creation (IMPORTANT)
The `speech_user` database account lacks ALTER privileges. Run the following SQL as **root** or a privileged user:

```bash
cd backend
mysql -u root -p secure_speech_therapy < create-indexes.sql
```

**Or manually:**
```sql
USE secure_speech_therapy;

ALTER TABLE patient_therapist_assignments 
ADD UNIQUE INDEX idx_patient_therapist (patient_id, therapist_id);

CREATE INDEX idx_patient ON patient_therapist_assignments(patient_id);
CREATE INDEX idx_therapist ON patient_therapist_assignments(therapist_id);
```

**Without the unique index:**
- The system will work but may allow duplicate assignments
- Performance may be slightly slower on large datasets

## Usage Guide

### For Administrators

#### Accessing User Management
1. Login as admin
2. Click "User Management" in the left sidebar
3. You'll see a list of all users

#### Assigning Therapists to Patients
1. Find a patient in the user list (Role: Patient)
2. Click the **"Assign Therapists"** button on their row
3. A modal will open showing all available therapists
4. Check the boxes for therapists you want to assign
5. Click **"Save Assignments"**
6. The assignments will be saved and displayed

#### Viewing Current Assignments
- Patient rows show badges with assigned therapist names
- Hover over badges to see therapist details

#### Removing Assignments
1. Click "Assign Therapists" on a patient
2. Uncheck the therapists you want to remove
3. Click "Save Assignments"

### For Therapists

#### Viewing Assigned Patients
- When therapists access their dashboard or patient list
- They will **only** see patients assigned to them by an admin
- If no patients are assigned, they see an empty list

#### What Changed:
- **Before:** Therapists could see ALL patients
- **After:** Therapists can only see assigned patients
- **Admin behavior:** Unchanged - admins still see all patients

## API Usage Examples

### Get All Assignments
```javascript
// Frontend: adminAPI.getAssignments()
GET /api/v1/admin/assignments

Response:
[
  {
    "id": 1,
    "patient_id": 10,
    "therapist_id": 5,
    "assigned_by": 1,
    "assigned_at": "2024-01-15T10:30:00Z",
    "notes": null,
    "patient": {
      "id": 10,
      "full_name": "John Doe",
      "email": "john@example.com"
    },
    "therapist": {
      "id": 5,
      "full_name": "Dr. Smith",
      "email": "smith@therapy.com"
    },
    "assignedBy": {
      "id": 1,
      "full_name": "Admin User", 
      "email": "admin@speechtherapy.com"
    }
  }
]
```

### Assign Therapists to Patient
```javascript
// Frontend: adminAPI.assignTherapists(patientId, therapistIds)
POST /api/v1/admin/assign-therapists
Content-Type: application/json
Authorization: Bearer <token>

Body:
{
  "patientId": 10,
  "therapistIds": [5, 7, 12]
}

Response:
{
  "success": true,
  "message": "Therapists assigned successfully",
  "assignments": [...]
}
```

### Remove Assignment
```javascript
// Frontend: adminAPI.removeAssignment(patientId, therapistId)
DELETE /api/v1/admin/assignments/10/5

Response:
{
  "success": true,
  "message": "Assignment removed successfully"
}
```

## File Changes Summary

### Created Files:
1. `backend/models/PatientTherapistAssignment.js` - Sequelize model
2. `frontend/src/pages/UserManagement.jsx` - React component
3. `backend/sync-db.js` - Database sync utility
4. `backend/create-indexes.sql` - Manual index creation script
5. `USER_MANAGEMENT_GUIDE.md` - This file

### Modified Files:
1. `backend/routes/admin.routes.js` - Added 3 assignment endpoints (+175 lines)
2. `backend/routes/therapist.routes.js` - Added assignment filtering (+65 lines)
3. `frontend/src/services/api.js` - Added 3 assignment API methods
4. `frontend/src/App.jsx` - Added UserManagement route and import

## Testing Checklist

### Backend Testing
- [ ] Can create assignments via POST /admin/assign-therapists
- [ ] Can fetch all assignments via GET /admin/assignments
- [ ] Can delete assignments via DELETE /admin/assignments/:p/:t
- [ ] Therapists only see assigned patients on GET /therapist/patients
- [ ] Admins still see all patients

### Frontend Testing
- [ ] User Management page loads at `/admin/users`
- [ ] User list displays all users correctly
- [ ] Role filter works (All/Patient/Therapist/Admin)
- [ ] Search works for name and email
- [ ] Assignment modal opens when clicking "Assign Therapists"
- [ ] Can select/deselect multiple therapists in modal
- [ ] Save button commits assignments
- [ ] Badges display assigned therapists correctly
- [ ] Therapist dashboard only shows assigned patients

### Access Control Testing  
1. **Create Test Data:**
   - Patient A (ID: 10)
   - Therapist A (ID: 5)
   - Therapist B (ID: 7)

2. **Assign Therapist A to Patient A**
   - Login as admin
   - Go to User Management
   - Assign Therapist A to Patient A

3. **Verify Therapist A** can see Patient A:
   - Logout, login as Therapist A
   - Check dashboard/patient list
   - Should see Patient A

4. **Verify Therapist B** cannot see Patient A:
   - Logout, login as Therapist B
   - Check dashboard/patient list
   - Should NOT see Patient A

## Troubleshooting

### Issue: "Cannot read property 'map' of undefined"
**Cause:** API call failed or returned unexpected data  
**Fix:** Check browser console for network errors, verify backend is running

### Issue: Assignments not saving
**Cause:** Database constraint violation or validation error  
**Fix:** 
- Check browser console for error messages
- Verify therapistIds array is not empty
- Ensure patient exists and has role 'patient'
- Ensure all therapist IDs have role 'therapist'

### Issue: Therapist still sees all patients
**Cause:** Backend not restarted after adding PatientTherapistAssignment model  
**Fix:**
```bash
# Kill backend process
taskkill /F /PID <PID>

# Restart backend
cd backend
node server.js
```

### Issue: 500 error on /admin/assignments
**Cause:** PatientTherapistAssignment model not loaded  
**Fix:** Restart backend server (see above)

### Issue: Duplicate assignments allowed
**Cause:** Unique index not created  
**Fix:** Run `create-indexes.sql` as root user (see Database Setup section)

## Next Steps

### Recommended Enhancements:
1. **Bulk Assignment UI** - Assign one therapist to multiple patients at once
2. **Assignment History** - Track when assignments were created/removed
3. **Email Notifications** - Notify therapists when assigned to new patients
4. **Assignment Analytics** - Show workload distribution across therapists
5. **Patient Consent** - Require patient approval for therapist assignments
6. **Temporary Assignments** - Add start/end dates for assignments

### Performance Optimizations:
1. Add caching for assignment lookups
2. Implement pagination for large user lists
3. Add database indexes for assigned_at and assigned_by fields

## Security Considerations

✅ **Implemented:**
- Admin-only access to assignment endpoints (authenticate + authorize middleware)
- Foreign key constraints prevent invalid user IDs
- Cascade delete on user deletion
- Input validation on all endpoints

⚠️ **Future Considerations:**
- Audit logging for all assignment changes (create/update/delete)
- Rate limiting on assignment endpoints
- Assignment change approval workflow
- Patient visibility into who has access to their data

## Support

For issues or questions:
1. Check error logs: `backend/logs/` (if logging enabled)
2. Check browser console for frontend errors
3. Verify database connection and table existence
4. Ensure all required fields are sent in API requests

---

**Last Updated:** {{current_date}}  
**Version:** 1.0.0  
**Author:** AI-Based Speech Therapy Development Team
