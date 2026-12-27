# Getting started on a Mac

This sets up your MacBook so you can change Witch Hunt by telling Claude what you want in plain English. You don't need to know how to code. You only do steps 1 to 6 once.

**Before you start, you need:**

- macOS 13 or later (Apple menu → About This Mac)
- A free [GitHub](https://github.com/signup) account. GitHub is where the game's files are kept. Send your username to the person who runs the project, so they can invite you, then accept the invitation in your email.
- A paid [Claude](https://claude.com/pricing) plan. Pro is enough to begin with.

## Set up

Open the **Terminal** app: press Cmd+Space, type `Terminal` and press Return. For each grey box below, paste it into Terminal, press Return and wait for it to finish. If you're asked for your Mac password, nothing appears as you type it. That's normal.

**1. Install Git**, which keeps track of every change:

```
xcode-select --install
```

Click **Install** in the window that pops up. This is a big download. If it says the tools are already installed, carry on.

**2. Install Node.js**, which runs the game's JavaScript on your Mac. Download the **LTS** macOS installer (`.pkg`) from [nodejs.org](https://nodejs.org/en/download), open it and click through.

**3. Install the GitHub tool**, which signs you in to GitHub. Download the file ending in `macOS_universal.pkg` from [its download page](https://github.com/cli/cli/releases/latest), open it and click through.

**4. Install Claude Code**, which makes the changes for you:

```
curl -fsSL https://claude.ai/install.sh | bash
```

If it finishes by telling you to run another command, do that too. Then **quit Terminal (Cmd+Q) and open it again**, so it notices everything you've installed.

**5. Sign in to GitHub:**

```
gh auth login --hostname github.com --git-protocol https --web
```

If it asks whether to authenticate Git with your GitHub credentials, answer yes. Copy the code it shows you, press Return, and paste the code into the web page that opens.

Then paste this, which labels your changes with your GitHub username and keeps your email address private:

```
git config --global user.name "$(gh api user --jq .login)"
git config --global user.email "$(gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"')"
```

**6. Download the game:**

```
cd ~
gh repo clone tClelford/witch-hunt
cd witch-hunt
npm install
```

It's now in a folder called `witch-hunt` in your home folder.

## Each time you work on it

**1. Get the latest version and start the game:**

```
cd ~/witch-hunt
git pull
npm install
npm run dev
```

Open the address it shows, usually <http://localhost:5173>. This copy is only on your Mac. Leave this window running, and press Ctrl+C in it when you've finished.

**2. Start Claude** in a second Terminal window (Cmd+N):

```
cd ~/witch-hunt
claude
```

The first time, it asks you to sign in to your Claude account.

**3. Say what you want.** For example:

- "Read docs/handoff.md and tell me where the game is up to."
- "Make the spiders slower."
- "Make a new level: a foggy wood with a big pond in the middle, gentle, for someone's first go."

Claude asks before it changes files. The game in your browser updates as it works, or you can refresh the page.

**4. Share it when you're happy.** Tell Claude: "Run the tests, then commit this and push it." This updates the [public game](https://tclelford.github.io/witch-hunt/) a few minutes later, as long as the tests pass.

## Good to know

- **Everything you push is public.** Keep children's names, photos and other personal details out of the game and its files.
- **You can't easily break it for good.** Git keeps every version you commit. If something goes wrong, tell Claude "undo that".
- **If you get stuck,** copy the error message and paste it into Claude. If Claude isn't installed yet, use [claude.ai](https://claude.ai).
