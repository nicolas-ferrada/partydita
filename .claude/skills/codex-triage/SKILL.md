---
name: codex-triage
description: Gather the evidence for triaging Codex (chatgpt-codex-connector) review findings on a GitHub PR into a digest for the main agent to judge per AGENTS.md § Codex review. Use after a Codex review comes back, or when asked to triage Codex comments.
model: sonnet
context: fork
agent: Explore
allowed-tools: Read, Grep, Bash(gh:*), Bash(bash tools/codex_wait.sh:*)
---

# Codex review triage: gather the evidence

This skill **brings the data; it does not judge.** It fetches the findings and quotes the exact code they point at, then hands a digest back to the main agent, which decides per `AGENTS.md` § Codex review. Never decide whether a finding applies, its severity or what to do about it, and never edit code.

## 1. Where the review stands

Run `bash tools/codex_wait.sh <PR> 0`: one look, no waiting. Start the digest with the line it prints, which says:
- clean, findings, not run or pending;
- whether the review was of the head commit or an older one;
- the minutes since the ask.

The script holds the rules for reading Codex's signals (reactions, state markers, receipts, failure notices), so don't re-derive them. Unless it says findings, report its line and stop.

## 2. Gather the findings

`{owner}/{repo}` is `gh repo view --json nameWithOwner -q .nameWithOwner`. Most findings are inline review comments, which `gh pr view --comments` misses:

```
gh api repos/{owner}/{repo}/pulls/{N}/comments --paginate --jq '.[] | select(.user.login == "chatgpt-codex-connector[bot]") | {id, created_at, path, line, original_line, original_commit_id, body}'
gh api repos/{owner}/{repo}/pulls/{N}/reviews  --paginate --jq '.[] | select(.user.login == "chatgpt-codex-connector[bot]") | {submitted_at, commit_id, body}'
gh pr view {N} --json headRefOid -q .headRefOid
```

- Each inline comment starts with Codex's severity badge (`![P1 Badge]`…): report it as written.
- When there are several reviews, the newest speaks over the older ones.

## 3. Bring the evidence for each finding

The local checkout is usually not the PR's branch, since each PR lives in its own worktree. Read the cited lines at the PR head:

```
gh api -H "Accept: application/vnd.github.raw" "repos/{owner}/{repo}/contents/{path}?ref={headSha}"
```

- Quote a few lines around the cited one. When the comment's `line` differs from its `original_line`, give both: the code moved.
- If the finding argues with a rule or a decision, quote that too, read at the PR head when the PR changes it. The sources are:
  - `AGENTS.md` (§ Hard rules, § Code Review Rules);
  - `SECURITY.md`;
  - `docs/decisions.md`, `docs/architecture.md` or `docs/product.md`.
- Add one mechanical note: the cited line still matches the claim, looks already changed, or is gone. A comment whose `line` is null, or whose `original_commit_id` isn't the head, was made on an older commit: say so.

## Output: a digest, not a verdict

The status line from § 1, then one block per finding:

- **Finding:** `file:line`, the comment id, Codex's badge and the claim.
- **Actual code:** the quoted lines at the PR head, plus the rule or doc excerpt if one was cited.
- **Mechanical note:** "line matches claim", "looks already changed", "not found" or "made on an older commit".

No applies, severity or decision column, and no fixes: the main agent decides.
