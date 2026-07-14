import * as Location from 'expo-location';

export type GpsCoordinates = {
  latitude: number;
  longitude: number;
};

/**
 * Request location permissions and return coordinates.
 */
export async function getCurrentLocation(): Promise<GpsCoordinates | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.log('Permission to access location was denied');
      return null;
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    };
  } catch (error) {
    console.error('Error getting current location:', error);
    return null;
  }
}
