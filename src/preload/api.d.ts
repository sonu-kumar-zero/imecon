import type { ImeconApi } from '../shared/types'

declare global {
  interface Window {
    imecon: ImeconApi
  }
}

export {}
