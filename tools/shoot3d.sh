#!/bin/bash
DIR=$1; mkdir -p $DIR
CHROME=$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome
for spec in "cover 1-cover" "attack 2-attack" "goal 3-goal" "fulltime 4-fulltime" "menu 5-menu" "corner 6-corner"; do
  set -- $spec
  ok=0
  for try in 1 2 3; do
    timeout 180 $CHROME --headless=new --no-sandbox --disable-dev-shm-usage --enable-unsafe-swiftshader --use-angle=swiftshader-webgl --window-size=1280,720 --virtual-time-budget=6000 --screenshot=$DIR/$2.png "http://localhost:8931/?shot=$1&seed=1" >/dev/null 2>&1
    sz=$(stat -c%s $DIR/$2.png 2>/dev/null || echo 0)
    if [ "$sz" -gt 50000 ]; then echo "$2: $sz"; ok=1; break; fi
  done
  if [ $ok -eq 0 ]; then echo "$2: FAIL"; fi
done
