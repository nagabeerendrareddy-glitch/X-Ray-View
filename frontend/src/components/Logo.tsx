interface LogoProps {
  size?: number;
  showWordmark?: boolean;
}

export function Logo({ size = 24, showWordmark = true }: LogoProps) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, lineHeight: 1 }}>
      <img
        src="/logo-mark.png"
        alt="X-Ray View logo"
        style={{
          height: size,
          width: 'auto',
          display: 'block',
          flexShrink: 0,
          mixBlendMode: 'screen',
          transform: 'translateY(-1.5px)',
        }}
      />
      {showWordmark && (
        <span
          className="brand-wordmark"
          style={{ display: 'inline-block', lineHeight: 0.85, transform: 'translateY(1px)' }}
        >
          X-Ray View
        </span>
      )}
    </span>
  );
}
