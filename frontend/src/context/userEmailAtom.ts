import { atom } from 'jotai'

export interface Email {
  email: string
}

export const emailAtom = atom<Email | null>(null)
