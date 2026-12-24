import type { Me } from './me.type'

export const useMe = () => useState<Me | null>('me', () => null)
