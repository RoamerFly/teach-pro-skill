# Repository workflow

- Work serially. Do not start parallel sub-agents.
- After each completed update, run relevant checks, record changes and validation evidence, commit, and push to `origin/main`. The user has authorized this workflow; report the resulting commit and any failed push.
- Preserve ordinary commit history for traceability and rollback. Do not force-push, squash past releases, or rewrite history without a new explicit request. Use a revert commit for an authorized rollback.
- Review the diff and staged paths before committing. Keep learner answers, chats, model configuration, keys and local caches out of Git; preserve unrelated user changes.
- Keep reusable changes in `teach-pro/`; use `example/` for the course showcase and `evals/` for reproducible evidence. Do not treat hand-edited examples or static checks as proof of new Agent behavior or learning outcomes.
- Maintain one unified `teach-pro/` source layout and one current Skill ZIP for all uses. Keep historical releases and competition documents/videos separate from the current installation package.
- TeleAgent behavioral testing uses the 智鉴 Agent course as the main case. Preserve original submissions and use isolated copies for synthetic browser tests.

- Publish a new version or create/push a release tag only when the user explicitly requests that release. Routine updates stay as unpublished development work; commits and pushes to main remain authorized.
- After a verified update to Teach Pro or its motion extension on the maintainer’s workstation, run `python -B scripts/install_local.py` from the committed checkout. Confirm the installation matches both archives, the motion probe succeeds, and manual invocation remains enabled. Keep the previous installation outside the active skills directory. Never run this installer from CI.
