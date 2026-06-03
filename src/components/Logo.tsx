import logoAsset from "@/assets/nexses-logo-v2.png.asset.json";

export const Logo = ({ className = "h-8" }: { className?: string }) => (
  <img
    src={logoAsset.url}
    alt="Nexses"
    className={`${className} w-auto object-contain select-none drop-shadow-[0_0_18px_hsl(var(--primary)/0.35)]`}
    draggable={false}
  />
);
