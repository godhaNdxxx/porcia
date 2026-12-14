// Each prop is drawn in the same coordinates as the paws that hold it.
(() => {
  const bearDefs = (prefix = '') => `<linearGradient id="${prefix}story-bear-fur" x2=".26" y2="1"><stop stop-color="var(--plush,#d5aee9)"/><stop offset="1" stop-color="var(--plush-3,#9d71be)"/></linearGradient>
    <linearGradient id="${prefix}story-hat" x2=".3" y2="1"><stop stop-color="var(--bh1,#ffb0bd)"/><stop offset="1" stop-color="color-mix(in srgb,var(--bh1,#d96b91) 76%,#9a6189)"/></linearGradient>`;
  const bearArt = (prefix = '') => `<g class="story-bear" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="400" cy="286" rx="76" ry="10" fill="#885983" opacity=".35"/>
    <path class="story-torso" d="M345 267Q352 221 400 221Q448 221 455 267Q456 283 440 283H360Q344 283 345 267Z" fill="url(#${prefix}story-bear-fur)" stroke="var(--story-fur-edge)" stroke-width="3.3"/>
    <g class="story-coat"><path d="M349 264q44 9 104 0m-102 10q45 8 100-1m-51-36v43" stroke="var(--bc3,#9a80b8)" fill="none" stroke-width="1.5"/></g>
    <g data-layer="heart"></g>
    <g data-layer="balloon"></g>
    <g class="story-prop story-umbrella" transform="rotate(9 477 246)">
      <path d="M477 76v183q0 12-10 12-9 0-9-8" fill="none" stroke="#594363" stroke-width="4.3"/>
      <path d="M476 79v178" fill="none" stroke="#d7bbcf" stroke-width="1.6"/>
      <g transform="translate(2 -10)">
      <path d="M432 120q5-35 43-34 40 1 46 36-8-7-17-1-12-9-24-1-11-8-24-1-12-6-24 1Z" fill="var(--bi1,#ee8ca9)" stroke="var(--bi3,#9e627f)" stroke-width="2.25"/>
      <path d="M457 118q6-23 18-31m7 32q0-22-7-32m28 33q-7-22-28-33" stroke="#fce4ec" stroke-opacity=".67" fill="none" stroke-width="1.45"/>
      <path d="M475 86v-5" stroke="#775979" stroke-width="2.5"/>
      <g fill="#fff1ed" style="opacity:var(--bi-pat-dots,0)">
        <circle cx="446" cy="111" r="2"/><circle cx="462" cy="106" r="2.3"/><circle cx="471" cy="113" r="2"/>
        <circle cx="489" cy="110" r="2.4"/><circle cx="504" cy="112" r="2.1"/>
      </g>
      <path d="M447 114q4-15 15-21m28 3q7 8 9 19" style="opacity:var(--bi-pat-stripes,0)" fill="none" stroke="#f7e6fb" stroke-width="3"/>
      <g style="opacity:var(--bi-pat-hearts,0)" fill="#f3c7dd">
        <path d="M461 113q-8-6-4-7 2-1 4 2 2-3 4-2 4 1-4 7Zm28-1q-8-6-4-7 2-1 4 2 2-3 4-2 4 1-4 7Z"/>
      </g>
      </g>
    </g>
    <circle cx="350" cy="163" r="21" fill="url(#${prefix}story-bear-fur)" stroke="var(--story-fur-edge)" stroke-width="3"/>
    <circle cx="350" cy="163" r="12" class="story-inner-ear"/>
    <circle cx="448" cy="161" r="20" fill="url(#${prefix}story-bear-fur)" stroke="var(--story-fur-edge)" stroke-width="3"/>
    <circle cx="448" cy="161" r="11" class="story-inner-ear"/>
    <path d="M342 202q-3-44 32-57 25-10 51 0 36 12 35 48-1 37-45 44-28 5-50-6-21-9-23-29Z" fill="url(#${prefix}story-bear-fur)" stroke="var(--story-fur-edge)" stroke-width="3.2"/>
    <path d="M349 187q4-22 23-29" fill="none" stroke="#edcef4" stroke-width="2.7" opacity=".45"/>
    <ellipse cx="399" cy="207" rx="26" ry="19" class="story-muzzle"/>
    <ellipse cx="367" cy="206" rx="12" ry="6.8" class="story-cheek" opacity=".65"/><ellipse cx="431" cy="206" rx="12" ry="6.8" class="story-cheek" opacity=".65"/>
    <g class="story-bear-eyes-open" fill="#3b2852">
      <ellipse cx="375" cy="190" rx="4" ry="5.3"/><ellipse cx="424" cy="190" rx="4" ry="5.3"/>
      <circle cx="376.2" cy="188.1" r="1.1" fill="#f9edf7"/><circle cx="425.2" cy="188.1" r="1.1" fill="#f9edf7"/>
    </g>
    <path class="story-bear-eyes-sleep" d="M368 190q7 10 14 0m35 0q7 10 14 0" fill="none" stroke="#3b2852" stroke-width="3.3"/>
    <path d="M391 200q7-4 15 0 2 4-5.8 7-7.5-1.7-9.2-7Z" fill="#4a305e"/>
    <path d="M389 212q6 7 11 0 5 7 11 0m-11 0v-5" fill="none" stroke="#4a305e" stroke-width="2.6"/>
    <g data-layer="eyes"></g>
    <g data-layer="hat"></g>
    <g data-layer="bow"></g>
    <g data-layer="flower"></g>

    <g class="story-wear story-nightcap">
      <path d="M346 163C351 132 377 111 405 112Q438 112 460 140Q469 149 479 148Q471 162 449 151L453 165Q400 145 346 163Z" fill="#97a5eb" stroke="#675f9c" stroke-width="2.6"/>
      <path d="M360 139Q380 114 410 117M442 139Q447 145 450 154" fill="none" stroke="#c9d4ff" stroke-width="2.6"/>
      <path d="M346 156Q399 135 454 156Q460 163 454 173Q399 154 346 173Q340 166 346 156Z" fill="#fff5ed" stroke="#8c81af" stroke-width="2.4"/>
      <path d="M350 159Q399 141 450 159" fill="none" stroke="#fff" stroke-width="3"/>
      <circle cx="479" cy="151" r="11.5" fill="#fff5ed" stroke="#8c81af" stroke-width="2.5"/>
      <path d="M473 149q1-5 7-5" fill="none" stroke="#fff" stroke-width="3"/>
      <g fill="#fffbea"><path d="m385 129 1.8 4 4.5.5-3.3 3 .9 4.4-3.9-2.2-4 2.2.9-4.4-3.2-3 4.5-.5Z M423 125l1.5 3.6 4 .5-3 2.6.9 4-3.4-2-3.5 2 .8-4-3-2.6 4.2-.5Z"/><circle cx="369" cy="143" r="2"/><circle cx="404" cy="128" r="2.3"/><circle cx="437" cy="141" r="2"/></g>
    </g>
    <g class="story-wear story-cap">
      <path d="M347 162q8-30 32-42 31-15 58-4 19 8 35 29l11 12q-11 5-24-.5-9-5-17-13 6 11 10 22Q399 141 347 162Z" fill="url(#${prefix}story-hat)" stroke="#a66092" stroke-width="2.8"/>
      <path d="M368 134q21-20 46-18m27 28-6-10" stroke="#ffd0d0" stroke-width="2.3" fill="none" opacity=".74"/>
      <path d="M348 158q48-23 103 0 6 5 4 14-1 4-6 4-48-20-99 0-4 1-5-4-2-7 3-14Z" fill="color-mix(in srgb,var(--bh2,#fff) 60%,#ffbca8)" stroke="#bc82a6" stroke-width="2.1"/>
      <circle cx="482" cy="157" r="12.5" fill="color-mix(in srgb,var(--bh2,#fff) 60%,#ffbca8)" stroke="#c282a5" stroke-width="2.5"/>
      <path d="M476 154q2-4 6-4" fill="none" stroke="#fff3e5" stroke-width="2"/>
    </g>
    <g class="story-wear story-beanie">
      <path d="M345 163q6-43 47-51 49-7 62 51Q399 139 345 163Z" fill="#94c6ba" stroke="#658c8f" stroke-width="2.8"/>
      <path d="M357 156q5-28 27-40m-11 36q5-25 16-37m0 33 8-33m10 33q-1-18-6-33m22 38q-4-24-17-36m30 40q-4-22-20-32" stroke="#6b9f97" stroke-width="1.95" fill="none"/>
      <path d="M348 158q48-23 103 0 6 5 4 14-1 4-6 4-48-20-99 0-4 1-5-4-2-7 3-14Z" fill="#b9ddcd" stroke="#739d96" stroke-width="2.1"/>
      <path d="M351 163q45-20 97-1" fill="none" stroke="#e0eed6" stroke-width="2" opacity=".65"/>
      <circle cx="398" cy="112" r="11.5" fill="#bfe7d2" stroke="#739b93" stroke-width="2.5"/>
    </g>
    <g class="story-wear story-panama">
      <path d="M357 159l5-25q3-10 14-12 25-5 47 0 11 2 15 13l6 24Z" fill="var(--bh1,#f0dec6)" stroke="#a77f9d" stroke-width="2.4"/>
      <path d="m360 144 3-7q33 7 73 0l3 7q-35 9-79 0Z" fill="var(--bh3,#dca6bb)"/>
      <path d="M354 157q48-14 92 0 15 5 15 11-2 7-14 5-49-12-95 0-13 3-15-4 0-7 17-12Z" fill="var(--bh2,#e3c9c4)" stroke="#a77f9d" stroke-width="2.4"/>
      <path d="M347 166q50-15 101-1" fill="none" stroke="#fff0df" stroke-opacity=".68" stroke-width="1.8"/>
    </g>
    <g class="story-wear story-scarf" stroke-linecap="round">
      <path d="M359 227Q400 246 441 227C448 226 450 241 443 245Q400 262 357 245C350 241 352 226 359 227Z" fill="#efb58f" stroke="#99617e" stroke-width="2.3"/>
      <path d="M358 231Q400 249 442 231L444 239Q400 257 356 239Z" fill="#ffdab1"/>
      <path d="M361 232l-2 9m11-6-2 9m12-7-2 10m12-8-1 10m11-10v11m10-11 1 10m9-12 2 10m8-12 2 9m7-12 2 9" fill="none" stroke="#fff0d6" stroke-width="3"/>
    </g>
    <g class="story-wear story-bandana" stroke-linejoin="round">
      <path d="M359 233Q346 224 341 231Q344 240 357 239Q346 242 347 252Q359 250 363 238Z" fill="#81afe8" stroke="#64689c" stroke-width="2"/>
      <path d="M361 233Q400 246 439 233Q422 250 405 263Q400 267 395 263Q378 250 361 233Z" fill="#89bdf7" stroke="#606ba3" stroke-width="2"/>
      <path d="M359 227Q400 246 441 227Q447 229 443 237Q400 256 357 237Q353 230 359 227Z" fill="#72a9eb" stroke="#636da7" stroke-width="2"/>
      <path d="M362 231Q400 248 438 231" fill="none" stroke="#cce9ff" stroke-width="2"/>
      <g fill="#f3fbff"><circle cx="370" cy="238" r="1.7"/><circle cx="384" cy="242" r="1.7"/><circle cx="400" cy="244" r="1.7"/><circle cx="416" cy="242" r="1.7"/><circle cx="430" cy="238" r="1.7"/><circle cx="391" cy="251" r="2"/><circle cx="409" cy="251" r="2"/><circle cx="400" cy="258" r="2"/></g>
    </g>
    <g data-layer="scarf"></g>
    <g data-layer="neck"></g>
    <g class="story-prop story-skis" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="505" cy="285" rx="25" ry="5" fill="#624767" opacity=".27"/>
      <path d="M483 284v-87m-4 3h8m-8 74h8M471 284v-82m-4 3h8m-8 69h8" fill="none" stroke="color-mix(in srgb,var(--bi3,#786484) 60%,#dfbbee)" stroke-width="2.5"/>
      <path d="M492 282v-104q0-12 5-18 5 6 5 18v104q-5 5-10 0Z" fill="var(--bi1,#ce9be3)" stroke="#785c81" stroke-width="2"/>
      <path d="M506 282v-99q0-12 5-18 5 7 5 18v99q-5 5-10 0Z" fill="var(--bi1,#ce9be3)" stroke="#785c81" stroke-width="2"/>
      <path d="M497 177v98m14-93v93" fill="none" stroke="var(--bi2,#f4cfc5)" stroke-width="2"/>
      <path d="M492 233h10m4 5h10" stroke="var(--bi3,#786484)" stroke-width="5"/>
    </g>
    <g class="story-prop story-board" stroke-linejoin="round">
      <ellipse cx="499" cy="285" rx="25" ry="5" fill="#624767" opacity=".27"/>
      <rect x="484" y="185" width="31" height="100" rx="15" fill="var(--bi1,#b293d5)" stroke="#785c81" stroke-width="2.5"/>
      <path d="M490 205q0-12 9-14m-8 81q3 7 11 7" fill="none" stroke="#f8e6f4" stroke-opacity=".7" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M488 227h23m-23 23h23" stroke="var(--bi3,#6b587a)" stroke-width="5" stroke-linecap="round"/>
      <path d="M500 199l2 5 5 1-4 3 1 5-4-3-5 3 1-5-4-3 6-1Z" fill="var(--bi2,#eec7e2)" style="opacity:var(--bi-pat-stars,0)"/>
      <path d="M500 212q-12-8-7-11 4-2 7 2 4-4 7-2 5 4-7 11Z" fill="#fff3e9" style="opacity:var(--bi-pat-hearts,0)"/>
      <path d="M489 205q6-5 11 0t11 0m-21 58q5-5 10 0t10 0" fill="none" stroke="#fff3e9" stroke-width="2" style="opacity:var(--bi-pat-wave,0)"/>
    </g>

    <g class="story-prop story-suitcase">
      <ellipse cx="489" cy="286" rx="33" ry="5" fill="#684766" opacity=".3"/>
      <path d="M470 244v-13q0-5 5-5h19q5 0 5 5v13" stroke="#675576" stroke-width="3.8" fill="none"/>
      <rect x="458" y="239" width="56" height="45" rx="7" fill="var(--bi1,#d89ab9)" stroke="#88607e" stroke-width="2.7"/>
      <path d="M466 242v39m39-39v39" stroke="var(--bi2,#b56c97)" stroke-width="2"/>
      <circle cx="468" cy="285" r="3" fill="#6a547a"/><circle cx="505" cy="285" r="3" fill="#6a547a"/>
      <path d="M476 258q-8-6-5-8 3-2 5 2 3-4 5-2 4 2-5 8Z" fill="#fff0eb"/>
      <rect x="490" y="263" width="11" height="7" rx="2" fill="#fee0a5" transform="rotate(-12 495 266)"/>
    </g>

    <g class="story-prop story-cocoa">
      <path d="M413 257q19-5 19 8-1 10-18 11" fill="none" stroke="color-mix(in srgb,var(--bi2,#9bc7ce) 45%,#443058)" stroke-width="6.8"/>
      <path d="M413 257q19-5 19 8-1 10-18 11" fill="none" stroke="var(--bi2,#9bc7ce)" stroke-width="3.5"/>
      <path d="M381.6 252.9h35.8l-3.1 24q-1 6-7.3 7h-16q-6-1-7-6Z" fill="var(--bi1,#74aebc)" stroke="color-mix(in srgb,var(--bi2,#91c5cd) 45%,#443058)" stroke-width="2.5"/>
      <path d="m385.8 259 2.2 14" stroke="#c1ebdf" stroke-width="2.4" opacity=".72"/>
      <ellipse cx="399.5" cy="253.2" rx="17.6" ry="4.9" fill="#b48b7d" stroke="var(--bi2,#91c5cd)" stroke-width="2.3"/>
      <path d="M394 252q7-3 13 0-7 2-13 0Z" fill="#f3c7ac" opacity=".9"/>
      <path d="M398 276c-15-10-6-15 0-9 7-6 14-1 0 9Z" fill="#b5e3d3"/>
      <path class="story-steam" d="M408 251q-3-4 0-9m4 8q-2-3 0-6" fill="none" stroke="#ffeff0" stroke-opacity=".75" stroke-width="1.45"/>
    </g>
    <g class="story-prop story-mandarin">
      <path d="M390 248q-5-3-7-8 9-2 13 5l1 2Z" fill="#9bc38f" stroke="#5d876d" stroke-width="1.7"/>
      <path d="M401 246q9-2 15 3 8 7 7 17-2 15-20 17-15 1-21-10-4-9 1-18 5-9 18-9Z" fill="#ffa95d" stroke="#ad653f" stroke-width="2.5"/>
      <path d="M389 258q3-5 9-6m-2 25q8 3 14-1" fill="none" stroke="#ffda99" stroke-width="2.4"/>
      <g fill="#e88a4e"><circle cx="410" cy="270" r="1"/><circle cx="404" cy="273" r="1"/><circle cx="411" cy="260" r=".9"/><circle cx="394" cy="265" r=".9"/></g>
    </g>
    <g class="story-prop story-book">
      <path d="M369 251q16-6 30 3 15-9 33-4l-3 32q-18-4-30 3-14-6-28-3Z" fill="#ac79b8" stroke="#724f83" stroke-width="2.5"/>
      <path d="M372 249q14-4 27 4 13-8 29-5l-1 5q-15-2-28 5-13-7-26-4Z" fill="#fff0de" stroke="#b385a1" stroke-width="1.6"/>
      <path d="M370 253q15-4 29 5 15-8 31-5l-2 28q-16-2-29 5-14-7-27-3Z" fill="#ba87bc" stroke="#724f83" stroke-width="2.2"/>
      <path d="M399 258v27m5-24q10-6 21-4m-21 24q10-6 21-5" fill="none" stroke="#dfadd0" stroke-width="1.55"/>
      <path d="M412 269c-9-6-4-10 0-6 4-4 9 0 0 6Z" fill="#f3c7d7"/>
      <path d="m417 248-1 8-2-1.6-2 2 1-8Z" fill="#e795b3"/>
    </g>
    <path class="story-paw story-paw-left" d="M352 251c5-3 12 .2 15 4.7 3 4.1 4 6.6 9 8.4 7.5 2.7 12.2 7.1 10.1 13.8-2 6.5-9.2 10.1-20.1 10.1-14.9 0-21.4-6.2-22.1-15.5-.8-8.7 1.6-17.5 8.1-21.5Z" fill="url(#${prefix}story-bear-fur)" stroke="var(--story-fur-edge)" stroke-width="2.6"/>
    <path class="story-item-join story-balloon-join" d="M496.5 169.5C490 201 470 206 461 247Q453 266 471 272Q478 275 471 281" fill="none" stroke="#f0c4e7" stroke-width="2.2"/>
    <g data-layer="item"></g>
    <path class="story-paw story-paw-right" fill="url(#${prefix}story-bear-fur)" stroke="var(--story-fur-edge)" stroke-width="2.6"/>
  </g>`;
  const scene = `
<svg viewBox="0 0 640 325" role="img" aria-label="Рыжий котик и сиреневый мишка на подоконнике">
  <defs>
    <linearGradient id="story-sky" x2="0" y2="1"><stop class="story-sky-top"/><stop class="story-sky-bottom" offset="1"/></linearGradient>
    <linearGradient id="story-wood" x2=".25" y2="1"><stop stop-color="#f2bcce"/><stop offset="1" stop-color="#ad79a6"/></linearGradient>
    <linearGradient id="story-cat-fur" x2=".15" y2="1"><stop stop-color="#ffbf80"/><stop offset="1" stop-color="#e8864c"/></linearGradient>
    ${bearDefs()}
    <linearGradient id="story-pot" x2=".9" y2="1"><stop stop-color="#ffe4cf"/><stop offset="1" stop-color="#e69f9d"/></linearGradient>
    <clipPath id="story-pane"><path d="M119 246V213C119 111 211 36 320 36s201 75 201 177v33Z"/></clipPath>
    <path id="story-star" d="M0-8Q1.5-1.6 8 0 1.5 1.6 0 8-1.5 1.6-8 0-1.5-1.6 0-8Z"/>
  </defs>
  <ellipse cx="327" cy="292" rx="279" ry="19" fill="#281d45" opacity=".23"/>
  <path class="story-frame" d="M108 288V213C108 103 205 24 320 24s212 79 212 189v75Z" fill="#664c7d" stroke="url(#story-wood)" stroke-width="12"/>
  <path d="M115 251h410v34H115Z" fill="#88648f"/>
  <path d="M123 263h394m-344 10h154m92 0h66" stroke="#aa7da2" stroke-width="2.25" opacity=".6" stroke-linecap="round"/>
  <g clip-path="url(#story-pane)">
    <path d="M112 32h418v217H112Z" fill="url(#story-sky)"/>
    <g class="story-day-decoration">
      <circle cx="248" cy="94" r="44" class="story-sun-glow"/>
      <circle cx="248" cy="94" r="26" class="story-sun"/>
      <path d="M144 145q12-25 34-17 16-38 49-20 11 4 17 20 24-7 38 14Z" class="story-cloud-light"/>
      <path d="M386 106q8-15 26-15 9-27 30-22 14 2 22 17 24-5 41 18Z" class="story-cloud-light" opacity=".67"/>
      <path d="M115 216q60-33 113-17t109 2 197-9v57H115Z" class="story-snow"/>
    </g>
    <g class="story-night-decoration">
      <path d="M260 62c-36-5-51 31-37 51 18 26 52 21 63-4-25 12-51-17-26-47Z" fill="#ffda9d"/>
      <g fill="#ffe2aa"><use href="#story-star" x="294" y="65"/><use href="#story-star" x="393" y="78"/><use href="#story-star" x="356" y="106" transform="translate(89 26.5) scale(.75)"/><use href="#story-star" x="195" y="118" transform="translate(49 29.5) scale(.75)"/></g>
      <path d="M125 204q20-18 46-13 12-24 34-15 17-28 39-10 9 8 13 19 29-8 47 21ZM373 143q14-32 43-25 12-42 44-27 14 5 18 21 25-6 44 31ZM404 223q16-33 48-30 20-23 41-8 26-8 40 14v27Z" fill="#786396" opacity=".55"/>
    </g>
    <path d="M120 239q33-27 70-18 14-16 35-12 21-31 60-10 17 12 23 30 47-19 78 1 43-37 93-20 32 10 54 28v16H120Z" class="story-distance"/>
    <path d="M320 27v227M117 149h407" stroke="#634975" stroke-width="10"/>
    <path d="M320 27v227M117 147h407" stroke="#c28db2" stroke-width="5"/>
  </g>
  <path d="M118 207C119 106 209 36 320 36s198 78 201 171" stroke="#a57ba8" stroke-opacity=".62" stroke-width="3" fill="none"/>
  <rect x="48" y="285" width="547" height="23" rx="11.5" fill="#915e89"/>
  <rect x="48" y="284" width="547" height="18" rx="9" fill="url(#story-wood)"/>
  <path d="M63 295h518" fill="none" stroke="#f7cad5" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>
  <g class="story-plant" stroke-linecap="round">
    <ellipse cx="99" cy="284" rx="38" ry="8" fill="#8a568a" opacity=".35"/>
    <path d="M94 254Q92 198 73 174m22 79q-3-54 34-62m-35 62q0-30-45-39m45 39q6-23 34-23" fill="none" stroke="#8d7aa8" stroke-width="3"/>
    <path d="M93 216c-19-20-36-39-29-53 8-16 29 1 34 22 3 12 0 23-5 31Zm2 8c0-25 29-44 44-40 15 5 10 18-3 26-13 7-25 8-41 14Zm-8 17c-15-20-38-44-51-33-10 11 8 23 23 25l28 8Zm12-4c12-24 36-26 41-14 3 9-7 13-22 12Z" fill="#b991d0"/>
    <path d="M94 215c-4-15-10-25-19-36m22 44q13-19 28-23m-40 39-28-18" fill="none" stroke="#825f9c" stroke-width="2"/>
    <path d="M66 248h59l-7 30q-2 8-13 9H85q-12-1-14-10Z" fill="url(#story-pot)" stroke="#a86e86" stroke-width="2.4"/>
    <rect x="62" y="242" width="66" height="10" rx="4" fill="#f2b9bc" stroke="#b57b8d" stroke-width="2"/>
  </g>
  <g class="story-cat" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="224" cy="287" rx="91" ry="9" fill="#845583" opacity=".34"/>
    <path d="M141 263q3-28 26-43 26-16 58-10 26 5 47 28 14 4 22 17l3 10q8 2 13 9 5 9-4 12-10 3-27 0-23 1-47 1l-62-6q-23-3-29-18Z" fill="url(#story-cat-fur)" stroke="#99583f" stroke-width="3.1"/>
    <g class="story-cat-body" fill="none">
      <path d="M151 247q14-24 47-29" stroke="#ffd19e" stroke-width="2.8" opacity=".65"/>
      <path d="M166 222q5 14 10 17m7-24q5 12 9 17m9-19 7 15m14-12 7 13m-72 10 11 9" stroke="#da764b" stroke-width="5.6" opacity=".7"/>
    </g>
    <path class="story-tail" d="M224 278c-22-21-46-3-71-9-9-2-9-8-7-14-11 0-13 14-5 21 11 10 30 13 49 12l34-1q10-2 0-9Z" fill="url(#story-cat-fur)" stroke="#9e5a41" stroke-width="3"/>
    <g class="story-cat-head">
      <path class="story-cat-ear" d="M222 240q-10-19-4-29 9-5 24 9-8 11-20 20Zm48-20q14-19 20-19 8 5 6 27l-17 9Z" fill="#f2a366" stroke="#99583f" stroke-width="3"/>
      <path d="M223 230q-5-11-3-15 5-1 13 8Zm62-4q5-13 6-14 3 2 2 10Z" fill="#d57476"/>
      <path d="M213 252q0-26 25-35 18-7 38 1 24 7 29 29 5 17-11 27-16 9-44 10-35-1-37-32Z" fill="#ffc185" stroke="#99583f" stroke-width="3"/>
      <path d="M247 220l4 10m10-11 3 10m9-9 3 10m-57 14 10 2m-11 9 9 2m67-15-7 3m11 7-9 3" fill="none" stroke="#e78551" stroke-width="4.3"/>
      <path class="story-cat-eyes-rest" d="M235 248q7 8 13-.5m20 .5q7 8 13-.5" fill="none" stroke="#5b353c" stroke-width="3"/>
      <g class="story-cat-eyes-open" fill="#5b353c"><ellipse cx="242" cy="248" rx="2.7" ry="4"/><ellipse cx="274" cy="248" rx="2.7" ry="4"/></g>
      <path d="M252 256q6-3 12 0-3 5-6 5-4-1-6-5Z" fill="#a95459"/>
      <path d="M249 265q4 5 9-1 5 5 9 0" fill="none" stroke="#693a44" stroke-width="2.4"/>
      <ellipse cx="229" cy="261" rx="7" ry="4" fill="#f18f75" opacity=".75"/><ellipse cx="286" cy="261" rx="7" ry="4" fill="#f18f75" opacity=".75"/>
    </g>
    <path d="M223 285q6-10 17-11 12-2 17 6 3 6-4 8-11 2-23 0" fill="#efab70" stroke="#99583f" stroke-width="2.3"/>
    <path d="M276 274q13-9 25-3 10 5 10 11-2 6-17 5l-16-2q-7-3-2-11Z" fill="#efab70"/>
    <path d="M280 273q10-6 19-2 10 4 11 11-2 5-12 5h-10m-43-6v4m51-5v4m6-4v4" fill="none" stroke="#99583f" stroke-width="1.8"/>
  </g>
  <g class="story-sleep" fill="#ffcf9f" font-family="system-ui,sans-serif" font-weight="800">
    <text class="story-z story-z-small" x="276" y="200" font-size="17">z</text>
    <text class="story-z story-z-large" x="291" y="182" font-size="24">Z</text>
  </g>
  ${bearArt()}
  <g class="story-lantern" fill="none" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="521" cy="282" rx="43" ry="7" fill="#78567e" opacity=".28"/>
    <path d="M510 223q0-12 11-12 12 0 12 12" stroke="#a77c9d" stroke-width="3"/>
    <path d="M498 239h46l-4 39h-38Z" fill="#ffe2b7" fill-opacity=".72" stroke="#a37799" stroke-width="3"/>
    <path d="M498 238q7-14 23-14t23 14Z" fill="#deacc2" stroke="#a37799" stroke-width="3"/>
    <rect x="497" y="275" width="48" height="9" rx="4" fill="#dda7bf" stroke="#a37799" stroke-width="2"/>
    <ellipse class="story-lantern-glow" cx="521" cy="261" rx="15" ry="18" fill="#ffb15e"/>
    <g class="story-flame">
      <path d="M524 269q10-6-2-21-9 13-6 17 2 5 8 4Z" fill="#ffb167" stroke="#c98264" stroke-width="1.5"/>
      <path d="M522 268q3-3 0-7-4 5 0 7Z" fill="#fff3cd"/>
    </g>
  </g>
  <g class="story-reaction" pointer-events="none"></g>
  <g class="story-envelope" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="520" cy="283" rx="55" ry="8" fill="#8e5985" opacity=".4"/>
    <rect x="469" y="221" width="105" height="63" rx="9" fill="#f6b6b0" stroke="#ab718f" stroke-width="3"/>
    <path d="m474 278 32-26m63 26-32-26" fill="none" stroke="#d58c9d" stroke-width="2.7"/>
    <path d="M472 223q0-7 8-7h81q10 0 10 8l-50 37Z" fill="#ffe5d4" stroke="#9f6386" stroke-width="3.1"/>
    <path d="M521 270c-22-11-14-27 0-16 14-11 21 5 0 16Z" fill="#ed95ad" stroke="#99557c" stroke-width="2.9"/>
    <path class="story-mail-rays" d="m578 213 6-15m4 23 14-9m-9 19 15-3" fill="none" stroke="#ffd3a0" stroke-width="4"/>
  </g>
</svg>`;

  let outfit;
  const letters = [
    ['Записка на холодный вечер', 'Соня, если день был длинным, объявляю перерыв на тёплые носки и что-нибудь вкусное. Я уже занял тебе место под пледом.'],
    ['Дело о мандаринке', 'Мандаринка сама укатилась ко мне в лапу. Свидетелей нет. Если спросит ёлка, мы её съели вместе.'],
    ['Для одной Сони', 'Если захочешь сегодня всё отложить и немножко выдохнуть, я посижу рядом. Можем даже ничего не говорить.'],
    ['Проверка уюта', 'Носки тёплые? Кружка полная? Отлично. Плед я уже испытал. Пришлось три раза, для надёжности.'],
    ['От кота, через мишку', 'Кот попросил передать, что подоконник теперь его. Зато тебе он великодушно оставляет весь диван.'],
    ['Снег за окном', 'Я хотел поймать тебе самую красивую снежинку. Она растаяла у меня на носу. Лови вместо неё обнимашку.'],
    ['Тихий комплимент', 'Соня, мне нравится, как с тобой даже самый обычный вторник становится чуть уютнее.'],
    ['Перепись зефирок', 'В какао было пять зефирок. Сейчас четыре. Веду расследование и пока старательно избегаю зеркал.'],
    ['Место рядом', 'У меня сегодня ответственные планы: смотреть в окно и радоваться, если ты заглянешь. Первую половину уже выполнил.'],
    ['Под ёлкой', 'Если найдёшь под ёлкой подарок с неровным бантиком, это мой. Лапами завязывать ужасно неудобно.']
  ];
  const mailboxKey = 'porcia.story.mail';
  function readLocal(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; }
  }
  function writeLocal(key,value) {
    try { localStorage.setItem(key,JSON.stringify(value)); } catch (_) { /* available in memory */ }
  }
  let mailbox = readLocal(mailboxKey);
  if (!Number.isSafeInteger(mailbox?.read) || mailbox.read < 0 || !Number.isFinite(mailbox.due))
    mailbox = {read:0,due:0};
  let node, petTimer, previousBubble;

  function mailReady() { return Date.now() >= mailbox.due; }
  function refreshMail() {
    if (!node) return;
    const available = mailReady();
    node.dataset.mail = available ? 'unread' : 'empty';
    node.querySelector('.story-hit-letter').hidden = !available;
  }
  function openMail(openSheet, closeSheet, onRead, onHug) {
    if (!mailReady()) return;
    const [title, body] = letters[mailbox.read % letters.length];
    openSheet('<button type="button" class="btn letter-seal" aria-label="Вскрыть конверт">Вскрыть конверт</button>');
    const seal = document.querySelector('#sheet .letter-seal');
    seal.focus({preventScroll:true});
    seal.onclick = () => {
      if (!mailReady()) return;
      const next = new Date();
      next.setDate(next.getDate() + (mailbox.read % 2 === 0 ? 2 : 3));
      mailbox = {read:mailbox.read + 1,due:next.getTime()};
      writeLocal(mailboxKey,mailbox);
      refreshMail();
      onRead?.();
      const sheet = document.querySelector('#sheet');
      seal.outerHTML = '<div class="letter-paper revealed" tabindex="-1"><h2>' + title + '</h2><p>' + body + '</p></div>' +
        (onHug ? '<button type="button" class="btn block story-close-letter" data-story-hug>Обнять мишку</button>' : '') +
        '<button type="button" class="btn block story-close-letter" data-story-close>Закрыть письмо</button>';
      sheet.querySelector('.letter-paper').focus({preventScroll:true});
      sheet.querySelector('[data-story-close]').onclick = () => closeSheet();
      if (onHug) sheet.querySelector('[data-story-hug]').onclick = () => { closeSheet(); onHug(); };
    };
  }

  const layerTransforms = {
    hat:'translate(307 114) scale(1.55 1.27)', eyes:'translate(294.5 124) scale(1.75 1.3)',
    scarf:'translate(307 144) scale(1.55 1.14)', neck:'translate(307 143) scale(1.55 1.15)',
    bow:'translate(307 123) scale(1.55 1.25)', flower:'translate(309 127) scale(1.55 1.25)',
    heart:'translate(316 145) scale(1.4 1.15)'
  };
  // The lens centres on the source sprite are 46 and 74. On the window bear they are 375 and 424.
  const frameFit = {
    round:'translate(294.5 103) scale(1.75)',
    star:'translate(294.5 128) scale(1.75 1.24)',
    classic:'translate(294.5 121) scale(1.75 1.34)',
    cat:'translate(294.5 121) scale(1.75 1.36)'
  };
  const hatFit = {
    muffs:'translate(295.5 122) scale(1.73 1.38)',

    sunhat:'translate(300 119) scale(1.66 1.42)',
    beret:'translate(306 117) scale(1.55 1.31)'
  };
  // The paw is one silhouette. The handle sits behind it, never behind the torso.
  const pawPose = {
    rest:'M449 251c-5-3-12 .2-15 4.7-3 4.1-4 6.6-9 8.4-7.5 2.7-12.2 7.1-10.1 13.8 2 6.5 9.2 10.1 20.1 10.1 14.9 0 21.4-6.2 22.1-15.5.8-8.7-1.6-17.5-8.1-21.5Z',
    umbrella:'M438 247c10-3 14-7 18-13 6-7 13-9 20-6 7 3 10 8 8 15-2 8-8 13-17 16-9 4-22 8-29 3-6-4-6-11 0-15Z',
    balloon:'M433 246C445 246 448 234 460 234C473 234 479 247 470 258C459 271 437 275 427 266C420 260 423 248 433 246Z',
  };
  const itemTransforms = {
    balloon:'translate(385 83) scale(1.22 1.03)', candycane:'rotate(23 429 265) translate(291.39 92) scale(1.65)'
  };
  function setLayer(container, part, key, transform) {
    const layer = container.querySelector('[data-layer="' + part + '"]');
    const current = key || '';
    if (layer.dataset.wearing === current && layer.getAttribute('transform') === (transform || layerTransforms[part] || '')) return;
    layer.dataset.wearing = current;
    layer.setAttribute('transform',transform || layerTransforms[part] || '');
    layer.replaceChildren();
    if (!key) return;
    const prefix = 'var(--b-' + key + ',';
    const sprite = document.getElementById('bear');
    const original = [...sprite.children].find(el => el.style?.opacity.replace(/^calc\(/,'').startsWith(prefix));
    if (!original) return;
    const piece = original.cloneNode(true);
    piece.style.opacity = '1';
    piece.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    if (key === 'item-candycane') {
      piece.querySelector('[stroke-dasharray]').setAttribute('stroke-linecap','butt');
      piece.querySelectorAll('path[d^="M83.4"]').forEach(p=>p.setAttribute('d','M83.4 112V85a5.6 5.6 0 0 1 11.2 0v2.8'));
    }
    if (key === 'glasses') {
      piece.setAttribute('stroke-width','1.55');
      piece.querySelectorAll('circle').forEach(lens => lens.setAttribute('r','7.25'));
    }
    if (part === 'balloon') {
      const thread = piece.querySelector('path');
      thread.setAttribute('stroke','#ceb6d3');
      thread.setAttribute('stroke-width','1.55');
    }
    if (part === 'item') piece.querySelectorAll('ellipse[cx="82"],path[d^="M79.4 102.8"]').forEach(el => el.remove());
    layer.append(piece);
  }
  // The chain follows the collar. The charm always keeps its own aspect ratio.
  const charms = {
    gold:'<path d="M0 8C-13 -1 -7 -10 0 -4C7 -10 13 -1 0 8Z" fill="url(#bwGold)" stroke="#ad731e" stroke-width="1.2"/><circle cx="-3.6" cy="-2" r="1.35" fill="white"/>',
    silver:'<path d="M0 -8L2.6 -3L8 -2L4 2L5 8L0 5L-5 8L-4 2L-8 -2L-2.6 -3Z" fill="#cbd5ea" stroke="#747c9b" stroke-width="1.2"/><path d="M-4 -1L-1 -2L0 -5" fill="none" stroke="white" stroke-width="1.2"/>',
    rose:'<path d="M-9 -2L-5 -7H5L9 -2L0 8Z" fill="#ec91c8" stroke="#fff4fa" stroke-width="1.3"/><path d="M-9 -2H9M-2 -7L-4 -2L0 8L4 -2L2 -7" fill="none" stroke="#fff4fa" stroke-width="1"/>'
  };
  function fitNeck(container,neck,item) {
    const near=['book','mandarin','cocoa'].includes(item);
    const jewel=charms[neck];
    const layer=container.querySelector('[data-layer="neck"]');
    if(!jewel) {
      setLayer(container,'neck',neck==='none'?null:'neck-'+neck,near?'translate(316 153) scale(1.4 1.02)':layerTransforms.neck);
    } else {
      const metal={gold:'#eeb445',silver:'#bac8dd',rose:'#eba08d'}[neck];
      const y=near?242:248;
      layer.dataset.wearing='charm-'+neck;
      layer.removeAttribute('transform');
      layer.innerHTML=`<path d="M369 232Q400 ${2*y-232} 431 232" fill="none" stroke="${metal}" stroke-width="4"/><path d="M369 231Q400 ${2*y-233} 431 231" fill="none" stroke="#fff9ee" stroke-width="1.15" stroke-dasharray="2 4"/><g transform="translate(400 ${y+5}) scale(${near ? .82 : 1})">${jewel}</g>`;
    }
    for(const [id,k] of [['cocoa',.81],['mandarin',.76],['book',.83]]) {
      const prop=container.querySelector('.story-'+id);
      if(jewel && near) prop.setAttribute('transform',`translate(400 288) scale(${k}) translate(-400 -286)`);
      else prop.removeAttribute('transform');
    }
  }
  function apply(container = node, config = outfit) {
    if (!container || !config) return;
    const {hat,coat,scarf,eyes,neck,item,a} = config;
    Object.assign(container.dataset,{hat,coat,scarf,eyes,neck,item,fit:'244'});
    container.querySelector('.story-paw-right').setAttribute('d',pawPose[item] || pawPose.rest);
    setLayer(container, 'hat',!['none','santa','beanie','panama','nightcap'].includes(hat) ? 'hat-' + hat : null,hatFit[hat]);
    setLayer(container, 'eyes',eyes === 'round' ? 'glasses' : eyes !== 'none' ? 'eyes-' + eyes : null,frameFit[eyes]);
    setLayer(container, 'scarf',!['none','snood','bandana'].includes(scarf) ? 'scarf-' + scarf : null);
    fitNeck(container,neck,item);
    setLayer(container, 'balloon',item === 'balloon' ? 'item-balloon' : null,itemTransforms.balloon);
    setLayer(container, 'item',item === 'candycane' ? 'item-candycane' : null,itemTransforms.candycane);
    setLayer(container, 'bow',hat === 'none' && a.bow ? 'bow' : null);
    setLayer(container, 'flower',hat === 'none' && a.flower ? 'flower' : null);
    const patch = coat !== 'none' || neck !== 'none' || scarf === 'snood';
    const visibleHeart = a.heart && !['book','mandarin','cocoa'].includes(item) && scarf !== 'bandana';
    setLayer(container, 'heart',visibleHeart ? 'heart' : null,
      patch ? 'translate(358 194) scale(.7 .77)' : layerTransforms.heart);
  }

  let portraitNumber = 0;
  function portrait(config, style, night) {
    const prefix = 'wardrobe-' + (++portraitNumber) + '-';
    const tall = ['umbrella', 'balloon'].includes(config.item);
    const wide = ['suitcase', 'skis', 'snowboard'].includes(config.item);
    const viewBox = tall ? '303 53 254 254' : wide ? '319 97 208 205' : '304 97 192 205';
    const template = document.createElement('template');
    template.innerHTML = `<svg class="bear story-portrait" viewBox="${viewBox}" aria-hidden="true"
      data-portrait-light="${night ? 'night' : 'day'}" style="${style}"><defs>${bearDefs(prefix)}</defs>${bearArt(prefix)}</svg>`;
    const svg = template.content.firstElementChild;
    apply(svg, config);
    return svg.outerHTML;
  }

  function mount(anchor, openLetter) {
    const region = document.createElement('section');
    region.className = 'story-scene';
    region.setAttribute('aria-label','Зимнее окошко');
    region.innerHTML = '<div class="story-dialog-slot"></div><div class="story-art">' + scene +
      '<button class="story-hit story-hit-cat" type="button" aria-label="Погладить котика"></button>' +
      '<button class="story-hit story-hit-bear" type="button" data-act="bear-tap" aria-label="Поговорить с мишкой"></button>' +
      '<button class="story-hit story-hit-letter" type="button" aria-label="Открыть письмо от мишки"></button></div>';
    anchor.insertAdjacentElement('afterend',region);
    node = region;
    const bubble = anchor.querySelector('#bearBubble');
    previousBubble = {bubble,anchor};
    region.querySelector('.story-dialog-slot').append(bubble);
    apply();
    refreshMail();
    region.querySelector('.story-hit-cat').onclick = () => {
      region.classList.add('petted');
      clearTimeout(petTimer);
      petTimer = setTimeout(() => region.classList.remove('petted'),2400);
    };
    region.querySelector('.story-hit-letter').onclick = openLetter;
  }

  function unmount() {
    clearTimeout(petTimer);
    if (previousBubble) previousBubble.anchor.append(previousBubble.bubble);
    previousBubble = null;
    node?.remove();
    node = null;
  }


  function dress(config) {
    outfit = config;
    apply();
  }

  function hug() {
    if (!node) return;
    const reaction = node.querySelector('.story-reaction');
    reaction.innerHTML = Array.from({length:8},(_,index) => {
      const angle = index * Math.PI / 4;
      return '<path style="--dx:' + (Math.cos(angle)*96).toFixed(1) + 'px;--dy:' +
        (Math.sin(angle)*73).toFixed(1) + 'px;animation-delay:' + index * 16 +
        'ms" d="M398 193c-15-9-6-20 1-12 8-8 17 2-1 12Z"/>';
    }).join('');
  }
  window.PorciaStory = {mount, unmount, dress, portrait, hug, openMail, refreshMail, mailReady};
})();
