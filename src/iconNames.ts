export const iconNames = [
  'flask', 'clock', 'people', 'wallet', 'moon',
  'chart', 'bus', 'note', 'target', 'bulb',
  'flag', 'flower', 'leaf', 'drop', 'calendar',
  'book', 'star', 'film', 'heart', 'phone',
] as const

export type IconName = typeof iconNames[number]
