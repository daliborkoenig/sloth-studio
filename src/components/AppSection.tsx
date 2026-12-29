import type { CSSProperties, ReactNode } from 'react'
import { SlothScene } from './SlothScene.tsx'

type Props = {
  /** The scene's id, which `start.ts` starts it by. */
  id: string
  still: string
  /** Which part of the forest is behind him, and how large. */
  at: string
  zoom: string
  heading: ReactNode
  status: ReactNode
  /** Drawn over the scene, beside the sloth. */
  over?: ReactNode
  children: ReactNode
}

type Forest = CSSProperties & Record<'--at' | '--zoom', string>

export const AppSection = ({ id, still, at, zoom, heading, status, over, children }: Props) => {
  const forest: Forest = { '--at': at, '--zoom': zoom }
  return (
    <section className="app">
      <div className="pic" style={forest}>
        <div className="wood" />
        <div className="wood n" />
        <SlothScene id={id} still={still} lazy />
        {over}
      </div>
      <div className="text">
        {heading}
        {children}
        <p className="when">{status}</p>
      </div>
    </section>
  )
}
