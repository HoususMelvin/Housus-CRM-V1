"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";

// "How we help": three minimal luxury vector crests in the brand palette (Rich Mahogany, Oxblood, Taupe).
// On scroll each crest draws its outer rings from 12 o'clock, fades in the Canela typography, and settles its motif.
const LUXURY_EASE = [0.22, 1, 0.36, 1] as const;

const ringDraw: Variants = {
  hidden: { pathLength: 0, opacity: 0 },
  shown: (delay: number) => ({
    pathLength: 1,
    opacity: 1,
    transition: {
      pathLength: { delay, duration: 0.9, ease: LUXURY_EASE },
      opacity: { delay, duration: 0.2 },
    },
  }),
};

const fadeSettle: Variants = {
  hidden: { opacity: 0, scale: 0.97 },
  shown: (delay: number) => ({
    opacity: 1,
    scale: 1,
    transition: { delay, duration: 0.65, ease: LUXURY_EASE },
  }),
};

const motifRise: Variants = {
  hidden: { opacity: 0, y: 8, scale: 0.97 },
  shown: (delay: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { delay, duration: 0.7, ease: LUXURY_EASE },
  }),
};

const sealPress: Variants = {
  hidden: { opacity: 0, scale: 1.12 },
  shown: (delay: number) => ({
    opacity: 1,
    scale: 1,
    transition: { delay, duration: 0.5, ease: LUXURY_EASE },
  }),
};

type ServiceItem = {
  kind: "buy" | "sell" | "manage";
  title: string;
  body: string;
  cta: { label: string; href: string };
};

// Simplified circular crest for Buy, adapted from Housus-Holdings-Luxury-Emblem.svg:
// keeps the brand palette (Rich Mahogany, Oxblood, Taupe) with two clean rings and an open-linework key.
const KEY_CREST_PATH = "M5240 27185 c-8 -2 -48 -9 -89 -15 -141 -23 -305 -99 -397 -182 -59 -55 -83 -59 -106 -20 -54 92 -164 157 -251 150 -98 -8 -157 -46 -301 -190 -333 -333 -559 -498 -936 -684 -61 -30 -131 -59 -260 -106 -64 -23 -240 -99 -255 -109 -5 -3 -73 -39 -150 -79 -232 -120 -465 -282 -675 -470 -258 -230 -476 -492 -647 -775 -145 -240 -189 -329 -299 -607 -91 -231 -137 -384 -179 -598 -15 -74 -33 -165 -41 -202 -8 -37 -14 -85 -14 -108 0 -70 -11 -80 -89 -80 -113 0 -236 -56 -295 -133 -40 -53 -86 -137 -86 -157 0 -13 27 -33 92 -69 139 -77 157 -88 237 -149 275 -211 456 -549 501 -937 23 -199 61 -357 146 -610 70 -206 107 -290 213 -473 186 -325 455 -597 745 -757 65 -36 124 -65 130 -65 6 0 23 -8 36 -17 14 -10 41 -24 60 -31 170 -63 314 -101 490 -128 162 -26 597 -26 795 -1 324 41 472 76 889 208 42 13 73 11 80 -6 3 -8 5 -306 6 -663 0 -540 -2 -651 -14 -667 -11 -15 -28 -20 -89 -22 -90 -4 -150 -27 -201 -77 -76 -77 -102 -176 -72 -280 32 -110 145 -186 277 -186 100 0 97 4 98 -176 1 -89 -4 -164 -9 -175 -10 -18 -23 -19 -190 -19 -174 0 -179 -1 -194 -22 -24 -34 -24 -722 0 -756 15 -21 21 -22 193 -22 131 0 181 -3 189 -13 12 -15 16 -316 4 -335 -6 -8 -42 -15 -98 -19 -143 -9 -231 -70 -269 -183 -49 -147 28 -296 175 -340 37 -11 92 -20 122 -20 30 0 59 -5 66 -12 18 -18 15 -94 -4 -112 -11 -11 -34 -16 -78 -16 -121 0 -210 -48 -262 -142 -25 -46 -29 -63 -29 -133 0 -70 4 -86 29 -128 56 -93 132 -133 270 -140 44 -3 71 -9 77 -18 13 -21 9 -287 -5 -298 -6 -5 -29 -12 -51 -15 -116 -19 -205 -118 -205 -226 0 -42 7 -67 29 -106 37 -64 82 -98 157 -119 32 -10 65 -22 72 -27 18 -15 17 -587 -1 -611 -7 -10 -34 -21 -65 -26 -35 -5 -65 -18 -90 -38 -99 -80 -128 -183 -78 -281 35 -69 100 -118 169 -127 28 -4 58 -12 65 -17 18 -15 18 -5111 -1 -5126 -7 -6 -34 -16 -61 -22 -65 -14 -97 -32 -136 -76 -66 -75 -78 -159 -36 -242 36 -70 75 -102 163 -132 l78 -26 3 -299 c2 -296 2 -300 -19 -318 -12 -9 -38 -17 -58 -17 -46 -1 -120 -53 -158 -113 -24 -36 -28 -52 -28 -112 0 -60 4 -77 29 -116 34 -54 93 -96 145 -104 20 -3 47 -11 61 -18 l25 -13 5 -3111 5 -3111 25 -27 c14 -15 44 -36 68 -46 41 -18 77 -19 592 -19 515 0 551 1 592 19 24 10 54 31 68 46 25 26 25 28 31 269 4 188 8 247 20 262 28 40 117 112 200 161 75 45 216 113 234 113 4 0 21 6 38 14 18 8 48 21 67 29 52 22 115 81 139 130 16 33 21 63 21 123 0 73 -3 85 -30 126 -52 78 -70 82 -393 88 -232 4 -279 7 -288 20 -12 20 -10 385 3 428 6 22 27 45 61 70 96 70 191 110 357 150 192 46 255 52 554 52 268 0 289 -1 326 -20 59 -30 55 -58 -17 -129 -61 -60 -138 -150 -165 -192 -24 -38 -48 -126 -48 -179 0 -110 58 -239 140 -313 94 -85 203 -126 450 -171 376 -68 975 -105 1255 -77 263 27 414 92 482 209 l28 47 0 1570 0 1570 -28 48 c-50 85 -128 130 -315 180 l-117 31 -355 0 c-286 0 -375 -3 -455 -16 -55 -9 -127 -20 -160 -23 -101 -10 -333 -45 -464 -71 -155 -30 -235 -67 -318 -147 -75 -71 -106 -121 -127 -204 -21 -80 -20 -138 2 -210 27 -83 49 -116 158 -225 81 -82 95 -101 92 -125 -2 -20 -13 -33 -38 -46 -32 -16 -62 -18 -360 -14 -330 4 -420 12 -565 54 -27 7 -63 18 -80 22 -90 26 -263 130 -287 174 -17 30 -24 327 -9 355 11 20 20 21 299 24 285 3 289 3 323 27 19 13 45 38 59 54 23 29 25 39 25 132 0 97 -1 101 -34 148 -33 49 -139 127 -172 127 -20 0 -193 78 -279 125 -97 54 -203 144 -217 186 -9 25 -12 202 -12 660 -1 706 -8 651 78 662 67 8 120 51 159 126 17 35 32 78 32 96 0 18 -15 61 -32 96 -26 50 -44 71 -83 96 -29 20 -63 33 -81 33 -18 0 -41 8 -53 17 -21 18 -21 22 -19 318 l3 299 72 26 c90 32 124 57 158 117 42 75 44 127 6 200 -37 74 -75 105 -156 128 -33 10 -66 22 -72 27 -10 8 -13 533 -13 2562 0 1403 4 2556 8 2562 4 6 28 14 55 17 85 12 138 52 183 139 33 64 30 110 -9 183 -37 70 -101 119 -166 128 -74 10 -71 -5 -71 327 0 226 3 300 13 308 6 5 38 17 70 26 100 29 187 134 187 226 -1 102 -94 205 -205 225 -22 4 -45 12 -52 17 -14 11 -18 276 -4 297 6 10 31 15 72 17 111 5 171 27 229 86 104 103 96 288 -16 387 -53 46 -126 71 -210 71 -71 0 -84 11 -84 70 0 57 14 70 76 70 179 0 307 113 307 269 0 81 -25 142 -78 196 -52 51 -104 71 -204 79 -51 3 -88 11 -93 18 -12 19 -8 320 4 335 8 10 56 13 180 13 98 0 178 4 189 10 18 10 19 25 19 381 0 236 -4 377 -10 390 -10 18 -23 19 -190 19 -167 0 -180 1 -190 19 -5 11 -10 86 -9 175 1 180 -1 176 96 176 71 0 134 23 192 68 55 45 75 78 91 152 11 53 10 65 -9 127 -36 122 -131 191 -270 196 -40 2 -76 8 -83 15 -10 10 -14 159 -15 665 -2 359 0 660 3 670 6 19 35 22 80 8 416 -132 565 -167 889 -208 197 -25 632 -25 795 1 175 27 320 65 490 128 19 7 46 21 60 31 13 9 30 17 36 17 6 0 65 29 130 65 290 160 559 433 745 757 106 183 143 267 213 473 85 253 123 411 146 610 45 388 226 726 501 937 80 61 98 72 237 149 65 36 92 56 92 69 0 20 -46 104 -86 157 -59 77 -182 133 -295 133 -78 0 -89 10 -89 80 0 23 -6 71 -14 108 -8 37 -26 128 -41 202 -42 214 -88 367 -179 598 -110 278 -154 367 -299 607 -171 283 -389 545 -647 775 -210 188 -443 350 -675 470 -77 40 -144 76 -150 79 -15 10 -191 86 -255 109 -129 47 -199 76 -260 106 -377 186 -603 351 -936 684 -144 144 -203 182 -301 190 -87 7 -197 -58 -251 -150 -23 -39 -47 -35 -106 20 -86 78 -230 147 -366 176 -71 15 -176 26 -200 21z m115 -499 c88 -23 163 -83 216 -171 21 -35 24 -52 24 -135 0 -84 -3 -101 -27 -146 -31 -58 -90 -113 -157 -146 -37 -18 -63 -23 -131 -23 -68 0 -94 5 -131 23 -67 33 -126 88 -157 146 -24 45 -27 62 -27 146 0 83 3 100 24 135 52 86 128 148 211 171 60 16 95 16 155 0z m-804 -651 c15 -27 35 -63 45 -80 47 -84 157 -197 251 -259 97 -64 308 -126 432 -126 132 0 327 57 438 129 69 44 176 149 217 212 16 24 37 55 46 69 9 14 25 42 35 63 28 61 39 61 115 3 125 -96 248 -174 463 -294 99 -55 403 -172 510 -196 49 -11 34 -29 -53 -65 -107 -45 -249 -121 -386 -207 -166 -105 -203 -132 -342 -249 -217 -183 -361 -357 -455 -550 -35 -71 -75 -163 -88 -204 -13 -40 -29 -75 -35 -78 -5 -2 -109 95 -229 217 -120 121 -226 220 -235 220 -9 0 -115 -99 -235 -220 -120 -122 -224 -219 -229 -217 -6 3 -22 38 -35 78 -13 41 -53 133 -88 204 -94 193 -238 367 -455 550 -139 117 -176 144 -342 249 -137 86 -279 162 -386 207 -87 36 -102 54 -52 65 106 24 410 141 509 196 223 124 447 268 503 324 25 25 51 12 81 -41z m-1251 -1189 c167 -30 406 -105 504 -159 99 -54 199 -135 290 -233 139 -152 214 -417 186 -657 -27 -238 -111 -391 -250 -456 -48 -23 -68 -26 -160 -26 -94 0 -114 3 -180 30 -141 56 -254 204 -309 405 -12 41 -28 80 -36 86 -33 25 -197 -14 -264 -63 -48 -35 -104 -107 -138 -179 -27 -57 -28 -65 -28 -219 0 -171 1 -174 67 -300 65 -123 182 -237 309 -304 128 -66 236 -95 407 -107 61 -4 92 -11 92 -18 0 -7 -15 -30 -33 -52 -48 -57 -64 -85 -92 -160 -33 -87 -35 -226 -5 -293 11 -24 20 -47 20 -53 0 -17 67 -113 106 -151 21 -21 58 -47 81 -58 24 -11 45 -24 48 -29 3 -4 20 -11 39 -14 58 -11 64 -30 23 -75 -49 -54 -102 -154 -122 -233 -21 -79 -16 -177 12 -248 24 -63 92 -166 146 -224 52 -55 62 -54 92 12 37 82 99 161 145 185 51 28 145 57 184 57 41 0 130 -38 159 -68 104 -109 115 -421 22 -602 -77 -150 -256 -292 -455 -362 -227 -80 -344 -99 -630 -105 -205 -4 -253 -2 -380 17 -80 11 -165 27 -190 35 -25 8 -90 28 -145 45 -206 63 -406 186 -558 343 -117 121 -233 332 -276 501 -21 80 -22 107 -18 240 5 169 17 214 83 326 56 97 192 226 286 274 43 22 80 46 83 54 3 8 -1 39 -10 68 -28 98 -131 176 -295 226 -68 20 -96 23 -287 23 -125 0 -216 4 -221 10 -5 6 -5 55 1 115 12 126 -2 290 -32 365 -58 150 -125 220 -263 274 -25 9 -28 16 -28 53 0 24 7 68 16 98 8 30 20 73 25 95 5 22 16 54 23 70 8 17 17 46 21 65 4 19 11 40 15 45 4 6 11 21 15 35 12 44 97 253 122 304 40 78 162 274 222 356 124 169 351 370 525 465 137 75 303 132 501 170 101 20 146 23 280 21 95 -2 198 -10 255 -20z m4485 0 c205 -38 369 -93 511 -171 174 -95 401 -296 525 -465 60 -82 182 -278 222 -356 87 -173 237 -624 237 -712 0 -37 -3 -44 -27 -53 -67 -26 -117 -57 -156 -95 -47 -46 -111 -165 -126 -236 -17 -74 -23 -235 -13 -328 5 -50 6 -89 0 -95 -5 -6 -96 -10 -221 -10 -191 0 -219 -3 -287 -23 -164 -50 -267 -128 -295 -226 -9 -29 -13 -59 -10 -67 3 -8 35 -30 72 -49 124 -64 229 -164 304 -291 59 -100 71 -150 76 -315 4 -133 3 -160 -18 -240 -34 -136 -109 -285 -219 -438 -36 -50 -82 -94 -190 -180 -132 -106 -266 -177 -425 -226 -55 -17 -120 -37 -145 -45 -25 -8 -110 -24 -190 -35 -127 -19 -175 -21 -380 -17 -286 6 -403 25 -630 105 -199 70 -378 212 -455 362 -74 143 -85 385 -24 527 28 65 63 99 126 123 65 24 88 25 161 4 123 -36 165 -71 231 -195 23 -43 47 -81 52 -85 24 -14 165 171 202 266 28 71 33 169 12 248 -20 79 -73 179 -122 233 -41 45 -35 64 23 75 19 3 36 10 39 14 3 5 25 18 49 29 83 41 160 136 204 254 32 86 31 211 -3 301 -28 75 -44 103 -92 160 -18 22 -33 45 -33 52 0 7 31 14 93 18 170 12 278 41 406 107 127 67 244 181 309 304 66 126 67 129 67 300 0 154 -1 162 -28 219 -34 72 -90 144 -138 179 -67 49 -231 88 -264 63 -8 -6 -24 -45 -36 -86 -55 -201 -168 -349 -309 -405 -66 -27 -86 -30 -180 -30 -92 0 -112 3 -160 26 -139 65 -223 218 -250 456 -28 240 47 505 186 657 154 167 297 255 524 324 135 41 178 51 275 67 54 9 101 18 104 20 2 3 68 5 145 5 106 0 173 -6 271 -24z m-2363 -785 c70 -71 128 -133 128 -138 0 -19 -251 -258 -270 -258 -19 0 -270 239 -270 258 0 15 254 267 269 267 8 0 72 -58 143 -129z m-372 -646 c118 -118 222 -215 230 -215 8 0 112 97 230 215 118 118 220 215 226 215 14 0 24 -23 24 -56 0 -56 80 -305 131 -407 78 -155 221 -310 362 -391 26 -15 47 -31 47 -35 0 -5 -29 -23 -65 -40 -126 -63 -220 -191 -246 -339 -24 -138 20 -295 109 -394 25 -28 32 -42 24 -50 -6 -6 -52 -17 -104 -24 -119 -18 -196 -45 -281 -102 -134 -89 -252 -252 -324 -447 l-19 -50 -114 0 -114 0 -19 50 c-71 192 -190 358 -324 448 -82 55 -158 82 -281 101 -52 7 -98 18 -104 24 -8 8 -1 22 24 50 200 221 128 602 -137 733 -36 17 -65 35 -65 40 0 4 21 20 48 35 140 81 283 236 361 391 51 102 131 351 131 407 0 33 10 56 24 56 6 0 108 -97 226 -215z m3538 -19091 c112 -32 183 -85 225 -167 42 -85 36 -98 -54 -111 -70 -10 -138 -60 -171 -126 -24 -50 -27 -66 -28 -162 0 -117 16 -178 66 -244 30 -39 140 -114 167 -114 10 0 29 -11 43 -25 l25 -25 -1 -332 c-1 -268 -4 -337 -16 -355 -7 -12 -41 -32 -74 -44 -80 -29 -158 -106 -188 -184 -18 -45 -22 -78 -22 -164 0 -95 3 -113 26 -159 32 -65 96 -116 167 -132 103 -25 107 -36 45 -130 -50 -75 -98 -111 -188 -142 -58 -20 -84 -22 -250 -21 -224 1 -447 30 -546 69 -73 30 -114 71 -114 116 0 90 87 163 259 218 93 30 166 86 201 155 34 69 36 209 3 270 -78 146 -329 266 -603 289 -144 12 -377 8 -605 -9 -259 -19 -429 -11 -560 26 -132 38 -175 85 -175 193 0 104 46 156 178 199 63 20 85 22 342 21 151 0 381 -4 510 -8 194 -7 257 -6 360 8 216 28 384 94 481 190 62 61 90 119 96 200 6 73 -7 126 -46 187 -37 59 -95 98 -207 138 -151 55 -216 105 -230 176 -14 77 38 125 179 164 164 46 593 67 705 35z";

const MONOGRAM_PATH = "M0 3360 l0 -3310 2718 0 c2101 0 2721 3 2730 12 9 9 12 756 12 3300 0 3240 0 3287 -19 3298 -14 7 -881 10 -2730 10 l-2711 0 0 -3310z m1807 3004 c46 -13 103 -159 124 -314 15 -121 24 -978 10 -1000 -9 -13 -113 -15 -822 -18 -619 -2 -815 0 -826 10 -12 10 -14 88 -11 532 3 462 6 526 21 565 9 24 17 52 17 63 0 29 57 146 77 157 19 11 1370 16 1410 5z m1723 -9 c10 -12 4 -19 -35 -42 -213 -125 -459 -405 -588 -668 -16 -33 -35 -73 -43 -88 -15 -30 -50 -135 -77 -227 -44 -151 -71 -498 -48 -605 5 -22 12 -70 16 -108 4 -38 13 -74 22 -82 12 -12 48 -15 192 -15 214 0 216 1 201 79 -5 29 -10 155 -10 278 0 240 20 428 60 563 53 179 72 231 104 295 20 39 36 75 36 81 0 15 82 136 150 222 60 75 212 212 267 241 17 9 62 32 99 51 l69 35 421 0 421 0 59 -28 c91 -44 117 -59 145 -81 15 -12 39 -30 54 -41 52 -37 100 -77 107 -88 10 -16 10 -2365 0 -2371 -4 -2 -55 6 -112 18 -253 56 -281 60 -504 64 -194 4 -233 1 -340 -18 -67 -12 -142 -30 -168 -41 -26 -10 -53 -19 -61 -19 -34 0 -254 -121 -272 -150 -15 -25 -50 -5 -126 72 -44 46 -102 117 -130 158 -27 41 -54 81 -60 88 -20 24 -44 9 -52 -33 -5 -22 -17 -76 -28 -120 -29 -121 -28 -125 39 -181 75 -64 80 -68 228 -161 61 -38 125 -73 136 -73 8 0 30 -9 51 -20 20 -11 43 -20 50 -20 7 0 28 -8 47 -18 31 -16 99 -33 285 -73 97 -20 329 -23 418 -5 42 9 92 16 112 16 19 0 63 9 97 20 35 11 95 30 133 42 39 12 77 27 85 34 43 32 70 27 99 -19 11 -18 34 -51 51 -75 l30 -43 -2 -596 c-2 -442 -6 -597 -15 -600 -6 -2 -19 4 -30 15 -10 10 -25 22 -33 26 -8 3 -35 19 -60 36 -41 26 -90 53 -240 129 -55 28 -121 59 -215 101 -66 30 -268 125 -325 153 -50 25 -192 108 -200 117 -3 3 -29 23 -58 44 -65 47 -157 156 -194 228 -50 98 -68 180 -68 304 l0 114 -27 6 c-30 7 -96 35 -155 65 l-37 19 -15 -22 c-56 -89 -99 -415 -66 -502 5 -15 14 -53 19 -85 13 -79 82 -221 149 -306 95 -119 169 -182 357 -300 50 -32 274 -146 400 -205 178 -82 394 -193 463 -238 147 -94 276 -227 325 -334 l27 -57 0 -288 -1 -288 -27 -46 c-84 -141 -132 -187 -279 -259 -34 -16 -68 -30 -76 -30 -8 0 -32 -8 -53 -18 -56 -25 -476 -26 -544 0 -25 9 -58 19 -75 23 -38 8 -168 72 -222 108 -84 56 -203 173 -279 275 -24 31 -52 69 -64 84 -11 14 -32 48 -46 75 -15 26 -37 66 -50 88 -13 22 -37 68 -53 103 -25 52 -34 62 -55 62 -14 0 -28 -4 -31 -10 -7 -11 9 -173 36 -357 10 -73 19 -149 19 -170 0 -21 9 -94 21 -162 11 -68 18 -130 15 -137 -4 -12 -116 -14 -656 -14 -625 0 -651 1 -669 19 -10 10 -22 37 -26 59 -4 23 -17 69 -29 104 -20 58 -28 75 -64 133 -6 11 -19 34 -28 50 -56 100 -268 288 -419 371 -11 6 -54 30 -95 52 -94 52 -194 101 -355 172 -145 64 -422 206 -491 252 -82 55 -229 196 -240 232 -4 11 -16 33 -28 49 -20 27 -21 40 -21 280 0 249 0 252 24 292 73 119 172 190 336 241 49 16 92 19 235 19 184 0 252 -11 345 -56 22 -10 43 -19 48 -19 4 0 26 -12 50 -27 174 -114 308 -280 434 -536 38 -78 62 -99 88 -77 17 14 13 70 -16 255 -10 66 -19 138 -19 160 0 22 -7 78 -15 125 -8 47 -18 112 -22 144 -5 37 -14 62 -23 66 -35 16 -118 42 -163 50 -27 5 -78 16 -115 24 -37 8 -88 18 -114 21 -34 4 -51 12 -59 26 -7 14 -9 192 -6 567 4 512 5 553 25 647 24 112 35 143 98 268 48 96 52 112 28 121 -9 3 -162 6 -340 6 -294 0 -325 -2 -331 -17 -4 -9 0 -28 8 -42 79 -138 112 -223 140 -356 6 -29 13 -908 9 -1167 0 -13 -8 -18 -28 -18 -16 0 -71 -9 -123 -20 -52 -11 -108 -20 -124 -20 -17 0 -68 -14 -115 -31 -47 -17 -101 -36 -120 -42 -19 -7 -52 -23 -73 -35 -68 -43 -67 -49 -67 298 0 196 4 319 10 331 9 16 22 19 85 19 72 0 75 1 75 24 0 13 -8 34 -18 47 -27 36 -102 196 -102 218 0 10 -8 38 -17 62 -15 39 -18 105 -21 611 -2 317 1 574 5 583 8 14 92 16 823 15 544 0 818 -4 825 -11 6 -6 10 -175 10 -492 0 -647 -11 -733 -119 -939 -25 -48 -46 -94 -46 -102 0 -13 45 -16 335 -18 184 -2 340 -1 345 0 16 6 12 30 -13 70 -76 121 -115 234 -133 387 -17 151 -21 2056 -4 2225 17 161 71 322 115 340 11 5 261 9 556 9 460 1 538 -1 549 -14z m1100 -2699 c41 -14 95 -36 120 -48 69 -35 160 -98 160 -112 0 -10 -28 -27 -120 -70 -19 -8 -80 -28 -135 -42 -91 -24 -117 -26 -290 -26 -147 0 -202 4 -245 16 -30 10 -73 21 -95 26 -52 11 -167 63 -183 82 -10 13 -3 22 45 60 59 45 124 83 199 113 61 25 163 34 324 30 121 -3 157 -8 220 -29z m-4310 -2431 c24 -29 324 -197 481 -269 175 -80 471 -229 497 -250 15 -12 59 -43 97 -69 100 -67 235 -221 235 -267 0 -20 -12 -20 -668 -20 -506 0 -671 3 -680 12 -9 9 -12 120 -12 438 0 235 3 430 7 433 11 12 30 8 43 -8z m4838 -847 c-3 -25 -34 -36 -51 -19 -14 14 9 41 35 41 14 0 19 -6 16 -22z M2765 4429 c-4 -5 13 -31 37 -57 25 -26 53 -61 64 -77 10 -17 34 -50 54 -75 19 -25 46 -70 59 -100 13 -30 30 -71 39 -90 29 -67 34 -191 39 -940 5 -743 -1 -947 -29 -1055 -5 -22 -16 -65 -23 -95 -20 -86 -90 -226 -149 -300 -106 -131 -232 -214 -396 -261 -79 -22 -101 -24 -305 -23 -183 1 -228 4 -265 18 -25 10 -59 21 -76 25 -28 8 -89 36 -167 77 -47 26 -157 135 -198 197 -43 65 -89 156 -89 178 0 8 -7 28 -16 44 -9 17 -22 71 -30 120 -8 50 -19 113 -24 140 -5 28 -9 95 -10 150 0 55 -4 105 -8 110 -29 43 -243 113 -307 101 -41 -8 -45 -22 -44 -151 1 -203 37 -416 89 -530 10 -22 29 -65 42 -95 20 -45 132 -201 158 -220 4 -3 31 -26 61 -52 30 -26 70 -57 90 -71 48 -32 225 -117 247 -117 9 -1 35 -8 57 -16 22 -9 76 -22 120 -29 44 -8 107 -19 140 -24 103 -18 319 -13 410 9 44 11 95 20 113 20 31 0 72 14 182 61 220 95 362 242 470 484 27 62 49 137 73 248 20 99 21 132 27 987 l6 885 26 90 c37 129 53 169 93 225 19 27 35 52 35 56 0 7 47 71 78 104 26 29 28 46 6 54 -29 11 -672 7 -679 -5z";

// Shared circular crest frame for service emblems so outer rings, Canela typography, and stars match identically.
function CrestFrame({
  label,
  delay = 0,
  children,
}: {
  label: string;
  delay?: number;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 400 400"
      fill="none"
      className="h-full w-full"
      role="img"
      aria-label={label}
      initial={reduce ? false : "hidden"}
      whileInView="shown"
      viewport={{ once: true, amount: 0.45 }}
    >
      <defs>
        <path id="crestTopArc" d="M 66,200 A 134,134 0 1,1 334,200" />
        <path id="crestBottomArc" d="M 43,200 A 157,157 0 0,0 357,200" />
      </defs>

      {/* Two clean concentric outer rings drawing smoothly from 12 o'clock */}
      <motion.circle
        cx="200"
        cy="200"
        r="188"
        stroke="#2E0F10"
        strokeWidth="4.2"
        transform="rotate(-90 200 200)"
        variants={ringDraw}
        custom={delay}
      />
      <motion.circle
        cx="200"
        cy="200"
        r="180"
        stroke="#B8A897"
        strokeWidth="1.5"
        transform="rotate(-90 200 200)"
        variants={ringDraw}
        custom={delay + 0.12}
      />

      {/* Circular serif typography & 9/3 o'clock diamond-star separators */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        variants={fadeSettle}
        custom={delay + 0.32}
      >
        <text
          fill="#2E0F10"
          fontFamily="var(--font-serif), Georgia, serif"
          fontSize="29"
          fontWeight="600"
          letterSpacing="3.8"
        >
          <textPath href="#crestTopArc" startOffset="50%" textAnchor="middle">
            HOUSUS REAL ESTATE
          </textPath>
        </text>
        <text
          fill="#2E0F10"
          fontFamily="var(--font-serif), Georgia, serif"
          fontSize="30"
          fontWeight="600"
          letterSpacing="3.8"
        >
          <textPath href="#crestBottomArc" startOffset="50%" textAnchor="middle">
            LUXURY RESIDENCES
          </textPath>
        </text>
        <path d="M 55,191 Q 57,198 64,200 Q 57,202 55,209 Q 53,202 46,200 Q 53,198 55,191 Z" fill="#4E1B23" />
        <path d="M 345,191 Q 347,198 354,200 Q 347,202 345,209 Q 343,202 336,200 Q 343,198 345,191 Z" fill="#4E1B23" />
      </motion.g>

      {children}
    </motion.svg>
  );
}

function BuyCrest({ delay = 0 }: { delay?: number }) {
  return (
    <CrestFrame label="Housus Real Estate Luxury Residences Buy Crest" delay={delay}>
      {/* Vectorized ornate key glides smoothly up into place */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        variants={motifRise}
        custom={delay + 0.44}
      >
        <g transform="translate(156.8, 312) scale(0.008187, -0.008187)" fill="#2E0F10">
          <path d={KEY_CREST_PATH} />
        </g>
      </motion.g>
    </CrestFrame>
  );
}

// Simplified vector crest for Sell: quill, wax-sealed envelope, ribbon tails, and laurel branches.
function SellCrest({ delay = 0.14 }: { delay?: number }) {
  return (
    <CrestFrame label="Housus Real Estate Luxury Residences Sell Crest" delay={delay}>
      <g transform="translate(200, 202)">
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          variants={motifRise}
          custom={delay + 0.42}
        >
          {/* Symmetrical laurel branches framing the lower envelope */}
        <g stroke="#2E0F10" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {/* Left stem & leaves */}
          <path d="M -18,74 Q -74,56 -88,-16" />
          {[
            [-40, 64, -22, 54],
            [-54, 53, -38, 42],
            [-67, 40, -52, 27],
            [-77, 24, -64, 10],
            [-83, 6, -73, -9],
            [-54, 67, -64, 79],
            [-69, 54, -81, 63],
            [-81, 38, -94, 44],
            [-88, 20, -101, 22],
            [-91, 2, -102, 0],
          ].map(([x1, y1, x2, y2], i) => (
            <path
              key={`ll-${i}`}
              d={`M ${x1},${y1} Q ${(x1 + x2) / 2 - 3},${(y1 + y2) / 2 - 4} ${x2},${y2} Q ${(x1 + x2) / 2 + 3},${(y1 + y2) / 2 + 4} ${x1},${y1} Z`}
              fill="#B8A897"
            />
          ))}
          {/* Right stem & leaves (mirrored) */}
          <path d="M 18,74 Q 74,56 88,-16" />
          {[
            [40, 64, 22, 54],
            [54, 53, 38, 42],
            [67, 40, 52, 27],
            [77, 24, 64, 10],
            [83, 6, 73, -9],
            [54, 67, 64, 79],
            [69, 54, 81, 63],
            [81, 38, 94, 44],
            [88, 20, 101, 22],
            [91, 2, 102, 0],
          ].map(([x1, y1, x2, y2], i) => (
            <path
              key={`lr-${i}`}
              d={`M ${x1},${y1} Q ${(x1 + x2) / 2 + 3},${(y1 + y2) / 2 - 4} ${x2},${y2} Q ${(x1 + x2) / 2 - 3},${(y1 + y2) / 2 + 4} ${x1},${y1} Z`}
              fill="#B8A897"
            />
          ))}
        </g>

        {/* Quill feather behind top-right of envelope */}
        <g transform="translate(26, -50) rotate(32)">
          <path d="M 0,24 L 0,-34" stroke="#2E0F10" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M 0,-34 C 12,-24 14,-4 4,14 L 0,14 C -10,-2 -10,-22 0,-34 Z"
            fill="#B8A897"
            stroke="#2E0F10"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M 0,-22 L 6,-16 M 0,-12 L 7,-6 M 0,-2 L 6,3 M 0,-18 L -6,-12 M 0,-8 L -6,-2" stroke="#2E0F10" strokeWidth="1.2" />
        </g>

        {/* Envelope body */}
        <rect x="-68" y="-34" width="136" height="84" rx="2" fill="#EFE6DA" stroke="#2E0F10" strokeWidth="2.6" />
        {/* Diagonal envelope folds */}
        <path d="M -68,-34 L 0,16 L 68,-34" stroke="#2E0F10" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M -68,50 L -22,6 M 68,50 L 22,6" stroke="#B8A897" strokeWidth="1.8" />

        {/* Vertical ribbon & swallowtail tails */}
        <rect x="-10" y="-34" width="20" height="40" fill="#B8A897" stroke="#2E0F10" strokeWidth="2" />
        <path
          d="M -6,22 L -28,74 L -15,67 L -6,78 L 0,24 Z"
          fill="#B8A897"
          stroke="#2E0F10"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M 6,22 L 28,74 L 15,67 L 6,78 L 0,24 Z"
          fill="#B8A897"
          stroke="#2E0F10"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        </motion.g>

        {/* Scalloped Oxblood wax seal presses into place */}
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          variants={sealPress}
          custom={delay + 0.68}
        >
          <path
            d="M 0,-26 C 7,-26 11,-22 16,-20 C 21,-18 25,-12 25,-6 C 25,0 28,5 25,11 C 22,17 18,22 12,24 C 6,26 2,29 -4,27 C -10,25 -17,24 -21,18 C -25,12 -28,6 -26,0 C -24,-6 -24,-13 -19,-18 C -14,-23 -7,-26 0,-26 Z"
            fill="#4E1B23"
            stroke="#2E0F10"
            strokeWidth="2.4"
          />
          <circle cx="0" cy="0" r="19" fill="#4E1B23" stroke="#B8A897" strokeWidth="1.5" />
          <g transform="translate(-10.5, 13) scale(0.0038, -0.0038)" fill="#EFE6DA">
            <path d={MONOGRAM_PATH} />
          </g>
        </motion.g>
      </g>
    </CrestFrame>
  );
}

// Simplified vector crest for Property Management: grand estate gate, pillars with urns, hanging lantern, and HOUSUS monogram.
function PropertyManagementCrest({ delay = 0.28 }: { delay?: number }) {
  return (
    <CrestFrame label="Housus Real Estate Luxury Residences Property Management Crest" delay={delay}>
      <g transform="translate(200, 206)">
        {/* Overhead wrought-iron arch draws cleanly */}
        <motion.path
          d="M -60,-46 C -48,-84 -18,-92 0,-100 C 18,-92 48,-84 60,-46"
          stroke="#2E0F10"
          strokeWidth="2.4"
          strokeLinecap="round"
          variants={ringDraw}
          custom={delay + 0.5}
        />
        <motion.path
          d="M -42,-70 C -36,-82 -22,-82 -20,-72 M 42,-70 C 36,-82 22,-82 20,-72"
          stroke="#B8A897"
          strokeWidth="1.6"
          strokeLinecap="round"
          variants={fadeSettle}
          custom={delay + 0.6}
        />
        {/* Finial tip & hanging lantern */}
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "top center" }}
          variants={fadeSettle}
          custom={delay + 0.72}
        >
          <path d="M 0,-108 L 4,-99 L 0,-94 L -4,-99 Z" fill="#4E1B23" stroke="#2E0F10" strokeWidth="1.2" />
          <line x1="0" y1="-94" x2="0" y2="-80" stroke="#2E0F10" strokeWidth="1.8" />
          <path d="M -11,-74 L 11,-74 L 8,-80 L -8,-80 Z" fill="#4E1B23" stroke="#2E0F10" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M -10,-74 L -7,-54 L 7,-54 L 10,-74 Z" fill="#EFE6DA" stroke="#2E0F10" strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="-3.5" y1="-74" x2="-2.5" y2="-54" stroke="#B8A897" strokeWidth="1.2" />
          <line x1="3.5" y1="-74" x2="2.5" y2="-54" stroke="#B8A897" strokeWidth="1.2" />
          <path d="M -5,-54 L 5,-54 L 0,-48 Z" fill="#2E0F10" />
        </motion.g>

        {/* Gate pillars, ironwork, and monogram plaque rise smoothly */}
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "bottom center" }}
          variants={motifRise}
          custom={delay + 0.42}
        >

        {/* Side low garden walls */}
        <path d="M -98,42 L -74,42 M 74,42 L 98,42" stroke="#2E0F10" strokeWidth="2.2" />
        <path d="M -96,12 L -74,12 M 74,12 L 96,12" stroke="#2E0F10" strokeWidth="1.8" />
        <path d="M -94,27 L -74,27 M 74,27 L 94,27" stroke="#B8A897" strokeWidth="1.2" />

        {/* Left & Right stone gate pillars */}
        {[-60, 60].map((px) => (
          <g key={px} transform={`translate(${px}, 0)`}>
            {/* Urn finial */}
            <path d="M -7,-46 L 7,-46 L 5,-51 L -5,-51 Z" fill="#2E0F10" />
            <ellipse cx="0" cy="-60" rx="8" ry="9" fill="#B8A897" stroke="#2E0F10" strokeWidth="1.8" />
            <path d="M -4,-69 L 4,-69 L 0,-75 Z" fill="#4E1B23" stroke="#2E0F10" strokeWidth="1.4" />
            {/* Pillar cap & base */}
            <rect x="-15" y="-46" width="30" height="6" rx="1" fill="#EFE6DA" stroke="#2E0F10" strokeWidth="2" />
            <rect x="-12" y="-40" width="24" height="78" fill="#EFE6DA" stroke="#2E0F10" strokeWidth="2.2" />
            <rect x="-7" y="-33" width="14" height="64" stroke="#B8A897" strokeWidth="1.4" />
            <circle cx="0" cy="-1" r="3" fill="#4E1B23" />
            <rect x="-15" y="38" width="30" height="6" rx="1" fill="#EFE6DA" stroke="#2E0F10" strokeWidth="2" />
          </g>
        ))}

        {/* Double wrought-iron gates */}
        <path d="M -48,-24 Q 0,-42 48,-24" stroke="#2E0F10" strokeWidth="2.4" />
        <line x1="-48" y1="42" x2="48" y2="42" stroke="#2E0F10" strokeWidth="2.6" />
        <line x1="-48" y1="24" x2="48" y2="24" stroke="#2E0F10" strokeWidth="1.8" />
        {[-40, -32, -24, -16, -8, 0, 8, 16, 24, 32, 40].map((gx) => (
          <line key={gx} x1={gx} y1="-26" x2={gx} y2="42" stroke="#2E0F10" strokeWidth="1.5" />
        ))}
        {/* Gate crest scrolls */}
        <path d="M 0,-36 L 0,-44 M -12,-33 C -8,-40 -2,-38 0,-33 C 2,-38 8,-40 12,-33" stroke="#4E1B23" strokeWidth="1.8" strokeLinecap="round" />

        {/* Central framed HOUSUS monogram plaque on the gate */}
        <rect x="-25" y="-20" width="50" height="58" fill="#EFE6DA" stroke="#2E0F10" strokeWidth="2.4" />
        <g transform="translate(-19, 31) scale(0.0068, -0.0068)" fill="#2E0F10">
          <path d={MONOGRAM_PATH} />
        </g>
        </motion.g>

      </g>
    </CrestFrame>
  );
}

const services: ServiceItem[] = [
  {
    kind: "buy",
    title: "Buy",
    body: "Tell us your budget. We find, view and negotiate, then hand you the keys.",
    cta: { label: "Browse properties", href: "/properties" },
  },
  {
    kind: "sell",
    title: "Sell",
    body: "Priced against recent sales and shown to buyers who are ready to move.",
    cta: { label: "Request a free valuation", href: "/?enquiry=valuation#contact" },
  },
  {
    kind: "manage",
    title: "Property Management",
    body: "Renovation, interior design, rental, marketing and asset disposal handled end to end.",
    cta: { label: "Talk to our team", href: "/?enquiry=manage#contact" },
  },
];

export function ServicesTabs() {
  return (
    <section id="services" className="section bg-paper">
      <div className="container-site">
        {/* Heading with the intro paragraph directly under it, left-aligned like the Team and Client stories sections.
            Full width (no half-width column or max-width), so on desktop the heading and the intro each sit on one line. */}
        <Reveal>
          <p className="eyebrow">How we help</p>
          <h2 className="mt-3 text-4xl leading-[1.05] lg:text-[56px]">Every move, handled end to end</h2>
          <p className="mt-5 text-lg text-muted">
            Buying your first home in KL, selling a property or managing your assets: one team looks after
            every step, from the first viewing to long-term care.
          </p>
        </Reveal>

        <RevealGroup className="mt-12 grid gap-12 md:grid-cols-3 md:gap-8 lg:mt-14 lg:gap-10">
          {services.map((service) => (
            <RevealItem key={service.title}>
              {/* Hover: the illustration lifts slightly; the link arrow nudges up-right. */}
              <Link
                href={service.cta.href}
                onClick={() => {
                  if (service.kind === "sell" || service.kind === "manage") {
                    window.dispatchEvent(
                      new CustomEvent("housus:contact-enquiry", {
                        detail: service.kind === "sell" ? "sell" : "manage",
                      }),
                    );
                  }
                }}
                className="group flex flex-col items-center text-center text-ink"
              >
                <div className="h-[172px] w-[172px] transition-transform duration-500 ease-out group-hover:-translate-y-1 lg:h-[204px] lg:w-[204px]">
                  {service.kind === "buy" && <BuyCrest />}
                  {service.kind === "sell" && <SellCrest />}
                  {service.kind === "manage" && <PropertyManagementCrest />}
                </div>
                <h3 className="mt-6 text-2xl leading-tight lg:text-[28px]">{service.title}</h3>
                <p className="mt-3 max-w-xs text-muted">{service.body}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 group-hover:underline">
                  {service.cta.label}
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
