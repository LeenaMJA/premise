import type { ArgumentMap } from './model.ts'

// The hand-spaced example leaves each argument junction visible.
export const demo: ArgumentMap = {
  version: 1,
  title: 'Campus shuttle hours',
  statements: [
    { id: 'labs', kind: 'premise', text: 'Evening labs end at 10 pm.', decision: 'accepted', position: { x: 0, y: 0 } },
    { id: 'last', kind: 'premise', text: 'The last shuttle leaves at 9 pm.', decision: 'accepted', position: { x: 0, y: 187 } },
    { id: 'trial', kind: 'premise', text: 'A 10:30 pm trial shuttle filled every seat.', decision: 'accepted', position: { x: 0, y: 412 } },
    { id: 'budget', kind: 'premise', text: 'An extra trip would exceed the budget.', decision: 'undecided', position: { x: 380, y: 462 } },
    { id: 'miss', kind: 'claim', text: 'Lab students miss the last shuttle.', position: { x: 380, y: 89 } },
    { id: 'demand', kind: 'claim', text: 'There is demand for a later trip.', position: { x: 380, y: 276 } },
    { id: 'later', kind: 'claim', text: 'The campus shuttle should run later.', position: { x: 760, y: 227 } },
  ],
  arguments: [
    { id: 'timing', kind: 'support', label: 'Schedule mismatch', inputs: ['labs', 'last'], target: 'miss' },
    { id: 'ridership', kind: 'support', label: 'Trial ridership', inputs: ['trial'], target: 'demand' },
    { id: 'access', kind: 'support', label: 'Access after labs', inputs: ['miss'], target: 'later' },
    { id: 'usage', kind: 'support', label: 'Rider demand', inputs: ['demand'], target: 'later' },
    { id: 'cost', kind: 'objection', label: 'Budget limit', inputs: ['budget'], target: 'later' },
  ],
}
