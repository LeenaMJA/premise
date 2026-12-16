import { appeals } from './appeals.ts'
import { debates } from './debates.ts'
import { demo } from './demo.ts'
import type { ArgumentMap } from './model.ts'
import type { Scenario } from './scenarios.ts'

export type Example = { id: string, map: ArgumentMap, description: string, scenarios: Scenario[] }

const garden: ArgumentMap = {
  version: 1,
  title: 'Library lawn garden',
  statements: [
    { id: 'classes', kind: 'premise', text: 'Six classes want a garden plot.', decision: 'accepted', position: { x: 0, y: 0 } },
    { id: 'teachers', kind: 'premise', text: 'Teachers offered daily garden care.', decision: 'accepted', position: { x: 0, y: 175 },
      note: 'Does the offer cover school holidays? It matters both for class projects and for the watering schedule.' },
    { id: 'club', kind: 'premise', text: 'The garden club can tend beds daily.', decision: 'accepted', position: { x: 0, y: 350 } },
    { id: 'july', kind: 'premise', text: 'Most helpers leave town in July.', decision: 'accepted', position: { x: 0, y: 525 },
      note: 'Check which weeks people will be away. A few overlapping absences could leave a whole week uncovered.' },
    { id: 'tap', kind: 'premise', text: 'The lawn has an outdoor tap.', decision: 'accepted', position: { x: 380, y: 410 } },
    { id: 'films', kind: 'premise', text: 'The lawn hosts free film nights.', decision: 'accepted', position: { x: 380, y: 590 } },
    { id: 'court', kind: 'premise', text: 'Films can move to the courtyard.', decision: 'undecided', position: { x: 0, y: 700 } },
    { id: 'lessons', kind: 'claim', text: 'Classes could grow vegetables here.', position: { x: 380, y: 40 } },
    { id: 'coverage', kind: 'claim', text: 'Volunteers can cover every day.', position: { x: 380, y: 230 } },
    { id: 'water', kind: 'claim', text: 'We can keep the beds watered.', position: { x: 760, y: 305 } },
    { id: 'loss', kind: 'claim', text: 'A garden would end film nights.', position: { x: 760, y: 650 } },
    { id: 'garden', kind: 'claim', text: 'The library lawn should be a garden.', position: { x: 1140, y: 320 } },
  ],
  arguments: [
    { id: 'school', kind: 'support', label: 'Interested classes and teachers', inputs: ['classes', 'teachers'], target: 'lessons' },
    { id: 'faculty', kind: 'support', label: 'Teacher volunteers', inputs: ['teachers'], target: 'coverage' },
    { id: 'members', kind: 'support', label: 'Garden club volunteers', inputs: ['club'], target: 'coverage' },
    { id: 'absence', kind: 'objection', label: 'Summer absences', inputs: ['july'], target: 'coverage' },
    { id: 'watering', kind: 'support', label: 'Helpers and a water supply', inputs: ['coverage', 'tap'], target: 'water' },
    { id: 'venue', kind: 'support', label: 'Loss of the outdoor screen', inputs: ['films'], target: 'loss',
      note: 'This assumes the beds take up the entire lawn. Would a smaller garden leave enough room for the audience?' },
    { id: 'move', kind: 'objection', label: 'Alternative screening venue', inputs: ['court'], target: 'loss' },
    { id: 'education', kind: 'support', label: 'Outdoor learning', inputs: ['lessons'], target: 'garden' },
    { id: 'upkeep', kind: 'support', label: 'Manageable upkeep', inputs: ['water'], target: 'garden' },
    { id: 'displacement', kind: 'objection', label: 'Loss of a community event', inputs: ['loss'], target: 'garden' },
  ],
}

const workweek: ArgumentMap = {
  version: 1,
  title: 'Four-day week pilot',
  statements: [
    { id: 'calls', kind: 'premise', text: 'We get six calls on a typical Friday.', decision: 'accepted', position: { x: 0, y: 0 },
      note: 'Do those calls arrive one at a time, or do several customers call just before closing?' },
    { id: 'rotation', kind: 'premise', text: 'Two staff can rotate Friday shifts.', decision: 'accepted', position: { x: 0, y: 180 } },
    { id: 'preference', kind: 'premise', text: 'Staff want a shorter week.', decision: 'accepted', position: { x: 0, y: 368 } },
    { id: 'pay', kind: 'premise', text: 'The trial would cut weekly pay.', decision: 'rejected', position: { x: 0, y: 548 } },
    { id: 'past', kind: 'premise', text: 'The last trial met all deadlines.', decision: 'accepted', position: { x: 380, y: 401 } },
    { id: 'launch', kind: 'premise', text: 'A product launch is due in May.', decision: 'undecided', position: { x: 380, y: 581 } },
    { id: 'service', kind: 'claim', text: 'Clients could still get prompt help.', position: { x: 380, y: 28 } },
    { id: 'retention', kind: 'claim', text: 'A short week could help keep staff.', position: { x: 380, y: 222 } },
    { id: 'pilot', kind: 'claim', text: 'We should try four-day weeks in May.', position: { x: 760, y: 321 } },
  ],
  arguments: [
    { id: 'fridays', kind: 'support', label: 'Friday call coverage', inputs: ['calls', 'rotation'], target: 'service' },
    { id: 'appeal', kind: 'support', label: 'Staff preference', inputs: ['preference'], target: 'retention' },
    { id: 'cut', kind: 'objection', label: 'Lower pay', inputs: ['pay'], target: 'retention' },
    { id: 'balance', kind: 'support', label: 'Client coverage and staff retention', inputs: ['service', 'retention'], target: 'pilot' },
    { id: 'record', kind: 'support', label: 'Past performance', inputs: ['past'], target: 'pilot',
      note: 'What would make the previous trial a fair comparison? Check the team size, project load and time of year.' },
    { id: 'timing', kind: 'objection', label: 'Launch workload', inputs: ['launch'], target: 'pilot' },
  ],
}

export const examples: Example[] = [
  {
    id: 'shuttle', map: demo,
    description: 'See which case for a later shuttle survives a change in lab hours.',
    scenarios: [
      { id: 'late', name: 'Late labs and a full bus', decisions: { labs: 'accepted', last: 'accepted', trial: 'accepted', budget: 'undecided' } },
      { id: 'early', name: 'Earlier labs', decisions: { labs: 'rejected', last: 'accepted', trial: 'accepted', budget: 'undecided' } },
      { id: 'over', name: 'Over budget', decisions: { labs: 'accepted', last: 'accepted', trial: 'accepted', budget: 'accepted' } },
    ],
  },
  {
    id: 'garden', map: garden,
    description: 'Weigh school garden plots against summer staffing gaps and outdoor film nights.',
    scenarios: [
      { id: 'gap', name: 'July staffing gap', decisions: {
        classes: 'accepted', teachers: 'accepted', club: 'accepted', july: 'accepted', tap: 'accepted', films: 'accepted', court: 'undecided',
      } },
      { id: 'summer', name: 'Summer cover and courtyard films', decisions: {
        classes: 'accepted', teachers: 'accepted', club: 'accepted', july: 'rejected', tap: 'accepted', films: 'accepted', court: 'accepted',
      } },
      { id: 'withdrawal', name: 'Teachers withdraw', decisions: {
        classes: 'accepted', teachers: 'rejected', club: 'accepted', july: 'accepted', tap: 'accepted', films: 'accepted', court: 'undecided',
      } },
    ],
  },
  {
    id: 'workweek', map: workweek,
    description: 'Test how Friday shifts, pay and a product launch affect a shorter week.',
    scenarios: [
      { id: 'rotation', name: 'Rotating Fridays', decisions: {
        calls: 'accepted', rotation: 'accepted', preference: 'accepted', pay: 'rejected', past: 'accepted', launch: 'undecided',
      } },
      { id: 'busy', name: 'Launch month', decisions: {
        calls: 'accepted', rotation: 'accepted', preference: 'accepted', pay: 'rejected', past: 'accepted', launch: 'accepted',
      } },
      { id: 'cut', name: 'Pay cut and uncertain track record', decisions: {
        calls: 'accepted', rotation: 'accepted', preference: 'accepted', pay: 'accepted', past: 'undecided', launch: 'undecided',
      } },
    ],
  },
]

// Older maps and their saved decisions retain their original identifiers.
export const featuredDebates = [appeals, ...debates]
export const allExamples = [...featuredDebates, ...examples]
