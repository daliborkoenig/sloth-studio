import frame from '../../src/index.html?raw'

export const between = (start: string, end: string) => frame.split(start)[1]?.split(end)[0] ?? ''

// the script in the head of the page, which the scenes use
const head = document.createElement('script')
head.textContent = between('<script>', '</script>')
document.head.append(head)
