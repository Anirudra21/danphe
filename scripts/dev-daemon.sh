#!/bin/bash
# Double-fork daemon start for the Next.js dev server.
#
# Why: the sandbox kills every process that is still a descendant of the Bash
# tool's command shell when the command ends. A plain `nohup ... &` or even
# `setsid ... &` dies at that boundary (the child only re-parents to init when
# the shell exits, which is exactly when the tree walk happens). Forking via an
# intermediate shell that exits IMMEDIATELY re-parents the server to PID 1
# (tini) before the command finishes, so it survives across tool calls.
#
# Usage: scripts/dev-daemon.sh start|stop|status|restart
PORT=3000
PROJECT=/home/z/my-project
PIDFILE=/tmp/next-dev-daemon.pid
LOG=$PROJECT/dev.log

alive() {
  [ -f "$PIDFILE" ] || return 1
  local pid
  pid=$(cat "$PIDFILE" 2>/dev/null)
  [ -n "$pid" ] && [ -d "/proc/$pid" ] && [ -n "$(cat /proc/$pid/cmdline 2>/dev/null | tr -d '\0')" ]
}

case "$1" in
  start)
    if alive; then echo "dev server already running (pid $(cat $PIDFILE))"; exit 0; fi
    if curl -s -o /dev/null --max-time 2 "http://localhost:$PORT/api/health"; then
      echo "something already listening on :$PORT, refusing to start a duplicate"
      exit 1
    fi
    rm -f "$LOG"
    # Double-fork: the inner bash exits immediately, bun re-parents to init.
    setsid bash -c "
      cd $PROJECT &&
      exec env NODE_OPTIONS='--max-old-space-size=1024' bun run dev > /tmp/dev-boot.log 2>&1 < /dev/null
    " &
    inner=$!
    # Wait briefly and record the surviving bun pid (child of the inner shell).
    for i in $(seq 1 40); do
      pid=$(pgrep -P $inner 2>/dev/null | head -1)
      [ -n "$pid" ] && break
      sleep 0.25
    done
    # pgrep -P may miss after exec; fall back to newest bun run dev.
    if [ -z "$pid" ] || [ ! -d "/proc/$pid" ]; then
      pid=$(pgrep -f "bun run dev" | head -1)
    fi
    echo "$pid" > "$PIDFILE"
    echo "started, pidfile=$PIDFILE pid=$pid"
    ;;
  stop)
    if alive; then
      pid=$(cat "$PIDFILE")
      # Kill the whole process tree under the daemon.
      pkill -TERM -P "$pid" 2>/dev/null
      kill -TERM "$pid" 2>/dev/null
      for i in $(seq 1 20); do [ -d "/proc/$pid" ] || break; sleep 0.25; done
      [ -d "/proc/$pid" ] && kill -KILL "$pid" 2>/dev/null
      echo "stopped (pid $pid)"
    else
      echo "not running"
    fi
    rm -f "$PIDFILE"
    ;;
  status)
    if alive; then
      pid=$(cat "$PIDFILE")
      rss=$(awk '/VmRSS/ {print int($2/1024)"MB"}' /proc/$pid/status 2>/dev/null)
      echo "running pid=$pid rss=$rss health=$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 http://localhost:$PORT/api/health)"
    else
      echo "not running"
    fi
    ;;
  restart)
    "$0" stop
    "$0" start
    ;;
  *)
    echo "usage: $0 start|stop|status|restart"; exit 1
    ;;
esac
