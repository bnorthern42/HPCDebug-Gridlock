import {ArrowUpRight} from 'lucide-react';
import {motion, useReducedMotion} from 'motion/react';
import {useId, useRef, useState} from 'react';

/** A product figure with switchable views and documentation for each view. */
export default function ProductShowcase({features, ...figures}) {
  const [selected, setSelected] = useState(0);
  const buttons = useRef([]);
  const interacted = useRef(false);
  const id = useId();
  const reduced = useReducedMotion();
  const feature = features[selected];

  function select(index) {
    interacted.current = true;
    setSelected(index);
  }

  function handleKey(event) {
    const keys = {
      ArrowLeft: (selected + features.length - 1) % features.length,
      ArrowRight: (selected + 1) % features.length,
      Home: 0,
      End: features.length - 1,
    };
    const next = keys[event.key];
    if (!Number.isInteger(next)) {
      return;
    }
    event.preventDefault();
    select(next);
    buttons.current[next]?.focus();
  }

  return (
    <div className="product-showcase">
      <div className="product-tabs" role="tablist" aria-label="Product views">
        {features.map(({label, shot}, index) => (
          <button
            key={shot}
            ref={(button) => {
              buttons.current[index] = button;
            }}
            id={`${id}-tab-${index}`}
            type="button"
            role="tab"
            aria-selected={selected === index}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={selected === index ? 0 : -1}
            onClick={() => select(index)}
            onKeyDown={handleKey}
          >
            {label}
          </button>
        ))}
      </div>
      {features.map(({shot}, index) => (
        <div
          key={shot}
          id={`${id}-panel-${index}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${index}`}
          hidden={selected !== index}
        >
          {selected === index && (
            <motion.div
              initial={interacted.current && !reduced ?
                {opacity: 0.45, y: 8} : false}
              animate={{opacity: 1, y: 0}}
              transition={{duration: reduced ? 0 : 0.32}}
            >
              <div className="product-plate">{figures[shot]}</div>
              <div className="product-detail">
                <p>{feature.description}</p>
                <a className="product-link" href={feature.href}>
                  {feature.guide} <ArrowUpRight size={16} aria-hidden />
                </a>
              </div>
            </motion.div>
          )}
        </div>
      ))}
    </div>
  );
}
