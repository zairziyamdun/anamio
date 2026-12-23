import { Icon, type IconName } from '../ui/icons';

export { Icon, type IconName };

/** Знак в круглой подложке: один и тот же во всех секциях. */
export function TileIcon({ name }: { name: IconName }) {
  return (
    <span className="tile-icon">
      <Icon name={name} />
    </span>
  );
}
