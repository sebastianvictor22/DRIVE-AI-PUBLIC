import { useCallback, useEffect, useRef, useState } from "react";
import { createDemoDriver, type DemoDriver, type SimPosition, type SimSpeed } from "@/lib/demo/demoDriver";
import type { RouteResult } from "@/lib/api/directions";

export type { SimPosition, SimSpeed } from "@/lib/demo/demoDriver";

export function useDemoGps(
  route: RouteResult | null,
  isDemoMode: boolean,
  navMode: boolean,
) {
  const [simPosition, setSimPosition] = useState<SimPosition | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [simSpeed, setSimSpeedState] = useState<SimSpeed>(1);
  const driverRef = useRef<DemoDriver | null>(null);

  // When route changes mid-simulation (reroute completed), feed new polyline to driver.
  // Reset to start of new route — committee will see simulation continue from rerouted origin.
  useEffect(() => {
    if (isSimulating && route?.polyline?.length && driverRef.current) {
      driverRef.current.updatePolyline(route.polyline);
    }
  }, [route]);

  // Tear down simulation when nav mode exits
  useEffect(() => {
    if (!navMode && isSimulating) stopSimulation();
  }, [navMode]);

  const startSimulation = useCallback((routeData: RouteResult) => {
    if (!routeData.polyline?.length) return;
    driverRef.current?.stop();

    const driver = createDemoDriver(
      routeData.polyline,
      (pos) => setSimPosition({ ...pos }),
      () => {
        // Route fully traversed — clean up
        setIsSimulating(false);
        setSimPosition(null);
      },
    );
    driverRef.current = driver;
    setIsSimulating(true);
    setIsPlaying(true);
    setSimSpeedState(1);
  }, []);

  const stopSimulation = useCallback(() => {
    driverRef.current?.stop();
    driverRef.current = null;
    setIsSimulating(false);
    setSimPosition(null);
  }, []);

  const pause = useCallback(() => {
    driverRef.current?.pause();
    setIsPlaying(false);
  }, []);

  const resumePlay = useCallback(() => {
    driverRef.current?.resume();
    setIsPlaying(true);
  }, []);

  const setSpeed = useCallback((s: SimSpeed) => {
    driverRef.current?.setSpeed(s);
    setSimSpeedState(s);
  }, []);

  const skip250m = useCallback(() => {
    driverRef.current?.skip250m();
  }, []);

  const goOffRoute = useCallback(() => {
    driverRef.current?.goOffRoute();
  }, []);

  const goHeadingAway = useCallback(() => {
    driverRef.current?.goHeadingAway();
  }, []);

  const reset = useCallback(() => {
    if (route?.polyline?.length && driverRef.current) {
      driverRef.current.updatePolyline(route.polyline);
    }
    driverRef.current?.reset();
    setIsPlaying(true);
  }, [route]);

  // Cleanup on unmount
  useEffect(() => () => { driverRef.current?.stop(); }, []);

  return {
    simPosition,
    isSimulating,
    isPlaying,
    simSpeed,
    startSimulation,
    stopSimulation,
    demoControls: { pause, resumePlay, setSpeed, skip250m, goOffRoute, goHeadingAway, reset },
  };
}
