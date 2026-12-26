import { useEffect, useState } from 'react';
import { formatCurrency } from '../engine/format';
import type { CardTemplate, CreditCard } from '../engine/types';

export interface CardPalette {
  base: string;
  highlight: string;
  shade: string;
  accent: string;
  text: string;
  bandText?: string;
}

export const CARD_PALETTES: Record<string, CardPalette> = {
  builder: {
    base: '#7c6d5c',
    highlight: '#9a8874',
    shade: '#5c5043',
    accent: '#c99738',
    text: '#ece4d2',
  },
  corner: {
    base: '#3f5e4d',
    highlight: '#e3cfa6',
    shade: '#2a4034',
    accent: '#c99738',
    text: '#ece4d2',
  },
  bronze: {
    base: '#8a5636',
    highlight: '#b3764b',
    shade: '#613a23',
    accent: '#e0b55a',
    text: '#ece4d2',
  },
  gold: {
    base: '#b8892c',
    highlight: '#e0b55a',
    shade: '#855f19',
    accent: '#8c2626',
    text: '#1a1618',
  },
  platinum: {
    base: '#8b8d87',
    highlight: '#b5b5ab',
    shade: '#62645f',
    accent: '#2c4a3e',
    text: '#1a1618',
  },
  obsidian: {
    base: '#292428',
    highlight: '#423a40',
    shade: '#1d191c',
    accent: '#c99738',
    text: '#e3cfa6',
    bandText: '#e3cfa6',
  },
  syndicate: {
    base: '#241d21',
    highlight: '#8c2626',
    shade: '#1a1618',
    accent: '#a83333',
    text: '#ece4d2',
    bandText: '#ece4d2',
  },
  sovereign: {
    base: '#592127',
    highlight: '#c99738',
    shade: '#3b1419',
    accent: '#e0b55a',
    text: '#ece4d2',
  },
};

export type CardSpriteCard = Pick<
  CreditCard | CardTemplate,
  'id' | 'name' | 'shortName' | 'tier' | 'creditLimit' | 'paletteKey' | 'assetPath'
> & {
  balance?: number;
  apr?: number;
};

export interface CardSpriteProps {
  card: CardSpriteCard;
  size?: 'compact' | 'standard';
  active?: boolean;
  locked?: boolean;
  onClick?: () => void;
}

export const CARD_SPRITE_DIMENSIONS = {
  standard: { width: 96, height: 60 },
  compact: { width: 64, height: 40 },
} as const;

function formatCompactMoney(amount: number): string {
  if (amount < 1000 && Number.isInteger(amount)) {
    return `$${amount}`;
  }
  return formatCurrency(amount, { decimals: amount >= 1000 ? 1 : 0 });
}

export function CardSprite({
  card,
  size = 'standard',
  active = false,
  locked = false,
  onClick,
}: CardSpriteProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [card.assetPath]);

  const { width, height } = CARD_SPRITE_DIMENSIONS[size];
  const palette = CARD_PALETTES[card.paletteKey] ?? CARD_PALETTES.builder;
  const isCompact = size === 'compact';

  const balance = card.balance ?? 0;
  const utilRatio =
    card.creditLimit > 0 ? Math.max(0, Math.min(1, balance / card.creditLimit)) : 0;
  const utilBarWidth = Math.round(utilRatio * 100);

  const innerContent = !imgFailed ? (
    <img
      src={card.assetPath}
      alt={card.name}
      width={width}
      height={height}
      className="card-sprite-img"
      draggable={false}
      onError={() => setImgFailed(true)}
    />
  ) : (
    <div
      className={`card-sprite-face ${isCompact ? 'card-sprite-face--compact' : 'card-sprite-face--standard'}`}
      style={{
        backgroundColor: palette.base,
        color: palette.text,
        boxShadow: `inset 0 -3px 0 ${palette.shade}`,
      }}
    >
      {/* Top tier accent band */}
      <div
        className="card-sprite-top-band"
        style={{ backgroundColor: palette.highlight }}
      >
        <span
          className="card-sprite-tier-dot"
          style={{ backgroundColor: palette.accent }}
        />
        <span
          className="card-sprite-short"
          style={palette.bandText ? { color: palette.bandText } : undefined}
        >
          {card.shortName}
        </span>
      </div>

      {/* Middle row: EMV pixel chip + subtle card digits/tier */}
      <div className="card-sprite-mid">
        <span
          className="card-sprite-chip"
          style={{ backgroundColor: palette.accent }}
          aria-hidden="true"
        />
        {!isCompact && (
          <span className="card-sprite-tier-tag">{card.tier.toUpperCase()}</span>
        )}
      </div>

      {/* Bottom mini balance/limit strip */}
      <div className="card-sprite-bottom">
        <div className="card-sprite-nums">
          <span>
            {card.balance !== undefined
              ? `${formatCompactMoney(balance)}/${formatCompactMoney(card.creditLimit)}`
              : `LIM ${formatCompactMoney(card.creditLimit)}`}
          </span>
        </div>
        <div
          className="card-sprite-util-track"
          style={{ backgroundColor: palette.shade }}
        >
          <div
            className="card-sprite-util-fill"
            style={{
              width: `${utilBarWidth}%`,
              backgroundColor:
                utilRatio > 0.3
                  ? '#a83333'
                  : utilRatio >= 0.01 && utilRatio <= 0.14
                    ? '#3c7a47'
                    : palette.accent,
            }}
          />
        </div>
      </div>
    </div>
  );

  const className = [
    'card-sprite-frame',
    `card-sprite-frame--${size}`,
    active ? 'card-sprite-frame--active' : '',
    locked ? 'card-sprite-frame--locked' : '',
    onClick ? 'card-sprite-frame--clickable' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const sharedStyle = {
    width: `${width}px`,
    height: `${height}px`,
  };

  if (onClick) {
    return (
      <button
        type="button"
        className={className}
        style={sharedStyle}
        onClick={onClick}
        title={card.name}
        aria-label={card.name}
      >
        {innerContent}
        {locked && <span className="card-sprite-lock-tag">LOCK</span>}
      </button>
    );
  }

  return (
    <div
      className={className}
      style={sharedStyle}
      title={card.name}
      aria-label={card.name}
    >
      {innerContent}
      {locked && <span className="card-sprite-lock-tag">LOCK</span>}
    </div>
  );
}
