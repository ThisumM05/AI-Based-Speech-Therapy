# Database Migration: Username and Facial Image

## Overview
This migration adds support for the new authentication flow with username/password login and optional facial image storage.

## Changes Made

### New Columns in `users` Table:

1. **`username`** (VARCHAR(100), UNIQUE, NULL)
   - Unique identifier for login
   - Allows usernames between 3-100 characters
   - Initially nullable for backwards compatibility with existing users
   - Has unique index for fast lookups

2. **`facial_image`** (LONGBLOB, NULL)
   - Stores binary image data or base64 encoded strings
   - Optional field for future biometric features
   - Can store images up to 4GB (LONGBLOB limit)

## How to Run

### Option 1: Sequelize Migration (Recommended for Node.js apps)

```bash
cd backend
node migrations/addUsernameAndFacialImage.js
```

This will:
- Check if columns already exist
- Add missing columns
- Create necessary indexes
- Handle errors gracefully

### Option 2: Direct SQL Execution

```bash
cd backend/database/migrations
mysql -u speech_user -pSpeechTherapy2024! secure_speech_therapy < add_username_facial_image.sql
```

Or with root privileges:

```bash
mysql -u root -p secure_speech_therapy < add_username_facial_image.sql
```

### Option 3: Auto-migration on Server Start

The migration will be automatically checked and applied when the backend server starts (if configured in your migration runner).

## Verification

After running the migration, verify the changes:

```sql
USE secure_speech_therapy;
DESCRIBE users;
```

Expected output should include:
```
+------------------------+----------------------------+------+-----+
| Field                  | Type                       | Null | Key |
+------------------------+----------------------------+------+-----+
| username               | varchar(100)               | YES  | UNI |
| facial_image           | longblob                   | YES  |     |
+------------------------+----------------------------+------+-----+
```

Check indexes:

```sql
SHOW INDEXES FROM users;
```

You should see `idx_username` in the list.

## Rollback

If you need to rollback this migration:

### Sequelize Rollback:
```javascript
// In migrations/addUsernameAndFacialImage.js
// Run the down() function
```

### SQL Rollback:
```sql
USE secure_speech_therapy;
DROP INDEX idx_username ON users;
ALTER TABLE users DROP COLUMN username;
ALTER TABLE users DROP COLUMN facial_image;
```

## Migration for Existing Users

For existing users who only have email addresses, you'll need to:

1. **Generate usernames** from existing data:
```sql
-- Option 1: Use part of email as username
UPDATE users 
SET username = SUBSTRING_INDEX(email, '@', 1) 
WHERE username IS NULL;

-- Option 2: Use full_name (sanitized)
UPDATE users 
SET username = LOWER(REPLACE(full_name, ' ', '_'))
WHERE username IS NULL;
```

2. **Handle duplicates** if usernames conflict:
```sql
-- Add numeric suffix to duplicates
UPDATE users u1
SET username = CONCAT(username, '_', id)
WHERE username IN (
    SELECT username 
    FROM (SELECT username FROM users GROUP BY username HAVING COUNT(*) > 1) AS dups
);
```

## Code Updates Required

### 1. Update Login Controller
```javascript
// backend/controllers/auth.controller.js

// OLD: Login with email
const user = await User.findOne({ where: { email } });

// NEW: Login with username or email
const user = await User.findOne({ 
    where: Sequelize.or(
        { username: usernameOrEmail },
        { email: usernameOrEmail }
    )
});
```

### 2. Update Signup/Registration
```javascript
// Add username field to registration
const newUser = await User.create({
    full_name,
    email,
    username,  // NEW field
    password_hash: hashedPassword,
    role: 'patient'
});
```

### 3. Frontend Changes
Update login form to accept username:
```jsx
<input 
    type="text" 
    placeholder="Username or Email"
    name="username"
/>
```

### 4. Validation
Add username validation:
```javascript
// Backend validation
if (username && (username.length < 3 || username.length > 100)) {
    throw new Error('Username must be 3-100 characters');
}

if (username && !/^[a-zA-Z0-9_.-]+$/.test(username)) {
    throw new Error('Username can only contain letters, numbers, dots, hyphens, and underscores');
}
```

## Security Considerations

1. **Username Enumeration**: Be careful not to reveal whether a username exists during login failures
2. **Facial Image Storage**: 
   - Consider encrypting facial images before storage
   - Add proper access controls
   - Comply with privacy regulations (GDPR, HIPAA)
3. **Username Validation**: Prevent SQL injection and XSS in usernames
4. **Rate Limiting**: Implement on username/password authentication endpoints

## Storage Estimates

**facial_image** column (LONGBLOB):
- Average profile photo: 200KB - 2MB
- Max size: 4GB (LONGBLOB limit)
- Recommended: Resize images to max 500KB on upload

For 1000 users with 500KB images each:
- Storage needed: ~500MB

## Performance Impact

- **username index**: Improves login performance (O(log n) lookups)
- **facial_image**: Minimal impact unless images are retrieved frequently
- Consider storing facial images in separate file storage (S3, etc.) for better performance

## Next Steps

1. ✅ Run migration
2. ✅ Verify database changes
3. ⏳ Update authentication controllers
4. ⏳ Update frontend login/signup forms
5. ⏳ Add username validation middleware
6. ⏳ Test login flow
7. ⏳ Migrate existing users (generate usernames)
8. ⏳ Update API documentation

## Questions or Issues?

If you encounter errors during migration:
- Check user permissions: `GRANT ALTER ON secure_speech_therapy.* TO 'speech_user'@'localhost';`
- Verify column doesn't already exist: `DESCRIBE users;`
- Check error logs in terminal output
