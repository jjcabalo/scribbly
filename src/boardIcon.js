import { BOARD_ICONS } from './constants'

export const boardIcon = (b) => (BOARD_ICONS.includes(b?.icon) ? b.icon : 'bulb')
