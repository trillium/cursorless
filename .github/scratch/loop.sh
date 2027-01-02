#!/usr/bin/env bash
# Runs the two suites around the failure LOOPS times and reports each run.
set -u
export GRAMMAR_LOG="$GITHUB_WORKSPACE/grammar.jsonl" CURSORLESS_RUN_TEST_SUBSET=true
mkdir -p artifacts/dumps artifacts/logs temp
printf 'Instance across split\nPerformance .* (Remove token|Select string|Select collectionKey$)\n' > packages/test-runner/testSubsetGrep.properties
run() { if [ "$RUNNER_OS" = Linux ]; then xvfb-run -a pnpm -F @cursorless/test-runner test:vscode; else pnpm -F @cursorless/test-runner test:vscode; fi; }
LOOP=0 run > out-0.log 2>&1; echo "loop 0 (not instrumented) exit $?"
node .github/scratch/instrument.cjs || exit 1
for i in $(seq 1 "$LOOPS"); do
  LOOP=$i run > "out-$i.log" 2>&1; code=$?
  echo "loop $i exit $code $(sed 's/\x1b\[[0-9;]*m//g' "out-$i.log" | grep -E '^ +[0-9]+ (passing|failing)' | tr -s ' \n' ' ')"
done
echo "== grammar log"; grep '"json"' "$GRAMMAR_LOG"
echo "== summary"; node -e '
const rows=require("fs").readFileSync(process.env.GRAMMAR_LOG,"utf8").trim().split("\n").map(JSON.parse).filter(r=>r.languageId==="json");
const by={};for(const r of rows)(by[r.loop]??=[]).push(r);
let dbl=0,vis=0;for(const l in by){const n=by[l].filter(r=>r.e==="load-start").length;if(n>1)dbl++;if(by[l].some(r=>r.e==="opened"&&r.visible))vis++;}
console.log("SUMMARY "+JSON.stringify({variant:process.env.VARIANT,os:process.env.RUNNER_OS,loops:Object.keys(by).length,loopsWithTwoJsonLoads:dbl,loopsWhereNewJsonDocLookedVisible:vis}));'
