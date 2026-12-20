import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName = 'feed' | 'shorts' | 'videos' | 'profile' | 'heart' | 'comment' | 'share' | 'search' | 'pin' | 'play' | 'pause' | 'eye';

/** Clean 24px line icons; `filled` gives the solid variant (active tab, liked heart). */
export function Icon({ name, size = 24, color = '#1d1d1f', filled = false, stroke = 1.8, inner = '#fff' }: { name: IconName; size?: number; color?: string; filled?: boolean; stroke?: number; inner?: string }) {
  const sw = stroke;
  const line = { stroke: color, strokeWidth: sw, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: filled ? color : 'none' };
  let body = null;
  switch (name) {
    case 'feed':
      body = (
        <>
          <Path d="M4 6.5A3.5 3.5 0 0 1 7.5 3h9A3.5 3.5 0 0 1 20 6.5v6a3.5 3.5 0 0 1-3.5 3.5H11l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A3.5 3.5 0 0 1 4 12.9z" {...line} />
          <Path d="M8.5 8.5h7M8.5 11.5h4.5" stroke={filled ? inner : color} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
      break;
    case 'shorts':
      body = (
        <>
          <Rect x={5.5} y={2.75} width={13} height={18.5} rx={3.6} {...line} />
          <Path d="M10.4 9.3v5.4c0 .5.5.8.9.5l4-2.7a.6.6 0 0 0 0-1l-4-2.7c-.4-.3-.9 0-.9.5z" fill={filled ? inner : color} />
        </>
      );
      break;
    case 'videos':
      body = (
        <>
          <Rect x={2.75} y={4.75} width={18.5} height={14.5} rx={3.6} {...line} />
          <Path d="M10.2 9.2v5.6c0 .5.5.8.9.5l4.2-2.8a.6.6 0 0 0 0-1l-4.2-2.8c-.4-.3-.9 0-.9.5z" fill={filled ? inner : color} />
        </>
      );
      break;
    case 'profile':
      body = filled ? (
        <>
          <Circle cx={12} cy={12} r={9.25} fill={color} stroke={color} strokeWidth={sw} />
          <Circle cx={12} cy={9.6} r={3.1} fill={inner} />
          <Path d="M6.6 18.1c1.2-2 3.2-3.1 5.4-3.1s4.2 1.1 5.4 3.1" stroke={inner} strokeWidth={sw} strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <Circle cx={12} cy={12} r={9.25} {...line} />
          <Circle cx={12} cy={9.6} r={3.1} {...line} />
          <Path d="M6.6 18.1c1.2-2 3.2-3.1 5.4-3.1s4.2 1.1 5.4 3.1" {...line} fill="none" />
        </>
      );
      break;
    case 'heart':
      body = <Path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.1a4.3 4.3 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20z" {...line} />;
      break;
    case 'comment':
      body = <Path d="M20 11.6c0 4-3.6 7.2-8 7.2-1.2 0-2.3-.2-3.3-.6L4.5 19.5l1.2-3.4A6.9 6.9 0 0 1 4 11.6c0-4 3.6-7.2 8-7.2s8 3.2 8 7.2z" {...line} />;
      break;
    case 'share':
      body = (
        <>
          <Path d="M12 3.8v11M8 7.5l4-3.9 4 3.9" {...line} fill="none" />
          <Path d="M7 11H6a2 2 0 0 0-2 2v5.2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V13a2 2 0 0 0-2-2h-1" {...line} fill="none" />
        </>
      );
      break;
    case 'search':
      body = (
        <>
          <Circle cx={10.8} cy={10.8} r={6.3} {...line} fill="none" />
          <Path d="M15.5 15.5 20 20" {...line} />
        </>
      );
      break;
    case 'pin':
      body = (
        <>
          <Path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" {...line} fill="none" />
          <Circle cx={12} cy={10} r={2.3} {...line} fill="none" />
        </>
      );
      break;
    case 'play':
      body = <Path d="M8 5.6v12.8c0 .8.9 1.3 1.6.9l10-6.4a1 1 0 0 0 0-1.8l-10-6.4C8.9 4.3 8 4.8 8 5.6z" fill={color} />;
      break;
    case 'pause':
      body = (
        <>
          <Rect x={6.5} y={5} width={3.8} height={14} rx={1.2} fill={color} />
          <Rect x={13.7} y={5} width={3.8} height={14} rx={1.2} fill={color} />
        </>
      );
      break;
    case 'eye':
      body = (
        <>
          <Path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12z" {...line} fill="none" />
          <Circle cx={12} cy={12} r={2.8} {...line} fill="none" />
        </>
      );
      break;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {body}
    </Svg>
  );
}
