import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { PlaceResult } from "@/lib/api/places";
import type { RouteResult } from "@/lib/api/directions";
import { formatWalkTime } from "../utils";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../styles";

interface Props {
  insetTop: number;
  selectedPlace: PlaceResult;
  route: RouteResult | null;
  routeError: string | null;
  isGettingDirections: boolean;
  dismissPlace: () => void;
  handleDriveThere: () => void;
  isDemoMode?: boolean;
  onSimulate?: () => void;
}

export function PlaceCard({ insetTop, selectedPlace, route, routeError, isGettingDirections, dismissPlace, handleDriveThere, isDemoMode, onSimulate }: Props) {
  const styles = useThemedStyles(makeStyles);
  const { theme } = useThemeContext();

  return (
    <View style={[styles.placeCardOverlay, { top: insetTop + 16 }]}>
      <View style={styles.placeCard}>
        <View style={styles.placeCardHeader}>
          <Text style={styles.placeCardName} numberOfLines={1}>
            {selectedPlace.name}
          </Text>
          <Pressable onPress={dismissPlace} hitSlop={10}>
            <Ionicons name="close" size={18} color={theme.sub} />
          </Pressable>
        </View>
        <Text style={styles.placeCardAddress} numberOfLines={2}>
          {selectedPlace.address}
        </Text>
        {(selectedPlace.rating != null || selectedPlace.openNow != null) ? (
          <View style={styles.placeCardMeta}>
            {selectedPlace.rating != null ? (
              <View style={styles.placeCardMetaItem}>
                <Ionicons name="star" size={12} color="#F59E0B" />
                <Text style={styles.placeCardMetaText}>
                  {selectedPlace.rating.toFixed(1)}
                </Text>
              </View>
            ) : null}
            {selectedPlace.openNow != null ? (
              <Text
                style={[
                  styles.placeCardOpenStatus,
                  { color: selectedPlace.openNow ? theme.success : theme.danger },
                ]}
              >
                {selectedPlace.openNow ? "Open now" : "Closed"}
              </Text>
            ) : null}
          </View>
        ) : null}
        {route ? (
          <>
            <View style={styles.placeCardRouteInfo}>
              <Ionicons name="car-outline" size={13} color={theme.accent} />
              <Text style={styles.placeCardRouteText}>
                {route.distance}
                {route.distance && route.duration ? " · " : ""}
                {route.duration}
              </Text>
            </View>
            <View style={styles.placeCardRouteInfo}>
              <Ionicons name="walk-outline" size={13} color={theme.faint} />
              <Text style={[styles.placeCardRouteText, { color: theme.faint }]}>
                {formatWalkTime(route.distanceMeters)}
              </Text>
            </View>
          </>
        ) : null}
        {routeError ? (
          <Text style={styles.placeCardRouteError}>{routeError}</Text>
        ) : null}
        {!route ? (
          <>
            <Pressable
              onPress={handleDriveThere}
              disabled={isGettingDirections}
              style={[
                styles.driveThereButton,
                isGettingDirections ? styles.driveThereButtonDisabled : null,
              ]}
            >
              {isGettingDirections ? (
                <ActivityIndicator size="small" color={theme.accentInk} />
              ) : (
                <>
                  <Ionicons name="navigate" size={15} color={theme.accentInk} />
                  <Text style={styles.driveThereText}>Drive there</Text>
                </>
              )}
            </Pressable>
            {isDemoMode && onSimulate ? (
              <Pressable
                onPress={onSimulate}
                disabled={isGettingDirections}
                style={[
                  styles.simulateButton,
                  isGettingDirections ? styles.driveThereButtonDisabled : null,
                ]}
              >
                <Ionicons name="play-circle-outline" size={15} color={theme.accent} />
                <Text style={styles.simulateText}>Simulate</Text>
              </Pressable>
            ) : null}
          </>
        ) : null}
      </View>
    </View>
  );
}
