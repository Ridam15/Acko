# Acko Project - Git Setup Guide

## ✅ Completed Steps

All `.gitignore` files have been created and updated to exclude credential files:

### Root Directory
- Created `/Users/ridam.chhapiya/Documents/PeP/Acko/.gitignore`
- Excludes: All credential files, system files, build outputs, logs

### Backend (acko-poc-BE)
- Updated `.gitignore` to exclude:
  - `firebase-credentials.json`
  - `firestore-credentials.json`
  - `google-credentials.json`
  - `.env` and all variants
  - `.env.backup`

### Web Frontend (acko_agent_frontend)
- Updated `.gitignore` to exclude:
  - `.env` and all variants
  - Build outputs
  - Node modules

### Mobile App (100ms-React-Native)
- Updated `.gitignore` to exclude:
  - `.env` and all variants
  - Android build files
  - Node modules

---

## 🚀 Git Commands to Push to Repository

### Step 1: Initialize Git Repository (if not already done)

```bash
cd /Users/ridam.chhapiya/Documents/PeP/Acko
git init
```

### Step 2: Add Remote Repository

Replace `<your-git-url>` with your actual Git repository URL:

```bash
git remote add origin <your-git-url>
```

Example:
```bash
git remote add origin https://github.com/yourusername/acko-video-calling.git
# OR
git remote add origin git@github.com:yourusername/acko-video-calling.git
```

### Step 3: Verify No Credentials Will Be Committed

**IMPORTANT:** Run this command to check what files will be staged:

```bash
git status
```

**Verify that these files are NOT listed:**
- ❌ `acko-poc-BE/firebase-credentials.json`
- ❌ `acko-poc-BE/firestore-credentials.json`
- ❌ `acko-poc-BE/google-credentials.json`
- ❌ `acko-poc-BE/.env`
- ❌ `acko-poc-BE/.env.backup`
- ❌ `acko_agent_frontend/.env`
- ❌ `100ms-React-Native/.env`

If any of these appear, **DO NOT PROCEED**. Check the `.gitignore` files.

### Step 4: Add All Files

```bash
git add .
```

### Step 5: Verify Again (Double-Check)

```bash
git status
```

Review the list of files to be committed. Ensure no credential files are included.

### Step 6: Create Initial Commit

```bash
git commit -m "Initial commit: Acko Insurance Video Calling Platform

- Backend API with HMS integration, Firebase, GCS, and AI summarization
- Web frontend agent dashboard with React and Vite
- Mobile app for Android with React Native
- Comprehensive documentation (53+ files)
- All credential files excluded via .gitignore"
```

### Step 7: Push to Remote Repository

For the first push:

```bash
git push -u origin main
```

Or if your default branch is `master`:

```bash
git push -u origin master
```

---

## 🔒 Security Checklist

Before pushing, verify:

- [ ] All `.gitignore` files are in place
- [ ] No credential files appear in `git status`
- [ ] `.env` files are excluded
- [ ] JSON credential files are excluded
- [ ] Backup files are excluded
- [ ] Log files are excluded

---

## 📋 Files That WILL Be Committed

The following will be included in your Git repository:

### Documentation (Root Level)
- All `.md` files (setup guides, architecture docs, etc.)
- `DOCUMENTATION_INDEX.md`
- `RESUME_BULLET_POINTS.md`

### Backend (acko-poc-BE)
- Source code (`src/` directory)
- `package.json`
- `tsconfig.json`
- `Dockerfile`
- `.env.template` (template only, no actual credentials)
- Documentation files

### Web Frontend (acko_agent_frontend)
- Source code (`src/` directory)
- `package.json`
- `vite.config.js`
- `tailwind.config.js`
- `index.html`
- Documentation files

### Mobile App (100ms-React-Native)
- Source code (`src/` directory)
- `package.json`
- `App.js`
- Android configuration files (excluding builds)
- Documentation files

---

## 🔄 Subsequent Updates

After the initial push, for future updates:

```bash
# Check what changed
git status

# Add specific files or all changes
git add .

# Commit with descriptive message
git commit -m "Description of changes"

# Push to remote
git push
```

---

## ⚠️ Important Notes

1. **Never commit credential files**: The `.gitignore` files are set up to prevent this, but always verify with `git status` before committing.

2. **Environment variables**: Use environment variables or secret management services in production. The `.env.template` file shows what variables are needed without exposing actual values.

3. **Subproject Git repositories**: Note that each subproject (backend, frontend, mobile) has its own `.git` directory. You may want to remove these if you want to manage everything from the root:

   ```bash
   # Optional: Remove subproject git repositories
   rm -rf acko-poc-BE/.git
   rm -rf acko_agent_frontend/.git
   rm -rf 100ms-React-Native/.git
   ```

4. **Large files**: The `.gitignore` excludes `acko-poc-BE.zip` and other compressed files. If you need to share these, use Git LFS or external storage.

---

## 🆘 Troubleshooting

### If credentials were accidentally committed:

```bash
# Remove from staging
git reset HEAD <file>

# Remove from Git history (if already committed)
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch <file>" \
  --prune-empty --tag-name-filter cat -- --all

# Force push (use with caution)
git push origin --force --all
```

### If you need to check what's ignored:

```bash
# Check if a specific file is ignored
git check-ignore -v <file>

# List all ignored files
git status --ignored
```

---

## ✅ Ready to Push!

Once you've verified everything, you're ready to push your Acko project to Git! 🚀
