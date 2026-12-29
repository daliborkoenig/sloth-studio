type Props = { id: string; still: string; lazy?: boolean }

/**
 * The element one sloth is drawn on. Its inside belongs to the scene alone (`startScene`), so React gets
 * it as text and never as elements: it writes the inside again only when that text changes.
 */
export const SlothScene = ({ id, still, lazy = false }: Props) => (
  <div
    className="stage"
    id={id}
    aria-hidden="true"
    dangerouslySetInnerHTML={{
      __html: `<noscript><img class="still" src="${still}" alt=""${lazy ? ' loading="lazy"' : ''}></noscript>`,
    }}
  />
)
