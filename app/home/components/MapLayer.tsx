import { StyleSheet, View } from "react-native";
import MapView, { Circle, Marker, Polyline } from "react-native-maps";
import type { RefObject } from "react";
import type { PlaceResult } from "@/lib/api/places";
import type { RouteResult } from "@/lib/api/directions";
import { useThemeContext } from "@/lib/contexts/ThemeContext";

interface Props {
  mapRef: RefObject<MapView | null>;
  userPosition: { latitude: number; longitude: number; accuracy: number | null } | null;
  simPosition: { latitude: number; longitude: number } | null;
  placeResults: PlaceResult[];
  route: RouteResult | null;
  remainingPolyline: Array<{ latitude: number; longitude: number }>;
  selectPlace: (place: PlaceResult) => void;
  resetInactivityTimer: () => void;
  navMode: boolean;
  onUserGesture: () => void;
}

export function MapLayer({
  mapRef, userPosition, simPosition, placeResults, route, remainingPolyline,
  selectPlace, resetInactivityTimer, navMode, onUserGesture,
}: Props) {
  const { isDark } = useThemeContext();

  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFillObject}
      userInterfaceStyle={isDark ? "dark" : "light"}
      initialRegion={{
        latitude: 44.4268,
        longitude: 26.1025,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      }}
      showsUserLocation={!simPosition}
      showsMyLocationButton={false}
      rotateEnabled
      onPanDrag={() => {
        if (navMode) onUserGesture();
      }}
      onRegionChange={() => {
        if (navMode) onUserGesture();
      }}
      onRegionChangeComplete={() => resetInactivityTimer()}
    >
      {simPosition ? (
        <>
          <Circle
            center={simPosition}
            radius={15}
            strokeColor="rgba(59,130,246,0.22)"
            fillColor="rgba(59,130,246,0.07)"
            strokeWidth={1}
            zIndex={8}
          />
          <Marker coordinate={simPosition} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} zIndex={10}>
            <View style={styles.simDot} />
          </Marker>
        </>
      ) : null}
      {!navMode && !simPosition && userPosition ? (
        <Circle
          center={userPosition}
          radius={Math.max(userPosition.accuracy ?? 40, 10)}
          strokeColor="rgba(59,130,246,0.22)"
          fillColor="rgba(59,130,246,0.07)"
          strokeWidth={1}
          zIndex={8}
        />
      ) : null}

      {placeResults.map((place) => (
        <Marker
          key={place.id}
          coordinate={{ latitude: place.latitude, longitude: place.longitude }}
          onPress={() => selectPlace(place)}
          pinColor="#8B5CF6"
        />
      ))}
      {route ? (
        <Polyline
          coordinates={navMode && remainingPolyline.length > 1 ? remainingPolyline : route.polyline}
          strokeColor="#8B5CF6"
          strokeWidth={4}
        />
      ) : null}
    </MapView>
  );
}

const styles = StyleSheet.create({
  simDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#4285F4",
    borderWidth: 3,
    borderColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
  },
});
