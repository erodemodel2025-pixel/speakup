import { useEffect, useState } from 'react';
import { JUDGE_LOOKS } from '../constants/buddies';

export type JudgeState = 'idle' | 'speaking' | 'listening' | 'thinking' | 'patient';

type HandGesture =
  | 'rest'
  | 'open-palm'
  | 'count'
  | 'point'
  | 'shrug'
  | 'thumbs-up'
  | 'steeple'
  | 'chin'
  | 'write-notes'
  | 'raise-hand'
  | 'hand-roll'
  | 'wave';

interface JudgeAvatarProps {
  variant?: number;
  state: JudgeState;
  micLevel?: number; // 0..1 live microphone energy when listening
  visemeTick?: number; // increments while speaking on word boundaries
}

export function JudgeAvatar({ variant = 0, state, micLevel = 0, visemeTick = 0 }: JudgeAvatarProps) {
  const judge = JUDGE_LOOKS[variant % JUDGE_LOOKS.length];
  const [blink, setBlink] = useState(false);
  const [headTilt, setHeadTilt] = useState(0);
  const [eyeX, setEyeX] = useState(0);
  const [eyeY, setEyeY] = useState(0);
  const [gesture, setGesture] = useState<HandGesture>('rest');
  const [nodOffset, setNodOffset] = useState(0);
  const [viseme, setViseme] = useState(0); // 0 closed, 1 small, 2 wide, 3 oo, 4 ee, 5 smile
  const [breath, setBreath] = useState(0);

  // Check reduced motion
  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Procedural non-repetitive idle + blink + glance + gesture scheduler
  useEffect(() => {
    if (prefersReduced) return;
    let active = true;
    let blinkTimer: number;
    let poseTimer: number;
    let breathTimer: number;

    const scheduleBlink = () => {
      const wait = 2100 + Math.random() * 3600;
      blinkTimer = window.setTimeout(() => {
        if (!active || document.hidden) {
          if (active) scheduleBlink();
          return;
        }
        setBlink(true);
        const doubleBlink = Math.random() < 0.22;
        window.setTimeout(() => {
          if (!active) return;
          setBlink(false);
          if (doubleBlink) {
            window.setTimeout(() => {
              if (!active) return;
              setBlink(true);
              window.setTimeout(() => {
                if (active) {
                  setBlink(false);
                  scheduleBlink();
                }
              }, 110);
            }, 130);
          } else {
            scheduleBlink();
          }
        }, 130);
      }, wait);
    };

    const schedulePose = () => {
      const wait = state === 'speaking' ? 1400 + Math.random() * 1400 : 2200 + Math.random() * 2600;
      poseTimer = window.setTimeout(() => {
        if (!active || document.hidden) {
          if (active) schedulePose();
          return;
        }
        if (state === 'listening') {
          setEyeX((Math.random() - 0.5) * 1.4);
          setEyeY(0.5);
          setHeadTilt((Math.random() - 0.5) * 5.2);
          const listenPool: HandGesture[] = ['rest', 'steeple', 'write-notes', 'chin', 'rest'];
          setGesture(listenPool[Math.floor(Math.random() * listenPool.length)]);
        } else if (state === 'speaking') {
          setEyeX((Math.random() - 0.5) * 2.0);
          setEyeY(0);
          setHeadTilt((Math.random() - 0.5) * 4.5);
          const speakPool: HandGesture[] = ['open-palm', 'count', 'hand-roll', 'point', 'steeple', 'open-palm', 'raise-hand'];
          setGesture(speakPool[Math.floor(Math.random() * speakPool.length)]);
        } else if (state === 'thinking') {
          setEyeX(3.0);
          setEyeY(-2.4);
          setHeadTilt(4.2);
          setGesture(Math.random() < 0.65 ? 'chin' : 'write-notes');
        } else if (state === 'patient') {
          setEyeX(0);
          setEyeY(0);
          setHeadTilt(-4.5);
          setGesture('open-palm');
        } else {
          // Idle variety: never repeats exact same loop
          setEyeX(Math.random() < 0.35 ? (Math.random() - 0.5) * 4.5 : 0);
          setEyeY(Math.random() < 0.25 ? 2.5 : 0);
          setHeadTilt((Math.random() - 0.5) * 4);
          const idlePool: HandGesture[] = ['rest', 'steeple', 'write-notes', 'rest', 'shrug', 'hand-roll'];
          setGesture(idlePool[Math.floor(Math.random() * idlePool.length)]);
        }
        schedulePose();
      }, wait);
    };

    const tickBreath = () => {
      breathTimer = window.setInterval(() => {
        if (document.hidden) return;
        setBreath((b) => (b + 0.08) % (Math.PI * 2));
      }, 60);
    };

    scheduleBlink();
    schedulePose();
    tickBreath();

    return () => {
      active = false;
      clearTimeout(blinkTimer);
      clearTimeout(poseTimer);
      clearInterval(breathTimer);
    };
  }, [state, prefersReduced]);

  // Attentive nod triggered by live mic peaks while listening
  useEffect(() => {
    if (state !== 'listening' || prefersReduced) {
      setNodOffset(0);
      return;
    }
    if (micLevel > 0.26 && Math.random() < 0.35) {
      setNodOffset(4.5);
      const t = window.setTimeout(() => setNodOffset(0), 280);
      return () => clearTimeout(t);
    }
  }, [micLevel, state, prefersReduced]);

  // 6-viseme lip sync loop while speaking
  useEffect(() => {
    if (state !== 'speaking') {
      setViseme(state === 'patient' || state === 'listening' ? 5 : 0);
      return;
    }
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setViseme(1 + Math.floor(Math.random() * 4));
    }, 125);
    return () => clearInterval(id);
  }, [state, visemeTick]);

  const leanScale = state === 'listening' ? 1.045 : 1.0;
  const breathY = Math.sin(breath) * 2.1;
  const headY = breathY + nodOffset;
  const browLift = state === 'listening' ? -2.2 : state === 'thinking' ? -3 : state === 'patient' ? -1.5 : 0;

  // Mouth path by viseme
  const renderMouth = () => {
    switch (viseme) {
      case 1:
        return <ellipse cx="140" cy="142" rx="9" ry="4" fill="#6b2b2b" />;
      case 2:
        return <ellipse cx="140" cy="143" rx="12" ry="7.5" fill="#5e2020" />;
      case 3:
        return <ellipse cx="140" cy="143" rx="6.5" ry="6.5" fill="#5e2020" />;
      case 4:
        return <path d="M 127 141 Q 140 147 153 141 Q 140 143 127 141 Z" fill="#f8fafc" stroke="#7c2d12" strokeWidth="1.8" />;
      case 5:
        return <path d="M 127 140 Q 140 148 153 140" fill="none" stroke="#6b3420" strokeWidth="2.4" strokeLinecap="round" />;
      default:
        return <path d="M 129 142 Q 140 144.5 151 142" fill="none" stroke="#6b3420" strokeWidth="2.4" strokeLinecap="round" />;
    }
  };

  // Left/right arm transforms for 12 hand gestures
  const armPose = () => {
    switch (gesture) {
      case 'open-palm':
        return { l: 'translate(-6, -14) rotate(-18 90 225)', r: 'translate(8, -16) rotate(18 190 225)' };
      case 'count':
        return { l: 'translate(0, -10) rotate(-6 90 225)', r: 'translate(12, -26) rotate(14 190 225)' };
      case 'point':
        return { l: 'translate(0, 0)', r: 'translate(10, -32) rotate(22 190 225)' };
      case 'shrug':
        return { l: 'translate(-8, -12) rotate(-12 90 225)', r: 'translate(8, -12) rotate(12 190 225)' };
      case 'thumbs-up':
        return { l: 'translate(0, 0)', r: 'translate(4, -28) rotate(8 190 225)' };
      case 'steeple':
        return { l: 'translate(26, -14) rotate(22 90 225)', r: 'translate(-26, -14) rotate(-22 190 225)' };
      case 'chin':
        return { l: 'translate(0, 0)', r: 'translate(-28, -58) rotate(-32 190 225)' };
      case 'write-notes':
        return { l: 'translate(10, 6)', r: 'translate(-12, 8) rotate(-10 190 225)' };
      case 'raise-hand':
        return { l: 'translate(0, 0)', r: 'translate(14, -34) rotate(16 190 225)' };
      case 'hand-roll':
        return { l: 'translate(6, -10) rotate(-8 90 225)', r: 'translate(-6, -14) rotate(12 190 225)' };
      case 'wave':
        return { l: 'translate(0, 0)', r: 'translate(18, -36) rotate(26 190 225)' };
      default:
        return { l: 'translate(0, 4)', r: 'translate(0, 4)' };
    }
  };

  const arms = armPose();

  return (
    <div
      className="relative flex items-end justify-center select-none pointer-events-none"
      style={{
        transform: `scale(${leanScale})`,
        transition: 'transform 650ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
      aria-label={`${judge.title} formal interviewer`}
    >
      <svg viewBox="0 0 280 285" className="w-[290px] sm:w-[340px] lg:w-[385px] h-auto drop-shadow-2xl">
        {/* Chair backrest subtle silhouette behind judge */}
        <rect x="74" y="54" width="132" height="190" rx="22" fill="#1c1917" opacity="0.72" />
        <rect x="82" y="62" width="116" height="176" rx="16" fill="#292524" opacity="0.6" />

        {/* Torso / Formal jacket */}
        <g style={{ transform: `translateY(${breathY * 0.7}px)`, transition: 'transform 120ms linear' }}>
          <path
            d="M 52 285 C 54 205, 86 184, 140 184 C 194 184, 226 205, 228 285 Z"
            fill={judge.suit}
          />
          {/* Crisp white shirt V */}
          <polygon points="116,184 164,184 140,262" fill="#f8fafc" />
          {/* Tie or scarf */}
          {judge.gender === 'male' ? (
            <>
              <polygon points="134,190 146,190 144,202 136,202" fill={judge.tie} />
              <polygon points="136,202 144,202 149,256 140,266 131,256" fill={judge.tie} />
            </>
          ) : (
            <path d="M 114 190 Q 140 218 166 190 L 154 268 L 126 268 Z" fill={judge.tie} opacity="0.88" />
          )}
          {/* Lapels */}
          <path d="M 116 184 L 98 228 L 120 250 L 138 258" fill="none" stroke="#0f172a" strokeWidth="3" opacity="0.45" />
          <path d="M 164 184 L 182 228 L 160 250 L 142 258" fill="none" stroke="#0f172a" strokeWidth="3" opacity="0.45" />
        </g>

        {/* Neck */}
        <rect x="125" y="156" width="30" height="34" rx="10" fill={judge.skin} />
        <ellipse cx="140" cy="166" rx="15" ry="6" fill="#000" opacity="0.12" />

        {/* Head Group */}
        <g
          style={{
            transform: `translateY(${headY}px) rotate(${headTilt}deg)`,
            transformOrigin: '140px 155px',
            transition: 'transform 480ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Ears */}
          <ellipse cx="97" cy="118" rx="7" ry="12" fill={judge.skin} />
          <ellipse cx="183" cy="118" rx="7" ry="12" fill={judge.skin} />

          {/* Back hair for female judge */}
          {judge.gender === 'female' && (
            <path d="M 94 110 C 90 158, 98 175, 114 176 L 166 176 C 182 175, 190 158, 186 110 Z" fill={judge.hair} />
          )}

          {/* Face shape */}
          <ellipse cx="140" cy="114" rx="43" ry="50" fill={judge.skin} />

          {/* Hair */}
          {judge.gender === 'male' ? (
            <path d="M 98 102 C 98 58, 182 58, 182 102 C 174 78, 116 74, 98 102 Z" fill={judge.hair} />
          ) : (
            <path d="M 96 105 C 96 58, 184 58, 184 105 C 166 76, 128 74, 96 105 Z" fill={judge.hair} />
          )}

          {/* Eyebrows */}
          <path
            d={`M 114 ${98 + browLift} Q 124 ${94 + browLift} 133 ${98 + browLift}`}
            fill="none"
            stroke={judge.hair}
            strokeWidth="3.2"
            strokeLinecap="round"
            style={{ transition: 'd 260ms ease' }}
          />
          <path
            d={`M 147 ${98 + browLift} Q 156 ${94 + browLift} 166 ${98 + browLift}`}
            fill="none"
            stroke={judge.hair}
            strokeWidth="3.2"
            strokeLinecap="round"
            style={{ transition: 'd 260ms ease' }}
          />

          {/* Eyes */}
          <g transform="translate(123 111)">
            <ellipse cx="0" cy="0" rx="8" ry={blink ? 0.8 : 5.2} fill="#f8fafc" />
            {!blink && <circle cx={eyeX} cy={eyeY} r="3.4" fill="#1e293b" />}
            {!blink && <circle cx={eyeX + 1.1} cy={eyeY - 1.1} r="1.1" fill="#ffffff" />}
          </g>
          <g transform="translate(157 111)">
            <ellipse cx="0" cy="0" rx="8" ry={blink ? 0.8 : 5.2} fill="#f8fafc" />
            {!blink && <circle cx={eyeX} cy={eyeY} r="3.4" fill="#1e293b" />}
            {!blink && <circle cx={eyeX + 1.1} cy={eyeY - 1.1} r="1.1" fill="#ffffff" />}
          </g>

          {/* Formal glasses */}
          {judge.glasses && (
            <g fill="none" stroke="#1e293b" strokeWidth="2.1" opacity="0.82">
              <rect x="111" y="103" width="23" height="15" rx="4" />
              <rect x="146" y="103" width="23" height="15" rx="4" />
              <line x1="134" y1="109" x2="146" y2="109" />
            </g>
          )}

          {/* Nose */}
          <path d="M 140 112 L 137 128 Q 140 131 144 128" fill="none" stroke="#9c6b49" strokeWidth="1.9" strokeLinecap="round" />

          {/* Female subtle bindi */}
          {judge.gender === 'female' && (
            <circle cx="140" cy="96" r="2.2" fill="#991b1b" />
          )}

          {/* Mouth */}
          {renderMouth()}
        </g>

        {/* Left Arm / Hand Gesture */}
        <g
          style={{
            transform: arms.l,
            transition: 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <path d="M 78 212 Q 66 238 92 252" fill="none" stroke={judge.suit} strokeWidth="22" strokeLinecap="round" />
          <circle cx="94" cy="252" r="10.5" fill={judge.skin} />
        </g>

        {/* Right Arm / Hand Gesture */}
        <g
          style={{
            transform: arms.r,
            transition: 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <path d="M 202 212 Q 214 238 188 252" fill="none" stroke={judge.suit} strokeWidth="22" strokeLinecap="round" />
          <circle cx="186" cy="252" r="10.5" fill={judge.skin} />
          {gesture === 'write-notes' && (
            <rect x="172" y="246" width="3.5" height="22" rx="1.5" fill="#1e293b" transform="rotate(-32 174 252)" />
          )}
        </g>

        {/* Thinking subtle dots */}
        {state === 'thinking' && (
          <g fill="#f8fafc" opacity="0.88">
            <circle cx="204" cy="74" r="4.5" />
            <circle cx="218" cy="68" r="5.5" />
            <circle cx="234" cy="62" r="6.5" />
          </g>
        )}
      </svg>
    </div>
  );
}
