# AI-Based Speech Therapy System - Test Credentials

## ⚠️ DEVELOPMENT ENVIRONMENT ONLY ⚠️
**These credentials are for development and testing purposes only.**  
**Never use these credentials in production!**

---

## Admin Accounts

### Primary Admin
- **Name**: Dr. Sarah Chen  
- **Email**: `admin@speechtherapy.com`  
- **Password**: `AdminPass123!`  
- **Role**: admin

### Secondary Admin  
- **Name**: Michael Rodriguez  
- **Email**: `admin2@speechtherapy.com`  
- **Password**: `AdminPass123!`  
- **Role**: admin

---

## Therapist Accounts

**Default Password for All Therapists**: `TherapistPass123!`

| Name | Email | Role |
|------|-------|------|
| Dr. Sarah Smith | `therapist@speechtherapy.com` | therapist |
| Dr. Emily Watson | `emily.watson@speechtherapy.com` | therapist |
| Dr. James Miller | `james.miller@speechtherapy.com` | therapist |
| Dr. Lisa Anderson | `lisa.anderson@speechtherapy.com` | therapist |
| Dr. Robert Taylor | `robert.taylor@speechtherapy.com` | therapist |
| Dr. Jennifer Lee | `jennifer.lee@speechtherapy.com` | therapist |
| Dr. Michael Chang | `michael.chang@speechtherapy.com` | therapist |
| Dr. Patricia Garcia | `patricia.garcia@speechtherapy.com` | therapist |
| Dr. David Kim | `david.kim@speechtherapy.com` | therapist |
| Dr. Rachel Cohen | `rachel.cohen@speechtherapy.com` | therapist |

---

## Patient Accounts

**Default Password for All Patients**: `PatientPass123!`

| Name | Email | Role |
|------|-------|------|
| Mark Thompson | `mark.thompson@speechtherapy.com` | patient |
| Elena Rodriguez | `elena.rodriguez@speechtherapy.com` | patient |
| Samuel Smith | `samuel.smith@speechtherapy.com` | patient |
| Sophie Williams | `sophie.williams@speechtherapy.com` | patient |
| David Brown | `david.brown@speechtherapy.com` | patient |
| Emma Davis | `emma.davis@speechtherapy.com` | patient |
| Jake Martinez | `jake.martinez@speechtherapy.com` | patient |
| Olivia Garcia | `olivia.garcia@speechtherapy.com` | patient |
| Noah Wilson | `noah.wilson@speechtherapy.com` | patient |
| Ava Anderson | `ava.anderson@speechtherapy.com` | patient |
| Liam Thomas | `liam.thomas@speechtherapy.com` | patient |
| Mia Jackson | `mia.jackson@speechtherapy.com` | patient |
| Ethan White | `ethan.white@speechtherapy.com` | patient |
| Isabella Martinez | `isabella.martinez@speechtherapy.com` | patient |
| Lucas Anderson | `lucas.anderson@speechtherapy.com` | patient |
| Charlotte Brown | `charlotte.brown@speechtherapy.com` | patient |
| Benjamin Taylor | `benjamin.taylor@speechtherapy.com` | patient |

---

## Quick Test Credentials Summary

### For Quick Testing:
- **Admin**: `admin@speechtherapy.com` / `AdminPass123!` (username: `admin`)
- **Therapist**: `therapist@speechtherapy.com` / `TherapistPass123!` (username: `therapist1`)  
- **Patient**: `mark.thompson@speechtherapy.com` / `PatientPass123!` (username: `mark.thompson`)

**Note**: You can now log in using either **email** or **username** with the password.

---

## Database Seeding

To populate the database with these test accounts:

```bash
# Navigate to backend directory
cd backend

# Run the seeding script
npm run db:seed
# OR
npm run db:seed:yes
```

**Note**: All users now have unique usernames generated from their names/roles for easier login access.

---

## Security Notes

- All passwords are hashed using bcrypt with 12 salt rounds  
- Passwords meet complexity requirements (uppercase, lowercase, numbers, special characters)
- **NEW**: All users now have unique usernames for flexible login options
- These accounts include facial recognition placeholders (currently empty)
- JWT tokens expire after 24 hours
- Failed login attempts trigger account lockout after multiple failures

---

## Facial Recognition Testing

With the new OpenCV integration:
- **Threshold**: 1% similarity required for facial login (extremely lenient for testing)
- **Algorithm**: Haar Cascade + Histogram Correlation
- **Temp Files**: Stored in `backend/temp/` (auto-cleanup)
- **Note**: No facial images are seeded by default. Use `npm run db:add-faces` to add test facial data.

---

**Last Updated**: March 3, 2026  
**System Version**: v1.0.0