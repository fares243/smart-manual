#!/usr/bin/env bash
# Detached dev stack for Smart Manual: survives the caller's process group.
cd /home/me/smart-manual/backend || exit 1
pkill -f "node server.js" 2>/dev/null
sleep 0.5
setsid nohup node server.js >> server.log 2>&1 < /dev/null &

cd /home/me/smart-manual/frontend || exit 1
pkill -f "vite" 2>/dev/null
sleep 0.5
setsid nohup npm run dev >> vite.log 2>&1 < /dev/null &

sleep 4
printf 'api:'; curl -s -m 5 -o /dev/null -w '%{http_code}\n' http://localhost:5000/
printf 'dev:'; curl -s -m 5 -o /dev/null -w '%{http_code}\n' http://localhost:5173/
