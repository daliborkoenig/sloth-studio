import { memo, useMemo } from 'react'

type Props = { id: string; still: string; lazy?: boolean }

/**
 * The element one sloth is drawn on. Its inside belongs to the scene alone (`startToon`), so React
 * gets it as text and never as elements. The text object must stay the same one: React writes the
 * inside again for a new object, which would wipe the sloth away.
 */
export const SlothScene = memo(({ id, still, lazy = false }: Props) => {
  const inside = useMemo(
    () => ({
      __html: `<noscript><img class="still" src="${still}" alt=""${lazy ? ' loading="lazy"' : ''}></noscript>`,
    }),
    [still, lazy],
  )
  return <div className="stage" id={id} aria-hidden="true" dangerouslySetInnerHTML={inside} />
})
SlothScene.displayName = 'SlothScene'
