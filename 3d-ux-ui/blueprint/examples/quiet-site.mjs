// The website part for quiet-lamp.mjs. The brand is made up.
export default {
  site: { name: 'sola.example', url: 'https://sola.example', goal: 'Order a lamp', main: 'buy', planned: 1, pages: ['/', '/how', '/finishes', '/order', '/help'],
    example: 'A pale stone shelf at dawn, with one lamp on it. The light gets warmer at every stop.',
    brand: { accent: '#B8643C', dark: '#35302B', ink: '#35302B', font: 'Instrument Serif', weight: 400, energy: 'quiet', images: ['examples/quiet-lamp.jpg'],
      feel: 'Still, warm and exact. Cream space with one object in it, soft light from the side, thin serif words. It would never use cartoon shapes, bright signs, clutter or more than one color.' } },
  visitors: [
    { id: 'tired', name: 'Tired of alarms', wants: 'Know if it works', color: '#D59A72', route: ['home', 'how', 'buy'] },
    { id: 'gift', name: 'Buying a gift', wants: 'Pick a color', color: '#8FA7B5', route: ['home', 'finishes', 'buy'] },
    { id: 'owner', name: 'Owner', wants: 'Send it back or fix it', color: '#A5AD8C', route: ['home', 'help'] } ],
  stops: [
    { id: 'home', name: 'Start', pages: ['/'], question: 'What is this?', headline: 'A lamp that wakes you', shows: ['Light instead of an alarm'], action: { label: 'Order a lamp', href: '/order' } },
    { id: 'how', name: 'How it works', pages: ['/how'], question: 'Does it work?', headline: 'Four quiet parts', shows: ['Dome, light, motion sensor, battery'], action: { label: 'Order a lamp', href: '/order' } },
    { id: 'finishes', name: 'Finishes', pages: ['/finishes'], question: 'Which one fits my room?', headline: 'Chalk, clay, slate', shows: ['Three finishes'], action: { label: 'Order a lamp', href: '/order' } },
    { id: 'buy', name: 'Order', pages: ['/order'], question: 'How do I get one?', headline: 'Wake up with the sun', shows: ['100 nights to try it'], action: { label: 'Order a lamp', href: '/order' } },
    { id: 'help', name: 'Help', pages: ['/help'], question: 'What if I don\'t like it?', headline: '100 nights to try it', shows: ['Returns and care'], action: { label: 'Start a return', href: '/help' } } ]
}
