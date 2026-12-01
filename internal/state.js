// The service state, in the runtime layer, a topic of records
// (/runtime/service-state, SERVICE_STATE: each { state }, its latest the
// state now), read and moved by the service actions, each firing its
// transition's hooks first; and the protocol's config: each action at the
// mrepo itself (`.`), in the states that allow it (the state machine:
// booted -> initialised -> started, and back).
import { hookOf, parse, runLines, latestOf, SERVICE_STATE } from 'mrepo-base-request'
import { next, pathOf } from 'mycelium-topic-folder'

// The value's type, the service package's (types/service-state.avsc).
const TYPE = 'haiccing/base-package-service/service-state'

// Its latest record, null where it has none: read logically through
// exec.xpath (mrepo-base-request's latestOf; base-docs-xpath, "XPath
// everywhere, logically"); a position that is no topic (no variant there)
// refused, never read as a folder, said as the service's own.
// log: none (exec.xpath keeps its request in the XPath log)
async function latestState (exec) {
  try { return await latestOf(exec, SERVICE_STATE) } catch (err) {
    if (/^no topic:/.test(err.message)) throw new Error(`no service state: ${SERVICE_STATE} is no topic (no variant there)`, { cause: err })
    throw err
  }
}

// -> its latest record's value, { state }
// log: none (one read; moveTo and transition say what was done)
export async function stateOf (exec) {
  const rec = await latestState(exec)
  if (!rec) throw new Error(`no service state: no record in ${SERVICE_STATE}`)
  return rec.value
}

// The state moved: a record appended to its topic, its offset from the
// process's clock (after any before it); what
// is said: what was done (done: initialised, started, stopped, shut down)
// and the state the service is in now. (was: the state it moved from, as
// its caller read it: no second read)
export function moveTo (exec, state, done, was) {
  const rec = next(SERVICE_STATE, TYPE, { state })
  exec.put(pathOf(SERVICE_STATE, rec.offset), Buffer.from(JSON.stringify(rec) + '\n'))
  exec.log('verbose', 'moved', `Its state moved from ${was} to ${state}.`)
  return `The service is ${done}: its state is ${state}.`
}

// A transition made: its hook file (/runtime/hooks/<transition>.haicc, the
// mrepo's defining package's), lines of simple commands, run through the
// mrepo's own inbox, each its own request; the request waits for them
// (exec.wait), the runtime free meanwhile to execute them; then resumed
// with what that job returned (exec.resumed), the state moved. A line
// that fails fails the transition: the state stays.
// Idempotent: from `from` it moves to `state`; in any other state its
// config allows (the state it leads to, or past it: initialise on a
// started mrepo), it is a repeat: its hook run again (the hook's work is
// what makes a repeat safe: an initialise again adds what is new), a
// warning, the state as it is.
export async function transition (exec, name, state, done, form = {}, from = null) {
  const resumed = exec.resumed ?? null
  if (resumed?.status === 'failed') throw new Error(`hook ${name}: ${resumed.message}`)
  if (!resumed) {
    const text = await hookOf(exec, name)
    if (text !== null) {
      const lines = parse(text)
      exec.log('debug', 'hooks', `Its ${name} hook: ${lines.length} ${lines.length === 1 ? 'line' : 'lines'}, each a request of its own.`)
      return exec.wait(async () => {
        const ran = await runLines({ dir: exec.runtime.dir, uri: exec.runtime.uri, submit: exec.runtime.submit, completedBy: exec.runtime.completedBy, own: exec.runtime.own }, lines, '.')
        return [`Ran its ${name} hook, ${ran.length} ${ran.length === 1 ? 'line' : 'lines'}:`, ...ran.map(r => r.line)].join('\n')
      })
    }
  } else exec.log('info', 'hooks', resumed.message)
  const was = (await stateOf(exec)).state
  if (from !== null && was !== from) {
    exec.log('warn', 'again', `A repeat: the service was ${was}, not ${from}; nothing moved.`)
    return `The service was ${was} already: nothing moved${resumed ? `, its ${name} hook run again` : ''}.`
  }
  return moveTo(exec, state, done, was)
}
