import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  ImageBackground,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Geolocation from '@react-native-community/geolocation';

const scenes = {
  clear: require('./src/assets/images/weather-clear.jpg'),
  cloudy: require('./src/assets/images/weather-cloudy.jpg'),
  rain: require('./src/assets/images/weather-rain.jpg'),
  storm: require('./src/assets/images/weather-storm.jpg'),
  fog: require('./src/assets/images/weather-fog.jpg'),
  snow: require('./src/assets/images/weather-snow.jpg'),
  sunset: require('./src/assets/images/weather-sunset.jpg'),
};

const initialPlace = {
  name: 'Koovappally',
  country: 'Kerala, India',
  latitude: 9.48,
  longitude: 76.78,
};

function sceneFor(code, isDay) {
  if (code === 0) return isDay ? 'clear' : 'sunset';
  if ([1, 2, 3].includes(code)) return 'cloudy';
  if ([45, 48].includes(code)) return 'fog';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'storm';
  return 'cloudy';
}

function describe(code) {
  if (code === 0) return 'Clear sky';
  if ([1, 2].includes(code)) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if ([45, 48].includes(code)) return 'Misty';
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow';
  if ([95, 96, 99].includes(code)) return 'Thunderstorm';
  return 'Weather';
}

function iconFor(code) {
  if (code === 0) return '☀';
  if ([45, 48].includes(code)) return '≋';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '☂';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄';
  if ([95, 96, 99].includes(code)) return 'ϟ';
  if ([1, 2].includes(code)) return '◐';
  return '☁';
}

function AnimatedWeatherIcon({code}) {
  const motion = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(motion, {
          toValue: 1,
          duration: 1700,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(motion, {
          toValue: 0,
          duration: 1700,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [motion]);

  const translateY = motion.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -7],
  });

  return (
    <Animated.Text style={[styles.weatherArt, {transform: [{translateY}]}]}>
      {iconFor(code)}
    </Animated.Text>
  );
}

function Metric({title, value, unit, art}) {
  const appear = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(appear, {
      toValue: 1,
      useNativeDriver: true,
      friction: 8,
    }).start();
  }, [appear]);

  return (
    <Animated.View
      style={[
        styles.metric,
        {
          opacity: appear,
          transform: [
            {
              translateY: appear.interpolate({
                inputRange: [0, 1],
                outputRange: [12, 0],
              }),
            },
          ],
        },
      ]}>
      <Text style={styles.metricTitle}>{title}</Text>
      <Text style={styles.metricValue}>
        {value}
        {unit ? <Text style={styles.metricUnit}> {unit}</Text> : null}
      </Text>
      <Text style={styles.metricArt}>{art}</Text>
    </Animated.View>
  );
}

function nameFromAddress(address = {}) {
  return {
    name:
      address.city ||
      address.town ||
      address.village ||
      address.suburb ||
      address.municipality ||
      address.county ||
      'Your location',
    country: [address.state, address.country].filter(Boolean).join(', '),
  };
}

export default function App() {
  const [place, setPlace] = useState(initialPlace);
  const [weather, setWeather] = useState(null);
  const [air, setAir] = useState(null);
  const [query, setQuery] = useState('');
  const [cityResults, setCityResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(true);

  async function refresh(target = place) {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${target.latitude}&longitude=${target.longitude}&timezone=auto&forecast_days=7&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,surface_pressure,is_day&hourly=temperature_2m,precipitation_probability,weather_code,visibility,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max`,
      );
      if (!response.ok) throw new Error('Weather request failed');

      setWeather(await response.json());

      try {
        const airResponse = await fetch(
          `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${target.latitude}&longitude=${target.longitude}&current=us_aqi`,
        );
        setAir(airResponse.ok ? await airResponse.json() : null);
      } catch (_) {
        setAir(null);
      }
    } catch (_) {
      setError('Could not load weather. Check your connection and tap refresh.');
      setWeather(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh(place);
  }, [place.latitude, place.longitude]);

  async function searchCities(term = query) {
    const name = term.trim();
    if (name.length < 2) {
      setCityResults([]);
      return;
    }

    setSearching(true);
    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=8&language=en&format=json`,
      );
      const result = await response.json();
      setCityResults(result.results || []);
    } catch (_) {
      setCityResults([]);
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setCityResults([]);
      setSearching(false);
      return undefined;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(term)}&count=8&language=en&format=json`,
        );
        const result = await response.json();
        if (active) setCityResults(result.results || []);
      } catch (_) {
        if (active) setCityResults([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  function chooseCity(city) {
    setPlace({
      name: city.name,
      country: [city.admin1, city.country].filter(Boolean).join(', '),
      latitude: city.latitude,
      longitude: city.longitude,
    });
    setCityResults([]);
    setQuery('');
    setError('');
  }

  async function useMyLocation() {
    try {
      if (Platform.OS === 'android') {
        const permissions = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        ]);

        const allowed = Object.values(permissions).some(
          value => value === PermissionsAndroid.RESULTS.GRANTED,
        );

        if (!allowed) {
          setError('Location permission denied. Search for a city instead.');
          return;
        }
      }

      setLoading(true);
      setError('');

      Geolocation.getCurrentPosition(
        async position => {
          const {latitude, longitude} = position.coords;

          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`,
              {
                headers: {
                  Accept: 'application/json',
                  'User-Agent': 'AceCast/1.0 (weather app)',
                },
              },
            );
            const result = await response.json();
            setPlace({...nameFromAddress(result.address), latitude, longitude});
          } catch (_) {
            setPlace({
              name: 'Your location',
              country: '',
              latitude,
              longitude,
            });
          }

          setCityResults([]);
          setQuery('');
        },
        () => {
          setLoading(false);
          setError('Could not get your location. Check that Location is turned on.');
        },
        {enableHighAccuracy: false, timeout: 15000, maximumAge: 60000},
      );
    } catch (_) {
      setLoading(false);
      setError('Could not request location permission.');
    }
  }

  const current = weather?.current;
  const hourly = weather?.hourly;
  const daily = weather?.daily;
  const code = current?.weather_code;
  const background = scenes[sceneFor(code, current?.is_day === 1)];

  const timeIndex = hourly?.time
    ? Math.max(0, hourly.time.findIndex(time => time >= current?.time))
    : 0;

  const hours = hourly
    ? hourly.time.slice(timeIndex, timeIndex + 12).map((time, offset) => {
        const i = timeIndex + offset;
        return {
          time: offset === 0 ? 'Now' : time.slice(11, 16),
          temp: Math.round(hourly.temperature_2m[i]),
          code: hourly.weather_code[i],
          rain: hourly.precipitation_probability?.[i],
        };
      })
    : [];

  const days = daily
    ? daily.time.map((date, i) => ({
        date,
        day:
          i === 0
            ? 'Today'
            : new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
                weekday: 'short',
              }),
        code: daily.weather_code[i],
        low: Math.round(daily.temperature_2m_min[i]),
        high: Math.round(daily.temperature_2m_max[i]),
        rain: daily.precipitation_probability_max?.[i],
      }))
    : [];

  const numberOrDash = value =>
    Number.isFinite(value) ? Math.round(value) : '—';

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#03070c" />

      <ImageBackground source={background} style={styles.background} resizeMode="cover">
        <View style={styles.shade} />

        {loading && !weather ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#20D5E8" />
            <Text style={styles.loadingText}>Finding the shape of today…</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
            <Text style={styles.eyebrow}>ACECAST  ·  SEE BEYOND THE WEATHER</Text>

            <View style={styles.header}>
              <View style={styles.placeBlock}>
                <Text style={styles.city}>{place.name}</Text>
                <Text style={styles.country}>{place.country}</Text>
              </View>

              <View style={styles.headerButtons}>
                <Pressable
                  accessibilityLabel="Use current location"
                  onPress={useMyLocation}
                  style={({pressed}) => [
                    styles.roundButton,
                    pressed && styles.buttonPressed,
                  ]}>
                  <Text style={styles.buttonIcon}>⌖</Text>
                </Pressable>

                <Pressable
                  accessibilityLabel="Refresh weather"
                  onPress={() => refresh(place)}
                  style={({pressed}) => [
                    styles.roundButton,
                    pressed && styles.buttonPressed,
                  ]}>
                  <Text style={styles.buttonIcon}>↻</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.searchRow}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search a city"
                placeholderTextColor="#aab6c2"
                style={styles.searchInput}
                returnKeyType="search"
                autoCorrect={false}
                onSubmitEditing={() => searchCities(query)}
              />
              <Pressable
                accessibilityLabel="Search cities"
                onPress={() => searchCities(query)}
                style={({pressed}) => [
                  styles.searchButton,
                  pressed && styles.searchButtonPressed,
                ]}>
                <Text style={styles.searchButtonText}>
                  {searching ? '…' : 'Search'}
                </Text>
              </Pressable>
            </View>

            {query.trim().length >= 2 ? (
              <View style={styles.suggestions}>
                {searching ? (
                  <Text style={styles.suggestionHint}>Finding places…</Text>
                ) : cityResults.length ? (
                  cityResults.map(city => (
                    <Pressable
                      key={`${city.id}-${city.latitude}`}
                      onPress={() => chooseCity(city)}
                      style={styles.cityResult}>
                      <Text style={styles.cityResultName}>{city.name}</Text>
                      <Text style={styles.cityResultCountry}>
                        {[city.admin1, city.country].filter(Boolean).join(', ')}
                      </Text>
                    </Pressable>
                  ))
                ) : (
                  <Text style={styles.suggestionHint}>No matching places found</Text>
                )}
              </View>
            ) : null}

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={styles.hero}>
              <Text style={styles.condition}>{describe(code)}</Text>
              <View style={styles.heroRow}>
                <View>
                  <Text style={styles.temperature}>
                    {current ? Math.round(current.temperature_2m) : '—'}°
                  </Text>
                  <Text style={styles.feels}>
                    Feels like {current ? Math.round(current.apparent_temperature) : '—'}°
                  </Text>
                </View>
                <AnimatedWeatherIcon code={code} />
              </View>
              <View style={styles.heroStats}>
                <Text style={styles.heroStat}>
                  ↓ {days[0]?.low ?? '—'}°  ·  ↑ {days[0]?.high ?? '—'}°
                </Text>
                <Text style={styles.heroStat}>
                  Rain {current ? numberOrDash(current.precipitation) : '—'} mm
                </Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Hourly forecast</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.hourRow}>
                  {hours.map((item, index) => (
                    <View
                      key={`${item.time}-${index}`}
                      style={[styles.hour, index === 0 && styles.hourNow]}>
                      <Text style={styles.hourLabel}>{item.time}</Text>
                      <Text style={styles.hourIcon}>{iconFor(item.code)}</Text>
                      <Text style={styles.hourTemp}>{item.temp}°</Text>
                      <Text style={styles.rainChance}>
                        {item.rain == null ? '—' : `${item.rain}%`}
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>The week ahead</Text>
              {(expanded ? days : days.slice(0, 3)).map(day => (
                <View style={styles.dayRow} key={day.date}>
                  <Text style={styles.dayName}>{day.day}</Text>
                  <Text style={styles.dayIcon}>{iconFor(day.code)}</Text>
                  <Text style={styles.dayRain}>
                    {day.rain == null ? '' : `${day.rain}%`}
                  </Text>
                  <Text style={styles.dayLow}>{day.low}°</Text>
                  <View style={styles.range}>
                    <View style={styles.rangeFill} />
                  </View>
                  <Text style={styles.dayHigh}>{day.high}°</Text>
                </View>
              ))}
              <Pressable onPress={() => setExpanded(!expanded)}>
                <Text style={styles.more}>
                  {expanded ? 'Show less  ⌃' : 'Show all  ⌄'}
                </Text>
              </Pressable>
            </View>

            <Text style={styles.sectionTitle}>A little more about today</Text>
            <View style={styles.grid}>
              {metric('UV INDEX', numberOrDash(hourly?.uv_index?.[timeIndex]), '', '☼')}
              {metric('AIR QUALITY', numberOrDash(air?.current?.us_aqi), 'AQI', '⠿')}
              {metric('WIND', numberOrDash(current?.wind_speed_10m), 'km/h', '〰')}
              {metric('HUMIDITY', numberOrDash(current?.relative_humidity_2m), '%', '◌')}
              {metric('VISIBILITY', numberOrDash(hourly?.visibility?.[timeIndex] / 1000), 'km', '◎')}
              {metric('PRESSURE', numberOrDash(current?.surface_pressure), 'hPa', '◉')}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Sunrise &amp; sunset</Text>
              <Text style={styles.sunTimes}>
                {daily?.sunrise?.[0]?.slice(11, 16) ?? '—:—'}
                {'                         '}
                {daily?.sunset?.[0]?.slice(11, 16) ?? '—:—'}
              </Text>
              <View style={styles.sunPath}>
                <View style={styles.sunDot} />
              </View>
            </View>

            <Text style={styles.credit}>WEATHER DATA · OPEN-METEO</Text>
            <Text style={styles.mapCredit}>PLACE NAMES · OPENSTREETMAP</Text>
          </ScrollView>
        )}
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#03070c'},
  background: {flex: 1},
  shade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,5,12,.40)',
  },
  page: {padding: 16, paddingBottom: 32},
  loading: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  loadingText: {color: '#fff', marginTop: 14, fontFamily: 'serif'},
  eyebrow: {color: '#c0d1de', fontSize: 9, letterSpacing: 1.4},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 78,
    marginBottom: 18,
  },
  placeBlock: {flex: 1, paddingRight: 8},
  city: {color: '#fff', fontFamily: 'serif', fontSize: 31, marginTop: 3},
  country: {color: '#d0d8df', fontSize: 13, marginTop: 2},
  headerButtons: {flexDirection: 'row', alignItems: 'center'},
  roundButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(32,42,51,.70)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 9,
  },
  buttonPressed: {backgroundColor: '#34414b', transform: [{scale: 0.96}]},
  buttonIcon: {
    width: 50,
    height: 50,
    lineHeight: 50,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    color: '#20D5E8',
    fontSize: 25,
  },
  searchRow: {flexDirection: 'row', height: 54, marginBottom: 9},
  searchInput: {
    flex: 1,
    color: '#fff',
    backgroundColor: 'rgba(20,33,44,.64)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.15)',
    borderRadius: 17,
    paddingHorizontal: 15,
    fontSize: 16,
  },
  searchButton: {
    width: 94,
    backgroundColor: 'rgba(32,213,232,.86)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.28)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    marginLeft: 8,
  },
  searchButtonPressed: {opacity: 0.8, transform: [{scale: 0.98}]},
  searchButtonText: {color: '#071426', fontSize: 15, fontWeight: '700'},
  suggestions: {
    backgroundColor: 'rgba(21,33,43,.76)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.15)',
    borderRadius: 15,
    marginBottom: 10,
    overflow: 'hidden',
  },
  suggestionHint: {color: '#bcc8d2', padding: 14, fontSize: 13},
  cityResult: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,.18)',
  },
  cityResultName: {color: '#fff', fontSize: 15},
  cityResultCountry: {color: '#aebbc5', fontSize: 11, marginTop: 3},
  error: {
    color: '#ffe1aa',
    backgroundColor: 'rgba(56,43,28,.78)',
    padding: 10,
    borderRadius: 12,
    marginBottom: 12,
  },
  hero: {
    backgroundColor: 'rgba(5,14,25,.42)',
    padding: 20,
    borderRadius: 27,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.28)',
    overflow: 'hidden',
  },
  condition: {color: '#fff', fontFamily: 'serif', fontSize: 20},
  heroRow: {
    minHeight: 126,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  temperature: {
    color: '#fff',
    fontSize: 78,
    fontWeight: '200',
    fontFamily: 'serif',
  },
  feels: {color: '#e5edf4', fontSize: 14},
  weatherArt: {
    color: '#fff',
    fontSize: 78,
    width: 104,
    textAlign: 'center',
    includeFontPadding: false,
    textShadowColor: '#20D5E8',
    textShadowRadius: 18,
  },
  heroStats: {
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,.25)',
    paddingTop: 14,
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroStat: {color: '#fff', fontSize: 13},
  card: {
    backgroundColor: 'rgba(27,29,32,.58)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.16)',
    padding: 17,
    borderRadius: 25,
    marginBottom: 13,
    overflow: 'hidden',
  },
  cardTitle: {
    color: '#fff',
    fontFamily: 'serif',
    fontSize: 20,
    marginBottom: 14,
  },
  hourRow: {flexDirection: 'row'},
  hour: {
    width: 61,
    alignItems: 'center',
    paddingVertical: 10,
    marginRight: 7,
    borderRadius: 15,
  },
  hourNow: {
    backgroundColor: 'rgba(100,120,135,.40)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.14)',
  },
  hourLabel: {color: '#c0c0c0', fontSize: 10},
  hourIcon: {
    color: '#fff',
    fontSize: 23,
    width: 40,
    height: 43,
    lineHeight: 43,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    marginVertical: 5,
  },
  hourTemp: {color: '#fff', fontSize: 16},
  rainChance: {color: '#83d7e6', fontSize: 10, marginTop: 6},
  dayRow: {
    height: 51,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,.13)',
  },
  dayName: {color: '#eee', width: 52, fontSize: 13},
  dayIcon: {
    color: '#fff',
    fontSize: 20,
    width: 34,
    textAlign: 'center',
    includeFontPadding: false,
  },
  dayRain: {color: '#8ad8e4', flex: 1, fontSize: 10},
  dayLow: {color: '#ccc', width: 30, textAlign: 'right', fontSize: 12},
  dayHigh: {color: '#fff', width: 30, textAlign: 'right', fontSize: 12},
  range: {height: 3, flex: 1, backgroundColor: 'rgba(255,255,255,.25)', marginHorizontal: 6},
  rangeFill: {width: '70%', height: 3, backgroundColor: '#e7f5fa'},
  more: {color: '#ddd', paddingTop: 14, fontSize: 14},
  sectionTitle: {
    color: '#fff',
    fontFamily: 'serif',
    fontSize: 20,
    marginVertical: 8,
  },
  grid: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between'},
  metric: {
    width: '49%',
    height: 135,
    backgroundColor: 'rgba(27,29,32,.58)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,.16)',
    borderRadius: 22,
    padding: 14,
    marginBottom: 9,
    overflow: 'hidden',
  },
  metricTitle: {color: '#eee', fontSize: 10, letterSpacing: 1},
  metricValue: {color: '#fff', fontSize: 22, marginTop: 12},
  metricUnit: {fontSize: 12, color: '#ddd'},
  metricArt: {
    position: 'absolute',
    right: 13,
    bottom: -8,
    color: 'rgba(255,255,255,.72)',
    fontSize: 52,
  },
  sunTimes: {color: '#fff', fontSize: 15},
  sunPath: {
    height: 55,
    borderTopWidth: 2,
    borderColor: 'rgba(255,255,255,.75)',
    borderRadius: 70,
    marginTop: 28,
  },
  sunDot: {
    position: 'absolute',
    right: 20,
    top: -7,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: '#e33',
  },
  credit: {
    color: '#eee',
    textAlign: 'center',
    fontSize: 10,
    letterSpacing: 1,
    marginTop: 17,
  },
  mapCredit: {
    color: '#c5cdd4',
    textAlign: 'center',
    fontSize: 9,
    marginTop: 4,
  },
});