#!/usr/bin/env bash
# Waits for Codex's review of a pull request, but never forever: it looks
# once now, then every 2 minutes for N minutes (20 by default), stops as
# soon as Codex has answered, and prints where the review stands. Codex
# reviews a pull request on its own when it opens, so the wait counts from
# the latest "@codex review" comment, or from the opening when there is
# none. Run it in the background.
#
#     bash tools/codex_wait.sh 45      # up to 20 minutes
#     bash tools/codex_wait.sh 45 0    # one look, now
#
# It only says whether to stop waiting; the codex-triage skill gathers the
# findings. Prints one line: "codex: clean|findings|not run|pending, N min
# after the ask", with "(head)" or "(older commit)" after a result.
set -euo pipefail
cd "$(dirname "$0")/.."

pr="${1:?usage: bash tools/codex_wait.sh <pull request> [minutes to wait]}"
minutes="${2:-20}"
every="${CODEX_WAIT_SECONDS:-120}"
looks=$(( minutes * 60 / every ))
# CODEX_REPO=owner/name points it at another repo.
repo="${CODEX_REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"
bot='select(.user.login == "chatgpt-codex-connector[bot]")'

# Where the latest review stands. Each thing Codex leaves is a line, "time
# what commit" (see events), and the newest wins, so a second review speaks
# over the first. A review of an older commit still ends the wait: Codex
# reviews once, not again after each fix.
status() {
	local all newest at what commit
	head=$(gh pr view "$pr" -R "$repo" --json headRefOid -q .headRefOid)
	head_at=$(gh pr view "$pr" -R "$repo" --json commits -q '.commits[-1].committedDate')
	all=$(events | sort)
	newest=$(grep -v ' notice' <<<"$all" | tail -1 || true)
	read -r at what commit <<<"$newest"
	case "$what" in
		findings|clean) echo "$what $(which_commit "$commit" "$at")" ;;
		# Nothing yet since the latest ask. A failure notice after it means the
		# review didn't run; one before it, or after a review, was about
		# something else.
		asked) if awk -v ask="$at" '$2 == "notice" && $1 > ask { found = 1 } END { exit !found }' <<<"$all"; then echo "not run"; else echo "pending"; fi ;;
		*) echo "pending" ;;
	esac
}

# Everything Codex left, a line each: "time findings|clean|running|notice
# commit", and "time asked" for the latest "@codex review", or for the
# opening of the pull request when nobody asked.
events() {
	local ask
	# Inline comments are findings on the commit they were made on; their
	# commit_id moves along with the pull request, their original_commit_id
	# doesn't.
	gh api "repos/$repo/pulls/$pr/comments" --paginate --jq ".[] | $bot"' | "\(.created_at) findings \(.original_commit_id)"'
	# Codex's comments: a summary with its state, a receipt, or a notice.
	gh api "repos/$repo/issues/$pr/comments" --paginate --jq ".[] | $bot"' | .updated_at as $at | .body as $body
		| if ($body | test("codex-review-receipt:v1")) then
			"\($at) clean \([$body | match("Reviewed commit:[*][*] `([0-9a-f]+)`") | .captures[0].string] | first // "")"
		elif ($body | test("codex-review-state:v1")) then
			($body | capture("codex-review-state:v1 (?<state>[{].*[}])").state | fromjson | .code_review)
			| if .status == "completed" then "\($at) \(if .has_any_findings then "findings" else "clean" end) \(.commit_sha // "")"
			elif .status != null then "\($at) running"
			else empty end
		# Not "create an environment for this repo": Codex says that and then
		# reviews all the same.
		elif ($body | test("review failed|couldn.t complete"; "i")) then "\($at) notice"
		else empty end'
	# Reactions, on the pull request or on the latest ask: +1 is clean, and
	# names no commit; 👀 is a review running.
	# "last" of no comments is null, which jq would print as "null null".
	ask=$(gh api "repos/$repo/issues/$pr/comments" --paginate --jq '[.[] | select(.body == "@codex review")] | last | select(. != null) | "\(.id) \(.created_at)"')
	if [ -n "$ask" ]; then
		echo "${ask#* } asked"
		gh api "repos/$repo/issues/comments/${ask%% *}/reactions" --jq ".[] | $bot"' | select(.content == "+1" or .content == "eyes") | "\(.created_at) \(if .content == "+1" then "clean +1" else "running" end)"'
	else
		echo "$(opened_at) asked"
	fi
	gh api "repos/$repo/issues/$pr/reactions" --jq ".[] | $bot"' | select(.content == "+1" or .content == "eyes") | "\(.created_at) \(if .content == "+1" then "clean +1" else "running" end)"'
}

# "(head)" when the reviewed commit is the pull request's head, else
# "(older commit)". Codex names commits by a short sha. A +1 names none, so
# it speaks for the head when it came after the head commit.
which_commit() {
	if [ "$1" = "+1" ]; then
		if [[ "$2" > "$head_at" ]]; then echo "(head)"; else echo "(older commit)"; fi
	elif [ -n "$1" ] && [[ "$head" == "$1"* ]]; then
		echo "(head)"
	else
		echo "(older commit)"
	fi
}

# When the pull request was opened: Codex's own review starts from there.
opened_at() {
	gh pr view "$pr" -R "$repo" --json createdAt -q .createdAt
}

# Minutes since the latest "@codex review" comment, or since the opening.
minutes_since_ask() {
	local at
	at=$(gh api "repos/$repo/issues/$pr/comments" --paginate --jq '[.[] | select(.body == "@codex review")] | last | .created_at // empty')
	if [ -z "$at" ]; then at=$(opened_at); fi
	echo $(( ($(date +%s) - $(date -d "$at" +%s)) / 60 ))
}

for look in $(seq 0 "$looks"); do
	if [ "$look" -gt 0 ]; then sleep "$every"; fi
	now=$(status)
	if [[ "$now" != pending* ]]; then
		echo "codex: $now, $(minutes_since_ask) min after the ask"
		exit 0
	fi
done
echo "codex: pending, $(minutes_since_ask) min after the ask; comment @codex review once, or after that second wait, triage without it"
