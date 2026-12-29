/** An element the page must have, of the kind the caller needs. */
export const find = <Kind extends Element>(
  within: ParentNode,
  selector: string,
  kind: new () => Kind,
) => {
  const found = within.querySelector(selector)
  if (!(found instanceof kind)) {
    throw new Error(`The page has no ${kind.name} "${selector}"`)
  }
  return found
}
