// lib/storage.ts
import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

export const storage = {
  async get<T>(key: string, def: T): Promise<T> {
    try {
      if (Platform.OS === 'web') {
        const v = globalThis.localStorage?.getItem(key)
        return v ? (JSON.parse(v) as T) : def
      }
      const v = await AsyncStorage.getItem(key)
      return v ? (JSON.parse(v) as T) : def
    } catch { return def }
  },
  async set<T>(key: string, val: T) {
    const s = JSON.stringify(val)
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(key, s)
    else await AsyncStorage.setItem(key, s)
  },
  async remove(key: string) {
    if (Platform.OS === 'web') globalThis.localStorage?.removeItem(key)
    else await AsyncStorage.removeItem(key)
  },
}
