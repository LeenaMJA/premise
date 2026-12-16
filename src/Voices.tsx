const ink = '#49344f'
const cream = '#fff5db'

function Conversation() {
  return <g>
    <g fill="none" stroke="#ad738e" strokeWidth="2">
      <path d="M110 45C178 82 161 6 227 35S297 24 354 45"/>
      <path d="M82 40C13 57-9 126 110 132S225 45 340 100 481 45 380 38" strokeDasharray="2 7"/>
    </g>
    <g fill={cream}>
      <circle cx="171" cy="39" r="5"/>
      <circle cx="297" cy="43" r="5"/>
    </g>
    <g transform="translate(65 17) rotate(-7 43 25)">
      <path fill="#ef869e" d="M21 0H64C93 0 93 43 64 43H54L42 55 40 43H21C-7 43-7 0 21 0Z"/>
      <path fill="none" stroke="#ffbdc2" strokeWidth="3.4" d="M8 18Q10 6 24 6H45"/>
      {[25,43,61].map(x=><circle key={x} cx={x} cy="22" r="4.8" fill={cream} strokeWidth="1.3"/>)}
    </g>
    <g transform="translate(190 7)">
      <path fill={cream} d="M20 0H61Q81 0 81 20V31Q81 46 62 46H48L38 55 32 46H20Q0 46 0 30V20Q0 0 20 0Z"/>
      <path fill="none" d="M21 30 41 16 61 31" strokeWidth="2.6"/>
      <circle fill="#ef849d" cx="21" cy="30" r="6.3"/>
      <circle fill="#f9c76e" cx="41" cy="16" r="6.3"/>
      <circle fill="#74c9b2" cx="61" cy="31" r="6.3"/>
    </g>
    <g transform="translate(315 15) rotate(7 39 22)">
      <path fill="#93d8c1" d="M20 0H63Q85 0 85 21T63 42H44L31 55 29 42H21Q0 42 0 21T20 0Z"/>
      <path fill="none" stroke="#ceefda" strokeWidth="3.3" d="M7 17Q9 6 21 6H47"/>
      <path fill="none" strokeWidth="3.6" d="M22 16H61M22 26H48"/>
    </g>
  </g>
}

function Speaker() {
  return <g>
    <path fill={ink} d="M72 137C55 135 58 120 67 119 50 116 45 104 53 94 49 85 57 73 68 76 77 59 103 70 104 81 121 78 127 91 117 103L98 131Z"/>
    <path fill="#684467" d="M49 119C35 125 19 111 27 98 17 86 27 73 38 73 39 61 56 56 63 65 77 64 82 78 75 88 83 99 70 111 64 109Q63 121 49 119Z"/>
    <path stroke="#935d83" strokeWidth="3" d="M33 88Q32 80 42 81M47 72Q52 65 58 72M33 105Q35 111 42 110" fill="none"/>
    <path fill="#f9c872" d="M51 109Q53 83 77 72L82 76Q62 89 58 113Z"/>
    <path fill="#ac614d" d="M83 121Q91 142 75 148L91 171 116 152Q103 149 107 133Z"/>
    <path fill="#884559" stroke="none" d="M89 128 106 134 105 146Q96 142 89 128Z"/>
    <path fill="#c97c60" d="M83 124C69 124 74 106 84 111Q88 113 90 115L91 105Q102 102 108 91 118 92 120 107L127 118 121 121Q120 139 108 139 96 141 90 132"/>
    <path d="M80 116Q84 114 85 120" strokeWidth="1.6" fill="none"/>
    <path fill="#f6a087" stroke="none" d="M95 122q4-6 12-2 1 6-8 6Z"/>
    <ellipse cx="111" cy="111" rx="2.1" ry="3.2" fill={ink} stroke="none"/>
    <path d="M105 104Q109 101 113 102" fill="none" strokeWidth="2.4"/>
    <path fill={cream} d="M107 125Q113 128 120 124L119 129Q110 135 107 125Z" strokeWidth="1.4"/>
    <ellipse cx="81" cy="131" rx="5.1" ry="9.5" stroke="#fbd279" strokeWidth="3.3" fill="none"/>
    <circle cx="81" cy="122" r="2.8" fill="#ffe4a9" strokeWidth="1.1"/>
    <path fill="#80cbb8" d="M27 194C34 172 39 150 77 144Q92 160 109 145C125 148 132 167 135 194Z"/>
    <path fill="#48948d" stroke="none" d="M41 193Q48 167 78 154 57 173 56 193ZM99 193Q101 171 120 160L134 193Z"/>
    <path fill="#c3ebcf" d="M74 143Q88 154 107 144L113 149Q92 165 70 148Z"/>
    <path fill="none" d="M59 177 56 194M50 165Q55 166 59 170M64 171L69 167" strokeWidth="1.6"/>
    <path fill="#c97c60" d="M141 162Q142 152 136 144L135 130Q138 127 140 131L144 139 147 119Q151 114 152 119L152 135 160 120Q165 118 165 123L158 139 168 130Q172 129 172 133L163 144 173 140Q177 140 176 144L161 154Q158 156 155 164Z"/>
    <path d="M144 139Q151 142 151 149M152 135L151 139M158 139 156 142" fill="none" strokeWidth="1.3"/>
    <path fill="#80cbb8" d="M84 194C87 169 100 152 111 157Q122 160 126 179L138 155 161 161 154 194Z"/>
    <path fill="#48948d" d="M119 168 126 179 131 170Q124 183 125 193H120Q121 179 119 168" stroke="none"/>
    <path fill="none" d="M126 179 124 186M103 189 100 194"/>
    <path fill="#c3ebcf" d="M136 154 162 159 160 166 134 161Z"/>
    <path stroke="#579d91" d="M140 156 139 160M145 157 144 161M150 158 149 162M155 159 154 163" strokeWidth="1.4"/>
  </g>
}

function Listener() {
  return <g>
    <path fill="#e8808e" d="M164 194Q165 158 190 149L216 140H244L270 149Q290 158 292 194Z"/>
    <path fill="#c05878" stroke="none" d="M168 193Q172 165 192 154L186 172 189 193ZM268 165Q281 175 289 193H266Z"/>
    <path fill="#df937d" d="M215 126 214 144 226 156 243 145 240 123"/>
    <path fill="#b96b6c" stroke="none" d="M216 136 216 145 240 135 239 124Z"/>
    <path fill="#fff1d7" d="M212 140 227 154 216 168 200 145ZM243 139 227 154 239 168 254 144Z"/>
    <path fill="none" d="M227 155V175M189 169 190 193M267 168 265 193"/>
    <circle cx="232" cy="169" r="2.2" fill={cream} strokeWidth="1.3"/>
    <g transform="rotate(-5 228 106)">
      <path fill="#a75e56" d="M198 109C182 98 188 74 201 75 200 68 218 64 222 70 229 62 246 68 247 77 263 74 272 96 259 108L249 121 199 117Z"/>
      <path fill="#ffceaa" d="M197 92Q186 99 197 111L201 123Q208 145 228 140 243 139 248 123 258 129 261 114 260 105 250 110L245 93 229 82 205 85Z"/>
      <path fill="#ef9b87" stroke="none" d="M198 117Q207 114 208 121 204 126 200 122ZM231 118Q238 111 244 118 239 126 231 118Z"/>
      <path d="M253 118Q253 114 257 114M216 109L212 117 217 118" strokeWidth="1.7" fill="none"/>
      <path d="M212 125Q220 132 228 123M199 99 206 97M224 97Q231 95 235 99" fill="none"/>
      <g fill={ink} stroke="none">
        <ellipse cx="202" cy="108" rx="2" ry="3"/>
        <ellipse cx="228" cy="108" rx="2" ry="3"/>
      </g>
      <g strokeWidth="2.6" fill="none">
        <circle cx="203" cy="108" r="10.8"/>
        <circle cx="230" cy="108" r="11.6"/>
        <path d="M214 106Q217 104 219 106M242 108 251 109"/>
      </g>
      <path d="M207 103 209 106M234 101 237 105" stroke={cream} strokeWidth="2.2"/>
      <path fill="#e59c67" d="M188 92Q184 85 192 79 196 71 204 74 212 63 224 70 239 62 247 75 260 72 262 88 256 84 248 91 244 97 236 87 231 96 220 91 206 100 205 90 193 105 188 92Z"/>
      <path d="M198 83Q202 78 207 80M212 76Q217 72 224 78M233 74Q239 73 242 79" fill="none" stroke="#f8c17d" strokeWidth="3.8"/>
    </g>
  </g>
}

function Reflecting() {
  return <g>
    <path fill="#ae94c9" d="M319 119Q312 81 341 74C367 64 390 83 389 112 390 128 397 149 413 168L390 194H329L315 160Z"/>
    <path fill="#8068a3" stroke="none" d="M369 93C385 121 369 130 398 159L363 182 333 165Z"/>
    <path fill="#eaa17a" d="M341 88Q334 98 320 100L319 111 313 119 320 122Q320 140 332 141 351 144 358 125L356 102Z"/>
    <ellipse cx="328" cy="110" rx="2" ry="3.1" fill={ink} stroke="none"/>
    <path d="M324 103Q330 100 334 104M338 127Q331 132 324 127" fill="none" strokeWidth="2.3"/>
    <ellipse cx="341" cy="119" rx="6" ry="3.4" fill="#ed886f" stroke="none"/>
    <path fill="#cbb3e0" d="M318 102C317 79 339 68 358 73Q375 77 374 103 370 127 346 150L324 158 325 140C347 147 365 113 340 91Q332 102 318 102Z"/>
    <path d="M340 91Q344 86 346 80M351 91Q369 105 356 127M368 88Q374 108 363 116" fill="none" stroke="#9473ad" strokeWidth="2.1"/>
    <path fill="#f6c66e" d="M281 194Q293 159 318 150L375 141Q410 151 430 194Z"/>
    <path fill="#df945b" stroke="none" d="M299 193Q305 160 316 157L331 193ZM379 193Q381 176 408 168L424 193Z"/>
    <path fill="#ae94c9" d="M317 131Q314 156 331 168L372 183Q393 164 384 142L374 119C368 153 322 155 317 131Z"/>
    <path fill="#8068a3" stroke="none" d="M326 151Q360 171 378 140L378 151Q352 175 326 151Z"/>
    <path fill="none" d="M337 163Q354 172 378 156M398 178Q390 180 389 194M410 187 402 194"/>
    <circle cx="371" cy="154" r="4.1" fill="#ffd880"/>
    <path fill="#eaa17a" d="M302 168L307 150 305 136 310 126Q313 120 316 125L313 136 321 137Q325 138 323 142L324 147Q323 152 318 154L316 170Z"/>
    <path fill="none" d="M313 136 309 139M323 142 316 141M323 147 316 146M321 152 316 151" strokeWidth="1.5"/>
    <path fill="#f6c66e" d="M277 194 296 158 325 163 322 194Z"/>
    <path fill="#ffdda0" d="M296 158 325 163 323 172 292 166Z"/>
    <path stroke="#d48e5e" d="M300 161 299 165M306 162 305 166M312 163 311 167M318 164 317 168" strokeWidth="1.7"/>
    <path d="M308 179 304 193" fill="none" strokeWidth="1.7"/>
  </g>
}

export function Voices() {
  return <svg className="voices" viewBox="0 0 460 210" aria-hidden="true" fill="none"
    stroke={ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <g stroke="none">
      <path fill="#f8ccd1" opacity=".52" d="M29 174C-6 119 38 41 126 49 162 53 204-16 282 30 329 59 444 41 436 125 429 200 343 194 253 194S45 203 29 174Z"/>
      <path fill="#ffdcc0" opacity=".66" d="M40 166Q61 109 97 135C138 165 148 94 202 106Q229 115 280 84C340 63 432 170 407 192L39 194Z"/>
      <ellipse fill="#a66a88" opacity=".22" cx="230" cy="195" rx="210" ry="10"/>
    </g>
    <Conversation/>
    <g strokeWidth="1.5">
      {[[32,46,1],[166,85,1.2],[288,71,.8],[423,75,1.2],[41,145,.75],[300,19,.65]].map(([x,y,s])=>
        <path key={x} transform={`translate(${x} ${y}) scale(${s})`} fill="#ffcf74"
          d="M0-11Q1-1 8 0Q1 1 0 11Q-1 1-8 0Q-1-1 0-11Z"/>)}
      {[[55,27],[158,16],[135,86],[284,115],[405,98],[439,126]].map(([cx,cy],i)=>
        <circle key={cx} cx={cx} cy={cy} r={i%2?3:4} fill={i%2?'#f693a7':'#97d4bd'}/>)}
    </g>
    <g strokeWidth="2">
      <path fill="#90c8ad" d="M37 193C15 191 4 179 5 168Q19 166 28 181 10 167 16 143Q32 150 37 193ZM427 193Q428 158 447 153 448 172 435 182 445 172 454 174Q450 192 427 193Z"/>
      <path d="M33 192 23 161M428 191 440 168M428 180Q425 157 414 145" stroke="#4b7b76"/>
      <path fill="#ef849d" d="M417 150Q405 154 403 145T409 138Q410 124 418 132L420 138Q429 131 431 141T417 150Z"/>
      <circle cx="416" cy="143" r="4" fill="#ffcf74"/>
    </g>
    <Listener/>
    <Speaker/>
    <Reflecting/>
    <path fill="#a87a9a" d="M177 186Q201 180 228 189 249 179 275 185L283 195H169Z"/>
    <path fill={cream} d="M173 191 183 178Q204 174 228 185 250 175 270 178L279 191Q250 186 228 196 198 187 173 191Z"/>
    <path d="M228 185V194M188 183Q203 182 217 188M262 183Q245 183 239 187" stroke="#c18385" strokeWidth="1.6"/>
    <path d="M14 195H446" strokeWidth="2.8"/>
  </svg>
}
