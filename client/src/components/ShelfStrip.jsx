import styles from './ShelfStrip.module.css';

/**
 * One block per item you own, coloured by where it is: home, out, or overdue.
 * A quick picture of "how much of my stuff is away" without a chart library.
 */
export function ShelfStrip({ total, out, overdue }) {
  const home = Math.max(total - out, 0);
  const blocks = [
    ...Array(overdue).fill('overdue'),
    ...Array(Math.max(out - overdue, 0)).fill('out'),
    ...Array(home).fill('home'),
  ];

  return (
    <figure className={styles.figure}>
      <div className={styles.strip} aria-hidden="true">
        {blocks.map((kind, i) => (
          <span key={i} className={`${styles.block} ${styles[kind]}`} />
        ))}
      </div>
      <figcaption className={styles.legend}>
        <span><i className={styles.home} /> {home} home</span>
        <span><i className={styles.out} /> {out - overdue} out</span>
        <span><i className={styles.overdue} /> {overdue} overdue</span>
      </figcaption>
    </figure>
  );
}
