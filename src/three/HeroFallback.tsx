/** Lightweight image fallback for browsers where WebGL is unavailable. */
export function HeroFallback() {
  return (
    <div className="hero-canvas hero-fallback" aria-hidden="true">
      <div className="hero-fallback__glow" />
      <img
        className="hero-fallback__character"
        src="/characters/arslan-ai-studio-character.png"
        alt=""
        draggable={false}
      />
    </div>
  );
}
