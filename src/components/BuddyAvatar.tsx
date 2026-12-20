import { useEffect, useState } from 'react';
import { getBuddyById } from '../constants/buddies';
import { useAppStore } from '../store/useAppStore';

interface BuddyAvatarProps {
  buddyId?: string | null;
  size?: number;
  mood?: 'happy' | 'cheer' | 'think' | 'idle';
  className?: string;
}

export function BuddyAvatar({ buddyId, size = 120, mood = 'happy', className = '' }: BuddyAvatarProps) {
  const buddy = getBuddyById(buddyId);
  const customImages = useAppStore((s) => s.publicSettings.customBuddyImages);
  const customSrc = customImages?.[buddy.id];
  const [imgFailed, setImgFailed] = useState(false);
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [customSrc]);

  useEffect(() => {
    let active = true;
    const schedule = () => {
      const delay = 2400 + Math.random() * 2800;
      return window.setTimeout(() => {
        if (!active || document.hidden) return;
        setBlink(true);
        setTimeout(() => {
          if (active) setBlink(false);
          if (active) timer = schedule();
        }, 150);
      }, delay);
    };
    let timer = schedule();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  if (customSrc && !imgFailed) {
    return (
      <div
        className={`relative rounded-3xl overflow-hidden shadow-md border border-slate-200 dark:border-slate-700 shrink-0 ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={customSrc}
          alt={buddy.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const eyeScaleY = blink ? 0.14 : 1;
  const mouthPath =
    mood === 'cheer'
      ? 'M 43 69 Q 60 85 77 69 Z'
      : mood === 'think'
        ? 'M 49 71 Q 60 69 70 72'
        : 'M 45 68 Q 60 81 75 68';

  const isRobot = buddy.id === 'robo-buddy';
  const isDino = buddy.id === 'dino-dash';
  const isMask = buddy.id === 'web-wing';
  const isNinja = buddy.id === 'shadow-kid';
  const isWizard = buddy.id === 'sorcerer-mia';
  const isIron = buddy.id === 'iron-spark';
  const isShield = buddy.id === 'captain-shield';

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 select-none ${mood === 'cheer' ? 'animate-bounce' : 'buddy-float'} ${className}`}
      style={{ width: size, height: size }}
      aria-label={`${buddy.name} buddy avatar`}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-sm">
        {/* Soft background circle */}
        <circle cx="60" cy="60" r="54" fill={buddy.secondary} opacity="0.18" />
        <circle cx="60" cy="60" r="46" fill={buddy.primary} opacity="0.12" />

        {/* Shoulders / outfit */}
        <path
          d="M 24 110 C 26 86, 40 82, 60 82 C 80 82, 94 86, 96 110 Z"
          fill={buddy.primary}
        />
        {isShield && (
          <>
            <circle cx="91" cy="87" r="14" fill="#dc2626" stroke="#f8fafc" strokeWidth="2.5" />
            <circle cx="91" cy="87" r="8" fill="#1d4ed8" />
            <polygon points="91,81 92.8,85.5 97,85.8 93.7,88.6 94.8,92.8 91,90.4 87.2,92.8 88.3,88.6 85,85.8 89.2,85.5" fill="#fff" />
          </>
        )}
        {isIron && (
          <circle cx="60" cy="96" r="7" fill="#38bdf8" stroke="#fef08a" strokeWidth="2" />
        )}
        {isWizard && (
          <g transform="translate(88 66) rotate(18)">
            <rect x="0" y="0" width="4" height="32" rx="2" fill="#581c87" />
            <polygon points="2,-8 4,-2 10,-2 5,2 7,8 2,4 -3,8 -1,2 -6,-2 0,-2" fill="#facc15" />
          </g>
        )}

        {/* Robot antenna */}
        {isRobot && (
          <>
            <line x1="60" y1="22" x2="60" y2="10" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
            <circle cx="60" cy="9" r="5.5" fill={mood === 'cheer' ? '#facc15' : '#22c55e'} />
          </>
        )}

        {/* Dino crest */}
        {isDino && (
          <g fill="#facc15">
            <polygon points="48,22 55,10 60,22" />
            <polygon points="58,21 65,9 71,22" />
            <polygon points="39,28 43,16 50,24" />
          </g>
        )}

        {/* Head */}
        {isRobot ? (
          <rect x="28" y="24" width="64" height="58" rx="18" fill="#e2e8f0" stroke="#0284c7" strokeWidth="3.5" />
        ) : isDino ? (
          <ellipse cx="60" cy="54" rx="33" ry="30" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
        ) : isMask ? (
          <ellipse cx="60" cy="54" rx="30" ry="32" fill="#dc2626" />
        ) : isIron ? (
          <rect x="31" y="24" width="58" height="60" rx="24" fill="#b91c1c" />
        ) : (
          <ellipse cx="60" cy="54" rx="30" ry="31" fill={buddy.id === 'balu' ? '#d4956a' : '#e0a980'} />
        )}

        {/* Hair / Helmet / Hat variations */}
        {buddy.id === 'balu' && (
          <path d="M 30 48 C 30 22, 90 22, 90 48 C 82 36, 40 34, 30 48 Z" fill="#1c1917" />
        )}
        {isMask && (
          <>
            <path d="M 32 45 L 88 45 M 60 22 L 60 85 M 40 28 L 80 80 M 80 28 L 40 80" stroke="#7f1d1d" strokeWidth="1.2" opacity="0.55" />
            <ellipse cx="48" cy="52" rx="9" ry="7" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" transform="rotate(-12 48 52)" />
            <ellipse cx="72" cy="52" rx="9" ry="7" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" transform="rotate(12 72 52)" />
          </>
        )}
        {isNinja && (
          <>
            <path d="M 30 45 C 32 20, 88 20, 90 45 Z" fill="#1e293b" />
            <rect x="29" y="34" width="62" height="10" rx="3" fill="#0ea5e9" />
            <rect x="48" y="36" width="24" height="6" rx="2" fill="#e2e8f0" />
          </>
        )}
        {isShield && (
          <>
            <path d="M 30 46 C 30 19, 90 19, 90 46 Z" fill="#1d4ed8" />
            <text x="60" y="38" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800">A</text>
          </>
        )}
        {isIron && (
          <>
            <rect x="36" y="32" width="48" height="44" rx="16" fill="#eab308" />
            <rect x="41" y="48" width="14" height="6" rx="3" fill="#e0f2fe" />
            <rect x="65" y="48" width="14" height="6" rx="3" fill="#e0f2fe" />
          </>
        )}
        {isWizard && (
          <>
            <path d="M 28 46 C 28 22, 92 22, 92 46 C 80 34, 42 34, 28 46 Z" fill="#312e81" />
            <polygon points="60,4 38,34 82,34" fill="#6d28d9" />
            <ellipse cx="60" cy="34" rx="34" ry="6" fill="#5b21b6" />
            <circle cx="56" cy="22" r="2.2" fill="#fef08a" />
            <circle cx="67" cy="28" r="1.8" fill="#5eead4" />
          </>
        )}

        {/* Standard Eyes */}
        {!isMask && !isIron && (
          <g>
            {isRobot ? (
              <rect x="38" y="40" width="44" height="22" rx="9" fill="#0f172a" />
            ) : null}
            <g transform={`translate(48 52) scale(1 ${eyeScaleY})`}>
              <circle cx="0" cy="0" r={isRobot ? 5.5 : 4.5} fill={isRobot ? '#38bdf8' : '#0f172a'} />
              {!isRobot && <circle cx="1.5" cy="-1.5" r="1.5" fill="#ffffff" />}
            </g>
            <g transform={`translate(72 52) scale(1 ${eyeScaleY})`}>
              <circle cx="0" cy="0" r={isRobot ? 5.5 : 4.5} fill={isRobot ? '#38bdf8' : '#0f172a'} />
              {!isRobot && <circle cx="1.5" cy="-1.5" r="1.5" fill="#ffffff" />}
            </g>
          </g>
        )}

        {/* Rosy cheeks */}
        {!isMask && !isIron && !isRobot && (
          <>
            <circle cx="40" cy="63" r="4.5" fill="#fb7185" opacity="0.32" />
            <circle cx="80" cy="63" r="4.5" fill="#fb7185" opacity="0.32" />
          </>
        )}

        {/* Mouth */}
        {!isMask && (
          <path
            d={mouthPath}
            fill={mood === 'cheer' ? '#7f1d1d' : 'none'}
            stroke={isRobot ? '#38bdf8' : '#7c2d12'}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        )}

        {/* Cheer sparkles */}
        {mood === 'cheer' && (
          <g fill="#facc15">
            <circle cx="20" cy="30" r="3" />
            <circle cx="101" cy="28" r="3.5" />
            <circle cx="16" cy="62" r="2.2" />
          </g>
        )}

        {/* Balu's warm smile tilak / laddoo badge */}
        {buddy.id === 'balu' && (
          <circle cx="60" cy="96" r="8" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
        )}
      </svg>
    </div>
  );
}
