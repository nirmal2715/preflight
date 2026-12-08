import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

// The Preflight P on a full-bleed brick square; iOS rounds the corners itself.
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
<defs>
<radialGradient id="disc" cx=".62" cy=".22" r=".95"><stop offset="0" stop-color="#8a2f1d"/><stop offset=".55" stop-color="#5e1a10"/><stop offset="1" stop-color="#43110a"/></radialGradient>
<linearGradient id="stem" x1="0" y1="1" x2=".9" y2="0"><stop offset="0" stop-color="#d4593b"/><stop offset="1" stop-color="#8f3122"/></linearGradient>
</defs>
<rect width="1000" height="1000" fill="url(#disc)"/>
<g transform="translate(-229 100) scale(1.1832)">
<path fill="url(#stem)" d="M481 347C489 332 506 322 535 318L601 313C641 306 702 292 744 289C751 293 750 300 747 304C738 326 705 360 664 375L598 386C579 398 566 440 536 481L404 566C397 568 393 565 395 561Z"/>
<path fill="#f8f1e4" d="M359 104C365 141 386 171 422 178H719C760 180 779 213 777 246C774 300 727 367 666 388H747C829 378 884 302 883 228C882 151 830 104 762 103Z"/>
<path fill="#f8f1e4" d="M428 222H648C651 242 640 269 620 287H489C461 284 437 262 425 226Z"/>
</g>
</svg>`;

export default function AppleIcon() {
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`data:image/svg+xml,${encodeURIComponent(mark)}`} width={180} height={180} alt="" />
    ),
    size,
  );
}
