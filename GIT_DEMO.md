# A tour of Git, using this folder

About 20 minutes. You need no API key. Practice mode is enough. Short on time? Do steps 1, 5, 6 and 9.

Open a terminal **in this folder**. If a list fills the screen and does not go away, press `q`.

After you change a `.py` file or switch branches, stop the app with Control + C and start it again. If you forget, the page reminds you when you come back to it.

**Did you clone this from GitHub?** A new clone shows only `main`. This brings in everyone's branches:

```
git fetch --update-head-ok origin "refs/heads/*:refs/heads/*"
```

Git puts a name on every save, so tell it yours. This is for this folder only:

```
git config user.name "Your Name"
git config user.email "you@example.com"
```

## The team

Everyone here except Mark is made up, and so are the times on the saves. Real projects look like this, with several people working at once.

| Who | What they did |
|---|---|
| Mark Espinoza | Started the project and brought the finished pieces together |
| Tom Becker | Connected the three AI companies |
| Nina Alvarez | Made the page |
| Grace Kim | Built the step-by-step job |
| Raj Patel | Wrote the rules for replies |
| Helper Bot | Stands in for an AI agent that fixes small things |

## 1. See who did what

```
git log --graph --all --format="%h  %an: %s"
git shortlog -sn --all
```

The first command draws every save, with the name of the person who made it. The lines on the left are branches splitting off and coming back. The second counts the saves for each person.

The newest saves are only on `main`. The open branches split off before them, and that is normal. Git can still bring a branch in when `main` has moved on.

## 2. Ask who wrote a line, and why

```
git blame -L 8,12 task.py
git log -S"Never promise a refund" main -- task.py
```

`blame` puts a name and a date beside each line. The second command finds the save that added those words. Raj wrote it, and the message says why.

## 3. Make a save, then take it back

Open `web/index.html` and change `<h1>Dock Desk</h1>` to a name you like. Save the file and refresh the page.

```
git status
git diff
git add web/index.html
git commit -m "Change the name at the top of the page"
```

`status` says which file changed. `diff` shows the lines. Red is gone and green is new. Now undo it:

```
git revert --no-edit HEAD
git log --oneline -3
```

The old name is back. Notice that nothing was erased. The undo is a new save, so the history stays honest.

## 4. Visit a branch

A branch is a separate copy of the work where someone can try something safely.

```
git branch --format="%(refname:short)  %(authorname)"
git switch pirate-replies
```

Restart the app, refresh the page and sort an email. The reply now talks like a pirate. Some buttons are missing, because Nina started this branch before they were added. Go back, and it is normal again:

```
git switch main
```

| Branch | Who | What it does | When you merge it |
|---|---|---|---|
| `pirate-replies` | Nina | Replies that sound like a pirate | Conflicts with `formal-replies` |
| `formal-replies` | Raj | Formal replies | Conflicts with `pirate-replies` |
| `add-truck-9` | Tom | Adds a third truck | Conflicts with `truck-7-repair` |
| `truck-7-repair` | Grace | Truck 7 is in the shop | Conflicts with `add-truck-9` |
| `remove-vague-email` | Raj | Deletes the last email | Conflicts with `add-phone-number` |
| `add-phone-number` | Grace | Adds a phone number to that email | Conflicts with `remove-vague-email` |
| `cost-counter` | Tom and Nina | Adds a running total of the cost at the bottom of the page | Goes in cleanly |
| `agent-fix-title` | Helper Bot | A small fix. See step 9. | Do not merge it |

## 5. Bring a branch in

```
git merge --no-edit cost-counter
```

Tom and Nina's work is now part of `main`. Nobody else touched the same lines, so Git needed no help.

## 6. Conflict one: pick a side

Nina wants pirates. Raj wants formal. They changed the same line.

```
git merge --no-edit pirate-replies
git merge --no-edit formal-replies
```

The second merge stops and says **CONFLICT**. Git will not guess who is right. Open `settings.py` and look for this:

```
<<<<<<< HEAD
REPLY_STYLE = "pirate"
=======
REPLY_STYLE = "formal"
>>>>>>> formal-replies
```

The top is what `main` has now. The bottom is what is coming in. Keep the line you want. Delete the other one and the three marker lines. Then finish:

```
git add settings.py
git commit --no-edit
```

To back out of any conflict instead, use `git merge --abort`.

## 7. Conflict two: both are right

Tom added a truck. Grace marked a different truck as broken. Both changed the same line.

```
git merge --no-edit add-truck-9
git merge --no-edit truck-7-repair
```

Open `tools.py`. If you pick one side here, you lose the other person's work. Write one line that keeps both, and delete the marker lines:

```
TRUCKS = {"Truck 4": "Free now. Can arrive by 2 PM today.", "Truck 7": "In the shop until Friday.", "Truck 9": "Free today at 1 PM."}
```

```
git add tools.py
git commit --no-edit
```

Restart the app and solve Dana's email step by step. The AI now hears about all three trucks.

## 8. Conflict three: one deleted it, one changed it

Raj deleted an email. Grace added a phone number to the same email.

```
git merge --no-edit remove-vague-email
git merge --no-edit add-phone-number
```

This time there are no marker lines. Git asks a simpler question: should the file stay? Pick one:

```
git add inbox/08_no_number.txt
```

keeps Grace's version. This deletes it, as Raj wanted:

```
git rm inbox/08_no_number.txt
```

Then finish, and look at the picture you made:

```
git commit --no-edit
git log --graph --format="%h  %an: %s" -15
```

## 9. Read the diff, not the summary

This branch says it does one thing:

```
git log -1 agent-fix-title
```

Now look at what it really changed. The three dots mean "only what this branch did":

```
git diff main...agent-fix-title
```

**What to find:** the title was fixed, as promised. But one line in `task.py` is gone too: "Never promise a refund." That is the line Raj added for a reason in step 2, and nobody mentioned it. It was planted here on purpose, so do not merge this branch.

## 10. Keep a secret out of Git

In the app, press **Keys**, paste `not-a-real-key` for any company and press **Save**. The app writes it to a file named `.env`. Now ask Git what changed:

```
git status
git check-ignore -v .env
```

`status` does not mention `.env`. The second command shows why: a line in `.gitignore` tells Git not to look. That is how a key stays off GitHub. Press **Remove** when you are done.

## Start over

This throws away everything you did in the steps above and puts `main` back to the beginning:

```
git switch main
git reset --hard start-here
```

If you are stuck in the middle of a merge, run `git merge --abort` first. Your `.env` file is not touched.

## Put it on GitHub

This part is for the person who publishes the repo. Start over first, so the published copy is clean. Make a new, **empty** repository on github.com, with no README. Then use your own address here:

```
git remote add origin https://github.com/YOUR-NAME/dock-desk.git
git push origin --all
git push origin start-here
```

Now open a pull request from `cost-counter` into `main`. A pull request is a page where people read a change and talk about it before it goes in. Then open one from `pirate-replies` and one from `formal-replies`. Merge the first, and GitHub shows the conflict on the second. Try `agent-fix-title` too, and see who spots the missing line.
