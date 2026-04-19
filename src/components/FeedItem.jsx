import { motion } from 'framer-motion';

export default function FeedItem({ headline, source, yOffset }) {
  const topStyle = `calc(100vh - ${Math.max(0, yOffset)}px)`;

  return (
    <motion.article
      className="feed-item"
      style={{ top: topStyle }}
      initial={{ opacity: 0, y: 36 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 120, damping: 20 }}
    >
      <div className="feed-item__kicker">Still climbing</div>
      <h2>{headline}</h2>
      <p>{source}</p>
      <div className="feed-item__status">
        <span>{Math.round(yOffset)}px lift</span>
        <span>Gravity active</span>
      </div>
    </motion.article>
  );
}
