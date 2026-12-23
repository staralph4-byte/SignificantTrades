# Prompting guide

How to ask for work and keep chats short and exact.

## Start a new chat per task

Open a new chat for each task. Do not reuse one huge chat for weeks.
First line of the chat:

```
Read docs/STATUS.md first.
```

Then paste one task prompt.

## Task prompt

```
Branch: next
Task: <number and name from docs/TASKS.md>
Goal: <one or two sentences>
Files: <paths to edit or read>
Do not touch: master, live link, <other files or logic>
Check: <build command and one live check, for example BTCUSD>
Done when: <one clear result>
Update docs/CHANGELOG.md and docs/STATUS.md
Do not push or deploy.
```

For a small fix on the live version, use `Branch: master` and say "lite fix only". Never mix a feature with a lite fix in one task.

## Rules to write in each prompt

- Do not push or deploy.
- Do not change files outside the list.
- Run the build before you report.
- Say what you checked and what you did not check.
- Keep the answer short.

## End of a task

1. Read the report.
2. Check the build and the local app yourself.
3. Commit on `next`.
4. Ask for the handoff, then commit that file:

```
Write 5 lines into docs/STATUS.md: what changed, what passed,
what is not checked, what is next. Do not push.
```

5. Push:

```
git push
```

To release a feature to the live lite link, ask for a separate small task on `master`: "Merge X to master as a lite patch." Then open the live link and check it.

## Stop a chat when it degrades

Start a new chat when the answers repeat old facts, get slow, or miss recent changes. Do not explain everything again. Point to `docs/STATUS.md` and the task number.

## Useful commands

```
cd "C:\Users\benna\OneDrive\Desktop\Freebuff projects\SignificantTrades"
git switch next
git status -sb
git log --oneline -3
```

Build on Node 20+:

```
set NODE_OPTIONS=--openssl-legacy-provider
node node_modules/@vue/cli-service/bin/vue-cli-service.js build
```
