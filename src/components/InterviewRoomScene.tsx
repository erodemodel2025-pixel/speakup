import { useEffect, useState, type ReactNode } from 'react';
import { JUDGE_LOOKS } from '../constants/buddies';

interface InterviewRoomSceneProps {
  judgeVariant: number;
  children: ReactNode;
}

export function InterviewRoomScene({ judgeVariant, children }: InterviewRoomSceneProps) {
  const judge = JUDGE_LOOKS[judgeVariant % JUDGE_LOOKS.length];
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const secDeg = now.getSeconds() * 6;
  const minDeg = now.getMinutes() * 6 + now.getSeconds() * 0.1;
  const hrDeg = (now.getHours() % 12) * 30 + now.getMinutes() * 0.5;

  return (
    <div className="relative w-full h-full overflow-hidden bg-stone-900 select-none">
      {/* Ceiling & perspective gradient */}
      <div
        className="absolute inset-x-0 top-0 h-[19%]"
        style={{
          background: 'linear-gradient(180deg, #2b241d 0%, #3d332a 70%, #2d251d 100%)',
        }}
      />

      {/* Rotating Ceiling Fan (with shadow + subtle wobble) */}
      <div className="absolute top-[2%] left-1/2 -translate-x-1/2 z-10 pointer-events-none fan-wobble">
        <div className="relative w-[340px] h-[66px] flex items-center justify-center">
          {/* Soft shadow on ceiling */}
          <div className="absolute w-[310px] h-[42px] rounded-full bg-black/30 blur-md top-2" />
          {/* Downrod */}
          <div className="w-2.5 h-8 bg-stone-600 rounded-b-sm absolute -top-3" />
          {/* Blade disc flattened in perspective */}
          <div
            className="relative w-[290px] h-[290px]"
            style={{ transform: 'rotateX(76deg)', transformStyle: 'preserve-3d' }}
          >
            <div className="absolute inset-0 fan-spin">
              {/* Motion blur halo */}
              <div className="absolute inset-2 rounded-full border-[18px] border-amber-100/10 blur-[3px]" />
              {[0, 120, 240].map((deg) => (
                <div
                  key={deg}
                  className="absolute left-1/2 top-1/2 w-[132px] h-[28px] -translate-y-1/2 origin-left rounded-r-full"
                  style={{
                    transform: `rotate(${deg}deg)`,
                    background: 'linear-gradient(90deg, #4a3728 0%, #6b4e38 40%, #8c6a4d 100%)',
                    boxShadow: '0 6px 12px rgba(0,0,0,0.35)',
                  }}
                />
              ))}
            </div>
          </div>
          {/* Motor hub */}
          <div className="absolute w-14 h-7 rounded-full bg-gradient-to-b from-stone-500 via-stone-700 to-stone-900 border border-stone-400/30 shadow-lg" />
        </div>
      </div>

      {/* Back Wall with wood panelling */}
      <div
        className="absolute inset-x-0 top-[18%] bottom-[22%]"
        style={{
          background: 'linear-gradient(180deg, #463a2f 0%, #3a3027 55%, #2d241c 100%)',
        }}
      >
        {/* Subtle vertical wood slats */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.35) 0px, rgba(0,0,0,0.35) 2px, transparent 2px, transparent 68px)',
          }}
        />

        {/* Lower wainscoting panel */}
        <div
          className="absolute inset-x-0 bottom-0 h-[44%] border-t-4 border-amber-950/70"
          style={{
            background: 'linear-gradient(180deg, #3c2618 0%, #2d1b10 100%)',
          }}
        />

        {/* Window on the left with drifting daylight */}
        <div className="hidden md:block absolute left-[5%] top-[10%] w-[16%] h-[58%] rounded-sm border-[7px] border-[#2e1e12] bg-gradient-to-b from-sky-200/75 via-amber-100/65 to-amber-200/45 overflow-hidden shadow-inner">
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1.5 bg-[#2e1e12]" />
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 bg-[#2e1e12]" />
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-amber-50/50 to-white/40 sun-drift" />
        </div>

        {/* Soft sunbeam ray across wall */}
        <div
          className="hidden md:block absolute left-[12%] top-[14%] w-[36%] h-[90%] pointer-events-none sun-drift"
          style={{
            background: 'linear-gradient(125deg, rgba(254,243,199,0.22) 0%, transparent 65%)',
            transform: 'skewX(-18deg)',
          }}
        />

        {/* Framed Certificates (center-left & center-right) */}
        <div className="hidden sm:block absolute left-[27%] top-[14%] w-24 h-30 bg-[#f4efe4] border-[6px] border-[#52351f] shadow-lg p-2.5">
          <div className="w-full h-full border border-amber-700/35 flex flex-col items-center justify-center gap-1.5">
            <div className="w-8 h-1 bg-stone-500/70 rounded" />
            <div className="w-12 h-0.5 bg-stone-400/70 rounded" />
            <div className="w-10 h-0.5 bg-stone-400/70 rounded" />
            <div className="w-4 h-4 rounded-full border-2 border-amber-700/60 mt-1" />
          </div>
        </div>

        {/* Live Analog Wall Clock */}
        <div className="absolute right-[26%] top-[10%] w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-[#f8f5ec] border-[6px] border-[#3d2817] shadow-xl flex items-center justify-center">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => (
              <line
                key={a}
                x1="50"
                y1="10"
                x2="50"
                y2={a % 90 === 0 ? 18 : 14}
                stroke="#292524"
                strokeWidth={a % 90 === 0 ? 2.8 : 1.4}
                transform={`rotate(${a} 50 50)`}
              />
            ))}
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="29"
              stroke="#1c1917"
              strokeWidth="4"
              strokeLinecap="round"
              transform={`rotate(${hrDeg} 50 50)`}
            />
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="19"
              stroke="#1c1917"
              strokeWidth="2.6"
              strokeLinecap="round"
              transform={`rotate(${minDeg} 50 50)`}
            />
            <line
              x1="50"
              y1="56"
              x2="50"
              y2="14"
              stroke="#b91c1c"
              strokeWidth="1.4"
              strokeLinecap="round"
              transform={`rotate(${secDeg} 50 50)`}
            />
            <circle cx="50" cy="50" r="3.4" fill="#1c1917" />
          </svg>
        </div>

        {/* Bookshelf on the right */}
        <div className="hidden md:flex flex-col justify-between absolute right-[4.5%] top-[12%] w-[16%] h-[68%] bg-[#2d1b10] border-[6px] border-[#422716] p-2.5 shadow-inner">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-end gap-1 h-[28%] border-b-4 border-[#51321c] px-1">
              <div className="w-3 h-[85%] bg-emerald-900 rounded-t-[1px]" />
              <div className="w-4 h-[72%] bg-amber-900 rounded-t-[1px]" />
              <div className="w-3.5 h-[90%] bg-slate-700 rounded-t-[1px]" />
              <div className="w-4 h-[78%] bg-rose-900 rounded-t-[1px]" />
              <div className="w-3 h-[82%] bg-indigo-900 rounded-t-[1px]" />
              <div className="w-3.5 h-[66%] bg-stone-600 rounded-t-[1px]" />
            </div>
          ))}
        </div>

        {/* Flag stand (subtle tricolour ribbon motif) */}
        <div className="hidden lg:flex flex-col items-center absolute left-[23%] bottom-[2%] opacity-80">
          <div className="relative w-1.5 h-44 bg-amber-600 rounded-t">
            <div className="absolute left-1.5 top-2 w-10 h-14 shadow-md" style={{ background: 'linear-gradient(180deg, #f97316 0%, #f97316 33%, #f8fafc 33%, #f8fafc 66%, #15803d 66%, #15803d 100%)', transform: 'skewY(10deg)' }} />
          </div>
          <div className="w-8 h-2.5 rounded-t bg-amber-700" />
        </div>
      </div>

      {/* Depth-of-field subtle softening behind judge */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-black/35 pointer-events-none" />

      {/* Judge seated layer */}
      <div className="absolute inset-x-0 bottom-[18%] flex justify-center items-end z-10 pointer-events-none">
        {children}
      </div>

      {/* Foreground Polished Wooden Desk */}
      <div className="absolute inset-x-0 bottom-0 h-[24%] z-20 pointer-events-none">
        {/* Desk top edge highlight */}
        <div
          className="h-6 w-full border-b border-amber-950/60"
          style={{
            background: 'linear-gradient(180deg, #6e4526 0%, #4e2f19 100%)',
          }}
        />
        {/* Desk front body */}
        <div
          className="h-full w-full relative"
          style={{
            background: 'linear-gradient(180deg, #3f2513 0%, #27160b 100%)',
          }}
        >
          {/* Brass Nameplate */}
          <div className="absolute left-1/2 -translate-x-1/2 -top-4 px-5 py-1.5 rounded bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 border border-amber-200/60 shadow-lg text-center min-w-[168px]">
            <p className="text-[11px] font-bold tracking-wider text-stone-950 leading-none uppercase whitespace-nowrap">
              {judge.title}
            </p>
            <p className="text-[9px] font-semibold text-stone-900/80 leading-tight mt-0.5 whitespace-nowrap">
              {judge.role}
            </p>
          </div>

          {/* Notepad & Pen on desk right */}
          <div className="hidden sm:block absolute right-[12%] -top-2 w-28 h-8 bg-[#f8f5ec] border border-stone-300 rounded-sm shadow-md -rotate-3">
            <div className="h-0.5 w-16 bg-slate-300 mx-auto mt-2" />
            <div className="h-0.5 w-14 bg-slate-300 mx-auto mt-1.5" />
          </div>

          {/* Water glass on desk left */}
          <div className="hidden sm:block absolute left-[18%] -top-9 w-6 h-10 rounded-b-md border border-sky-100/50 bg-sky-200/20 backdrop-blur-[1px] shadow-inner">
            <div className="absolute inset-x-0 bottom-0 h-5 bg-sky-200/35 rounded-b-md" />
          </div>

          {/* Warm Desk Lamp glow on far left */}
          <div className="hidden lg:block absolute left-[6%] -top-12 w-24 h-24 rounded-full bg-amber-300/25 blur-2xl lamp-flicker" />
        </div>
      </div>

      {/* Soft cinematic vignette */}
      <div
        className="absolute inset-0 pointer-events-none z-20"
        style={{
          background: 'radial-gradient(circle at center, transparent 52%, rgba(0,0,0,0.46) 100%)',
        }}
      />
    </div>
  );
}
