/** What the switch does without the page's script: it changes the page's state, and nothing remembers it. */
export const toggleSky = () => {
  const { dataset } = document.documentElement
  dataset.sky = dataset.sky === 'night' ? 'day' : 'night'
}
