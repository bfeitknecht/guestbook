# The commands for this repository.

# kubectl uses the cluster kubeconfig in the infra repo root, next to this repo.
export KUBECONFIG := justfile_directory() / ".." / "infra" / "kubeconfig"

# List the commands
default:
    @just --list

# Serve the guestbook with live reload on http://127.0.0.1:8080/. Entries go to data/.
[arg("port", long)]
serve port="8080": _deps
    mkdir -p data
    HOST=127.0.0.1 PORT={{ quote(port) }} ORIGIN=http://127.0.0.1:{{ quote(port) }} DATABASE=data/guestbook.db bun --watch src/server.ts

# Build the container image. --run: also start it on http://127.0.0.1:8080.
[arg("image", long, value="yes")]
[arg("run", long, value="yes")]
build image="yes" run="":
    #!/usr/bin/env bash
    set -euo pipefail
    docker buildx build --load -t guestbook:dev .
    if [[ -n "{{ run }}" ]]; then
        exec docker run --rm --name guestbook -p 127.0.0.1:8080:8080 --tmpfs /data:mode=1777 -e ORIGIN=http://127.0.0.1:8080 guestbook:dev
    fi

# Format every file (treefmt.toml). --check only reports.
[arg("check", long, value="--ci")]
fmt check="":
    treefmt {{ check }}

# Run the tests
test: _deps
    bun test

# Everything CI runs: format, types, tests
check: (fmt "--ci") _lint test

# Tag the next version and push. CI publishes ghcr.io/bfeitknecht/guestbook. --check only validates. Pre-release: --pre rc
[arg("check", long, value="yes")]
[arg("major", long, value="major")]
[arg("minor", long, value="minor")]
[arg("patch", long, value="patch")]
[arg("pre", long)]
[group("on request")]
release major="" minor="" patch="" pre="" check="":
    #!/usr/bin/env bash
    set -euo pipefail
    # The tags on origin count. '~' sorts a pre-release before its version.
    current="$(git ls-remote --tags --refs origin 'v[0-9]*' | sed 's|.*/v||; s|-|~|' | sort -V | tail -n 1 | tr '~' '-')"
    version="$(just _next "${current:-0.0.0}" "{{ major + minor + patch }}" {{ quote(pre) }})"
    tag="v${version}"
    stop() { echo "release: $1" >&2; exit 1; }
    git fetch -q origin
    head="$(git rev-parse HEAD)"
    [[ -z "$(git status --porcelain)" ]] || stop "the working tree is not clean; commit first"
    [[ "${head}" == "$(git rev-parse origin/main)" ]] || stop "HEAD differs from origin/main; push or pull first"
    just check
    [[ -z "$(git status --porcelain)" && "${head}" == "$(git rev-parse HEAD)" ]] || stop "the checkout changed during the checks"
    if [[ -n "{{ check }}" ]]; then echo "release: ${tag} is ready"; exit; fi
    git tag -a --cleanup=whitespace "${tag}" "${head}" -m "Release ${version}"
    git push origin "refs/tags/${tag}"
    echo "release: pushed ${tag}; CI publishes ghcr.io/bfeitknecht/guestbook"

# Manage the live guestbook: logs, remove 12 13
[group("on request")]
[positional-arguments]
admin *command:
    #!/usr/bin/env bash
    set -euo pipefail
    case "${1:-}" in
        logs) exec kubectl -n whimsy logs -l serving.knative.dev/service=guestbook -c user-container -f ;;
        remove)
            shift
            # The request starts a pod if none runs.
            curl -fsS https://guestbook.0xbf.ch/health >/dev/null
            pod="$(kubectl -n whimsy get pod -l serving.knative.dev/service=guestbook --field-selector status.phase=Running -o name | head -n 1)"
            exec kubectl -n whimsy exec "${pod}" -c user-container -- bun src/remove.ts "$@"
            ;;
        *) echo "admin: logs, remove" ;;
    esac

_deps:
    @bun install --frozen-lockfile --silent

# Check the types
_lint: _deps
    bun run tsc

# Print the version after `current`. A level ends a pre-release: 0.3.0-rc.1, minor, gives 0.3.0.
[positional-arguments]
_next current level pre="":
    #!/usr/bin/env bash
    set -euo pipefail
    [[ "$1" =~ ^([0-9]+)\.([0-9]+)\.([0-9]+)(-([a-z]+)\.([0-9]+))?$ ]] || { echo "version '$1' is not X.Y.Z or X.Y.Z-name.N" >&2; exit 1; }
    major="${BASH_REMATCH[1]}" minor="${BASH_REMATCH[2]}" patch="${BASH_REMATCH[3]}" name="${BASH_REMATCH[5]}" number="${BASH_REMATCH[6]}"
    [[ "$3" =~ ^[a-z]*$ ]] || { echo "--pre takes a name such as rc, alpha or preview" >&2; exit 1; }
    end=""
    if [[ -n "$name" && -z "$3" ]]; then end=yes; fi
    case "$2" in
        major) if [[ -z "$end" || "$minor.$patch" != 0.0 ]]; then major=$((major + 1)); fi; minor=0 patch=0 ;;
        minor) if [[ -z "$end" || "$patch" != 0 ]]; then minor=$((minor + 1)); fi; patch=0 ;;
        patch) if [[ -z "$end" ]]; then patch=$((patch + 1)); fi ;;
        "") [[ -n "$name" && -n "$3" ]] || { echo "choose one: --major, --minor or --patch" >&2; exit 1; } ;;
        *) echo "choose only one: --major, --minor or --patch" >&2; exit 1 ;;
    esac
    if [[ -z "$3" ]]; then echo "$major.$minor.$patch"
    elif [[ -z "$2" && "$name" == "$3" ]]; then echo "$major.$minor.$patch-$3.$((number + 1))"
    else echo "$major.$minor.$patch-$3.1"; fi
