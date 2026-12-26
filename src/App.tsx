import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { DeskDrawers, type DrawerTab } from './components/DeskDrawers';
import { FlipTray } from './components/FlipTray';
import { IntroScreen } from './components/IntroScreen';
import { PayTerminal } from './components/PayTerminal';
import { ReceiptHud } from './components/ReceiptHud';
import { StatementStamp } from './components/StatementStamp';
import { TrolleyTray } from './components/TrolleyTray';
import { TutorialOverlay } from './components/TutorialOverlay';
import { SHAMSHACK_CATALOG } from './data';
import { formatCreditScore, formatCurrency } from './engine/format';
import {
  buyTrolleyItem,
  buyUpgrade,
  computeStats,
  createInitialState,
  payCard,
  sellAllFlipItems,
  sellFlipItem,
  setActiveCard,
  tickGame,
  toggleCardAutopay,
  unlockCard,
} from './engine/simulation';
import type { GameState, PayCardMode } from './engine/types';
import {
  clearSave,
  hasSave,
  loadGame,
  loadTutorialCompleted,
  saveGame,
  saveTutorialCompleted,
} from './storage/saveStore';
import {
  drawerVariants,
  pixelTransformTemplate,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  winStampVariants,
} from './styles/animations';

type DeskTab = 'DESK' | DrawerTab;
type GameScreen = 'intro' | 'playing';

const DESK_TABS: readonly DeskTab[] = ['DESK', 'CARDS', 'UPGRADES', 'PERKS'];
const BILLING_CYCLE_PIP_COUNT = 8;

function computeIntegerScale(): number {
  if (typeof window === 'undefined') {
    return 1;
  }
  const scaleX = Math.floor(window.innerWidth / VIRTUAL_WIDTH);
  const scaleY = Math.floor(window.innerHeight / VIRTUAL_HEIGHT);
  return Math.max(1, Math.min(scaleX, scaleY));
}

function formatRunClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatInflation(mult: number): string {
  const rounded = Number(mult.toFixed(2));
  return Number.isInteger(rounded) ? `${rounded.toFixed(1)}x` : `${rounded}x`;
}

function loadInitialRun(): GameState {
  const saved = loadGame();
  if (saved) {
    return saved;
  }
  return createInitialState(undefined, SHAMSHACK_CATALOG);
}

export function App() {
  const [scale, setScale] = useState<number>(computeIntegerScale);
  const [screen, setScreen] = useState<GameScreen>('intro');
  const [hasSavedRun, setHasSavedRun] = useState<boolean>(() => hasSave());
  const [state, setState] = useState<GameState>(loadInitialRun);
  const [activeTab, setActiveTab] = useState<DeskTab>('DESK');
  const [paused, setPaused] = useState<boolean>(false);
  const [tutorialOpen, setTutorialOpen] = useState<boolean>(false);
  // Track the highest closed cycle present at mount so reloading a saved game
  // never flashes an old statement stamp or CS delta pop.
  const [statementBaselineCycle, setStatementBaselineCycle] = useState<number>(
    () => state.lastStatementSummary?.cycleNumber ?? 0,
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<GameState>(state);
  stateRef.current = state;

  // Whole-integer viewport scaling listener
  useEffect(() => {
    const handleResize = () => setScale(computeIntegerScale());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Real-time deterministic requestAnimationFrame tick loop (completely paused on Intro or Tutorial)
  const runStatus = state.status;
  useEffect(() => {
    if (screen !== 'playing' || paused || tutorialOpen || runStatus !== 'running') {
      return;
    }

    let frameId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.max(0, (now - lastTime) / 1000);
      lastTime = now;
      if (dt > 0) {
        setState((prev) => tickGame(prev, dt, SHAMSHACK_CATALOG));
      }
      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [screen, paused, tutorialOpen, runStatus]);

  // Auto-save every 5 seconds and on page unload (paused while on Intro or Tutorial)
  useEffect(() => {
    if (screen !== 'playing' || tutorialOpen) {
      return;
    }

    const timer = window.setInterval(() => {
      saveGame(stateRef.current);
    }, 5000);

    const handleUnload = () => {
      saveGame(stateRef.current);
    };
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [screen, tutorialOpen]);

  const applyAndSave = useCallback((updater: (prev: GameState) => GameState) => {
    setState((prev) => {
      const next = updater(prev);
      if (next !== prev) {
        saveGame(next);
      }
      return next;
    });
  }, []);

  const handleBuyTrolleyItem = useCallback(
    (instanceId: string) => {
      applyAndSave((prev) => buyTrolleyItem(prev, instanceId));
    },
    [applyAndSave],
  );

  const handleSellItem = useCallback(
    (instanceId: string) => {
      applyAndSave((prev) => sellFlipItem(prev, instanceId));
    },
    [applyAndSave],
  );

  const handleSellAll = useCallback(() => {
    applyAndSave((prev) => sellAllFlipItems(prev));
  }, [applyAndSave]);

  const handlePayCard = useCallback(
    (cardId: string, mode: PayCardMode, customAmount?: number) => {
      applyAndSave((prev) => payCard(prev, cardId, mode, customAmount));
    },
    [applyAndSave],
  );

  const handleSelectCard = useCallback(
    (cardId: string) => {
      applyAndSave((prev) => setActiveCard(prev, cardId));
    },
    [applyAndSave],
  );

  const handleUnlockCard = useCallback(
    (templateId: string) => {
      applyAndSave((prev) => {
        const unlocked = unlockCard(prev, templateId, SHAMSHACK_CATALOG);
        if (unlocked === prev) {
          return prev;
        }
        return setActiveCard(unlocked, templateId);
      });
    },
    [applyAndSave],
  );

  const handleBuyUpgrade = useCallback(
    (upgradeId: string) => {
      applyAndSave((prev) => buyUpgrade(prev, upgradeId, SHAMSHACK_CATALOG));
    },
    [applyAndSave],
  );

  const handleToggleAutopay = useCallback(
    (cardId: string) => {
      applyAndSave((prev) => toggleCardAutopay(prev, cardId));
    },
    [applyAndSave],
  );

  const handleStartFromIntro = useCallback(() => {
    clearSave();
    const freshState = createInitialState(undefined, SHAMSHACK_CATALOG);
    saveGame(freshState);
    setState(freshState);
    setStatementBaselineCycle(0);
    setPaused(false);
    setActiveTab('DESK');
    setHasSavedRun(true);
    setTutorialOpen(!loadTutorialCompleted());
    setScreen('playing');
  }, []);

  const handleContinueFromIntro = useCallback(() => {
    const loaded = loadGame() ?? createInitialState(undefined, SHAMSHACK_CATALOG);
    setState(loaded);
    setStatementBaselineCycle(loaded.lastStatementSummary?.cycleNumber ?? 0);
    setPaused(false);
    setActiveTab('DESK');
    setTutorialOpen(false);
    setScreen('playing');
  }, []);

  const handleReturnToTitle = useCallback(() => {
    saveGame(stateRef.current);
    setHasSavedRun(hasSave());
    setPaused(false);
    setTutorialOpen(false);
    setScreen('intro');
  }, []);

  const handleOpenTutorial = useCallback(() => {
    setActiveTab('DESK');
    setTutorialOpen(true);
  }, []);

  const handleFinishTutorial = useCallback(() => {
    saveTutorialCompleted(true);
    setTutorialOpen(false);
  }, []);

  const handleNewRun = useCallback(() => {
    clearSave();
    const freshSeed = Math.floor(Date.now() % 2_147_483_647) || 1337;
    const freshState = createInitialState(freshSeed, SHAMSHACK_CATALOG);
    saveGame(freshState);
    setState(freshState);
    setStatementBaselineCycle(0);
    setPaused(false);
    setTutorialOpen(false);
    setActiveTab('DESK');
    setHasSavedRun(true);
  }, []);

  const stats = useMemo(() => computeStats(state), [state]);

  const activeCard = useMemo(
    () =>
      state.cards.find((c) => c.id === state.activeCardId && c.active) ??
      state.cards[0],
    [state.cards, state.activeCardId],
  );

  const unlockableCardCount = useMemo(() => {
    const ownedIds = new Set(state.cards.map((c) => c.templateId));
    let count = 0;
    for (const template of SHAMSHACK_CATALOG.cards) {
      if (
        !ownedIds.has(template.id) &&
        stats.creditScore + 1e-9 >= template.requiredCreditScore
      ) {
        count += 1;
      }
    }
    return count;
  }, [state.cards, stats.creditScore]);

  const activeStatementSummary =
    state.lastStatementSummary !== null &&
    state.lastStatementSummary.cycleNumber > statementBaselineCycle
      ? state.lastStatementSummary
      : null;

  const filledCyclePips = Math.max(
    0,
    Math.min(
      BILLING_CYCLE_PIP_COUNT,
      Math.round(stats.billingCycleProgress * BILLING_CYCLE_PIP_COUNT),
    ),
  );
  const cycleRemainingSeconds = Math.ceil(stats.billingCycleRemaining);

  if (screen === 'intro') {
    return (
      <div className="viewport-letterbox">
        <div
          className="pixel-stage pixel-stage--intro"
          style={{ ['--pixel-scale' as string]: scale }}
        >
          <IntroScreen
            hasSavedRun={hasSavedRun}
            scale={scale}
            onPlay={handleStartFromIntro}
            onContinue={handleContinueFromIntro}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="viewport-letterbox">
      <div
        ref={stageRef}
        className="pixel-stage"
        style={{ ['--pixel-scale' as string]: scale }}
      >
        {/* Top countertop rail (22px) */}
        <header className="counter-rail">
          <div className="rail-left">
            <button
              type="button"
              className="brand-plaque brand-plaque--btn"
              onClick={handleReturnToTitle}
              title="Save run and return to Title Screen"
            >
              SHAMSHACK
            </button>
            <span className="clock-tag">
              {formatRunClock(stats.elapsedSeconds)}
            </span>
          </div>

          <div className="rail-center">
            <div
              className="cycle-meter"
              data-tutorial-target="cycle-bar"
              title={`Billing Cycle ${stats.billingCycleNumber}: ${cycleRemainingSeconds}s until Credit Bureau statement close`}
              aria-label={`Billing Cycle ${stats.billingCycleNumber}, ${cycleRemainingSeconds} seconds remaining`}
            >
              <span className="cycle-meter-label">
                CYCLE {stats.billingCycleNumber}
              </span>
              <span className="cycle-pip-track" aria-hidden="true">
                {Array.from({ length: BILLING_CYCLE_PIP_COUNT }, (_, idx) => (
                  <span
                    key={idx}
                    className={`cycle-pip ${
                      idx < filledCyclePips
                        ? `cycle-pip--filled cycle-pip--${stats.utilizationZone}`
                        : 'cycle-pip--empty'
                    }`}
                  />
                ))}
              </span>
              <span
                className={`cycle-meter-sec${
                  cycleRemainingSeconds <= 5 ? ' cycle-meter-sec--soon' : ''
                }`}
              >
                {cycleRemainingSeconds}s
              </span>
            </div>

            {stats.inflationMultiplier > 1 && (
              <span
                className="inflation-badge"
                title={`5-Cycle Inflation active: trolley item prices scaled by ${formatInflation(stats.inflationMultiplier)}`}
                aria-label={`Inflation ${formatInflation(stats.inflationMultiplier)}`}
              >
                INFL {formatInflation(stats.inflationMultiplier)}
              </span>
            )}
          </div>

          <div className="rail-right">
            <span className="cash-tray">CASH {formatCurrency(stats.cash)}</span>
            <button
              type="button"
              className="rail-btn rail-btn--title"
              onClick={handleReturnToTitle}
              title="Save current run and return to Title Screen"
            >
              TITLE
            </button>
            <button
              type="button"
              className={`rail-btn${paused ? ' rail-btn--paused' : ''}`}
              disabled={state.status !== 'running'}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? 'PLAY' : 'PAUSE'}
            </button>
            <button
              type="button"
              className="rail-btn rail-btn--new"
              onClick={handleNewRun}
              title="Clear saved run and start fresh"
            >
              NEW
            </button>
            <button
              type="button"
              className="rail-btn rail-btn--help"
              onClick={handleOpenTutorial}
              title="Replay interactive tutorial"
              aria-label="Replay tutorial"
            >
              ?
            </button>
            <span className="scale-tag">{scale}X</span>
          </div>
        </header>

        {/* Main 640x360 banker's green desk mat */}
        <main className="desk-mat">
          {/* Left 452px column: Desk OR Manila Folder Drawer */}
          <div className="desk-left">
            {activeTab === 'DESK' ? (
              <>
                <TrolleyTray
                  state={state}
                  activeCard={activeCard}
                  paused={paused || tutorialOpen}
                  onBuy={handleBuyTrolleyItem}
                />

                <div className="desk-lower-row">
                  <FlipTray
                    state={state}
                    stats={stats}
                    onSell={handleSellItem}
                    onSellAll={handleSellAll}
                  />

                  <PayTerminal
                    state={state}
                    stats={stats}
                    activeCard={activeCard}
                    onPay={handlePayCard}
                    onSelectCard={handleSelectCard}
                    onToggleAutopay={handleToggleAutopay}
                  />
                </div>
              </>
            ) : (
              <motion.div
                key={activeTab}
                className="drawer-motion-wrap"
                variants={drawerVariants}
                initial="hidden"
                animate="visible"
                transformTemplate={pixelTransformTemplate}
              >
                <DeskDrawers
                  activeDrawer={activeTab}
                  state={state}
                  stats={stats}
                  onSelectCard={handleSelectCard}
                  onUnlockCard={handleUnlockCard}
                  onToggleAutopay={handleToggleAutopay}
                  onBuyUpgrade={handleBuyUpgrade}
                  onCloseDrawer={() => setActiveTab('DESK')}
                />
              </motion.div>
            )}
          </div>

          {/* Right 164px column: Always-visible Thermal Receipt & Credit Bureau */}
          <ReceiptHud
            stats={stats}
            log={state.log}
            lastStatementSummary={activeStatementSummary}
          />
        </main>

        {/* Non-blocking Pixel-Art Statement Stamp Pop-up on Billing Cycle Close */}
        {activeStatementSummary !== null && (
          <StatementStamp
            key={`stmt-${activeStatementSummary.cycleNumber}`}
            summary={activeStatementSummary}
          />
        )}

        {/* Bottom edge manila folder tabs (22px) */}
        <footer className="folder-bar">
          {DESK_TABS.map((tab) => {
            const showCardBadge = tab === 'CARDS' && unlockableCardCount > 0;
            return (
              <button
                key={tab}
                type="button"
                className={`folder-tab${activeTab === tab ? ' active' : ''}${
                  showCardBadge ? ' folder-tab--alert' : ''
                }`}
                onClick={() => setActiveTab(tab)}
              >
                <span>{tab}</span>
                {showCardBadge && (
                  <span
                    className="folder-tab-badge"
                    title={`${unlockableCardCount} new card tier ready to open`}
                  >
                    +{unlockableCardCount}
                  </span>
                )}
              </button>
            );
          })}
          <span className="folder-status">
            {state.cards.length}/{SHAMSHACK_CATALOG.cards.length} CARDS ·
            640x360
          </span>
        </footer>

        {/* Diegetic Win Stamp Overlay ($1T Debt + Good+ 670 CS) */}
        {state.status === 'won' && (
          <div className="win-overlay" role="dialog" aria-modal="true" aria-label="Victory">
            <motion.div
              className="win-dossier"
              variants={winStampVariants}
              initial="hidden"
              animate="visible"
              transformTemplate={pixelTransformTemplate}
            >
              <div className="win-stamp-seal">APPROVED · TRILLIONAIRE</div>
              <div className="win-title">SHAMSHACK DEBT EMPEROR</div>
              <div className="win-stats-grid">
                <div className="win-stat">
                  <span>FINAL DEBT</span>
                  <span className="win-stat-debt">
                    {formatCurrency(stats.totalDebt)}
                  </span>
                </div>
                <div className="win-stat">
                  <span>CREDIT SCORE</span>
                  <span className="win-stat-score">
                    {formatCreditScore(stats.creditScore)} ({stats.creditTier.toUpperCase()})
                  </span>
                </div>
                <div className="win-stat">
                  <span>RUN TIME</span>
                  <span>{formatRunClock(stats.elapsedSeconds)}</span>
                </div>
                <div className="win-stat">
                  <span>ITEMS FLIPPED</span>
                  <span>{state.totalItemsFlipped}</span>
                </div>
                <div className="win-stat">
                  <span>TOTAL PAID</span>
                  <span>{formatCurrency(state.totalPaidOff)}</span>
                </div>
                <div className="win-stat">
                  <span>CARDS OPENED</span>
                  <span>
                    {state.cards.length}/{SHAMSHACK_CATALOG.cards.length}
                  </span>
                </div>
              </div>
              <div className="win-actions">
                <button
                  type="button"
                  className="px-btn px-btn-primary"
                  onClick={handleNewRun}
                >
                  START NEW RUN
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Interactive 5-Step Spotlight Tutorial Overlay (pauses cycle & trolley) */}
        {tutorialOpen && (
          <TutorialOverlay
            stageRef={stageRef}
            scale={scale}
            onComplete={handleFinishTutorial}
            onSkip={handleFinishTutorial}
          />
        )}

        {/* Diegetic BANKRUPT Game Over Modal */}
        {state.status === 'lost' && (
          <div
            className="win-overlay bankrupt-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Bankrupt Game Over"
          >
            <motion.div
              className="win-dossier bankrupt-dossier"
              variants={winStampVariants}
              initial="hidden"
              animate="visible"
              transformTemplate={pixelTransformTemplate}
            >
              <div className="bankrupt-stamp-seal">BANKRUPT</div>
              <div className="win-title">ACCOUNT LIQUIDATED</div>
              <div className="bankrupt-reason">
                {state.bankruptReason ??
                  'Defaulted with $0 cash and no available credit.'}
              </div>
              <div className="win-stats-grid">
                <div className="win-stat">
                  <span>CYCLES</span>
                  <span>{stats.billingCycleNumber}</span>
                </div>
                <div className="win-stat">
                  <span>PEAK DEBT</span>
                  <span className="win-stat-debt">
                    {formatCurrency(stats.peakDebt)}
                  </span>
                </div>
                <div className="win-stat">
                  <span>FINAL CS</span>
                  <span className="win-stat-debt">
                    {formatCreditScore(stats.creditScore)} (
                    {stats.creditTier.toUpperCase()})
                  </span>
                </div>
                <div className="win-stat">
                  <span>ITEMS FLIPPED</span>
                  <span>{state.totalItemsFlipped}</span>
                </div>
              </div>
              <div className="win-actions">
                <button
                  type="button"
                  className="px-btn px-btn-danger"
                  onClick={handleNewRun}
                >
                  NEW RUN
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
