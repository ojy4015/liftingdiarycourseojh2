# Git Standards

These rules apply to all Git work in this repository, whether done by a person or by Claude Code. They are **non-negotiable**.

## 1. Never Commit Directly to `main`

- All work **MUST** be committed on a separate branch.
- Check the current branch before committing. If it is `main`, create a new branch first; uncommitted changes carry over.

```bash
git branch --show-current
git switch -c edit-workout-page
```

## 2. Build Before Every Commit

- Run `npm run build` before committing, and commit **only** if it succeeds.
- If the build fails, fix the cause and run it again. **DO NOT** commit a broken build.

```bash
npm run build
```

## 3. Get Confirmation Before Destructive Commands

**ALWAYS** get the user's explicit confirmation before running any of these:

| Action | Commands |
| --- | --- |
| Hard reset | `git reset --hard` |
| Force push | `git push --force`, `git push -f`, `git push --force-with-lease` |
| Deleting a branch, local or remote | `git branch -d`, `git branch -D`, `git push origin --delete` |

- When asking, name the exact command, the branch it affects, and what would be lost.
- Confirmation covers that one action only. Ask again next time.

## 4. Revert Commits Already Pushed to `main`

- **DO NOT** use `git reset` to undo a commit that has been pushed to `main`. Use `git revert`, which undoes the change in a new commit and keeps the history intact.
- Rule 1 still applies: make the revert on a new branch.

```bash
# ❌ WRONG: rewrites shared history
git switch main
git reset --hard HEAD~1
git push --force

# ✅ CORRECT: undoes the change in a new commit
git switch -c revert-theme-toggle main
git revert <commit-sha>
```

## Checklist

Before committing, confirm:

- [ ] The current branch is not `main`.
- [ ] `npm run build` succeeds.
- [ ] Any hard reset, force push, or branch deletion was confirmed by the user first.
- [ ] Commits already pushed to `main` are undone with `git revert`, not `git reset`.
