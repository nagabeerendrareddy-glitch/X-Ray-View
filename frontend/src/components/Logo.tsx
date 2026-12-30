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
        }}
      />
      {showWordmark && (
        <span
          className="brand-wordmark"
          style={{ display: 'inline-flex', alignItems: 'center', height: size, lineHeight: 1, paddingTop: 2 }}
        >
          X-Ray View
        </span>
      )}
    </span>
  );
}
