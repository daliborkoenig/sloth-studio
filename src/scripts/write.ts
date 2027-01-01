/** Writes an attribute only when it is another one: the browser works everything out again even for the same text. */
export const write = (element: Element, name: string, value: string) => {
  if (element.getAttribute(name) !== value) {
    element.setAttribute(name, value)
  }
}
