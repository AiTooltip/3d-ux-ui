// The website part for the example world next to it. The pizzeria is made up.
export default {
  site: { name: 'harborpizza.example', url: 'https://harborpizza.example', goal: 'Order from a location', main: 'order', planned: 1, pages: ['/', '/menu', '/order', '/locations', '/about'],
    example: 'A night market. The order counter is the stall with the longest line.', brand: { accent: '#C8232C', dark: '#2A1416', ink: '#2A1416', font: 'Archivo', weight: 800, energy: 'lively', images: ['examples/pizza-boat.jpg'],
      feel: 'Loud, warm and a bit cheeky. Red everywhere, thick letters, real mess of a busy kitchen. It would never look quiet, grey or expensive.' } },
  visitors: [
    { id: 'hungry', name: 'Hungry now', wants: 'A slice, near me, fast', color: '#FF8A5C', route: ['home', 'order'] },
    { id: 'curious', name: 'New here', wants: 'Who they are and where they are', color: '#7FD6C2', route: ['home', 'story', 'shops', 'order'] },
    { id: 'group', name: 'Ordering for a group', wants: 'What there is', color: '#B9A5FF', route: ['home', 'menu', 'order'] } ],
  stops: [
    { id: 'home', name: 'Start', pages: ['/'], question: 'What is this?', headline: 'Harbor Pizza', shows: ['Pizza by the river'], action: { label: 'Order now', href: '/order' } },
    { id: 'menu', name: 'Menu', pages: ['/menu'], question: 'What do you have?', headline: 'Menu', shows: ['Cheese, Pepperoni, Mushroom, Square'], action: { label: 'Order now', href: '/order' } },
    { id: 'order', name: 'Order now', pages: ['/order'], question: 'How do I get one now?', headline: 'Order', shows: ['Pick a shop and order'], action: { label: 'Order now', href: '/order' } },
    { id: 'shops', name: 'Find a shop', pages: ['/locations'], question: 'Which one is close to me?', headline: 'Locations', shows: ['11 shops'], action: { label: 'See all shops', href: '/locations' } },
    { id: 'story', name: 'Our story', pages: ['/about'], question: 'Who makes it?', headline: 'Our story', shows: ['Three generations'], action: { label: 'Read the story', href: '/about' } } ]
}
