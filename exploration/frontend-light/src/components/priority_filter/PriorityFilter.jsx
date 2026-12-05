import { useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import './PriorityFilter.css'

const OBJECTS = [
  { id: 'person', labelKey: 'objPerson', icon: '🚶', default: 'high' },
  { id: 'stairs', labelKey: 'objStairs', icon: '🪜', default: 'high' },
  { id: 'chair', labelKey: 'objChair', icon: '🪑', default: 'high' },
  { id: 'door', labelKey: 'objDoor', icon: '🚪', default: 'high' },
  { id: 'table', labelKey: 'objTable', icon: '🪵', default: 'medium' },
  { id: 'couch', labelKey: 'objCouch', icon: '🛋️', default: 'medium' },
  { id: 'bed', labelKey: 'objBed', icon: '🛏️', default: 'medium' },
  { id: 'sink', labelKey: 'objSink', icon: '🚿', default: 'low' },
  { id: 'tv', labelKey: 'objTv', icon: '📺', default: 'low' },
  { id: 'other', labelKey: 'objOther', icon: '📦', default: 'low' },
]

const LEVELS = [
  { id: 'high', labelKey: 'levelHigh' },
  { id: 'medium', labelKey: 'levelMedium' },
  { id: 'low', labelKey: 'levelLow' },
  { id: 'off', labelKey: 'levelOff' },
]

const LEVEL_COLOR = {
  high: '#dc2626', medium: '#d97706', low: '#16a34a', off: '#9ca3af',
}

const BEHAVIORS = [
  { id: 'top3', labelKey: 'behTop3Label', descKey: 'behTop3Desc' },
  { id: 'top5', labelKey: 'behTop5Label', descKey: 'behTop5Desc' },
  { id: 'all', labelKey: 'behAllLabel', descKey: 'behAllDesc' },
]

export default function PriorityFilter() {
  const { t } = useLanguage()
  const [priorities, setPriorities] = useState(
    Object.fromEntries(OBJECTS.map(o => [o.id, o.default]))
  )
  const [behavior, setBehavior] = useState('top3')
  const [threshold, setThreshold] = useState(10)
  const [alertBefore, alertAfter] = t('pfAlertWithin', { value: '\u0000' }).split('\u0000')

  return (
    <div className="pf">
      <div className="pf__header">
        <h2 className="pf__title">{t('pfTitle')}</h2>
        <p className="pf__subtitle">{t('pfSubtitle')}</p>
      </div>

      <div className="pf__grid">

        {/* Object Priorities */}
        <div className="pf__card">
          <h3 className="pf__card-title">{t('pfObjectPriorities')}</h3>
          <p className="pf__card-hint">{t('pfObjectHint')}</p>

          <div className="pf__object-list">
            {OBJECTS.map(obj => (
              <div key={obj.id} className="pf__object-row">
                <span className="pf__object-icon">{obj.icon}</span>
                <span className="pf__object-label">{t(obj.labelKey)}</span>
                <select
                  className="pf__select"
                  value={priorities[obj.id]}
                  style={{ color: LEVEL_COLOR[priorities[obj.id]] }}
                  onChange={e => setPriorities(prev => ({ ...prev, [obj.id]: e.target.value }))}
                >
                  {LEVELS.map(level => (
                    <option key={level.id} value={level.id}>{t(level.labelKey)}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>

        {/* Right column */}
        <div className="pf__right">

          {/* Priority Behavior */}
          <div className="pf__card">
            <h3 className="pf__card-title">{t('pfBehavior')}</h3>
            <p className="pf__card-hint">{t('pfBehaviorHint')}</p>

            <div className="pf__radio-list">
              {BEHAVIORS.map(b => (
                <label
                  key={b.id}
                  className={`pf__radio-row ${behavior === b.id ? 'pf__radio-row--active' : ''}`}
                >
                  <input
                    type="radio"
                    name="behavior"
                    value={b.id}
                    checked={behavior === b.id}
                    onChange={() => setBehavior(b.id)}
                    className="pf__radio-input"
                  />
                  <div>
                    <p className="pf__radio-label">{t(b.labelKey)}</p>
                    <p className="pf__radio-desc">{t(b.descKey)}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Alert Threshold */}
          <div className="pf__card">
            <h3 className="pf__card-title">{t('pfThreshold')}</h3>
            <p className="pf__card-hint">{t('pfThresholdHint')}</p>

            <div className="pf__slider-wrap">
              <div className="pf__slider-row">
                <span className="pf__slider-bound">1m</span>
                <input
                  type="range"
                  min={1}
                  max={15}
                  value={threshold}
                  onChange={e => setThreshold(Number(e.target.value))}
                  className="pf__slider"
                />
                <span className="pf__slider-bound">15m</span>
              </div>
              <p className="pf__slider-value">
                {alertBefore}
                <strong style={{ color: 'var(--accent)' }}>{threshold} m</strong>
                {alertAfter}
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
