import frame from '../../src/index.html?raw'

export const between = (start: string, end: string) => frame.split(start)[1]?.split(end)[0] ?? ''

// the script and the style in the head of the page, which the scenes use
for (const kind of ['script', 'style']) {
  const element = document.createElement(kind)
  element.textContent = between(`<${kind}>`, `</${kind}>`)
  document.head.append(element)
}
