import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Redirect, Tabs } from "expo-router";
import { useEffect, useState } from "react";

export default function TabsLayout() {
  
  const active = "#0F2A46";
  const inactive = "#95A1B2";
  const border = "#E6E9EF";

  const [isLogged, setIsLogged] = useState<boolean | null>(null); // null = cargando

  useEffect(() => {
    // Lee “sesión” ficticia
    (async () => {
      const flag = await AsyncStorage.getItem("logged");
      setIsLogged(flag === "1");
    })();
  }, []);

  // Mientras lee storage, no renderices nada para evitar parpadeo
  if (isLogged === null) return null;

  // Si no hay sesión, manda al login
  if (!isLogged) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: active,
        tabBarInactiveTintColor: inactive,
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: border,
          borderTopWidth: 1,
          height: 76,
          paddingTop: 6,
          paddingBottom: 12,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600", marginBottom: 2 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Inicio",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "home" : "home-outline"} size={26} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="progreso"
        options={{
          title: "Progreso",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "bar-chart" : "bar-chart-outline"} size={26} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="intentos"
        options={{
          title: "Mis intentos",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "document-text" : "document-text-outline"} size={26} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="ayuda"
        options={{
          title: "Ayuda",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "help-circle" : "help-circle-outline"} size={26} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
