import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, type Region } from 'react-native-maps';

import { MapUnavailable } from '@/components/map/MapUnavailable';
import type { MapMarker, MapRoute, MapSelection } from '@/components/map/types';
import { AppText } from '@/components/ui/AppText';
import { clusterPoints } from '@/lib/cluster';
import { regionForCoordinates, type Coordinate } from '@/lib/geo';
import { borderWidth, colors, radius } from '@/theme';

type Props = {
  /** 이동 경로 한 줄 (순서대로, 내 색). 비어 있어도 됨 */
  path?: Coordinate[];
  /** 색을 따로 정하는 경로들 (나·상대 구분처럼). `path`와 함께 쓸 수 있다 */
  routes?: MapRoute[];
  markers?: MapMarker[];
  /** 마커를 눌렀을 때. 묶음이면 안의 마커 전부가 `markers`로 온다 */
  onSelect?: (selection: MapSelection) => void;
  /** 강조할 머문 곳 id (목록에서 고른 항목) */
  highlightedIds?: string[];
  /** 이 자리로 지도를 옮긴다. 같은 자리를 다시 보려면 `nonce`를 바꾼다 */
  focus?: (Coordinate & { nonce: number }) | null;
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

/** 이름표를 눌렀을 때 옮겨 가는 확대 폭 (도). 약 1km */
const FOCUS_DELTA = 0.01;

/** 머문 곳 핀: 점 + 아래 이름표. 점 중심이 좌표에 오도록 anchor를 계산한다 */
const STAY_DOT = 20;
const STAY_DOT_ACTIVE = 28;
const STAY_LABEL_H = 22;
const STAY_GAP = 2;

/** Android는 구글 지도 키가 있어야 그려진다. iOS는 애플 지도라 키가 필요 없다 */
function mapSupport(): 'ok' | 'no-key' | 'unsupported' {
  if (Platform.OS === 'web') return 'unsupported';
  if (Platform.OS === 'android' && !Constants.expoConfig?.extra?.googleMapsConfigured)
    return 'no-key';
  return 'ok';
}

/**
 * 데이트 지도. 경로 폴리라인 + 머문 곳·사진·현재 위치 마커 + 겹친 사진 핀 묶음을 그린다.
 * 지도 SDK(react-native-maps)는 이 파일에서만 쓰므로 다른 SDK로 바꿔도 화면은 그대로다.
 */
export function DateMap({
  path = [],
  routes = [],
  markers = [],
  onSelect,
  highlightedIds = [],
  focus = null,
  fitToContent = true,
  cluster = true,
  style,
}: Props) {
  const support = mapSupport();
  const mapRef = useRef<MapView>(null);
  const [latitudeDelta, setLatitudeDelta] = useState(DEFAULT_REGION.latitudeDelta);
  // 사진 핀은 작은 사진이 다 그려진 뒤에 한 번 찍어 두는 방식이라, 그려지기 전까지만 갱신을 켠다
  const [loadedThumbs, setLoadedThumbs] = useState<ReadonlySet<string>>(new Set());

  const all = useMemo<Coordinate[]>(
    () => [...path, ...routes.flatMap((r) => r.coordinates), ...markers],
    [path, routes, markers],
  );
  const initialRegion = useMemo(() => regionForCoordinates(all) ?? DEFAULT_REGION, [all]);

  // 개수가 바뀔 때만 다시 맞춘다 (사용자가 지도를 움직이는 중에 계속 되돌리지 않게)
  const contentKey = `${path.length}:${routes.map((r) => r.coordinates.length).join(',')}:${markers.length}`;
  useEffect(() => {
    if (!fitToContent || all.length === 0) return;
    mapRef.current?.fitToCoordinates(all, { edgePadding: EDGE_PADDING, animated: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- contentKey가 all의 변화를 대표한다
  }, [contentKey, fitToContent]);

  const focusNonce = focus?.nonce;
  useEffect(() => {
    if (!focus) return;
    mapRef.current?.animateToRegion(
      {
        latitude: focus.latitude,
        longitude: focus.longitude,
        latitudeDelta: FOCUS_DELTA,
        longitudeDelta: FOCUS_DELTA,
      },
      350,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nonce가 바뀔 때만 옮긴다
  }, [focusNonce]);

  // 사진 핀만 묶는다. 머문 곳 이름표는 항상 따로 보이고, 현재 위치도 따로 보인다
  const { clusters, stays, current } = useMemo(() => {
    const photos = markers.filter((m) => m.kind === 'photo');
    return {
      stays: markers.filter((m) => m.kind === 'stay'),
      current: markers.filter((m) => m.kind === 'current'),
      clusters: cluster
        ? clusterPoints(photos, latitudeDelta)
        : photos.map((m) => ({ ...m, count: 1, items: [m] })),
    };
  }, [markers, cluster, latitudeDelta]);

  const handleRegionChange = useCallback((region: Region) => {
    setLatitudeDelta(region.latitudeDelta);
  }, []);

  const markThumbLoaded = useCallback((id: string) => {
    setLoadedThumbs((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }, []);

  if (support !== 'ok') return <MapUnavailable reason={support} style={style} />;

  const highlighted = new Set(highlightedIds);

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
      {routes.map((r) =>
        r.coordinates.length > 1 ? (
          <Polyline
            key={r.id}
            coordinates={r.coordinates}
            strokeColor={r.color}
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
          />
        ) : null,
      )}
      {stays.map((m) => {
        const active = highlighted.has(m.id);
        const hasLabel = !!m.label;
        const dot = active ? STAY_DOT_ACTIVE : STAY_DOT;
        const total = hasLabel ? dot + STAY_GAP + STAY_LABEL_H : dot;
        return (
          <Marker
            // 강조가 바뀌면 모양(크기)이 달라지므로 새로 그린다
            key={`${m.id}:${active ? 'on' : 'off'}`}
            coordinate={m}
            anchor={{ x: 0.5, y: dot / 2 / total }}
            zIndex={active ? 3 : 2}
            tracksViewChanges={false}
            accessibilityLabel={m.label ? `머문 곳 ${m.label}` : '머문 곳'}
            onPress={() => onSelect?.({ markers: [m], clustered: false })}>
            <StayPin marker={m} active={active} />
          </Marker>
        );
      })}
      {clusters.map((c) => (
        <Marker
          key={c.id}
          coordinate={c}
          // 사진 핀은 머문 곳 점 위를 가리지 않게 오른쪽 위로 살짝 비켜 놓는다
          anchor={{ x: 0, y: 1 }}
          zIndex={1}
          tracksViewChanges={
            c.count === 1 && !!c.items[0].thumbnailUri && !loadedThumbs.has(c.items[0].id)
          }
          accessibilityLabel={c.count > 1 ? `사진 ${c.count}장 묶음` : '사진'}
          onPress={() => onSelect?.({ markers: c.items, clustered: c.count > 1 })}>
          {c.count > 1 ? (
            <ClusterPin count={c.count} />
          ) : (
            <PhotoPin marker={c.items[0]} onReady={markThumbLoaded} />
          )}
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

function StayPin({ marker, active }: { marker: MapMarker; active: boolean }) {
  return (
    <View style={styles.stayWrap}>
      <View style={[styles.stayDot, active && styles.stayDotActive]} />
      {marker.label ? (
        <View style={[styles.stayLabel, active && styles.stayLabelActive]}>
          <AppText variant="footnote" numberOfLines={1} style={styles.stayLabelText}>
            {marker.caption ? `${marker.label} · ${marker.caption}` : marker.label}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

function PhotoPin({ marker, onReady }: { marker: MapMarker; onReady: (id: string) => void }) {
  return (
    <View style={[styles.photoPin, marker.estimated && styles.photoPinEstimated]}>
      {marker.thumbnailUri ? (
        <Image
          source={marker.thumbnailUri}
          style={styles.photoImage}
          contentFit="cover"
          onLoad={() => onReady(marker.id)}
          onError={() => onReady(marker.id)}
        />
      ) : null}
      {marker.estimated ? (
        <View style={styles.estimatedBadge}>
          <AppText variant="footnote" style={styles.estimatedText}>
            추정
          </AppText>
        </View>
      ) : null}
    </View>
  );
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
  stayWrap: { alignItems: 'center', gap: STAY_GAP },
  stayDot: {
    width: STAY_DOT,
    height: STAY_DOT,
    borderRadius: radius.full,
    backgroundColor: colors.butter,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  stayDotActive: {
    width: STAY_DOT_ACTIVE,
    height: STAY_DOT_ACTIVE,
    backgroundColor: colors.primaryLight,
    borderWidth: borderWidth.focus,
  },
  stayLabel: {
    height: STAY_LABEL_H,
    maxWidth: 160,
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceWarm,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  stayLabelActive: { backgroundColor: colors.primarySoft },
  stayLabelText: { lineHeight: 16 },
  photoPin: {
    width: 40,
    height: 40,
    borderRadius: radius.polaroid,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  // 경로로 위치를 추정한 사진: 점선 테두리 + 배지
  photoPinEstimated: {
    borderStyle: 'dashed',
    borderColor: colors.primary,
  },
  photoImage: { width: '100%', height: '100%' },
  estimatedBadge: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    backgroundColor: colors.primary,
  },
  estimatedText: { color: colors.white, fontSize: 10, lineHeight: 12 },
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
