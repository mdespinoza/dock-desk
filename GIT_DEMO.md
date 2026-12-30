# A tour of Git, using this folder

About 15 minutes. You need no API key. Practice mode is enough.

Open a terminal **in this folder**. If a list fills the screen and does not go away, press `q`.

After you change a `.py` file or switch branches, stop the app with Control + C and start it again.

## 1. Look at the history

```
git log --oneline
git show
```

Each line is a save. The first command lists them. The second shows what changed in the newest one.

## 2. Make a save

Open `web/index.html` and change `<h1>Dock Desk</h1>` to a name you like. Save the file and refresh the page.

```
git status
git diff
git add web/index.html
git commit -m "Change the name at the top of the page"
```

`status` says which file changed. `diff` shows the lines. Red is gone and green is new.

## 3. Take it back

```
git revert --no-edit HEAD
git log --oneline
```

The old name is back. Notice that nothing was erased. The undo is a new save, so the history stays honest.

## 4. Visit a branch

A branch is a separate copy of the work where you can try something safely.

```
git branch
git switch pirate-replies
```

Restart the app and sort an email. The reply now talks like a pirate. Go back, and it is normal again:

```
git switch main
```

| Branch | What it tries |
|---|---|
| `pirate-replies` | Replies that sound like a pirate |
| `formal-replies` | Formal replies |
| `cost-counter` | Shows about how much each run costs |
| `agent-fix-title` | A small fix, written to look like an AI agent's work. See step 7. |

## 5. Bring a branch in

```
git merge --no-edit pirate-replies
git log --oneline --graph --all
```

The pirates are now part of `main`. The second command draws the branches.

## 6. Two people changed the same line

```
git merge formal-replies
```

Git stops and says **CONFLICT**. Both branches changed the reply style, and Git will not guess who is right. Open `settings.py` and look for this:

```
<<<<<<< HEAD
REPLY_STYLE = "pirate"
=======
REPLY_STYLE = "formal"
>>>>>>> formal-replies
```

Keep the line you want. Delete the other one and the three marker lines. Then finish:

```
git add settings.py
git commit --no-edit
```

To back out instead, use `git merge --abort`.

## 7. Read the diff, not the summary

This branch says it does one thing:

```
git log -1 agent-fix-title
```

Now look at what it really changed:

```
git diff main...agent-fix-title
```

**What to find:** the title was fixed, as promised. But one line in `task.py` is gone too: "Never promise a refund or a delivery date." Nobody mentioned it. It was planted here on purpose, so do not merge this branch.

## 8. Keep a secret out of Git

```
cp .env.example .env
git status
```

Git does not mention `.env`, because `.gitignore` tells it not to look. That is how a key stays off GitHub. On older Windows terminals, use `copy` instead of `cp`.

## Start over

This throws away everything you did in the steps above and puts `main` back to the beginning:

```
git switch main
git reset --hard start-here
```

If you are stuck in the middle of a merge, run `git merge --abort` first. Your `.env` file is not touched.

## Put it on GitHub

Start over first, so the published copy is clean. Make a new, **empty** repository on github.com, with no README. Then use your own address here:

```
git remote add origin https://github.com/YOUR-NAME/dock-desk.git
git push -u origin main
git push origin pirate-replies formal-replies cost-counter agent-fix-title start-here
```

Now open a pull request from `cost-counter` into `main`. A pull request is a page where people read a change and talk about it before it goes in. Try one from `agent-fix-title` too, and see who spots the missing line.
