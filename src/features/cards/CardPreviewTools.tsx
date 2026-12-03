import styles from './CardPreviewTools.module.css';

type ToolIcon = 'layers' | 'motion' | 'guides' | 'stack';

type ToggleToolProps = {
  icon: ToolIcon;
  label: string;
  help: string;
  pressed: boolean;
  disabled?: boolean;
  onClick: () => void;
};

type Props = {
  showLayers: boolean;
  showMotion: boolean;
  showGuides: boolean;
  inspectStack: boolean;
  showSceneTools: boolean;
  hasLayers: boolean;
  onLayersChange: (visible: boolean) => void;
  onMotionChange: (visible: boolean) => void;
  onGuidesChange: (visible: boolean) => void;
  onStackChange: (visible: boolean) => void;
};

export function CardPreviewTools({ showLayers, showMotion, showGuides, inspectStack, showSceneTools, hasLayers,
  onLayersChange, onMotionChange, onGuidesChange, onStackChange }: Props) {
  return <div className={styles.previewTools} role="group" aria-label="Preview tools">
    <span className={styles.previewToolsLabel}>View</span>
    <div className={styles.previewToolGroup}>
      {showSceneTools && hasLayers && <ToggleTool icon="layers" label="Layers" help="Show or hide the layered artwork" pressed={showLayers}
        onClick={() => onLayersChange(!showLayers)} />}
      {showSceneTools && <ToggleTool icon="motion" label="Motion" help="Preview animated light, depth and Spirit Motes" pressed={showMotion}
        disabled={!showLayers} onClick={() => onMotionChange(!showMotion)} />}
      <ToggleTool icon="guides" label="Guides" help="Show or hide composition guides" pressed={showGuides}
        onClick={() => onGuidesChange(!showGuides)} />
      {showSceneTools && hasLayers && <>
        <span className={styles.toolDivider} aria-hidden="true" />
        <ToggleTool icon="stack" label="Depth stack" help="Separate depth planes to inspect their spacing" pressed={inspectStack}
          disabled={!showLayers} onClick={() => onStackChange(!inspectStack)} />
      </>}
    </div>
  </div>;
}

function ToggleTool({ icon, label, help, pressed, disabled = false, onClick }: ToggleToolProps) {
  return <button type="button" className={styles.previewTool} aria-label={label} aria-pressed={pressed}
    title={help} disabled={disabled} onClick={onClick}>
    <ToolGlyph name={icon} />
    <span>{label}</span>
  </button>;
}

function ToolGlyph({ name }: { name: ToolIcon }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return <svg className={styles.toolGlyph} viewBox="0 0 18 18" aria-hidden="true" {...common}>
    {name === 'layers' && <>
      <path d="m9 2.5 6 3.3-6 3.3-6-3.3 6-3.3Z" />
      <path d="m3 8.8 6 3.3 6-3.3M3 12l6 3.3 6-3.3" />
    </>}
    {name === 'motion' && <>
      <path d="M2.5 6c2.2-2.3 4.3-2.3 6.5 0s4.3 2.3 6.5 0" />
      <path d="M2.5 11c2.2-2.3 4.3-2.3 6.5 0s4.3 2.3 6.5 0" />
      <path d="M9 1.8v1.4M9 14.8v1.4" />
    </>}
    {name === 'guides' && <>
      <rect x="2.5" y="2.5" width="13" height="13" rx="1.7" />
      <path d="M9 2.8v12.4M2.8 9h12.4" />
    </>}
    {name === 'stack' && <>
      <rect x="2.5" y="2.5" width="8.5" height="11" rx="1.2" />
      <path d="M6 5.5h3.5M6 8h2.5M6 10.5h3" />
      <path d="M12.2 4.8h2.4a.9.9 0 0 1 .9.9v8.8a1 1 0 0 1-1 1H6" />
    </>}
  </svg>;
}
