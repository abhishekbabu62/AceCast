import React, {useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  PermissionsAndroid,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
  country: 'India',
  latitude: 9.48,
  longitude: 76.78,
};

const weatherName = code => {
  if (code === 0) return 'Clear sky';
  if ([1, 2].includes(code)) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if ([45, 48].includes(code)) return 'Foggy';
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow';
  if ([95, 96, 99].includes(code)) return 'Thunderstorm';
  return 'Weather';
};

const sceneName = code => {
  if (code === 0) return 'clear';
  if ([1, 2, 3].includes(code)) return 'cloudy';
  if ([45, 48].includes(code)) return 'fog';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return 'rain';
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'storm';
  return 'cloudy';
};

const conditionIcon = code => {
  if (code === 0) return '☀';
  if ([1, 2].includes(code)) return '◐';
  if ([45, 48].includes(code)) return '≋';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '☂';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄';
  if ([95, 96, 99].includes(code)) return 'ϟ';
  return '☁';
};

const formatTime = value =>
  value ? value.slice(11, 16) : '—';

const valueOrDash = value =>
  Number.isFinite(value) ? Math.round(value) : '—';

async function getCoordinatesPermission() {
  if (Platform.OS !== 'android') return true;

  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  );
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

function Card({title, children, style}) {
  return (
    <View style={[styles.card, style]}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Metric({title, value, unit, art}) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricTitle}>{title}</Text>
      <Text style={styles.metricValue}>
        {value}
        <Text style={styles.metricUnit}>{unit}</Text>
      </Text>
      <Text style={styles.metricArt}>{art}</Text>
    </View>
  );
}

export default function App() {
  const [place, setPlace] = useState(initialPlace);
  const [weather, setWeather] = useState(null);
  const [air, setAir] = useState(null);
  const [unit, setUnit] = useState('C');
  const [tab, setTab] = useState('Home');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);

  const degrees = c =>
    c == null || !Number.isFinite(c)
      ? '—'
      : Math.round(unit === 'C' ? c : (c * 9) / 5 + 32);

  async function loadWeather(target = place) {
    setBusy(true);
    setError('');
    const cacheKey = `@acecast:${target.latitude}:${target.longitude}`;

    try {
      const params = new URLSearchParams({
        latitude: String(target.latitude),
        longitude: String(target.longitude),
        current:
          'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,is_day',
        hourly:
          'temperature_2m,precipitation_probability,weather_code,visibility,uv_index',
        daily:
          'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max',
        timezone: 'auto',
        forecast_days: '7',
      });

      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
      );
      if (!response.ok) throw new Error('Weather service unavailable');
      const data = await response.json();

      let airData = null;
      try {
        const airResponse = await fetch(
          `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${target.latitude}&longitude=${target.longitude}&current=us_aqi`,
        );
        if (airResponse.ok) airData = await airResponse.json();
      } catch (_) {}

      const result = {data, air: airData, savedAt: Date.now()};
      setWeather(result);
      setAir(airData);
      await AsyncStorage.setItem(cacheKey, JSON.stringify(result));
    } catch (e) {
      const cached = await AsyncStorage.getItem(cacheKey);
      if (cached) {
        const saved = JSON.parse(cached);
        setWeather(saved);
        setAir(saved.air || null);
        setError('Offline · showing your last saved forecast');
      } else {
        setError('Could not load weather. Check your connection and try again.');
        setWeather(null);
      }
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    loadWeather(place);
  }, [place]);

  async function searchCities() {
    const term = query.trim();
    if (term.length < 2) return;
    setSearching(true);
    try {
      const url =
        'https://geocoding-api.open-meteo.com/v1/search?name=' +
        encodeURIComponent(term) +
        '&count=8&language=en&format=json';
      const response = await fetch(url);
      const data = await response.json();
      setResults(data.results || []);
    } catch (_) {
      setResults([]);
      setError('City search failed. Check your connection.');
    } finally {
      setSearching(false);
    }
  }

  async function useMyLocation() {
    const allowed = await getCoordinatesPermission();
    if (!allowed) {
      setError('Location permission denied. Search for a city instead.');
      return;
    }

    setBusy(true);
    Geolocation.getCurrentPosition(
      position => {
        setPlace({
          name: 'Current location',
          country: '',
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setTab('Home');
      },
      () => {
        setBusy(false);
        setError('Could not get your location. Search for a city instead.');
      },
      {enableHighAccuracy: false, timeout: 15000, maximumAge: 60000},
    );
  }

  const data = weather?.data;
  const current = data?.current;
  const hourly = data?.hourly;
  const daily = data?.daily;
  const code = current?.weather_code;
  const scene = scenes[sceneName(code)];
  const nowIndex = useMemo(() => {
    if (!hourly?.time) return 0;
    const index = hourly.time.findIndex(t => t >= current?.time);
    return Math.max(0, index);
  }, [hourly, current]);

  const hours = hourly
    ? hourly.time.slice(nowIndex, nowIndex + 24).map((time, offset) => {
        const i = nowIndex + offset;
        return {
          time: offset === 0 ? 'Now' : formatTime(time),
          temp: degrees(hourly.temperature_2m[i]),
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
        low: degrees(daily.temperature_2m_min[i]),
        high: degrees(daily.temperature_2m_max[i]),
        rain: daily.precipitation_probability_max?.[i],
      }))
    : [];

  const tempUnit = unit === 'C' ? '°C' : '°F';

  function HomeScreen() {
    return (
      <>
        <View style={styles.placeRow}>
          <View>
            <Text style={styles.eyebrow}>WEATHER WHERE YOU ARE</Text>
            <Text style={styles.placeName}>{place.name}</Text>
            <Text style={styles.country}>{place.country}</Text>
          </View>
          <Pressable style={styles.locButton} onPress={useMyLocation}>
            <Text style={styles.locButtonText}>⌖</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.notice}>{error}</Text> : null}

        <View style={styles.hero}>
          <Text style={styles.heroCondition}>{weatherName(code)}</Text>
          <View style={styles.heroMain}>
            <View>
              <Text style={styles.temperature}>
                {current ? degrees(current.temperature_2m) : '—'}°
              </Text>
              <Text style={styles.feels}>
                Feels like {current ? degrees(current.apparent_temperature) : '—'}°
              </Text>
            </View>
            <Text style={styles.heroIcon}>{conditionIcon(code)}</Text>
          </View>
          <View style={styles.heroBottom}>
            <Text style={styles.heroStat}>
              ↓ {days[0]?.low ?? '—'}°  ·  ↑ {days[0]?.high ?? '—'}°
            </Text>
            <Text style={styles.heroStat}>
              Rain {current ? `${Math.round(current.precipitation)} mm` : '—'}
            </Text>
          </View>
          <Text style={styles.updated}>
            {current?.time ? `LOCAL TIME  ${formatTime(current.time)}` : 'LOADING FORECAST'}
          </Text>
        </View>

        <Card title="Hourly forecast">
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.hourRow}>
              {hours.slice(0, 12).map((item, i) => (
                <View style={[styles.hour, i === 0 && styles.hourSelected]} key={`${item.time}-${i}`}>
                  <Text style={styles.hourLabel}>{item.time}</Text>
                  <Text style={styles.hourIcon}>{conditionIcon(item.code)}</Text>
                  <Text style={styles.hourTemp}>{item.temp}°</Text>
                  <Text style={styles.hourRain}>
                    {item.rain == null ? '—' : `${item.rain}%`}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </Card>

        <Card title="The week ahead">
          {(expanded ? days : days.slice(0, 3)).map(item => (
            <View style={styles.dayRow} key={item.date}>
              <Text style={styles.dayName}>{item.day}</Text>
              <Text style={styles.dayIcon}>{conditionIcon(item.code)}</Text>
              <Text style={styles.dayRain}>
                {item.rain == null ? '' : `${item.rain}%`}
              </Text>
              <Text style={styles.dayLow}>{item.low}°</Text>
              <View style={styles.range}>
                <View style={styles.rangeFill} />
              </View>
              <Text style={styles.dayHigh}>{item.high}°</Text>
            </View>
          ))}
          <Pressable onPress={() => setExpanded(!expanded)}>
            <Text style={styles.showMore}>{expanded ? 'Show less  ⌃' : 'Show all  ⌄'}</Text>
          </Pressable>
        </Card>

        <Text style={styles.sectionHeading}>A little more about today</Text>
        <View style={styles.metrics}>
          <Metric
            title="UV INDEX"
            value={valueOrDash(hourly?.uv_index?.[nowIndex])}
            unit=""
            art="☼"
          />
          <Metric
            title="AIR QUALITY"
            value={valueOrDash(air?.current?.us_aqi)}
            unit=" AQI"
            art="⠿"
          />
          <Metric
            title="WIND"
            value={valueOrDash(current?.wind_speed_10m)}
            unit=" km/h"
            art="〰"
          />
          <Metric
            title="HUMIDITY"
            value={valueOrDash(current?.relative_humidity_2m)}
            unit="%"
            art="◌"
          />
          <Metric
            title="VISIBILITY"
            value={valueOrDash(hourly?.visibility?.[nowIndex] / 1000)}
            unit=" km"
            art="◎"
          />
          <Metric
            title="PRESSURE"
            value={valueOrDash(current?.surface_pressure)}
            unit=" hPa"
            art="◉"
          />
        </View>

        <Card title="Sunrise & sunset">
          <Text style={styles.sunTimes}>
            {formatTime(daily?.sunrise?.[0])}                         {formatTime(daily?.sunset?.[0])}
          </Text>
          <View style={styles.sunPath}>
            <View style={styles.sunDot} />
          </View>
        </Card>
        <Text style={styles.attribution}>WEATHER DATA · OPEN-METEO</Text>
      </>
    );
  }

  function SearchScreen() {
    return (
      <View style={styles.pageSection}>
        <Text style={styles.screenTitle}>Find a place</Text>
        <Text style={styles.screenHint}>A forecast starts with a city.</Text>
        <View style={styles.searchRow}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={searchCities}
            placeholder="City name"
            placeholderTextColor="#8591a0"
            style={styles.input}
            returnKeyType="search"
          />
          <Pressable style={styles.searchButton} onPress={searchCities}>
            <Text style={styles.searchButtonText}>{searching ? '…' : 'Search'}</Text>
          </Pressable>
        </View>
        <Pressable style={styles.locationRow} onPress={useMyLocation}>
          <Text style={styles.locationRowText}>⌖  Use my current location</Text>
        </Pressable>
        {results.map(result => (
          <Pressable
            key={`${result.id}`}
            style={styles.result}
            onPress={() => {
              setPlace({
                name: result.name,
                country: result.country || result.admin1 || '',
                latitude: result.latitude,
                longitude: result.longitude,
              });
              setResults([]);
              setQuery('');
              setTab('Home');
            }}>
            <Text style={styles.resultName}>{result.name}</Text>
            <Text style={styles.resultCountry}>
              {[result.admin1, result.country].filter(Boolean).join(', ')}
            </Text>
          </Pressable>
        ))}
      </View>
    );
  }

  function ForecastScreen() {
    return (
      <View style={styles.pageSection}>
        <Text style={styles.screenTitle}>Forecast</Text>
        <Text style={styles.screenHint}>{place.name} · next 24 hours</Text>
        {hours.map((item, i) => (
          <View style={styles.forecastHour} key={`${item.time}-${i}`}>
            <Text style={styles.forecastTime}>{item.time}</Text>
            <Text style={styles.forecastWeather}>{conditionIcon(item.code)}</Text>
            <Text style={styles.forecastRain}>
              {item.rain == null ? '—' : `${item.rain}% rain`}
            </Text>
            <Text style={styles.forecastTemp}>{item.temp}°</Text>
          </View>
        ))}
        <Text style={[styles.screenHint, {marginTop: 28}]}>Seven days</Text>
        {days.map(item => (
          <View style={styles.forecastHour} key={item.date}>
            <Text style={styles.forecastTime}>{item.day}</Text>
            <Text style={styles.forecastWeather}>{conditionIcon(item.code)}</Text>
            <Text style={styles.forecastRain}>
              {item.rain == null ? '' : `${item.rain}% rain`}
            </Text>
            <Text style={styles.forecastTemp}>{item.low}° / {item.high}°</Text>
          </View>
        ))}
      </View>
    );
  }

  function SettingsScreen() {
    return (
      <View style={styles.pageSection}>
        <Text style={styles.screenTitle}>Make it yours</Text>
        <Text style={styles.screenHint}>Small details, your way.</Text>
        <Pressable
          style={styles.settingRow}
          onPress={() => setUnit(unit === 'C' ? 'F' : 'C')}>
          <Text style={styles.settingLabel}>Temperature</Text>
          <Text style={styles.settingValue}>{unit}  ↻</Text>
        </Pressable>
        <Pressable style={styles.settingRow} onPress={loadWeather}>
          <Text style={styles.settingLabel}>Refresh forecast</Text>
          <Text style={styles.settingValue}>↻</Text>
        </Pressable>
        <View style={styles.brandPanel}>
          <View style={styles.logoCrop}>
            <Image
              source={require('./src/assets/images/acecast-brand-reference.png')}
              style={styles.logoImage}
              resizeMode="stretch"
            />
          </View>
          <Text style={styles.aboutText}>See Beyond the Weather.</Text>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#03070c" />
      <ImageBackground source={scene} style={styles.background} resizeMode="cover">
        <View style={styles.scrim} />
        {busy && !weather ? (
          <View style={styles.loading}>
            <ActivityIndicator color="#20D5E8" size="large" />
            <Text style={styles.loadingText}>Finding the shape of today…</Text>
          </View>
        ) : (
          <>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
              {tab === 'Home' && <HomeScreen />}
              {tab === 'Search' && <SearchScreen />}
              {tab === 'Forecast' && <ForecastScreen />}
              {tab === 'Settings' && <SettingsScreen />}
            </ScrollView>
            <View style={styles.nav}>
              {['Home', 'Search', 'Forecast', 'Settings'].map(item => (
                <Pressable
                  key={item}
                  onPress={() => setTab(item)}
                  style={styles.navItem}>
                  <Text style={[styles.navText, tab === item && styles.navActive]}>
                    {item === 'Home' ? '⌂' : item === 'Search' ? '⌕' : item === 'Forecast' ? '◷' : '⚙'}
                  </Text>
                  <Text style={[styles.navLabel, tab === item && styles.navActive]}>
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#03070c'},
  background: {flex: 1},
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 5, 12, 0.64)',
  },
  content: {padding: 16, paddingBottom: 30},
  loading: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  loadingText: {color: '#eef2f6', marginTop: 14, fontFamily: 'serif'},
  placeRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 18,
  },
  eyebrow: {color: '#b5c3d0', fontSize: 9, letterSpacing: 1.8},
  placeName: {color: '#fff', fontSize: 27, fontWeight: '600', fontFamily: 'serif', marginTop: 4},
  country: {color: '#c3ccd5', fontSize: 12, marginTop: 2},
  locButton: {width: 44, height: 44, borderRadius: 22, backgroundColor: '#17212c', alignItems: 'center', justifyContent: 'center'},
  locButtonText: {color: '#bdeefa', fontSize: 24},
  notice: {color: '#ffe2a8', backgroundColor: '#30271d', padding: 10, borderRadius: 12, marginBottom: 12},
  hero: {padding: 20, backgroundColor: 'rgba(5, 14, 25, .55)', borderRadius: 28, borderWidth: 1, borderColor: 'rgba(255,255,255,.25)', marginBottom: 14},
  heroCondition: {color: '#fff', fontSize: 18, fontFamily: 'serif'},
  heroMain: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 120},
  temperature: {color: '#fff', fontSize: 82, fontWeight: '300', fontFamily: 'serif', letterSpacing: -3},
  feels: {color: '#e5edf4', fontSize: 14},
  heroIcon: {fontSize: 82, color: '#fff', textShadowColor: '#20D5E8', textShadowRadius: 20},
  heroBottom: {flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: 'rgba(255,255,255,.25)', paddingTop: 14, marginTop: 12},
  heroStat: {color: '#fff', fontSize: 14},
  updated: {color: '#aab6c2', fontSize: 9, letterSpacing: 1.3, marginTop: 18},
  card: {backgroundColor: 'rgba(27,29,32,.94)', padding: 17, borderRadius: 25, marginBottom: 13},
  cardTitle: {color: '#f4f4f4', fontSize: 20, fontWeight: '500', fontFamily: 'serif', marginBottom: 15},
  hourRow: {flexDirection: 'row'},
  hour: {width: 62, alignItems: 'center', paddingVertical: 10, borderRadius: 16, marginRight: 7},
  hourSelected: {backgroundColor: '#303943'},
  hourLabel: {color: '#b7bdc4', fontSize: 10},
  hourIcon: {color: '#fff', fontSize: 24, marginVertical: 10},
  hourTemp: {color: '#fff', fontSize: 16},
  hourRain: {color: '#85d8e7', fontSize: 10, marginTop: 7},
  dayRow: {height: 52, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#444'},
  dayName: {color: '#eee', width: 52, fontSize: 13},
  dayIcon: {color: '#fff', width: 35, fontSize: 21, textAlign: 'center'},
  dayRain: {color: '#83cddc', flex: 1, fontSize: 10, marginLeft: 5},
  dayLow: {color: '#aaa', width: 34, textAlign: 'right', fontSize: 12},
  dayHigh: {color: '#fff', width: 34, textAlign: 'right', fontSize: 12},
  range: {height: 3, flex: 1, backgroundColor: '#555', marginHorizontal: 7},
  rangeFill: {height: 3, width: '70%', backgroundColor: '#dfe8ef'},
  showMore: {color: '#bbb', fontSize: 14, paddingTop: 14},
  sectionHeading: {color: '#fff', fontSize: 20, fontFamily: 'serif', marginVertical: 8},
  metrics: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between'},
  metric: {width: '49%', height: 145, backgroundColor: 'rgba(27,29,32,.94)', borderRadius: 23, padding: 15, marginBottom: 9, overflow: 'hidden'},
  metricTitle: {color: '#eee', fontSize: 11, letterSpacing: 1},
  metricValue: {color: '#fff', fontSize: 22, marginTop: 12},
  metricUnit: {fontSize: 12, color: '#c4c4c4'},
  metricArt: {position: 'absolute', right: 15, bottom: -4, color: '#bbb', fontSize: 54},
  sunTimes: {color: '#eee', fontSize: 15},
  sunPath: {height: 65, borderTopWidth: 2, borderColor: '#ddd', borderRadius: 90, marginTop: 28, transform: [{rotate: '-3deg'}]},
  sunDot: {position: 'absolute', right: 20, top: -7, width: 13, height: 13, borderRadius: 7, backgroundColor: '#e33'},
  attribution: {color: '#ddd', textAlign: 'center', fontSize: 10, letterSpacing: 1, marginVertical: 18},
  pageSection: {paddingTop: 12},
  screenTitle: {color: '#fff', fontSize: 30, fontFamily: 'serif'},
  screenHint: {color: '#c0c9d2', fontSize: 13, marginTop: 6, marginBottom: 18},
  searchRow: {flexDirection: 'row', marginBottom: 12},
  input: {flex: 1, backgroundColor: '#151b22', borderRadius: 14, color: '#fff', paddingHorizontal: 14, fontSize: 16},
  searchButton: {backgroundColor: '#20D5E8', paddingHorizontal: 16, justifyContent: 'center', borderRadius: 14, marginLeft: 8},
  searchButtonText: {color: '#06111c', fontWeight: '700'},
  locationRow: {padding: 14, backgroundColor: '#18222c', borderRadius: 14, marginBottom: 10},
  locationRowText: {color: '#bdeefa', fontSize: 15},
  result: {padding: 15, borderBottomWidth: 1, borderBottomColor: '#46515c'},
  resultName: {color: '#fff', fontSize: 17},
  resultCountry: {color: '#aab4be', fontSize: 12, marginTop: 4},
  forecastHour: {minHeight: 52, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#52606e'},
  forecastTime: {color: '#fff', width: 64},
  forecastWeather: {color: '#fff', fontSize: 21, width: 40},
  forecastRain: {color: '#a8dce7', flex: 1, fontSize: 12},
  forecastTemp: {color: '#fff', fontSize: 14},
  settingRow: {paddingVertical: 18, borderBottomWidth: 1, borderColor: '#65707c', flexDirection: 'row', justifyContent: 'space-between'},
  settingLabel: {color: '#fff', fontSize: 16},
  settingValue: {color: '#bdeefa', fontSize: 15},
  brandPanel: {alignItems: 'center', marginTop: 50},
  logoCrop: {width: 170, height: 85, overflow: 'hidden', backgroundColor: '#071426'},
  logoImage: {position: 'absolute', top: 0, width: 170, height: 170},
  aboutText: {color: '#dce5ed', marginTop: 10, fontFamily: 'serif'},
  nav: {height: 62, backgroundColor: '#080d13', borderTopWidth: 1, borderColor: '#28313a', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center'},
  navItem: {alignItems: 'center', minWidth: 64},
  navText: {color: '#8c98a4', fontSize: 19},
  navLabel: {color: '#8c98a4', fontSize: 9, marginTop: 2},
  navActive: {color: '#20D5E8'},
});