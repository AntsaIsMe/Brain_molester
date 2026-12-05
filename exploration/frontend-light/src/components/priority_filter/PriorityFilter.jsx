import { useLanguage } from '../../context/LanguageContext'
import { FILTER_OBJECTS, LEVELS, useFilters } from '../../context/FilterContext'
import './PriorityFilter.css'

const BEHAVIORS = [
  { id: 'top3', labelKey: 'behTop3Label', descKey: 'behTop3Desc' },
  { id: 'top5', labelKey: 'behTop5Label', descKey: 'behTop5Desc' },
  { id: 'all', labelKey: 'behAllLabel', descKey: 'behAllDesc' },
]

export default function PriorityFilter() {
  const { t } = useLanguage()
  const { filters, setPriority, setBehavior, setThreshold } = useFilters()
  const thresholdLabel = t('pfAlertWithin', { value: `${filters.threshold} m` })

  return (
    <div className="pf">
      <header className="pf__header">
        <h1 className="pf__title">{t('pfTitle')}</h1>
        <p className="pf__subtitle">{t('pfSubtitle')}</p>
      </header>

      <div className="pf__grid">
        <section className="pf__card" aria-labelledby="object-priorities-title">
          <h2 id="object-priorities-title" className="pf__card-title">{t('pfObjectPriorities')}</h2>
          <p className="pf__card-hint">{t('pfObjectHint')}</p>

          <div className="pf__object-list">
            {FILTER_OBJECTS.map((obj) => (
              <div key={obj.id} className="pf__object-row">
                <label className="pf__object-label" htmlFor={`priority-${obj.id}`}>
                  {t(obj.labelKey)}
                </label>
                <select
                  id={`priority-${obj.id}`}
                  className="pf__select"
                  value={filters.priorities[obj.id] ?? obj.defaultLevel}
                  onChange={(event) => setPriority(obj.id, event.target.value)}
                >
                  {LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {t(`level${level.charAt(0).toUpperCase()}${level.slice(1)}`)}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </section>

        <div className="pf__right">
          <section className="pf__card" aria-labelledby="behavior-title">
            <h2 id="behavior-title" className="pf__card-title">{t('pfBehavior')}</h2>
            <p className="pf__card-hint">{t('pfBehaviorHint')}</p>

            <fieldset className="pf__fieldset">
              <legend className="sr-only">{t('pfBehavior')}</legend>
              <div className="pf__radio-list">
                {BEHAVIORS.map((behavior) => (
                  <label
                    key={behavior.id}
                    className={`pf__radio-row ${filters.behavior === behavior.id ? 'pf__radio-row--active' : ''}`}
                  >
                    <input
                      type="radio"
                      name="behavior"
                      value={behavior.id}
                      checked={filters.behavior === behavior.id}
                      onChange={() => setBehavior(behavior.id)}
                      className="pf__radio-input"
                    />
                    <span className="pf__radio-text">
                      <span className="pf__radio-label">{t(behavior.labelKey)}</span>
                      <span className="pf__radio-desc">{t(behavior.descKey)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="pf__card" aria-labelledby="threshold-title">
            <h2 id="threshold-title" className="pf__card-title">{t('pfThreshold')}</h2>
            <p className="pf__card-hint" id="threshold-hint">{t('pfThresholdHint')}</p>

            <div className="pf__slider-wrap">
              <label className="pf__slider-label" htmlFor="alert-threshold">
                {thresholdLabel}
              </label>
              <div className="pf__slider-row">
                <span className="pf__slider-bound" aria-hidden="true">1 m</span>
                <input
                  id="alert-threshold"
                  type="range"
                  min={1}
                  max={15}
                  step={1}
                  value={filters.threshold}
                  onChange={(event) => setThreshold(Number(event.target.value))}
                  className="pf__slider"
                  aria-describedby="threshold-hint"
                />
                <span className="pf__slider-bound" aria-hidden="true">15 m</span>
              </div>
              <p className="pf__slider-value" aria-live="polite">{thresholdLabel}</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
