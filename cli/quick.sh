#!/usr/bin/env bash
# Quick CLI — Deploy sites in seconds.
# Usage:
#   ./cli/quick.sh create <name>
#   ./cli/quick.sh deploy <name> <folder>
#   ./cli/quick.sh list

set -euo pipefail

BASE_URL="${QUICK_URL:-http://localhost:3000}"

bold="\033[1m"
cyan="\033[36m"
green="\033[32m"
red="\033[31m"
reset="\033[0m"

usage() {
  echo -e "${bold}Quick CLI${reset} — Internal Hosting Platform\n"
  echo "Usage:"
  echo "  quick create <name>          Create an empty site"
  echo "  quick deploy <name> <folder> Deploy a folder to a site"
  echo "  quick list                   List all sites"
  echo "  quick open <name>            Open a site in the browser"
  echo ""
  echo "Environment:"
  echo "  QUICK_URL   Server URL (default: http://localhost:3000)"
}

cmd_create() {
  local name="${1:?Site name required}"
  echo -e "${cyan}Creating site '${name}'...${reset}"
  curl -s -X POST "${BASE_URL}/api/sites" \
    -H "Content-Type: application/json" \
    -d "{\"name\": \"${name}\"}" | jq .
  echo -e "\n${green}Site live at: ${BASE_URL}/sites/${name}/${reset}"
}

cmd_deploy() {
  local name="${1:?Site name required}"
  local folder="${2:?Folder path required}"

  if [ ! -d "$folder" ]; then
    echo -e "${red}Error: '${folder}' is not a directory${reset}"
    exit 1
  fi

  echo -e "${cyan}Deploying '${folder}' to '${name}'...${reset}"

  # Build a JSON payload with all files
  local json="{"
  local first=true
  while IFS= read -r -d '' file; do
    local rel_path="${file#${folder}/}"
    local content
    content=$(cat "$file" | jq -Rs .)
    if [ "$first" = true ]; then
      first=false
    else
      json+=","
    fi
    json+="\"${rel_path}\": ${content}"
  done < <(find "$folder" -type f -print0)
  json+="}"

  local payload="{\"files\": ${json}}"
  local result
  result=$(echo "$payload" | curl -s -X POST "${BASE_URL}/api/deploy/${name}" \
    -H "Content-Type: application/json" \
    -d @-)

  local count
  count=$(echo "$result" | jq '.deployed // 0')
  echo -e "${green}Deployed ${count} files to '${name}'${reset}"
  echo -e "Live at: ${BASE_URL}/sites/${name}/"
}

cmd_list() {
  echo -e "${bold}Sites:${reset}\n"
  curl -s "${BASE_URL}/api/sites" | jq -r '.[] | "  \(.name)\t\(.files) files\t\(.url)"'
}

cmd_open() {
  local name="${1:?Site name required}"
  local url="${BASE_URL}/sites/${name}/"
  echo -e "Opening ${url}"
  if command -v xdg-open &>/dev/null; then
    xdg-open "$url"
  elif command -v open &>/dev/null; then
    open "$url"
  else
    echo -e "Visit: ${url}"
  fi
}

case "${1:-}" in
  create)  shift; cmd_create "$@" ;;
  deploy)  shift; cmd_deploy "$@" ;;
  list)    cmd_list ;;
  open)    shift; cmd_open "$@" ;;
  *)       usage ;;
esac
