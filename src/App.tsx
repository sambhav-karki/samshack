import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  formatCreditScore,
  formatCurrency,
  formatPercent,
  getCreditTier,
} from './engine/format';
import {
  CREDIT_SCORE_MAX,
  CREDIT_SCORE_MIN,
  DEFAULT_STARTING_CREDIT_SCORE,
  MIN_WIN_CREDIT_SCORE,
  WIN_DEBT_TARGET,
} from './engine/types';
import {
  cardVariants,
  mailerVariants,
  pixelTransformTemplate,
  receiptVariants,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
} from './styles/animations';

type DeskTab = 'DESK' | 'MACHINES' | 'UPGRADES' | 'PERKS';

const DESK_TABS: readonly DeskTab[] = ['DESK', 'MACHINES', 'UPGRADES', 'PERKS'];

function computeIntegerScale(): number {
  if (typeof window === 'undefined') {
    return 1;
  }
  const scaleX = Math.floor(window.innerWidth / VIRTUAL_WIDTH);
  const scaleY = Math.floor(window.innerHeight / VIRTUAL_HEIGHT);
  return Math.max(1, Math.min(scaleX, scaleY));
}

export function App() {
  const [scale, setScale] = useState<number>(computeIntegerScale);
  const [activeTab, setActiveTab] = useState<DeskTab>('DESK');

  useEffect(() => {
    const handleResize = () => setScale(computeIntegerScale());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const score = DEFAULT_STARTING_CREDIT_SCORE;
  const scorePct =
    ((score - CREDIT_SCORE_MIN) / (CREDIT_SCORE_MAX - CREDIT_SCORE_MIN)) * 100;
  const floorPct =
    ((MIN_WIN_CREDIT_SCORE - CREDIT_SCORE_MIN) /
      (CREDIT_SCORE_MAX - CREDIT_SCORE_MIN)) *
    100;

  return (
    <div className="viewport-letterbox">
      <div
        className="pixel-stage"
        style={{ ['--pixel-scale' as string]: scale }}
      >
        {/* Top countertop rail */}
        <header className="counter-rail">
          <div className="brand-plaque">SHAMSHACK</div>
          <div className="rail-right">
            <span className="cash-tray">CASH {formatCurrency(100)}</span>
            <span className="scale-tag">{scale}X</span>
          </div>
        </header>

        {/* Main 640x360 banker's green desk mat */}
        <main className="desk-mat">
          {/* Left: Manila Mailer Pile */}
          <section className="mailer-zone" aria-label="Mailers">
            <div className="zone-tag">
              <span>MAILERS</span>
              <span>1</span>
            </div>

            <div className="mailer-stack">
              <div className="mailer-under" />
              <motion.article
                className="mailer-sheet"
                variants={mailerVariants}
                initial="hidden"
                animate="visible"
                whileHover="hover"
                transformTemplate={pixelTransformTemplate}
              >
                <span className="stamp-oxblood">PRE-APPROVED</span>
                <div className="mailer-title">SHAM GOLD LINE</div>
                <div className="mailer-specs">
                  <div>LIM {formatCurrency(2500)}</div>
                  <div>APR 29.9%</div>
                  <div>PULL -12 PTS</div>
                </div>
                <div className="mailer-actions">
                  <button type="button" className="px-btn px-btn-good">
                    OPEN
                  </button>
                  <button type="button" className="px-btn px-btn-danger">
                    SHRED
                  </button>
                </div>
              </motion.article>
            </div>
          </section>

          {/* Center: Active Credit Card & Swipe Terminal */}
          <section className="center-desk" aria-label="Card Terminal">
            <div className="card-bay">
              <motion.div
                className="credit-card-sprite"
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                whileHover="hover"
                whileTap="tap"
                transformTemplate={pixelTransformTemplate}
              >
                <div className="card-stripe-top">
                  <span>SHAM SECURED</span>
                  <span>24.9%</span>
                </div>
                <div className="card-chip" />
                <div className="card-balance-readout">
                  {formatCurrency(0)}
                </div>
                <div className="card-meta-row">
                  <span>LIM {formatCurrency(500)}</span>
                  <span>2% CB</span>
                </div>
              </motion.div>

              <div className="cycle-track" title="Billing Cycle">
                <div className="cycle-fill" />
              </div>
            </div>

            <div className="swipe-terminal">
              <div className="swipe-slot" />
              <div className="terminal-lcd">
                <span>READY</span>
                <span>SHAM-001</span>
              </div>
              <div className="terminal-keys">
                <button type="button" className="px-btn px-btn-primary">
                  SWIPE
                </button>
                <button type="button" className="px-btn">
                  PAY
                </button>
              </div>
            </div>
          </section>

          {/* Right: Thermal Receipt & Credit Bureau Meter */}
          <aside className="receipt-zone" aria-label="Receipt and Credit Bureau">
            <motion.div
              className="thermal-receipt"
              variants={receiptVariants}
              initial="hidden"
              animate="visible"
              transformTemplate={pixelTransformTemplate}
            >
              <div className="receipt-head">LEDGER RECEIPT</div>
              <div className="receipt-row debt-total">
                <span>DEBT</span>
                <span>{formatCurrency(0)}</span>
              </div>
              <div className="receipt-row">
                <span>GOAL</span>
                <span>{formatCurrency(WIN_DEBT_TARGET)}</span>
              </div>
              <div className="receipt-row">
                <span>DEBT/S</span>
                <span>{formatCurrency(0)}</span>
              </div>
              <div className="receipt-row">
                <span>UTIL</span>
                <span>{formatPercent(0)}</span>
              </div>
              <div className="receipt-progress-track">
                <div className="receipt-progress-fill" style={{ width: '0%' }} />
              </div>
            </motion.div>

            <div className="bureau-box">
              <div className="bureau-header">
                <span>BUREAU</span>
                <span className="bureau-stamp">{getCreditTier(score).toUpperCase()}</span>
              </div>
              <div className="bureau-score">
                <span>{formatCreditScore(score)}</span>
                <span className="bureau-floor">MIN {MIN_WIN_CREDIT_SCORE}</span>
              </div>
              <div className="bureau-bar">
                <div
                  className="bureau-fill"
                  style={{ width: `${Math.round(scorePct)}%` }}
                />
                <div
                  className="bureau-notch"
                  style={{ left: `${Math.round(floorPct)}%` }}
                />
              </div>
            </div>
          </aside>
        </main>

        {/* Bottom edge folder tabs */}
        <footer className="folder-bar">
          {DESK_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`folder-tab${activeTab === tab ? ' active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
          <span className="folder-status">640x360</span>
        </footer>
      </div>
    </div>
  );
}

export default App;
