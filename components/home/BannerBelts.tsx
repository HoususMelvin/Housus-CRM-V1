"use client";

import Image from "next/image";
import { Belt } from "@/components/ui/Belt";
import { G3Clip } from "@/components/ui/G3";
import h01 from "@assets/headshots/headshot-01.jpg";
import h02 from "@assets/headshots/headshot-02.jpg";
import h03 from "@assets/headshots/headshot-03.jpg";
import h04 from "@assets/headshots/headshot-04.jpg";
import h05 from "@assets/headshots/headshot-05.jpg";
import h06 from "@assets/headshots/headshot-06.jpg";
import h07 from "@assets/headshots/headshot-07.jpg";
import h08 from "@assets/headshots/headshot-08.jpg";
import h09 from "@assets/headshots/headshot-09.jpg";
import h10 from "@assets/headshots/headshot-10.jpg";
import h11 from "@assets/headshots/headshot-11.jpg";
import h12 from "@assets/headshots/headshot-12.jpg";
import h13 from "@assets/headshots/headshot-13.jpg";
import h14 from "@assets/headshots/headshot-14.jpg";
import h15 from "@assets/headshots/headshot-15.jpg";
import h16 from "@assets/headshots/headshot-16.jpg";
import h17 from "@assets/headshots/headshot-17.jpg";
import h18 from "@assets/headshots/headshot-18.jpg";
import h19 from "@assets/headshots/headshot-19.jpg";
import h20 from "@assets/headshots/headshot-20.jpg";
import h21 from "@assets/headshots/headshot-21.jpg";
import h22 from "@assets/headshots/headshot-22.jpg";
import h23 from "@assets/headshots/headshot-23.jpg";
import h24 from "@assets/headshots/headshot-24.jpg";
import h25 from "@assets/headshots/headshot-25.jpg";
import h26 from "@assets/headshots/headshot-26.jpg";
import h27 from "@assets/headshots/headshot-27.jpg";
import h28 from "@assets/headshots/headshot-28.jpg";
import h29 from "@assets/headshots/headshot-29.jpg";
import h30 from "@assets/headshots/headshot-30.jpg";

// PLACEHOLDER images: 30 stock headshots (i.pravatar.cc), until the client sends photos of their agents.
const photos = [h01, h02, h03, h04, h05, h06, h07, h08, h09, h10, h11, h12, h13, h14, h15, h16, h17, h18, h19, h20, h21, h22, h23, h24, h25, h26, h27, h28, h29, h30];
const PER_BELT = 15;

// Two rows of square tiles; two tiles plus one row gap equal the old three 3:2 rows plus two gaps, so the banner height matches the other pages. About 6 across on desktop, 4 on tablets, 3 on phones.
// Two conveyor belts in the page banner: top drifts right to left, bottom left to right.
export function BannerBelts() {
  return (
    <div className="flex flex-col gap-3 lg:gap-4">
      {[false, true].map((reverse, b) => (
        <Belt
          key={b}
          count={PER_BELT}
          reverse={reverse}
          pauseOnHover={false}
          arrows="none"
          fade="from-ink"
          gap={12}
          renderItem={(i, isCopy) => (
            <G3Clip radius={14} className="relative aspect-square w-[calc((100vw-24px)/3+6px)] shrink-0 overflow-hidden sm:w-[calc((100vw-36px)/4+6px)] lg:w-[calc((100vw-60px)/6+8px)]">
              <div aria-hidden={isCopy} className="relative h-full w-full">
                <Image src={photos[(b * PER_BELT + i) % photos.length]} alt="" fill sizes="(min-width: 1024px) 17vw, (min-width: 640px) 25vw, 33vw" className="object-cover" />
              </div>
            </G3Clip>
          )}
        />
      ))}
    </div>
  );
}
