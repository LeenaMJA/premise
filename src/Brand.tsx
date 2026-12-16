export function Brand() {
  return <a href="#home" aria-label="Premise home" className="brand">
    <svg width="40" height="40" viewBox="0 0 42 42" fill="none" aria-hidden="true">
      <g transform="translate(21 21)">
        {[0,60,120,180,240,300].map((r,i)=>
          <path key={r} transform={'rotate('+r+')'} d="M0 2C-4 -1 -9 -9 -6 -16C-4 -22 4 -22 6 -16C8 -10 3 -2 0 2Z"
            fill={['#ac335b','#d74974','#f47f92','#f6a2a2','#ee6589','#c43867'][i]}/>)}
        <circle r="5.8" fill="#fff9f5"/>
        <circle r="2.9" fill="#762c4b"/>
      </g>
    </svg><span>Premise</span>
  </a>
}

