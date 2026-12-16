#!/bin/zsh
# Double-click on a Mac to open the local site. The editor runs without a network.
cd "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export PORT=5173
url="http://127.0.0.1:$PORT/"
is_running() {
  /usr/bin/curl --noproxy '*' --max-time 1 --silent --head "$url" | /usr/bin/grep -qi '^X-Premise-App: argument-map'
}
if is_running; then
  /usr/bin/open "$url"
  exit
fi
if ! command -v node >/dev/null; then
  echo "Node.js is unavailable. Opening the offline file, which has separate browser storage."
  /usr/bin/open dist/index.html
  exit
fi
node serve.mjs &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null' EXIT
for attempt in {1..50}; do
  if ! kill -0 "$server_pid" 2>/dev/null; then
    wait "$server_pid"
    trap - EXIT
    exit 1
  fi
  if is_running; then
    /usr/bin/open "$url"
    break
  fi
  sleep 0.1
done
wait "$server_pid"
trap - EXIT
