import type { PropPin } from './lesson-props.js';
import { useWorldStage } from './WorldViewport.js';

type Props = {
  pins: readonly PropPin[];
  hoveredMesh: string | null;
  onHoverMesh: (mesh: string | null) => void;
  onActivatePin: (pin: PropPin) => void;
};

export function WorldPropPins({ pins, hoveredMesh, onHoverMesh, onActivatePin }: Props): React.JSX.Element | null {
  const world = useWorldStage();
  if (!world.ready || !pins.length) return null;

  return (
    <ol className="world-prop-pins" role="list" aria-label="Interactive scene objects">
      {pins.map((pin) => {
        const hovered = Boolean(hoveredMesh && pin.meshes.includes(hoveredMesh));
        return (
          <li
            key={pin.id}
            data-world-prop-anchor={pin.meshes.join('|')}
          >
            <button
              type="button"
              className={`prop-pin prop-pin-${pin.kind}${hovered ? ' hovered' : ''}${pin.selected ? ' selected' : ''}`}
              aria-label={pin.ariaLabel}
              aria-pressed={pin.kind === 'choice' ? Boolean(pin.selected) : undefined}
              disabled={pin.disabled}
              onMouseEnter={() => onHoverMesh(pin.anchorMesh)}
              onMouseLeave={() => onHoverMesh(null)}
              onFocus={() => onHoverMesh(pin.anchorMesh)}
              onBlur={() => onHoverMesh(null)}
              onClick={() => onActivatePin(pin)}
            >
              <span className="prop-pin-badge" aria-hidden="true">{pin.badge}</span>
              <span className="prop-pin-text">
                <span className="prop-pin-label" lang={pin.isZh ? 'zh' : undefined}>{pin.label}</span>
                {pin.sublabel && <span className="prop-pin-sublabel" lang="zh-Latn">{pin.sublabel}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
