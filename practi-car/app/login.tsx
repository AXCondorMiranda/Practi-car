'use client'
import React, { useEffect, useRef, useState } from 'react'
import { router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import {
  Animated, Image, KeyboardAvoidingView, Linking, Platform,
  Pressable, SafeAreaView, StyleSheet, Text, TextInput, View
} from 'react-native'
import { useAuth } from '@/lib/authStore'
import { seedIfEmpty } from '@/lib/seed'

const COLORS = {
  navy: '#0F2A46',
  text: '#1A1F29',
  muted: '#647089',
  bg: '#FFFFFF',
  border: '#E6E9EF',
  btn: '#0F2A46',
  wp: '#25D366',
}

const WHATSAPP_NUMBER = '51999999999' // cámbialo

export default function LoginScreen() {
  const { user, loading, login, hydrate } = useAuth()
  const [code, setCode] = useState('')
  const [submitting, setSubmitting] = useState(false) // 👈 NUEVO
  const [toastText, setToastText] = useState('')
  const [toastVisible, setToastVisible] = useState(false)
  const toastY = useRef(new Animated.Value(-100)).current
  const toastOpacity = useRef(new Animated.Value(0)).current

  // seed + rehidratar sesión
  useEffect(() => {
    (async () => {
      await seedIfEmpty()
      await hydrate()
    })()
  }, [hydrate])

  // si ya hay sesión → redirigir
  useEffect(() => {
    if (!loading && user) router.replace('/(tabs)')
  }, [loading, user])

  const showToast = (msg: string) => {
    setToastText(msg); setToastVisible(true)
    toastY.setValue(-100); toastOpacity.setValue(0)
    Animated.sequence([
      Animated.parallel([
        Animated.timing(toastY, { toValue: 0, duration: 200, useNativeDriver: true }),
        Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]),
      Animated.delay(2000),
      Animated.parallel([
        Animated.timing(toastY, { toValue: -100, duration: 220, useNativeDriver: true }),
        Animated.timing(toastOpacity, { toValue: 0, duration: 220, useNativeDriver: true }),
      ]),
    ]).start(() => { setToastVisible(false); setToastText('') })
  }

  const onLogin = async () => {
  if (submitting || loading) return
  const trimmed = code.trim()
  if (!trimmed) { showToast('Ingresa tu código de credencial'); return }

  setSubmitting(true)
  try {
    await login(trimmed)         // si el código es inválido → throw
    // la redirección la hace el useEffect cuando user exista
  } catch (e:any) {
    showToast(e?.message || 'Código inválido')  // ⬅️ verás el toast
  } finally {
    setSubmitting(false)
  }
}

  const openWhatsApp = async () => {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      'Hola, quiero comprar un código de Practi-car.'
    )}`
    try {
      const can = await Linking.canOpenURL(url)
      if (can) Linking.openURL(url)
      else showToast('No se pudo abrir WhatsApp')
    } catch { showToast('No se pudo abrir WhatsApp') }
  }

  const isBusy = loading || submitting // 👈 estado combinado

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.select({ ios: 'padding', android: undefined })}
      >
        <View style={styles.content}>
          {/* Logo */}
          <View style={styles.logoWrap}>
            <Image
              source={require('../assets/images/login_logo.webp')}
              style={{ width: 120, height: 120, resizeMode: 'contain' }}
            />
            <Text style={styles.brand}>Practi-car</Text>
          </View>

          <View style={{ width: '100%', gap: 14 }}>
            <TextInput
              placeholder="Código de credencial"
              value={code}
              onChangeText={setCode}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={onLogin}
              editable={!isBusy}               // 👈 bloquea input si está ocupando
              style={[styles.input, isBusy && { opacity: 0.8 }]}
              placeholderTextColor="#9AA5B4"
            />

            <Pressable
              onPress={onLogin}
              disabled={isBusy}               // 👈 bloquea botón mientras consulta
              style={({ pressed }) => [
                styles.primaryBtn,
                (pressed || isBusy) && { opacity: 0.7 },
              ]}
            >
              <Text style={styles.primaryBtnText}>
                {isBusy ? 'Ingresando...' : 'Ingresar'}
              </Text>
            </Pressable>

            <Pressable
              onPress={openWhatsApp}
              disabled={isBusy}               // opcional: bloquea también este
              style={({ pressed }) => [styles.wpBtn, (pressed || isBusy) && { opacity: 0.9 }]}
            >
              <Ionicons name="logo-whatsapp" size={20} color="#fff" />
              <Text style={styles.wpBtnText}>Comprar código por WhatsApp</Text>
            </Pressable>
          </View>

          <View style={{ marginTop: 26, alignItems: 'center' }}>
            <Text style={{ color: COLORS.muted, textAlign: 'center' }}>
              ¿No tienes código? Cómpralo y empieza hoy.
            </Text>
            <Text style={{ color: '#9aa5b4', marginTop: 8, fontSize: 12 }}>
              Código demo: DEMO-1234
            </Text>
          </View>
        </View>

        {toastVisible && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.toast,
              { top: 24, opacity: toastOpacity, transform: [{ translateY: toastY }] },
            ]}
          >
            <Ionicons name="alert-circle" size={18} color="#fff" />
            <Text style={styles.toastText}>{toastText}</Text>
          </Animated.View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  content: { flex: 1, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center', gap: 24 },
  logoWrap: { alignItems: 'center', gap: 12, marginBottom: 8 },
  brand: { fontSize: 36, fontWeight: '800', color: COLORS.navy },
  input: {
    width: '100%', backgroundColor: '#fff', borderColor: COLORS.border, borderWidth: 1,
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14, fontSize: 16, color: COLORS.text,
  },
  primaryBtn: { backgroundColor: COLORS.btn, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  wpBtn: { backgroundColor: COLORS.wp, borderRadius: 14, paddingVertical: 14, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 },
  wpBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  toast: {
    position: 'absolute', left: 24, right: 24, backgroundColor: '#1F2937',
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12,
    flexDirection: 'row', alignItems: 'center', gap: 8, shadowColor: '#000',
    shadowOpacity: 0.2, shadowRadius: 8, elevation: 3,
  },
  toastText: { color: '#fff', fontWeight: '700' },
})
