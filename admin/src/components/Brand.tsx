import { project } from '@/project/config';

/** The client's logo, or the first letter of the name on the accent colour. */
export function BrandMark({ size = 38 }: { size?: number }) {
  const { name, logo } = project.brand;
  return logo
    ? <img src={logo} alt="" width={size} height={size} className="shrink-0 rounded-[10px] object-contain" />
    : <span aria-hidden className="grid shrink-0 place-items-center rounded-[10px] bg-accent-fill font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.46 }}>{name.trim()[0]?.toUpperCase()}</span>;
}
