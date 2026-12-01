# mrepo-base-service

The mrepo service protocol: the service state of an mrepo's external API, and the actions that move it.

The state is a topic of the runtime layer (below); the boot mrepo,
the root, has none. Each action is
allowed only in the states its config names (another refused, `not
now`); it runs its transition's hook (the hooks topic's latest
record, `hookOf`), in its own execution, then moves
the state. A hook that fails fails the transition. Stopped or shut
down, the mrepo's runtime runs on: only a teardown stops it. Offered by
`haiccing/base-package-service`.

## Links

- [external](external/)
- [test](test/)

## States

The state is a topic of records, `/runtime/service-state`
(`mrepo-base-request`'s `SERVICE_STATE`), each record's value `{ state
}`, of the service package's type
(`haiccing/base-package-service/service-state`): its latest record the
state now (`stateOf`), a move a record appended after it (`moveTo`,
`next`); the first laid by the package that defines the mrepo, the last
of its list. Read logically, through `exec.xpath`
(`mrepo-base-request`'s `latestOf`, `runtime/service-state/*`;
`base-docs-xpath`, "XPath everywhere, logically"): a topic by its variant, its records from the latest back,
the first taken; a position with no variant there is refused, never
read as a folder (its earliest would be taken).

`booted` → `initialise` → `initialised` → `start` → `started`; back with
`stop` and `shutdown`.

## Hooks

`transition(exec, name, state, done, form)`, in `internal/state.js`: the
hook of `initialise`, `start`, `stop` or `shutdown`, its lines run
in turn, logged in the request when it resumes. What the door opens and
closes is two of them: a `start` line that activates a protocol, a
`stop` line that deactivates it.

A transition's hook, its text in the hooks document by its name (made
from the defining package's `runtime/hooks/<transition>.haicc` as it
was laid), is lines of simple commands: the transition waits for them (`exec.wait`), each
run as the mrepo's own internal request, one after the other, the
runtime free meanwhile; then the request is resumed and the state moved.
A line that fails fails the transition: the state stays.

## Answers

Each action says what was done and the state now: `The service is
started: its state is started.`; a repeat: `The service was started
already: nothing moved`, its hook run again where it has one. The state
itself: the latest record of `/runtime/service-state`.
`stop` answers `stopped` with the state `initialised`; `shutdown` answers
`shut down` with the state `booted`.

## Tests

- `brittle-bare test/*.test.js` (Bare installed): the actions on a context written for it; the state a topic, each move a record.
