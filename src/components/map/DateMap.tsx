import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, type Region } from 'react-native-maps';

import { MapUnavailable } from '@/components/map/MapUnavailable';
import type { MapMarker, MapSelection } from '@/components/map/types';
import { AppText } from '@/components/ui/AppText';
import { clusterPoints } from '@/lib/cluster';
import { regionForCoordinates, type Coordinate } from '@/lib/geo';
import { borderWidth, colors, radius } from '@/theme';

type Props = {
  /** 이동 경로 (순서대로). 비어 있어도 됨 */
  path?: Coordinate[];
  markers?: MapMarker[];
  /** 마커를 눌렀을 때. 묶음이면 안의 마커 전부가 `markers`로 온다 */
  onSelect?: (selection: MapSelection) => void;
  /** 경로·마커가 바뀌면 전부 보이도록 카메라를 맞춘다 (기본 true) */
  fitToContent?: boolean;
  /** 같은 자리 사진 핀을 묶을지 (기본 true) */
  cluster?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** 서울 시청 — 보여 줄 게 아직 없을 때 첫 화면 */
const DEFAULT_REGION: Region = {
  latitude: 37.5665,
  longitude: 126.978,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

const EDGE_PADDING = { top: 60, right: 40, bottom: 60, left: 40 };

/** Android는 구글 지도 키가 있어야 그려진다. iOS는 애플 지도라 키가 필요 없다 */
function mapSupport(): 'ok' | 'no-key' | 'unsupported' {
  if (Platform.OS === 'web') return 'unsupported';
  if (Platform.OS === 'android' && !Constants.expoConfig?.extra?.googleMapsConfigured)
    return 'no-key';
  return 'ok';
}

/**
 * 데이트 지도. 경로 폴리라인 + 머문 곳·사진·현재 위치 마커 + 겹친 마커 묶음을 그린다.
 * 지도 SDK(react-native-maps)는 이 파일에서만 쓰므로 다른 SDK로 바꿔도 화면은 그대로다.
 */
export function DateMap({
  path = [],
  markers = [],
  onSelect,
  fitToContent = true,
  cluster = true,
  style,
}: Props) {
  const support = mapSupport();
  const mapRef = useRef<MapView>(null);
  const [latitudeDelta, setLatitudeDelta] = useState(DEFAULT_REGION.latitudeDelta);

  const all = useMemo<Coordinate[]>(() => [...path, ...markers], [path, markers]);
  const initialRegion = useMemo(() => regionForCoordinates(all) ?? DEFAULT_REGION, [all]);

  // 개수가 바뀔 때만 다시 맞춘다 (사용자가 지도를 움직이는 중에 계속 되돌리지 않게)
  const contentKey = `${path.length}:${markers.length}`;
  useEffect(() => {
    if (!fitToContent || all.length === 0) return;
    mapRef.current?.fitToCoordinates(all, { edgePadding: EDGE_PADDING, animated: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- contentKey가 all의 변화를 대표한다
  }, [contentKey, fitToContent]);

  // 사진·머문 곳만 묶는다. 현재 위치는 항상 따로 보인다
  const { clusters, current } = useMemo(() => {
    const pins = markers.filter((m) => m.kind !== 'current');
    return {
      current: markers.filter((m) => m.kind === 'current'),
      clusters: cluster
        ? clusterPoints(pins, latitudeDelta)
        : pins.map((m) => ({ ...m, count: 1, items: [m] })),
    };
  }, [markers, cluster, latitudeDelta]);

  const handleRegionChange = useCallback((region: Region) => {
    setLatitudeDelta(region.latitudeDelta);
  }, []);

  if (support !== 'ok') return <MapUnavailable reason={support} style={style} />;

  return (
    <MapView
      ref={mapRef}
      style={[styles.map, style]}
      provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      initialRegion={initialRegion}
      onRegionChangeComplete={handleRegionChange}
      rotateEnabled={false}
      toolbarEnabled={false}>
      {path.length > 1 ? (
        <Polyline
          coordinates={path}
          strokeColor={colors.primary}
          strokeWidth={5}
          lineCap="round"
          lineJoin="round"
        />
      ) : null}
      {clusters.map((c) => (
        <Marker
          key={c.id}
          coordinate={c}
          anchor={{ x: 0.5, y: 0.5 }}
          tracksViewChanges={false}
          accessibilityLabel={
            c.count > 1 ? `장소 ${c.count}곳 묶음` : (c.items[0].label ?? '기록한 장소')
          }
          onPress={() => onSelect?.({ markers: c.items, clustered: c.count > 1 })}>
          {c.count > 1 ? <ClusterPin count={c.count} /> : <Pin marker={c.items[0]} />}
        </Marker>
      ))}
      {current.map((m) => (
        <Marker
          key={m.id}
          coordinate={m}
          anchor={{ x: 0.5, y: 0.5 }}
          tracksViewChanges={false}
          accessibilityLabel="지금 내 위치"
          onPress={() => onSelect?.({ markers: [m], clustered: false })}>
          <View style={styles.current} />
        </Marker>
      ))}
    </MapView>
  );
}

function Pin({ marker }: { marker: MapMarker }) {
  if (marker.kind === 'photo') {
    return (
      <View style={styles.photoPin}>
        {marker.thumbnailUri ? (
          <Image source={marker.thumbnailUri} style={styles.photoImage} contentFit="cover" />
        ) : null}
      </View>
    );
  }
  return <View style={styles.stayPin} />;
}

function ClusterPin({ count }: { count: number }) {
  return (
    <View style={styles.clusterPin}>
      <AppText variant="caption" color="white">
        {count}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  stayPin: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    backgroundColor: colors.butter,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  photoPin: {
    width: 40,
    height: 40,
    borderRadius: radius.polaroid,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  photoImage: { width: '100%', height: '100%' },
  clusterPin: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: 6,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  current: {
    width: 18,
    height: 18,
    borderRadius: radius.full,
    backgroundColor: colors.leaf,
    borderWidth: 3,
    borderColor: colors.white,
  },
});
