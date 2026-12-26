/** Plain line drawings beside a label. They never carry meaning on their own. */
const PATHS = {
  apply: 'M7 3h8l5 5v13H7zM15 3v5h5M11 12h6M11 16h6',
  track: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 21 21',
  correct: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5M13 20h7',
  papers: 'M4 6h6l2 2.5h8V19H4zM8 13h8',
  kendra: 'M4 10h16M5 10V20h14V10M3.5 10 5.5 5h13l2 5M10 20v-5h4v5',
  rights: 'M12 4v16M7 20h10M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5z',
  income: 'M3.5 7h17v11h-17zM12 10a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6.5 10v0M17.5 15v0',
  home: 'M3.5 11.5 12 4.5l8.5 7M6 10v10h12V10M10 20v-6h4v6',
  land: 'M12 20V10M12 13c-5 0-6-3-6-6 4 0 6 2 6 6zM12 11c0-4 2-6 6-6 0 4-2 6-6 6zM4 20h16',
  senior: 'M12 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM5 20c0-4.5 3-6.5 7-6.5s7 2 7 6.5z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1.5 1.5 0 0 1-1.5 1.5C11 20.500 3.500 13 3.500 5.500A1.500 1.500 0 0 1 5 4z',
}
export type IconName = keyof typeof PATHS
export const Icon = ({ name }: { name: IconName }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
