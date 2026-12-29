# The commands for this repository.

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
    bun run tsc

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

# Build the image for the local architecture (smoke test before a release).
image:
    docker buildx build --load -t guestbook:dev .

# Tag vX.Y.Z from package.json and push (CI on GitHub publishes the image). --check only validates.
release *flags:
    #!/usr/bin/env bash
    set -euo pipefail
    version="$(jq -r .version package.json)"
    tag="v${version}"
    [[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "release: package.json version '$version' is not X.Y.Z" >&2; exit 1; }
    ! git rev-parse -q --verify "refs/tags/$tag" >/dev/null || { echo "release: tag $tag exists; bump package.json" >&2; exit 1; }
    [[ -z "$(git status --porcelain)" ]] || { echo "release: working tree is not clean; commit first" >&2; exit 1; }
    git fetch -q origin
    [[ "$(git rev-parse HEAD)" == "$(git rev-parse '@{u}')" ]] || { echo "release: HEAD differs from upstream; push or pull first" >&2; exit 1; }
    just check
    if [[ "{{ flags }}" == *--check* ]]; then echo "$tag is ready"; exit 0; fi
    git tag -a "$tag" -m "Release $version"
    git push origin "$tag"
    echo "release: pushed $tag; CI publishes ghcr.io/bfeitknecht/guestbook"
