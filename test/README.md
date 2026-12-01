# test/

The tests of mrepo-base-service, a section per file, each test by its name.

## `service.test.js`

- the actions: the state moved, booted to started and back
- the state a topic: each move a record appended after its latest, its value's type named; the latest the state now
- the hooks: a transition with a hook file waits for its lines, then, resumed, moves the state; a line that failed fails it
- idempotent: a transition repeated in the state it leads to (or past it) runs its hook again, warns, the state as it is
- the state read logically: its topic by its variant, the latest taken; no topic there refused, never read as a folder
