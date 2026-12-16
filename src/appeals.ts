import type { Example } from './examples.ts'

// The city and its process are fictional. The example asks what would justify
// human review, without assuming a particular law or a measured error rate.
const basic = { mistakes:'accepted', power:'accepted', dignity:'accepted', rubberstamp:'undecided', waitlist:'undecided' } as const
export const appeals: Example = {
  id:'appeals',
  description:'Should a person denied public aid by an algorithm be able to demand human review, even if it slows other cases?',
  map:{
    version:1,
    title:'The right to appeal an algorithm',
    statements:[
      {id:'mistakes',kind:'premise',text:'AI can misread a case.',position:{x:0,y:0},decision:'accepted',icon:'chart',
        note:'Imagine a city that uses an automated system to decide emergency rent grants. A deposit may look like income even when it is a loan. Which mistakes could a second look catch?'},
      {id:'power',kind:'premise',text:'Reviewers can reverse errors.',position:{x:0,y:177},decision:'accepted',icon:'note',
        note:'Assume reviewers can see the original documents, hear new evidence and change the outcome before an eviction. Which of those powers is essential?'},
      {id:'dignity',kind:'premise',text:'People deserve a hearing.',position:{x:0,y:356},decision:'accepted',icon:'people',
        note:'Even if every decision were correct, would people affected by it still have a right to address a person who can answer for it?'},
      {id:'rubberstamp',kind:'premise',text:'Staff simply endorse the AI.',position:{x:0,y:534},decision:'undecided',icon:'flag',
        note:'Having authority on paper can differ from exercising it. Consider a reviewer who must explain every reversal but can accept an automated decision with one click.'},
      {id:'waitlist',kind:'premise',text:'Appeals delay urgent aid.',position:{x:390,y:535},decision:'undecided',icon:'clock',
        note:'Assume one team must handle both new applications and appeals. Should a right to challenge a denial depend on the cost to people still waiting?'},
      {id:'remedy',kind:'claim',text:'Review can correct a wrongful denial.',position:{x:390,y:89},icon:'target'},
      {id:'voice',kind:'claim',text:'A human review gives people a voice.',position:{x:390,y:326},icon:'heart'},
      {id:'appeal',kind:'claim',text:'People denied aid by AI should have a right to human review.',position:{x:780,y:268},
        note:'Consider this proposal for a fictional city. Would the same reasons support an automatic second review, or must a person be able to request it and make their case?'},
    ],
    arguments:[
      {id:'correction',kind:'support',label:'A chance to correct errors',inputs:['mistakes','power'],target:'remedy',
        note:'The potential for a mistaken decision matters here only if the reviewer can put it right.'},
      {id:'respect',kind:'support',label:'A right to be heard',inputs:['dignity'],target:'voice',
        note:'This assumes a human hearing lets applicants explain their circumstances and get a response.'},
      {id:'formality',kind:'objection',label:'A hearing in name only',inputs:['rubberstamp'],target:'voice',
        note:'If nobody weighs the evidence, a hearing can be a formality. Should an independent panel replace internal review?'},
      {id:'accuracy',kind:'support',label:'Correcting injustice',inputs:['remedy'],target:'appeal',
        note:'This reason treats a timely way to fix a wrongful denial as important enough to justify an appeal right.'},
      {id:'agency',kind:'support',label:'Procedural dignity',inputs:['voice'],target:'appeal',
        note:'This reason values participation itself. It does not depend on proving a better average outcome.'},
      {id:'delay',kind:'objection',label:'Harm to other applicants',inputs:['waitlist'],target:'appeal',
        note:'An objection to this proposal under a fixed budget. A separate review team might remove it.'},
    ],
  },
  scenarios:[
    {id:'baseline',name:'Two reasons for review',decisions:{...basic}},
    {id:'perfect',name:'Suppose the AI never errs',decisions:{...basic,mistakes:'rejected'}},
    {id:'scarcity',name:'Overloaded review team',decisions:{...basic,rubberstamp:'accepted',waitlist:'accepted'}},
  ],
}
