import { useRef } from 'react'
import BuildingSequence from '../components/BuildingSequence'
import Hero from './Hero'
import Floors from './Floors'

// Hero and Floors share one building: the stage stays pinned behind both while they scroll over it,
// so the orbit starts with the first scroll and the building is shown only once.
export default function BuildingStory() {
  const section = useRef()
  const panel = useRef()
  return (
    <div className="relative bg-navy-950">
      <BuildingSequence sectionRef={section} panelRef={panel} />
      <div className="relative -mt-[calc(100svh-var(--nav-h))]">
        <Hero />
        <Floors sectionRef={section} panelRef={panel} />
      </div>
    </div>
  )
}
