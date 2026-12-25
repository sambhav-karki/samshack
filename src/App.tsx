import { motion } from 'framer-motion';
import {
  formatCreditScore,
  formatCurrency,
  getCreditTier,
} from './engine/format';
import {
  DEFAULT_STARTING_CREDIT_SCORE,
  MIN_WIN_CREDIT_SCORE,
  WIN_DEBT_TARGET,
} from './engine/types';
import { cardVariants, panelVariants } from './styles/animations';

export function App() {
  const starterScore = DEFAULT_STARTING_CREDIT_SCORE;

  return (
    <main className="app-shell">
      <motion.section
        className="hero-card"
        variants={panelVariants}
        initial="hidden"
        animate="visible"
      >
        <span className="eyebrow">Real-Time Incremental Roguelike</span>
        <h1>Credit Sim: ShamShack</h1>
        <p className="subtitle">
          Starter scaffold is live on <code>develop</code>. Reach{' '}
          <strong>{formatCurrency(WIN_DEBT_TARGET)}</strong> in Total Debt while
          keeping your Credit Score at{' '}
          <strong>{MIN_WIN_CREDIT_SCORE}+ (Good+)</strong>.
        </p>

        <div className="stat-grid">
          <motion.div
            className="stat-card"
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            whileHover="hover"
          >
            <div className="stat-label">Win Debt Target</div>
            <div className="stat-value gold">
              {formatCurrency(WIN_DEBT_TARGET)}
            </div>
            <div className="stat-sub">$1,000,000,000,000 Total Debt</div>
          </motion.div>

          <motion.div
            className="stat-card"
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            whileHover="hover"
          >
            <div className="stat-label">Credit Score Floor</div>
            <div className="stat-value accent">
              {formatCreditScore(MIN_WIN_CREDIT_SCORE)}+
            </div>
            <div className="stat-sub">
              Starting Score: {formatCreditScore(starterScore)} (
              {getCreditTier(starterScore)})
            </div>
          </motion.div>

          <motion.div
            className="stat-card"
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            whileHover="hover"
          >
            <div className="stat-label">Next Ticket</div>
            <div className="stat-value">SHAM-001</div>
            <div className="stat-sub">Core Real-Time Tick &amp; Score Loop</div>
          </motion.div>
        </div>
      </motion.section>
    </main>
  );
}

export default App;
