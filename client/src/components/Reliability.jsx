import styles from './Reliability.module.css';

/** A small bar showing how often someone returns things on time. */
export function Reliability({ stats }) {
  if (stats.reliability === null) {
    return <span className={styles.none}>No returns yet</span>;
  }
  const tone = stats.reliability >= 80 ? 'good' : stats.reliability >= 50 ? 'mixed' : 'poor';
  return (
    <span className={styles.wrap} title={`${stats.returnedOnTime} of ${stats.returned} returned on time`}>
      <span className={styles.track} aria-hidden="true">
        <span className={`${styles.fill} ${styles[tone]}`} style={{ width: `${stats.reliability}%` }} />
      </span>
      <span className={styles.value}>
        {stats.reliability}%<span className="visually-hidden"> on time ({stats.returnedOnTime} of {stats.returned})</span>
      </span>
    </span>
  );
}
