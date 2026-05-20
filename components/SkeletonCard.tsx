import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';

function Shimmer({ width, height, borderRadius = 8 }: {
  width: number | `${number}%`;
  height: number;
  borderRadius?: number;
}) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={{ width, height, borderRadius, backgroundColor: '#e8e8e8', opacity }}
    />
  );
}

export default function SkeletonCard() {
  return (
    <View className="bg-white rounded-xl overflow-hidden mb-3" style={{
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    }}>
      <Shimmer width="100%" height={200} borderRadius={0} />

      <View className="p-[14px]">
        <View className="flex-row items-center justify-between">
          <Shimmer width={72} height={20} borderRadius={10} />
          <Shimmer width={80} height={14} borderRadius={6} />
        </View>

        <View className="gap-[6px] mt-[10px]">
          <Shimmer width="85%" height={16} />
          <Shimmer width="60%" height={16} />
        </View>

        <View className="mt-[10px]">
          <Shimmer width="70%" height={13} />
        </View>

        <View className="flex-row items-center justify-between mt-[14px]">
          <View className="flex-row items-center gap-2">
            <Shimmer width={28} height={28} borderRadius={14} />
            <Shimmer width={70} height={13} />
          </View>
          <View className="flex-row gap-[14px]">
            <Shimmer width={40} height={16} />
            <Shimmer width={40} height={16} />
          </View>
        </View>
      </View>
    </View>
  );
}
