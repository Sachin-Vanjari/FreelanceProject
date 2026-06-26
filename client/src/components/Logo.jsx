import logoImg from './newlogo.png';

const STUDIO_NAME = 'Bernard Dance Studio';

function Logo({ compact }) {
  return (
    <div className={`flex items-center ${compact ? 'justify-center' : 'justify-start'} gap-3`}>
      <img
        src={logoImg}
        alt=""
        className="h-12 w-12 shrink-0 rounded-3xl bg-[#1A1A1A] object-contain shadow-glow"
      />
      {!compact && (
        <div className="space-y-0.5 leading-tight">
          <p className="text-xl font-black tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]">{STUDIO_NAME}</p>
          <p className="text-xs uppercase tracking-[0.35em] text-amber-300">Dance Studio</p>
        </div>
      )}
    </div>
  );
}

export default Logo;

