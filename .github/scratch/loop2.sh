#!/usr/bin/env bash
# Repeats every suite up to the failing one, with cold caches, and reports each run.
set -u
export GRAMMAR_LOG="$GITHUB_WORKSPACE/grammar.jsonl" CURSORLESS_RUN_TEST_SUBSET=true
mkdir -p artifacts/dumps artifacts/logs temp; : > "$GRAMMAR_LOG"
echo '^(Backward compatibility|breakpoints|commandHistory|Take token twice|Cross-cell set selection|Edit new cell|Explicit mark|fold|followLink|Group by document|Instance across split|Performance .* (Remove token|Select string|Select collectionKey|Select value)$)' > packages/test-runner/testSubsetGrep.properties
run() { if [ "$RUNNER_OS" = Linux ]; then xvfb-run -a pnpm -F @cursorless/test-runner test:vscode; else pnpm -F @cursorless/test-runner test:vscode; fi; }
LOOP=0 run > out-0.log 2>&1; echo "loop 0 (not instrumented) exit $?"
node .github/scratch/instrument2.cjs || exit 1
end=$((SECONDS + MINUTES * 60)); i=0
while [ $SECONDS -lt $end ]; do
  i=$((i + 1)); rm -rf packages/test-runner/.vscode-test/user-data
  if [ "$RUNNER_OS" = Linux ]; then sync; echo 3 | sudo tee /proc/sys/vm/drop_caches > /dev/null; fi
  LOOP=$i run > "out-$i.log" 2>&1; code=$?
  echo "loop $i exit $code $(sed 's/\x1b\[[0-9;]*m//g' "out-$i.log" | grep -E '^ +[0-9]+ (passing|failing)' | tr -s ' \r\n' ' ') loads $(grep "\"loop\":\"$i\"" "$GRAMMAR_LOG" | grep -c load-start) edit-failed $(grep "\"loop\":\"$i\"" "$GRAMMAR_LOG" | grep -c edit-failed)"
done
