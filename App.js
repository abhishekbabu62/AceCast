import React from 'react';
import {
  ImageBackground,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';

const hourly = ['Now', '+1h', '+2h', '+3h', '+4h', '+5h'];
const days = ['Today', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon'];

function Metric({title, value, caption, art}) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricTitle}>{title}</Text>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricCaption}>{caption}</Text>
      <Text style={styles.metricArt}>{art}</Text>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor="#07101d" />
      <ImageBackground
        source={require('./src/assets/images/weather-clouds.png')}
        style={styles.background}
        resizeMode="cover">
        <View style={styles.scrim} />
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <Text style={styles.menu}>☰</Text>
            <Text style={styles.location}>➤  Your location</Text>
            <Text style={styles.settings}>⚙</Text>
          </View>

          <Text style={styles.preview}>WEATHER PREVIEW · LIVE DATA NOT CONNECTED</Text>

          <View style={styles.hero}>
            <View>
              <Text style={styles.temperature}>--°</Text>
              <Text style={styles.feels}>Feels like --°</Text>
            </View>
            <View style={styles.heroCondition}>
              <Text style={styles.bigCloud}>☁</Text>
              <Text style={styles.condition}>Weather</Text>
              <Text style={styles.highLow}>↓ --°     ↑ --°</Text>
            </View>
          </View>

          <View style={styles.glassCard}>
            <Text style={styles.sectionTitle}>Hourly forecast</Text>
            <View style={styles.hourRow}>
              {hourly.map((time, i) => (
                <View key={time} style={styles.hour}>
                  <Text style={styles.hourTemp}>--°</Text>
                  <Text style={styles.weatherIcon}>{i < 3 ? '☁' : '☀'}</Text>
                  <Text style={styles.hourTime}>{time}</Text>
                </View>
              ))}
            </View>
            <View style={styles.chart} />
          </View>

          <View style={styles.glassCard}>
            <Text style={styles.sectionTitle}>The week ahead</Text>
            {days.map((day, i) => (
              <View key={day} style={styles.dayRow}>
                <Text style={styles.day}>{day}</Text>
                <Text style={styles.weatherIcon}>{i % 3 === 2 ? '☀' : '☁'}</Text>
                <Text style={styles.dayCondition}>Forecast</Text>
                <Text style={styles.dayTemp}>--°   ━━━   --°</Text>
              </View>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Around your day</Text>
          <View style={styles.metrics}>
            <Metric title="UV index" value="--" caption="Waiting for forecast" art="☼" />
            <Metric title="Air quality" value="--" caption="Waiting for forecast" art="⠿" />
            <Metric title="Visibility" value="--" caption="Waiting for forecast" art="◎" />
            <Metric title="Wind" value="--" caption="Waiting for forecast" art="〰" />
            <Metric title="Humidity" value="--" caption="Waiting for forecast" art="◌" />
            <Metric title="Pressure" value="--" caption="Waiting for forecast" art="◉" />
          </View>

          <View style={styles.glassCard}>
            <Text style={styles.sectionTitle}>Sunrise &amp; sunset</Text>
            <Text style={styles.sunTimes}>--:--                         --:--</Text>
            <View style={styles.sunCurve}>
              <View style={styles.sunDot} />
            </View>
          </View>

          <Text style={styles.footer}>WEATHER DATA · OPEN-METEO</Text>
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#07101d'},
  background: {flex: 1},
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(3, 10, 20, 0.62)',
  },
  content: {paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32},
  header: {
    height: 54, flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 14,
  },
  menu: {color: '#fff', fontSize: 22, width: 38},
  location: {color: '#fff', fontSize: 18, fontWeight: '500'},
  settings: {color: '#fff', fontSize: 22, width: 38, textAlign: 'right'},
  preview: {
    color: '#bdeefa', fontSize: 9, letterSpacing: 1.5,
    backgroundColor: 'rgba(4, 19, 35, .65)', alignSelf: 'flex-start',
    paddingVertical: 7, paddingHorizontal: 10, borderRadius: 12,
  },
  hero: {
    height: 220, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: 12,
  },
  temperature: {color: '#fff', fontSize: 82, fontWeight: '200', letterSpacing: -4},
  feels: {color: '#e2eaf2', fontSize: 15},
  heroCondition: {alignItems: 'center'},
  bigCloud: {color: '#f2f6fa', fontSize: 76, textShadowColor: '#8fdcf4', textShadowRadius: 20},
  condition: {color: '#fff', fontSize: 17, marginTop: 2},
  highLow: {color: '#e3eaf1', fontSize: 13, marginTop: 8},
  glassCard: {
    backgroundColor: 'rgba(27, 29, 32, .91)', borderRadius: 25,
    padding: 17, marginBottom: 13,
  },
  sectionTitle: {
    color: '#fff', fontSize: 20, fontWeight: '600',
    letterSpacing: 0.2, marginBottom: 16,
  },
  hourRow: {flexDirection: 'row', justifyContent: 'space-between'},
  hour: {alignItems: 'center', minWidth: 40},
  hourTemp: {color: '#f6f6f6', fontSize: 15},
  weatherIcon: {color: '#f4f4f4', fontSize: 23, marginVertical: 9},
  hourTime: {color: '#aaa', fontSize: 11},
  chart: {height: 2, backgroundColor: '#777', marginTop: 18},
  dayRow: {
    height: 54, flexDirection: 'row', alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#454545',
  },
  day: {color: '#ddd', width: 58, fontSize: 13},
  dayCondition: {color: '#aaa', flex: 1, fontSize: 12},
  dayTemp: {color: '#eee', fontSize: 12},
  metrics: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between'},
  metric: {
    width: '49%', height: 155, padding: 15, marginBottom: 9,
    borderRadius: 24, backgroundColor: 'rgba(27, 29, 32, .93)',
    overflow: 'hidden',
  },
  metricTitle: {color: '#f1f1f1', fontSize: 17, fontWeight: '500'},
  metricValue: {color: '#ccc', fontSize: 17, marginTop: 9},
  metricCaption: {color: '#888', fontSize: 10, marginTop: 3},
  metricArt: {
    color: '#e2e2e2', fontSize: 52, textAlign: 'center',
    marginTop: 5, opacity: 0.8,
  },
  sunTimes: {color: '#eee', fontSize: 15},
  sunCurve: {
    height: 90, marginTop: 12, borderBottomWidth: 2,
    borderColor: '#aaa', borderRadius: 100, justifyContent: 'flex-end',
  },
  sunDot: {
    width: 14, height: 14, borderRadius: 7, backgroundColor: '#e44',
    alignSelf: 'flex-end', marginRight: 26, marginBottom: -7,
  },
  footer: {color: '#ccc', textAlign: 'center', fontSize: 10, marginTop: 18, letterSpacing: 1},
});