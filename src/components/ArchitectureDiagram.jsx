import {ArrowUpRight, Plus} from 'lucide-react';
import {motion, useReducedMotion} from 'motion/react';
import {useState} from 'react';

import {architecture, workspace} from '../content/architecture.js';
import styles from './ArchitectureDiagram.module.css';

const branches = [
  'M300 0 V18',
  'M300 18 H100 V48',
  'M300 18 V48',
  'M300 18 H500 V48',
];

function componentName(path) {
  return path.split('/').at(-1);
}

function ComponentDetails({node}) {
  return (
    <div className={styles.details}>
      <p>{node.description}</p>
      <ul aria-label="C++ reference">
        {node.components.map((path) => (
          <li key={path}>
            <a href={`/docs/cpp/${path}/`}>
              <code>{componentName(path)}</code>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Shows the workspace and the subsystem groups it brings together. */
export default function ArchitectureDiagram() {
  const [selected, setSelected] = useState(workspace.name);
  const reduced = useReducedMotion();

  function renderNode(node, root = false) {
    const active = selected === node.name;
    const detailsId = `architecture-${node.components[0].split('/').at(-1)}`;
    return (
      <div className={root ? styles.root : styles.node} key={node.name}>
        <button
          type="button"
          className={styles.button}
          aria-expanded={active}
          aria-controls={detailsId}
          onClick={() => setSelected(active ? '' : node.name)}
        >
          <span>
            <strong>{node.name}</strong>
            <code>{componentName(node.components[0])}</code>
          </span>
          <Plus size={16} aria-hidden="true" />
        </button>
        <div id={detailsId} hidden={!active}>
          <ComponentDetails node={node} />
        </div>
      </div>
    );
  }

  return (
    <figure className={styles.diagram} aria-label="GridLock software architecture">
      {renderNode(workspace, true)}
      <svg className={styles.branches} viewBox="0 0 600 48"
        preserveAspectRatio="none" aria-hidden="true">
        {branches.map((path, index) => (
          <motion.path
            key={path}
            d={path}
            data-tone={architecture[index - 1]?.tone}
            vectorEffect="non-scaling-stroke"
            initial={false}
            whileInView={reduced ? undefined : {pathLength: [0, 1]}}
            viewport={{once: true}}
            transition={{duration: 0.72, delay: index * 0.08}}
          />
        ))}
      </svg>
      <div className={styles.groups}>
        {architecture.map(({name, nodes, tone}, index) => (
          <motion.section
            key={name}
            className={styles.group}
            data-tone={tone}
            data-active={nodes.some(({name}) => name === selected)}
            aria-label={name}
            initial={false}
            whileInView={reduced ? undefined : {opacity: [0.64, 1], y: [7, 0]}}
            viewport={{once: true, amount: 0.2}}
            transition={{duration: 0.45, delay: index * 0.09}}
          >
            <svg className={styles.mobileBranch} viewBox="0 0 12 10"
              aria-hidden="true">
              <motion.path d="M0 5 H12" initial={false}
                whileInView={reduced ? undefined : {pathLength: [0, 1]}}
                viewport={{once: true}} transition={{duration: 0.35}} />
            </svg>
            <h3>{name}</h3>
            {nodes.map((node) => renderNode(node))}
          </motion.section>
        ))}
      </div>
      <figcaption>Subsystems connected through the GridLock workspace. Select a node for its components and C++ reference links.</figcaption>
    </figure>
  );
}
