import { useEffect, useRef, useState, type RefObject } from "react";
import * as Location from "expo-location";
import MapView from "react-native-maps";

export function useLocationTracking(mapRef: RefObject<MapView | null>) {
  const [locationWarning, setLocationWarning] = useState<string | null>(null);
  const [currentSpeed, setCurrentSpeed] = useState<number | null>(null);
  const [currentTemp, setCurrentTemp] = useState<number | null>(null);
  const [gpsHeading, setGpsHeading] = useState(0);
  const [userPosition, setUserPosition] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number | null;
  } | null>(null);

  const userLocationRef = useRef<{ latitude: number; longitude: number } | null>(null);
  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const isFirstFixRef = useRef(true);
  const weatherFetchedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationWarning("Location access denied — map centred on Bucharest.");
        return;
      }

      const subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 2000, distanceInterval: 5 },
        (location) => {
          if (cancelled) return;
          const { latitude, longitude } = location.coords;

          userLocationRef.current = { latitude, longitude };

          const speedMs = location.coords.speed ?? -1;
          setCurrentSpeed(prev => speedMs >= 0 ? Math.round(speedMs * 3.6) : (prev ?? 0));

          const heading = location.coords.heading;
          if (heading !== null && heading >= 0) setGpsHeading(heading);

          setUserPosition({
            latitude,
            longitude,
            accuracy: location.coords.accuracy ?? null,
          });

          if (isFirstFixRef.current) {
            isFirstFixRef.current = false;
            if (!weatherFetchedRef.current) {
              weatherFetchedRef.current = true;
              fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m`,
              )
                .then((r) => r.json())
                .then((d) => setCurrentTemp(Math.round(d.current.temperature_2m)))
                .catch(() => {});
            }
            mapRef.current?.animateToRegion(
              { latitude, longitude, latitudeDelta: 0.05, longitudeDelta: 0.05 },
              800,
            );
          }
        },
      );

      if (cancelled) {
        subscription.remove();
      } else {
        locationSubscriptionRef.current = subscription;
      }
    })().catch(() => {
      setLocationWarning("Could not get your location — map centred on Bucharest.");
    });

    return () => {
      cancelled = true;
      locationSubscriptionRef.current?.remove();
      locationSubscriptionRef.current = null;
    };
  }, []);

  return {
    userLocationRef, userPosition, currentSpeed, gpsHeading, currentTemp, locationWarning, setLocationWarning,
  };
}
