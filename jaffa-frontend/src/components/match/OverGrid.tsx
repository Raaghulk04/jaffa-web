import { memo } from 'react'
import { deliveryDescription, deliverySymbol, initials } from '../../lib/cricket'
import type { InningsView } from '../../lib/cricket'
import { getTeam, teamStyle } from '../../lib/matches'

interface Props {
  innings: InningsView;
  selectedDelivery?: number;
  selectedOver?: number;
  plannedDeliveries?: number[];
  plannedOvers?: number[];
  busy: boolean;
  onDelivery: (index: number) => void;
  onOver: (index: number) => void;
}

export const OverGrid = memo(function OverGrid({ innings, selectedDelivery, selectedOver, plannedDeliveries = [], plannedOvers = [], busy, onDelivery, onOver }: Props) {
  const overCount = Math.max(20, ...innings.overs.map((over) => over.index + 1))
  return <div className="over-grid" aria-label="Historical overs" style={teamStyle(getTeam(innings.team))}>
    {Array.from({ length: overCount }, (_, index) => {
      const over = innings.overs.find((entry) => entry.index === index)
      if (!over) return <div className="over-box unplayed-over" key={index}><span className="over-number">OVER {index + 1}</span><p>Not played</p></div>
      const bowlers = [...new Set(over.deliveries.map(({ raw }) => raw.bowler))].join(' / ')
      const selected = selectedOver === index || plannedOvers.includes(index) || over.deliveries.some((delivery) => delivery.index === selectedDelivery || plannedDeliveries.includes(delivery.index))
      return <section className={`over-box${selected ? ' over-box-selected' : ''}`} key={index} aria-label={`Over ${index + 1}`}>
        <div className="over-box-header">
          <button className="over-number" disabled={busy} onClick={() => onOver(index)} aria-label={`Change bowler for over ${index + 1}`}>OVER {index + 1}</button>
          <button className="bowler-button" disabled={busy} onClick={() => onOver(index)} title={`Change bowler for over ${index + 1}: ${bowlers}`}>{bowlers} <span aria-hidden="true">⌄</span></button>
        </div>
        <div className="delivery-circles">
          {over.deliveries.map((delivery) => {
            const symbol = deliverySymbol(delivery.raw)
            const style = delivery.raw.wickets?.length ? ' wicket-ball' : !delivery.legal ? ' extra-ball' : delivery.raw.runs.batter >= 4 ? ' boundary-ball' : ''
            const label = `${delivery.label} · ${delivery.raw.bowler} to ${delivery.raw.batter} · ${deliveryDescription(delivery.raw)}${delivery.legal ? '' : ' · View only: wides and no-balls cannot be edited'}`
            return <button className={`delivery-button${style}${selectedDelivery === delivery.index ? ' selected-ball' : plannedDeliveries.includes(delivery.index) ? ' planned-ball' : ''}`} key={delivery.index}
              disabled={busy} aria-pressed={selectedDelivery === delivery.index} aria-label={label} title={label} onClick={() => onDelivery(delivery.index)}>
              <span className="delivery-circle">{symbol}</span><span className="batter-initials" aria-hidden="true">{initials(delivery.raw.batter)}</span>
            </button>
          })}
        </div>
        <div className="over-box-footer"><span>{over.runs} runs{over.wickets > 0 ? ` · ${over.wickets}W` : ''}</span><strong>{over.score}/{over.totalWickets}</strong></div>
      </section>
    })}
  </div>
})
