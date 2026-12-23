import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  ImageBackground,
  PermissionsAndroid,
  Platform,
  Pressable,
  RefreshControl,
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
  clear: require('./src/assets/images/weather-overcast.jpg'),
  partlyCloudy: require('./src/assets/images/weather-cloudy.jpg'),
  cloudy: require('./src/assets/images/weather-storm.jpg'),
  rain: require('./src/assets/images/weather-rain.jpg'),
  drizzle: require('./src/assets/images/weather-rain.jpg'),
  storm: require('./src/assets/images/weather-storm.jpg'),
  fog: require('./src/assets/images/weather-fog.jpg'),
  snow: require('./src/assets/images/weather-snow.jpg'),
  snowForest: require('./src/assets/images/weather-winter-v2.jpg'),
  fogForest: require('./src/assets/images/weather-fog-forest.jpg'),
  night: require('./src/assets/images/weather-night.jpg'),
  sunset: require('./src/assets/images/weather-sunset-v2.jpg'),
};

const initialPlace = {
  name: 'Koovappally',
  country: 'Kerala, India',
  latitude: 9.48,
  longitude: 76.78,
};

function sceneFor(code, isDay, localMinutes) {
  if (code === 0) {
    if (!isDay) return 'night';
    if (localMinutes !== null && (localMinutes < 420 || localMinutes > 1020)) {
      return 'sunset';
    }
    return 'clear';
  }
  if (code === 1) return 'clear';
  if (code === 2) return 'partlyCloudy';
  if (code === 3) return 'cloudy';
  if (code === 45) return 'fog';
  if (code === 48) return 'fogForest';
  if ([51, 53, 55, 56, 57].includes(code)) return 'drizzle';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([71, 73, 75, 77].includes(code)) return 'snow';
  if ([85, 86].includes(code)) return 'snowForest';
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
  if (code === 0) return '☼';
  if ([45, 48].includes(code)) return '≋';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return '☂';
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄';
  if ([95, 96, 99].includes(code)) return 'ϟ';
  if ([1, 2].includes(code)) return '◐';
  return '☁';
}

function weatherMotionType(code) {
  if (code === 0) return 'sun';
  if ([45, 48].includes(code)) return 'fog';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return 'rain';
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'storm';
  if ([1, 2, 3].includes(code)) return 'cloud';
  return 'cloud';
}

function AnimatedWeatherIcon({code}) {
  const motion = useRef(new Animated.Value(0)).current;
  const type = weatherMotionType(code);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(motion, {
          toValue: 1,
          duration: type === 'storm' ? 850 : 1900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(motion, {
          toValue: 0,
          duration: type === 'storm' ? 850 : 1900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();
    return () => animation.stop();
  }, [motion, type]);

  let transform = [];

  if (type === 'sun') {
    transform = [
      {
        rotate: motion.interpolate({
          inputRange: [0, 1],
          outputRange: ['-8deg', '8deg'],
        }),
      },
      {
        translateY: motion.interpolate({
          inputRange: [0, 1],
          outputRange: [2, -5],
        }),
      },
    ];
  } else if (type === 'cloud' || type === 'fog') {
    transform = [
      {
        translateX: motion.interpolate({
          inputRange: [0, 1],
          outputRange: [-6, 6],
        }),
      },
      {
        translateY: motion.interpolate({
          inputRange: [0, 1],
          outputRange: [1, -3],
        }),
      },
    ];
  } else if (type === 'rain') {
    transform = [
      {
        translateY: motion.interpolate({
          inputRange: [0, 1],
          outputRange: [-4, 5],
        }),
      },
    ];
  } else if (type === 'snow') {
    transform = [
      {
        rotate: motion.interpolate({
          inputRange: [0, 1],
          outputRange: ['-10deg', '10deg'],
        }),
      },
      {
        translateY: motion.interpolate({
          inputRange: [0, 1],
          outputRange: [1, -3],
        }),
      },
    ];
  } else {
    transform = [
      {
        scale: motion.interpolate({
          inputRange: [0, 1],
          outputRange: [0.92, 1.08],
        }),
      },
    ];
  }

  return (
    <Animated.Text style={[styles.weatherArt, {transform}]}>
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

function LocationIcon() {
  return (
    <View style={styles.locationIcon} accessibilityElementsHidden>
      <View style={[styles.locationLine, styles.locationLineLeft]} />
      <View style={[styles.locationLine, styles.locationLineRight]} />
      <View style={[styles.locationLine, styles.locationLineTop]} />
      <View style={[styles.locationLine, styles.locationLineBottom]} />
      <View style={styles.locationRing}>
        <View style={styles.locationCenter} />
      </View>
    </View>
  );
}

function nameFromAddress(address = {}) {
  const locality =
    address.city ||
    address.town ||
    address.village ||
    address.municipality ||
    address.hamlet ||
    address.suburb;

  return {
    name: locality || address.county || 'Your current location',
    country: [address.state, address.country].filter(Boolean).join(', '),
  };
}

function cleanCityResults(results = []) {
  const seen = new Set();
  return results
    .filter(city => city?.name && Number.isFinite(city.latitude) && Number.isFinite(city.longitude))
    .sort((a, b) => (b.population || 0) - (a.population || 0))
    .filter(city => {
      const key = `${city.name}|${city.admin1 || ''}|${city.country || ''}`.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function minutesFromTime(value) {
  if (!value || typeof value !== 'string') return null;
  const time = value.slice(11, 16);
  const [hours, minutes] = time.split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return hours * 60 + minutes;
}

function SunArc({progress, isDay}) {
  const [width, setWidth] = useState(0);
  const selectedDot = Math.round(
    Math.max(0, Math.min(1, progress ?? 0.5)) * 16,
  );
  const targetProgress = selectedDot / 16;
  const motion = useRef(new Animated.Value(targetProgress)).current;
  const arcPoints = Array.from({length: 17}, (_, index) => {
    const position = index / 16;
    return {
      position,
      top: 75 - Math.sin(Math.PI * position) * 58,
    };
  });

  useEffect(() => {
    Animated.timing(motion, {
      toValue: targetProgress,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [motion, targetProgress]);

  const x = motion.interpolate({
    inputRange: arcPoints.map(point => point.position),
    outputRange: arcPoints.map(
      point => point.position * Math.max(0, width - 48),
    ),
  });

  const y = motion.interpolate({
    inputRange: arcPoints.map(point => point.position),
    // Keep the glyph centered on the arc after accounting for its visual baseline.
    outputRange: arcPoints.map(point => point.top - 32),
  });

  return (
    <View
      style={styles.sunArc}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {arcPoints.map((point, index) => {
        if (index === selectedDot) return null;
        return (
          <View
            key={`arc-${index}`}
            style={[
              styles.arcPoint,
              {
                left: `${
                  width > 0
                    ? (24 + point.position * Math.max(0, width - 48)) / width * 100
                    : 50
                }%`,
                top: point.top,
              },
            ]}
          />
        );
      })}

      <Animated.Text
        style={[
          styles.sunMoon,
          {
            left: x,
            top: y,
          },
        ]}>
        {isDay ? '☼' : '☾'}
      </Animated.Text>
    </View>
  );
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
  const [minuteTick, setMinuteTick] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setMinuteTick(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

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
      setError('Could not load weather. Check your connection and try again.');
      setWeather(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh(place);
    // Refresh when the selected coordinates change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      setCityResults(cleanCityResults(result.results));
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

        if (active) setCityResults(cleanCityResults(result.results));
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
            setPlace({
              ...nameFromAddress(result.address),
              latitude,
              longitude,
            });
          } catch (_) {
            setPlace({
              name: 'Nearby location',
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
  const locationClock = new Date(
    minuteTick + (weather?.utc_offset_seconds ?? 0) * 1000,
  );
  const currentMinutes = weather
    ? locationClock.getUTCHours() * 60 + locationClock.getUTCMinutes()
    : minutesFromTime(current?.time);
  const sceneKey = sceneFor(code, current?.is_day === 1, currentMinutes);
  const background = scenes[sceneKey];
  const lightScene = [
    'clear',
    'partlyCloudy',
    'fog',
    'snow',
    'snowForest',
    'fogForest',
    'sunset',
  ].includes(sceneKey);

  const timeIndex = hourly?.time
    ? Math.max(0, hourly.time.findIndex(time => time >= current?.time))
    : 0;

  const hours = hourly
    ? hourly.time.slice(timeIndex, timeIndex + 12).map((time, offset) => {
        const index = timeIndex + offset;

        return {
          time: offset === 0 ? 'Now' : time.slice(11, 16),
          temp: Math.round(hourly.temperature_2m[index]),
          code: hourly.weather_code[index],
          rain: hourly.precipitation_probability?.[index],
        };
      })
    : [];

  const days = daily
    ? daily.time.map((date, index) => ({
        date,
        day:
          index === 0
            ? 'Today'
            : new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
                weekday: 'short',
              }),
        code: daily.weather_code[index],
        low: Math.round(daily.temperature_2m_min[index]),
        high: Math.round(daily.temperature_2m_max[index]),
        rain: daily.precipitation_probability_max?.[index],
      }))
    : [];

  const numberOrDash = value =>
    Number.isFinite(value) ? Math.round(value) : '—';

  const sunriseMinutes = minutesFromTime(daily?.sunrise?.[0]);
  const sunsetMinutes = minutesFromTime(daily?.sunset?.[0]);
  const nowMinutes = currentMinutes;
  let arcProgress = 0.5;

  if (
    sunriseMinutes !== null &&
    sunsetMinutes !== null &&
    nowMinutes !== null &&
    sunsetMinutes > sunriseMinutes
  ) {
    if (current?.is_day === 1) {
      arcProgress = Math.max(
        0,
        Math.min(1, (nowMinutes - sunriseMinutes) / (sunsetMinutes - sunriseMinutes)),
      );
    } else {
      const nightLength = 1440 - sunsetMinutes + sunriseMinutes;
      const elapsedNight =
        nowMinutes >= sunsetMinutes
          ? nowMinutes - sunsetMinutes
          : nowMinutes + 1440 - sunsetMinutes;

      arcProgress = 1 - Math.max(0, Math.min(1, elapsedNight / nightLength));
    }
  }

  return (
    <ImageBackground
      source={background}
      style={styles.background}
      imageStyle={styles.backgroundImage}
      resizeMode="cover">
      <View
        pointerEvents="none"
        style={[styles.shade, lightScene && styles.lightShade]}
      />
      <StatusBar
        barStyle={lightScene ? 'dark-content' : 'light-content'}
        backgroundColor="transparent"
        translucent
      />

      <SafeAreaView style={styles.safe}>

        {loading && !weather ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#20D5E8" />
            <Text style={styles.loadingText}>Finding the shape of today…</Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.page}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={() => refresh(place)}
                tintColor="#20D5E8"
                colors={['#20D5E8']}
                progressBackgroundColor="#17232d"
              />
            }>
            <Text
              style={[
                styles.eyebrow,
                lightScene && styles.darkLocationText,
              ]}>
              ACECAST  ·  SEE BEYOND THE WEATHER
            </Text>

            <View style={styles.header}>
              <View style={styles.placeBlock}>
                <Text style={[styles.city, lightScene && styles.darkLocationText]}>
                  {place.name}
                </Text>
                <Text
                  style={[
                    styles.country,
                    lightScene && styles.darkLocationText,
                  ]}>
                  {place.country}
                </Text>
              </View>

              <View style={styles.headerButtons}>
                <Pressable
                  accessibilityLabel="Use current location"
                  onPress={useMyLocation}
                  style={({pressed}) => [
                    styles.roundButton,
                    pressed && styles.buttonPressed,
                  ]}>
                  <LocationIcon />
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
                  <Text style={styles.suggestionHint}>
                    No matching places found
                  </Text>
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
                    Feels like{' '}
                    {current ? Math.round(current.apparent_temperature) : '—'}°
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
                      style={[
                        styles.hour,
                        index === 0 && styles.hourNow,
                      ]}>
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
              <Metric
                title="UV INDEX"
                value={numberOrDash(hourly?.uv_index?.[timeIndex])}
                unit=""
                art="☼"
              />
              <Metric
                title="AIR QUALITY"
                value={numberOrDash(air?.current?.us_aqi)}
                unit="AQI"
                art="⠿"
              />
              <Metric
                title="WIND"
                value={numberOrDash(current?.wind_speed_10m)}
                unit="km/h"
                art="〰"
              />
              <Metric
                title="HUMIDITY"
                value={numberOrDash(current?.relative_humidity_2m)}
                unit="%"
                art="◌"
              />
              <Metric
                title="VISIBILITY"
                value={numberOrDash(
                  hourly?.visibility?.[timeIndex] == null
                    ? null
                    : hourly.visibility[timeIndex] / 1000,
                )}
                unit="km"
                art="◎"
              />
              <Metric
                title="PRESSURE"
                value={numberOrDash(current?.surface_pressure)}
                unit="hPa"
                art="◉"
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Sunrise &amp; sunset</Text>

              <View style={styles.sunTimeRow}>
                <Text style={styles.sunTimes}>
                  Sunrise  {daily?.sunrise?.[0]?.slice(11, 16) ?? '—:—'}
                </Text>
                <Text style={styles.sunTimes}>
                  Sunset  {daily?.sunset?.[0]?.slice(11, 16) ?? '—:—'}
                </Text>
              </View>

              <SunArc
                progress={arcProgress}
                isDay={current?.is_day === 1}
              />
            </View>

            <Text style={styles.credit}>WEATHER DATA · OPEN-METEO</Text>
            <Text style={styles.mapCredit}>PLACE NAMES · OPENSTREETMAP</Text>
          </ScrollView>
        )}
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: 'transparent'},
  background: {flex: 1},
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    resizeMode: 'cover',
  },
  shade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,5,12,.40)',
  },
  lightShade: {backgroundColor: 'rgba(255,255,255,.12)'},
  page: {padding: 16, paddingBottom: 32},
  loading: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  loadingText: {color: '#fff', marginTop: 14, fontFamily: 'serif'},
  eyebrow: {color: '#c0d1de', fontSize: 9, letterSpacing: 1.4},
  darkLocationText: {color: '#10202b'},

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
  locationIcon: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationLine: {
    position: 'absolute',
    backgroundColor: '#20D5E8',
    borderRadius: 1,
  },
  locationLineLeft: {width: 6, height: 1.5, left: 0, top: 12.25},
  locationLineRight: {width: 6, height: 1.5, right: 0, top: 12.25},
  locationLineTop: {width: 1.5, height: 6, top: 0, left: 12.25},
  locationLineBottom: {width: 1.5, height: 6, bottom: 0, left: 12.25},
  locationRing: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#20D5E8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(32,42,51,.92)',
  },
  locationCenter: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#20D5E8',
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
    alignItems: 'flex-start',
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
    fontSize: 66,
    width: 88,
    textAlign: 'center',
    includeFontPadding: false,
    marginTop: 12,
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
  range: {
    height: 3,
    flex: 1,
    backgroundColor: 'rgba(255,255,255,.25)',
    marginHorizontal: 6,
  },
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
  metricValue: {color: '#fff', fontSize: 22, marginTop: 12},
  metricUnit: {fontSize: 12, color: '#ddd'},
  metricArt: {
    position: 'absolute',
    right: 13,
    top: 12,
    color: 'rgba(255,255,255,.72)',
    fontSize: 34,
    lineHeight: 38,
    textAlign: 'center',
    width: 38,
    height: 38,
  },
  metricTitle: {
    color: '#eee',
    fontSize: 10,
    letterSpacing: 1,
    paddingRight: 38,
  },

  sunTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sunTimes: {color: '#fff', fontSize: 13},
  sunArc: {
    height: 96,
    marginTop: 14,
    position: 'relative',
    overflow: 'hidden',
  },
  arcPoint: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,.68)',
    marginLeft: -2,
    marginTop: -2,
  },
  sunMoon: {
    position: 'absolute',
    color: '#ffffff',
    fontSize: 38,
    width: 48,
    height: 48,
    lineHeight: 48,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    textShadowColor: 'rgba(5,12,20,.55)',
    textShadowRadius: 5,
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
