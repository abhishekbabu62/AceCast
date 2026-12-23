import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  Pressable,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

const scenes = {
  clear: require('./src/assets/images/weather-clear.jpg'),
  cloudy: require('./src/assets/images/weather-cloudy.jpg'),
  rain: require('./src/assets/images/weather-rain.jpg'),
  storm: require('./src/assets/images/weather-storm.jpg'),
  fog: require('./src/assets/images/weather-fog.jpg'),
  snow: require('./src/assets/images/weather-snow.jpg'),
  sunset: require('./src/assets/images/weather-sunset.jpg'),
};

function sceneFor(code, isDay) {
  if (code === 0) return isDay ? 'clear' : 'sunset';
  if ([1, 2, 3].includes(code)) return 'cloudy';
  if ([45, 48].includes(code)) return 'fog';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return 'rain';
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'storm';
  return 'cloudy';
}

function describe(code) {
  if (code === 0) return 'Clear sky';
  if ([1, 2].includes(code)) return 'A little cloud';
  if (code === 3) return 'Overcast';
  if ([45, 48].includes(code)) return 'Misty';
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow';
  if ([95, 96, 99].includes(code)) return 'Thunderstorm';
  return 'Weather';
}

function metric(title, value, unit, symbol) {
  return (
    <View style={styles.metric} key={title}>
      <Text style={styles.metricTitle}>{title}</Text>
      <Text style={styles.metricValue}>
        {value}{unit ? <Text style={styles.unit}> {unit}</Text> : null}
      </Text>
      <Text style={styles.metricSymbol}>{symbol}</Text>
    </View>
  );
}

export default function App() {
  const [weather, setWeather] = useState(null);
  const [air, setAir] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  async function refresh() {
    setLoading(true);
    setError('');
    try {
      const url =
        'https://api.open-meteo.com/v1/forecast' +
        '?latitude=9.48&longitude=76.78&timezone=auto&forecast_days=7' +
        '&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,surface_pressure,is_day' +
        '&hourly=temperature_2m,precipitation_probability,weather_code,visibility,uv_index' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max';

      const response = await fetch(url);
      if (!response.ok) throw new Error('Weather request failed');
      const result = await response.json();
      setWeather(result);

      try {
        const airResponse = await fetch(
          'https://air-quality-api.open-meteo.com/v1/air-quality' +
            '?latitude=9.48&longitude=76.78&current=us_aqi',
        );
        if (airResponse.ok) setAir(await airResponse.json());
      } catch (_) {
        setAir(null);
      }
    } catch (_) {
      setError('Could not load the forecast. Check your connection and tap refresh.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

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

  const n = value => (Number.isFinite(value) ? Math.round(value) : '—');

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
          <ScrollView contentContainerStyle={styles.page}>
            <View style={styles.header}>
              <View>
                <Text style={styles.eyebrow}>ACECAST  ·  SEE BEYOND THE WEATHER</Text>
                <Text style={styles.city}>Koovappally</Text>
                <Text style={styles.country}>Kerala, India</Text>
              </View>
              <Pressable onPress={refresh} style={styles.refresh}>
                <Text style={styles.refreshText}>↻</Text>
              </Pressable>
            </View>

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
                <Text style={styles.weatherArt}>
                  {code === 0 ? '☀' : [95, 96, 99].includes(code) ? 'ϟ' : '☁'}
                </Text>
              </View>
              <View style={styles.heroStats}>
                <Text style={styles.heroStat}>↓ {days[0]?.low ?? '—'}°  ·  ↑ {days[0]?.high ?? '—'}°</Text>
                <Text style={styles.heroStat}>
                  Rain {current ? `${n(current.precipitation)} mm` : '—'}
                </Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Hourly forecast</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.hourRow}>
                  {hours.map((item, i) => (
                    <View style={[styles.hour, i === 0 && styles.hourNow]} key={item.time}>
                      <Text style={styles.hourLabel}>{item.time}</Text>
                      <Text style={styles.hourIcon}>
                        {item.code === 0 ? '☀' : '☁'}
                      </Text>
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
                  <Text style={styles.dayIcon}>☁</Text>
                  <Text style={styles.dayRain}>
                    {day.rain == null ? '' : `${day.rain}%`}
                  </Text>
                  <Text style={styles.dayLow}>{day.low}°</Text>
                  <View style={styles.range}><View style={styles.rangeFill} /></View>
                  <Text style={styles.dayHigh}>{day.high}°</Text>
                </View>
              ))}
              <Pressable onPress={() => setExpanded(!expanded)}>
                <Text style={styles.more}>{expanded ? 'Show less  ⌃' : 'Show all  ⌄'}</Text>
              </Pressable>
            </View>

            <Text style={styles.sectionTitle}>A little more about today</Text>
            <View style={styles.grid}>
              {metric('UV INDEX', n(hourly?.uv_index?.[timeIndex]), '', '☼')}
              {metric('AIR QUALITY', n(air?.current?.us_aqi), 'AQI', '⠿')}
              {metric('WIND', n(current?.wind_speed_10m), 'km/h', '〰')}
              {metric('HUMIDITY', n(current?.relative_humidity_2m), '%', '◌')}
              {metric('VISIBILITY', n(hourly?.visibility?.[timeIndex] / 1000), 'km', '◎')}
              {metric('PRESSURE', n(current?.surface_pressure), 'hPa', '◉')}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Sunrise &amp; sunset</Text>
              <Text style={styles.sunTimes}>
                {daily?.sunrise?.[0]?.slice(11, 16) ?? '—:—'}{'                         '}
                {daily?.sunset?.[0]?.slice(11, 16) ?? '—:—'}
              </Text>
              <View style={styles.sunPath}><View style={styles.sunDot} /></View>
            </View>
            <Text style={styles.credit}>WEATHER DATA · OPEN-METEO</Text>
          </ScrollView>
        )}
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#03070c'},
  background: {flex: 1},
  shade: {...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,5,12,.62)'},
  page: {padding: 16, paddingBottom: 32},
  loading: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  loadingText: {color: '#fff', marginTop: 14, fontFamily: 'serif'},
  header: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16},
  eyebrow: {color: '#c0d1de', fontSize: 9, letterSpacing: 1.4},
  city: {color: '#fff', fontFamily: 'serif', fontSize: 29, marginTop: 5},
  country: {color: '#d0d8df', fontSize: 12},
  refresh: {width: 42, height: 42, borderRadius: 21, backgroundColor: '#202a33', alignItems: 'center', justifyContent: 'center'},
  refreshText: {fontSize: 28, color: '#20D5E8'},
  error: {color: '#ffe1aa', backgroundColor: '#382b1c', padding: 10, borderRadius: 12, marginBottom: 12},
  hero: {backgroundColor: 'rgba(5,14,25,.62)', padding: 20, borderRadius: 27, marginBottom: 13, borderWidth: 1, borderColor: 'rgba(255,255,255,.24)'},
  condition: {color: '#fff', fontFamily: 'serif', fontSize: 19},
  heroRow: {minHeight: 120, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  temperature: {color: '#fff', fontSize: 82, fontWeight: '200', fontFamily: 'serif'},
  feels: {color: '#e5edf4', fontSize: 14},
  weatherArt: {fontSize: 78, color: '#fff', textShadowColor: '#20D5E8', textShadowRadius: 18},
  heroStats: {borderTopWidth: 1, borderColor: 'rgba(255,255,255,.25)', paddingTop: 14, marginTop: 10, flexDirection: 'row', justifyContent: 'space-between'},
  heroStat: {color: '#fff', fontSize: 13},
  card: {backgroundColor: 'rgba(27,29,32,.95)', padding: 17, borderRadius: 25, marginBottom: 13},
  cardTitle: {color: '#fff', fontFamily: 'serif', fontSize: 20, marginBottom: 14},
  hourRow: {flexDirection: 'row'},
  hour: {width: 61, alignItems: 'center', paddingVertical: 10, marginRight: 7, borderRadius: 15},
  hourNow: {backgroundColor: '#34404a'},
  hourLabel: {color: '#c0c0c0', fontSize: 10},
  hourIcon: {color: '#fff', fontSize: 23, marginVertical: 9},
  hourTemp: {color: '#fff', fontSize: 16},
  rainChance: {color: '#83d7e6', fontSize: 10, marginTop: 6},
  dayRow: {height: 51, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#444'},
  dayName: {color: '#eee', width: 52, fontSize: 13},
  dayIcon: {color: '#fff', fontSize: 20, width: 34, textAlign: 'center'},
  dayRain: {color: '#8ad8e4', flex: 1, fontSize: 10},
  dayLow: {color: '#aaa', width: 30, textAlign: 'right', fontSize: 12},
  dayHigh: {color: '#fff', width: 30, textAlign: 'right', fontSize: 12},
  range: {height: 3, flex: 1, backgroundColor: '#555', marginHorizontal: 6},
  rangeFill: {width: '70%', height: 3, backgroundColor: '#ddd'},
  more: {color: '#bbb', paddingTop: 14, fontSize: 14},
  sectionTitle: {color: '#fff', fontFamily: 'serif', fontSize: 20, marginVertical: 8},
  grid: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between'},
  metric: {width: '49%', height: 135, backgroundColor: 'rgba(27,29,32,.95)', borderRadius: 22, padding: 14, marginBottom: 9, overflow: 'hidden'},
  metricTitle: {color: '#ddd', fontSize: 10, letterSpacing: 1},
  metricValue: {color: '#fff', fontSize: 22, marginTop: 12},
  unit: {fontSize: 12, color: '#bbb'},
  metricSymbol: {position: 'absolute', right: 13, bottom: -8, color: '#bbb', fontSize: 52},
  sunTimes: {color: '#fff', fontSize: 15},
  sunPath: {height: 55, borderTopWidth: 2, borderColor: '#ddd', borderRadius: 70, marginTop: 28},
  sunDot: {position: 'absolute', right: 20, top: -7, width: 13, height: 13, borderRadius: 7, backgroundColor: '#e33'},
  credit: {color: '#ddd', textAlign: 'center', fontSize: 10, letterSpacing: 1, marginVertical: 17},
});