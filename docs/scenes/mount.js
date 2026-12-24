import { groups } from '../groups.js'
export function mount(i) {
  switch (groups[i]) {
    case 'soft':
      return import('./soft.js')
    case 'fresh':
      return import('./fresh.js')
    case 'snack':
      return import('./snack.js')
    case 'summer':
      return import('./summer.js')
    case 'store':
      return import('./store.js')
    case 'pop':
      return import('./pop.js')
    case 'cute':
      return import('./cute.js')
    case 'jelly':
      return import('./jelly.js')
    case 'bakery':
      return import('./bakery.js')
    case 'lagoon':
      return import('./lagoon.js')
    case 'candy':
      return import('./candy.js')
    case 'springs':
      return import('./springs.js')
    case 'pastry':
      return import('./pastry.js')
    case 'island':
      return import('./island.js')
    case 'friends':
      return import('./friends.js')
    case 'bistro':
      return import('./bistro.js')
    case 'orchard':
      return import('./orchard.js')
    case 'dreams':
      return import('./dreams.js')
    default:
      return Promise.resolve()
  }
}
