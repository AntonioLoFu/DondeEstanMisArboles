import Svg, { Circle } from 'react-native-svg';

type Props = { size?: number };

export function AppLogo({ size = 52 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 512 512">
      <Circle cx="256" cy="256" r="256" fill="#1c2e1c" />
      <Circle cx="256" cy="256" r="224" fill="#213521" />
      <Circle cx="256" cy="256" r="192" fill="#2d5a2d" />
      <Circle cx="256" cy="256" r="160" fill="#3a6e30" />
      <Circle cx="256" cy="256" r="128" fill="#4e8038" />
      <Circle cx="256" cy="256" r="96"  fill="#5b8c3a" />
      <Circle cx="256" cy="256" r="64"  fill="#7aaa50" />
      <Circle cx="256" cy="256" r="36"  fill="#9cc040" />
      <Circle cx="256" cy="256" r="14"  fill="#c4e070" />
    </Svg>
  );
}
