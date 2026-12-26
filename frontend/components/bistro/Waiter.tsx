import type { DishName } from '@/lib/order'

const INK = 'var(--color-ink)'
const RED = 'var(--color-mock)'

/** What is under the cloche. Drawn standing on a plate centred at (103, 328). */
export function Dish({ name }: { name: DishName }) {
  switch (name) {
    case 'plain': // a pretzel in the shape of { }
      return (
        <g>
          <path d="M84 250 C62 250 70 278 62 284 C58 288 52 289 48 289 C52 289 58 290 62 294 C70 300 62 326 84 326" strokeWidth="19" />
          <path d="M122 250 C144 250 136 278 144 284 C148 288 154 289 158 289 C154 289 148 290 144 294 C136 300 144 326 122 326" strokeWidth="19" />
          <path d="M84 250 C62 250 70 278 62 284 C58 288 52 289 48 289 C52 289 58 290 62 294 C70 300 62 326 84 326" stroke={RED} strokeWidth="8" />
          <path d="M122 250 C144 250 136 278 144 284 C148 288 154 289 158 289 C154 289 148 290 144 294 C136 300 144 326 122 326" stroke={RED} strokeWidth="8" />
          <path d="M88 296 v.1 M103 296 v.1 M118 296 v.1" strokeWidth="9" />
        </g>
      )
    case 'late': // escargot
      return (
        <g>
          <path d="M34 324 C28 306 34 286 46 280 M50 322 C44 304 52 288 66 282" strokeWidth="6" />
          <circle cx="47" cy="277" r="5" fill={INK} /><circle cx="68" cy="279" r="5" fill={INK} />
          <path d="M22 326 C22 300 48 296 66 310 L168 312 C182 314 186 322 180 328 Z" fill="#fff" />
          <circle cx="114" cy="276" r="42" fill={RED} />
          <path d="M150 288 C140 312 94 312 88 280 C84 252 122 240 134 262 C142 280 118 294 108 280 C104 272 112 266 117 271" strokeWidth="6" />
          <path d="M36 308 c4 5 10 5 14 0" strokeWidth="5" />
        </g>
      )
    case 'burnt':
      return (
        <g>
          <path d="M46 326 C34 296 58 268 84 272 C98 254 138 260 144 282 C168 288 170 314 160 326 Z" fill={INK} />
          <path d="M70 300 l10 -10 M96 306 l12 -14 M124 304 l10 -12" stroke="#fff" strokeWidth="5" />
          <path d="M72 250 c-14 -12 12 -22 -2 -38 M104 242 c-14 -14 14 -26 0 -46 M136 250 c-14 -12 12 -22 -2 -38" strokeWidth="6" />
        </g>
      )
    case 'empty': // only a fly turned up
      return (
        <g>
          <path d="M40 304 C70 250 92 312 112 280 C120 266 116 254 128 250" strokeWidth="4" strokeDasharray="1 11" />
          <ellipse cx="138" cy="238" rx="8" ry="12" transform="rotate(-30 138 238)" fill="#fff" strokeWidth="4" />
          <ellipse cx="156" cy="240" rx="8" ry="12" transform="rotate(35 156 240)" fill="#fff" strokeWidth="4" />
          <ellipse cx="144" cy="253" rx="11" ry="8" fill={INK} strokeWidth="3" />
        </g>
      )
    case 'french': // croissant
      return (
        <g>
          <path d="M20 322 C16 270 60 242 103 242 C146 242 190 270 186 322 C176 328 160 318 152 304 C136 288 70 288 54 304 C46 318 30 328 20 322 Z" fill={RED} />
          <path d="M54 262 C62 272 64 284 62 296 M84 246 C90 262 90 276 88 290 M122 246 C116 262 116 276 118 290 M152 262 C144 272 142 284 144 296" strokeWidth="6" />
          <path d="M96 254 c6 -2 10 -2 14 0" stroke="#fff" strokeWidth="5" />
        </g>
      )
    case 'many':
      return (
        <g>
          {[0, 1, 2, 3, 4].map((plate) => (
            <path key={plate} transform={`translate(${[0, 5, -5, 4, -3][plate]} ${-plate * 17})`} d="M38 306 C70 314 136 314 168 306 C164 322 136 326 103 326 C70 326 42 322 38 306Z" fill={plate % 2 ? RED : '#fff'} strokeWidth="6" />
          ))}
        </g>
      )
  }
}

export function Plate() {
  return <path d="M4 328 C54 340 152 340 202 328 C196 346 156 353 103 353 C50 353 10 346 4 328Z" fill="#fff" />
}

/** The mockingbird. Faces left; `walking` swings his legs and `covered` keeps the cloche on. */
export function Waiter({ dish, covered, walking }: { dish: DishName; covered: boolean; walking: boolean }) {
  return (
    <svg
      viewBox="-24 -14 640 640"
      aria-hidden="true"
      className={`waiter h-full w-full overflow-visible ${walking ? 'waiter-walking' : ''} ${covered ? '' : 'waiter-served'}`}
      fill="none"
      stroke={INK}
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M150 616 C220 606 440 606 530 616 C440 626 230 626 150 616Z" fill={INK} stroke="none" />
      <g transform="rotate(-3 320 600)">
        <g className="waiter-body">
          <path d="M402 440 C462 440 534 396 578 328 C598 334 600 360 588 382 C552 442 474 484 404 482Z" fill={INK} />
          <path d="M398 420 C444 410 504 360 536 292 C558 294 564 320 554 346 C526 408 462 458 404 462Z" fill={INK} />
          <path d="M452 432 C492 408 522 372 542 330 M470 458 C514 436 550 402 574 358" stroke="#fff" strokeWidth="5" />
        </g>
        <g className="waiter-leg-back">
          <path d="M360 470 C370 514 390 530 420 536" strokeWidth="22" />
          <path d="M360 470 C370 514 390 530 420 536" stroke={RED} strokeWidth="9" />
          <path d="M412 516 C434 504 456 512 464 532 C476 560 482 584 468 596 C452 606 430 586 414 564 C402 546 396 526 412 516Z" fill={INK} />
          <path d="M440 526 C450 538 456 552 458 568" stroke="#fff" strokeWidth="6" />
        </g>
        <g className="waiter-leg-front">
          <path d="M288 472 C280 520 262 548 232 566" strokeWidth="22" />
          <path d="M288 472 C280 520 262 548 232 566" stroke={RED} strokeWidth="9" />
          <path d="M246 552 C266 560 270 590 262 606 L142 604 C132 576 166 562 196 564 C216 562 230 546 246 552Z" fill={INK} />
          <path d="M160 588 C172 578 190 576 204 577" stroke="#fff" strokeWidth="6" />
        </g>
        <g className="waiter-body">
          <path d="M372 286 C422 308 440 356 396 388" strokeWidth="40" />
          <path d="M384 346 C402 334 432 338 446 352 L456 456 C438 468 408 466 392 456Z" fill="#fff" />
          <path d="M394 434 C412 444 438 442 454 432 M393 418 C412 428 438 426 453 416" stroke={RED} strokeWidth="6" />
          <path d="M412 356 l4 42 M430 356 l3 26" strokeWidth="4" />
          <path d="M264 256 C208 302 204 402 246 446 C290 478 362 478 394 438 C430 392 416 300 370 254Z" fill={INK} />
          <path d="M386 306 C396 336 398 366 392 392" stroke="#fff" strokeWidth="5" />
          <path d="M278 256 L340 252 L304 360Z" fill="#fff" />
          <path d="M306 302 v.1 M305 328 v.1" strokeWidth="10" />
          <path d="M222 372 C276 396 356 394 410 366 L424 462 C358 488 276 488 216 470Z" fill="#fff" />
          <path d="M224 448 C284 466 360 464 420 442" stroke={RED} strokeWidth="8" />
          <path d="M278 406 L344 404 L342 436 C322 444 298 444 280 438Z" fill="#fff" strokeWidth="5" />
          <path d="M326 408 L342 374" strokeWidth="12" />
          <path d="M326 408 L342 374" stroke={RED} strokeWidth="5" />
          <path d="M238 394 l3 28 M249 398 l3 22 M400 390 l5 32 M390 394 l4 28 M380 397 l3 20" strokeWidth="4" />

          <g className="waiter-head">
            <path d="M216 162 C214 96 262 62 314 64 C372 66 402 114 398 170 C394 230 354 268 304 266 C250 264 218 226 216 162Z" fill="#fff" />
            <path d="M270 84 C322 52 402 86 399 170 C397 218 374 250 342 260 C368 210 360 154 328 132 C306 116 284 120 256 116 C252 102 258 92 270 84Z" fill={INK} />
            <path d="M362 178 l16 5 M362 194 l15 6 M359 210 l13 6 M354 225 l10 5" stroke="#fff" strokeWidth="4.5" />
            <ellipse cx="253" cy="152" rx="18" ry="27" fill="#fff" strokeWidth="6" />
            <ellipse cx="296" cy="152" rx="22" ry="31" fill="#fff" strokeWidth="6" />
            <g className="waiter-pupils" stroke="none">
              <ellipse cx="246" cy="162" rx="10" ry="16" fill={INK} />
              <ellipse cx="286" cy="163" rx="12" ry="18" fill={INK} />
              <circle cx="242" cy="154" r="4.5" fill="#fff" />
              <circle cx="281" cy="154" r="5.5" fill="#fff" />
            </g>
            <path d="M272 108 C286 96 308 98 318 110" strokeWidth="8" />
            <path d="M240 182 C210 162 172 168 136 198 C166 206 208 210 246 206 C250 198 248 188 240 182Z" fill={RED} />
            <path d="M180 188 l12 -4" strokeWidth="5" />
            <path d="M202 181 C212 178 220 179 227 183" stroke="#fff" strokeWidth="5" />
            <path d="M250 210 C234 212 226 224 218 234 C208 246 190 246 184 234 C180 224 190 218 196 225 C200 232 208 230 212 222 C220 210 230 202 246 202Z" fill={INK} strokeWidth="4" />
            <path d="M246 204 C264 204 272 216 282 228 C294 242 314 240 318 226 C320 216 310 210 304 216 C308 224 300 230 294 224 C284 212 274 196 252 196Z" fill={INK} strokeWidth="4" />
            <path d="M238 94 C222 48 290 14 358 26 C420 36 438 80 412 104 C366 86 294 82 250 110 C242 110 240 104 238 94Z" fill={RED} />
            <path d="M250 108 C294 82 364 86 412 104" strokeWidth="13" />
            <path d="M330 22 C330 12 336 4 348 2" strokeWidth="9" />
            <path d="M272 58 C288 46 310 40 326 40" stroke="#fff" strokeWidth="7" />
            <path d="M380 80 l14 -22 M392 86 l12 -18 M366 74 l12 -20" strokeWidth="4" />
          </g>
          <path d="M308 272 L264 250 C256 268 258 288 266 302Z M308 272 L352 248 C362 264 362 286 354 300Z" fill={RED} />
          <circle cx="308" cy="273" r="11" fill={RED} />

          <path d="M264 296 C236 334 214 374 178 380 C150 382 128 370 116 356" strokeWidth="42" />
          <path d="M282 312 C262 348 240 384 206 398" stroke="#fff" strokeWidth="5" />
          <path d="M226 380 l-6 20 M208 392 l-10 18 M186 398 l-12 14" strokeWidth="13" />
          <path d="M136 384 C110 386 90 374 86 356 C82 342 94 338 104 346 C100 334 114 330 120 342 C120 330 134 330 137 342 C148 336 158 346 156 360 C154 374 146 382 136 384Z" fill="#fff" strokeWidth="6" />
          <Plate />
          <g className="waiter-dish"><Dish name={dish} /></g>
          <g className="waiter-cloche">
            <path d="M28 325 C28 268 62 244 103 244 C144 244 178 268 178 325 C132 333 74 333 28 325Z" fill="#fff" />
            <circle cx="103" cy="233" r="10" fill={RED} />
            <path d="M50 304 C52 282 66 268 82 262" strokeWidth="6" />
            <path d="M158 312 l8 -14 M147 316 l16 -28 M136 318 l18 -34" strokeWidth="4" />
          </g>
          <g className="waiter-steam" strokeWidth="6">
            <path d="M62 206 C50 206 54 190 50 186 C48 183 44 182 42 182 C44 182 48 181 50 178 C54 174 50 158 62 158" />
            <path d="M92 200 C104 200 100 184 104 180 C106 177 110 176 112 176 C110 176 106 175 104 172 C100 168 104 152 92 152" />
          </g>
        </g>
      </g>
    </svg>
  )
}
