# kubectl uses the cluster kubeconfig in the infra repo root, next to this repo.

export KUBECONFIG := justfile_directory() / ".." / "infra" / "kubeconfig"

# List the recipes
default:
    @just --list

_deps:
    bun install --frozen-lockfile

# Serve the guestbook with live reload on http://127.0.0.1:8080/. Entries go to data/.
[arg("port", long)]
serve port="8080": _deps
    mkdir -p data
    HOST=127.0.0.1 PORT={{ quote(port) }} ORIGIN=http://127.0.0.1:{{ quote(port) }} DATABASE=data/guestbook.db bun --watch src/server.ts

# Format every file (treefmt.toml). `just fmt --check` only reports.
fmt *flags:
    treefmt {{ if flags == "--check" { "--ci" } else { flags } }}

# Check the types
lint: _deps
    ./node_modules/.bin/tsc

# Run the tests
test: _deps
    bun test

# Everything CI runs: format check, types, tests
check: (fmt "--check") lint test

# Remove entries from the live guestbook, by number
remove +ids:
    kubectl -n guestbook exec deploy/guestbook -- bun src/remove.ts {{ ids }}

# Follow the logs of the live guestbook
logs:
    kubectl -n guestbook logs deploy/guestbook -f
