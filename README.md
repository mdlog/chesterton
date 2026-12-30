# Chesterton

**A coding agent that remembers why.** Before you commit, it checks your change against the decisions you made weeks
ago. If you are about to undo one, it stops the commit and quotes the reason back in your own words, with the date.

> Do not take a fence down until you know why it was put up. (After G. K. Chesterton)

```text
$ git commit -m "Exit with an error when a check fails"
Chesterton: wait. You decided this before, and you gave a reason.

  [2026-12-25] "when the model cannot be reached, the guard lets the commit through and says it was
  NOT checked, because a broken check should not stop my work."

  Changing process.exit(0) to process.exit(1) in notChecked() signals an error exit code, which
  contradicts your decision that a broken check should not stop work and should let the commit through.

  Still want to change it? Record the new reason with /decide, then commit with --no-verify.
```

This is real output from 30 December 2026, with long lines wrapped. The change was made in a copy of this repo, and the
diff did not contain the reason: it came from memory, five days after it was said in a chat.

The memory is [0GM-2.0](https://pc.0g.ai/models/0gm-2.0), which stores conversations inside the model and recalls them
across sessions. There is no vector database and nothing to host. Built for
[Advent of 0G](https://advent.0g.ai) on the
[official starter kit](https://github.com/0gfoundation/advent-of-0g-starter).

## It cannot make up a reason

A model can invent a convincing quote. So Chesterton looks for every quote, word for word, in the records on your
machine before it acts on it:

| What the model says | What happens |
|---|---|
| Conflict, and the quote is in your records | The commit stops and you see the quote |
| Conflict, but the quote is not in your records | A warning marked as unconfirmed. The commit goes through |
| No conflict | The commit goes through |
| The call fails, or the answer cannot be read | The commit goes through, marked as **not checked** |

## Set up

Node 22 or newer.

```sh
npm install
cp .env.example .env   # paste your key from https://pc.0g.ai/dashboard/api-keys
```

## Use it

**1. Record decisions as you make them.** A decision without a reason is refused.

```sh
npm run chat
You: /decide Dev server on port 47831 | the scanner bridge hard-codes 8080 | port 8080
```

Or say it in plain words with `npm run tool`, and the agent calls `record_decision` itself.

**2. Bring in the past.** Commit messages already hold many reasons. This writes them to a file and sends nothing.

```sh
npm run history -- /path/to/repo
```

**3. Save it to memory.** Shows the tokens and cost, then asks before it sends.

```sh
npm run save -- --with data/history-repo.md
```

0GM-2.0 writes memory when one call passes 65,536 tokens. Chesterton asks for 75,000, because the local count is only an
estimate. If you are short, it offers the sample stories as filler.

**4. Ask, or let it guard.**

```sh
npm run ask -- "Why is the dev server not on port 8080?"
npm run guard -- --repo /path/to/repo      # checks what is staged
```

To check every commit, put this in `/path/to/repo/.git/hooks/pre-commit` and make it executable:

```sh
#!/bin/sh
npm --silent --prefix /path/to/chesterton run guard -- --repo "$PWD"
```

Each check is one paid model call.

## What leaves your machine

- **On save:** the chat log, your decisions and the files you name.
- **On guard:** the staged diff, up to about 8,000 tokens. Files that hold secrets (`.env`, keys, credentials) and lock
  files are never sent. Anything left out is listed by name.
- API keys, tokens, passwords and private keys are redacted from diffs and commit history first. This is a filter, not
  a guarantee. **Chat messages and other files you save are sent as they are.**
- Author names and emails are left out of the commit history.
- Memory belongs to your pc.0g.ai account, so keep one account per project. `npm run clear` wipes all of it, with no undo.

## Commands

| Command | What it does |
|---|---|
| `npm run chat` | Chat. `/decide what \| why \| rejected` records a decision |
| `npm run tool` | Chat where the agent records decisions itself |
| `npm run history -- <repo>` | Commit history to notes, on your machine only |
| `npm run save -- --with <files>` | Writes memory in one call |
| `npm run ask -- "question"` | Asks in a fresh call with no history |
| `npm run guard -- --repo <repo>` | Checks the staged change |
| `npm run clear` | Deletes all memory on the account |
| `npm test` | Offline tests, no API calls |

## Licence

[MIT](LICENSE)
