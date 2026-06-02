import logoAsset from "@/assets/nexses-logo.png.asset.json";

export const Logo = ({ className = "h-8" }: { className?: string }) => (
  <img
    src={logoAsset.url}
    alt="Nexses"
    className={`${className} w-auto object-contain select-none`}
    draggable={false}
  />
);
