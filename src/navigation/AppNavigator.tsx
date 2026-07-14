import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, Text, TouchableOpacity, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { navigationRef } from './navigationRef';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';

import { useAppTheme } from '../theme/ThemeProvider';
import {
  RootStackParamList,
  AppTabParamList,
  HomeStackParamList,
  TasksStackParamList,
  TicketsStackParamList,
  LeadsStackParamList,
  SearchStackParamList,
} from './types';

// Screens
import { SplashScreen } from '../screens/SplashScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { OTPScreen } from '../screens/OTPScreen';
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { TasksScreen } from '../screens/TasksScreen';
import { TaskDetailsScreen } from '../screens/TaskDetailsScreen';
import { TicketsScreen } from '../screens/TicketsScreen';
import { TicketDetailsScreen } from '../screens/TicketDetailsScreen';
import { ChatScreen } from '../screens/ChatScreen';
import { LeadsScreen } from '../screens/LeadsScreen';
import { LeadDetailsScreen } from '../screens/LeadDetailsScreen';
import { AddCustomerScreen } from '../screens/AddCustomerScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { CustomerSearchScreen } from '../screens/CustomerSearchScreen';
import { CustomerDetailsScreen } from '../screens/CustomerDetailsScreen';

const RootStack = createStackNavigator<RootStackParamList>();
const HomeStack = createStackNavigator<HomeStackParamList>();
const TasksStack = createStackNavigator<TasksStackParamList>();
const TicketsStack = createStackNavigator<TicketsStackParamList>();
const LeadsStack = createStackNavigator<LeadsStackParamList>();
const SearchStack = createStackNavigator<SearchStackParamList>();
const Tab = createBottomTabNavigator<AppTabParamList>();

const TAB_BAR_H_PADDING = 8;
const ACTIVE_SIZE = 64;

// Home Stack Navigator
const HomeStackNavigator = () => {
  const theme = useAppTheme();
  return (
    <HomeStack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <HomeStack.Screen name="HomeScreen" component={HomeScreen} />
      <HomeStack.Screen name="Notifications" component={NotificationsScreen} />
      <HomeStack.Screen name="AddCustomer" component={AddCustomerScreen} />
      <HomeStack.Screen name="CustomerSearch" component={CustomerSearchScreen} />
      <HomeStack.Screen name="CustomerDetails" component={CustomerDetailsScreen} />
    </HomeStack.Navigator>
  );
};

// Tasks Stack Navigator
const TasksStackNavigator = () => {
  const theme = useAppTheme();
  return (
    <TasksStack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <TasksStack.Screen name="TasksScreen" component={TasksScreen} />
      <TasksStack.Screen name="TaskDetails" component={TaskDetailsScreen} />
    </TasksStack.Navigator>
  );
};

// Tickets Stack Navigator
const TicketsStackNavigator = () => {
  const theme = useAppTheme();
  return (
    <TicketsStack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <TicketsStack.Screen name="TicketsScreen" component={TicketsScreen} />
      <TicketsStack.Screen name="TicketDetails" component={TicketDetailsScreen} />
      <TicketsStack.Screen name="Chat" component={ChatScreen} />
    </TicketsStack.Navigator>
  );
};

// Leads Stack Navigator
const LeadsStackNavigator = () => {
  const theme = useAppTheme();
  return (
    <LeadsStack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <LeadsStack.Screen name="LeadsScreen" component={LeadsScreen} />
      <LeadsStack.Screen name="LeadDetails" component={LeadDetailsScreen} />
    </LeadsStack.Navigator>
  );
};

// Search Stack Navigator
const SearchStackNavigator = () => {
  const theme = useAppTheme();
  return (
    <SearchStack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <SearchStack.Screen name="CustomerSearch" component={CustomerSearchScreen} />
      <SearchStack.Screen name="CustomerDetails" component={CustomerDetailsScreen} />
    </SearchStack.Navigator>
  );
};

// Tab icon mapping
const TAB_ICONS: Record<string, keyof typeof MaterialIcons.glyphMap> = {
  HomeTab: 'home',
  TasksTab: 'assignment',
  TicketsTab: 'support-agent',
  SearchTab: 'search',
  ProfileTab: 'person-outline',
};

const TabButton: React.FC<{
  isFocused: boolean;
  iconName: keyof typeof MaterialIcons.glyphMap;
  label: string;
  onPress: () => void;
  onLongPress: () => void;
  options: BottomTabBarProps['descriptors'][string]['options'];
  routeKey: string;
  styles: ReturnType<typeof getStyles>;
  theme: any;
}> = ({ isFocused, iconName, label, onPress, onLongPress, options, routeKey, styles, theme }) => {
  const focusAnim = useRef(new Animated.Value(isFocused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(focusAnim, {
      toValue: isFocused ? 1 : 0,
      useNativeDriver: true,
      tension: 90,
      friction: 10,
    }).start();
  }, [focusAnim, isFocused]);

  const activeScale = focusAnim.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] });
  const inactiveScale = focusAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.92] });
  const inactiveTranslateY = focusAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 6] });

  return (
    <TouchableOpacity
      key={routeKey}
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={options.tabBarAccessibilityLabel}
      testID={(options as any).tabBarButtonTestID || (options as any).tabBarTestID}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tabItem}
      activeOpacity={0.82}
    >
      {isFocused ? (
        <Animated.View style={[styles.activeTabContent, { transform: [{ translateY: -22 }, { scale: activeScale }] }]}>
          <MaterialIcons name={iconName} size={24} color={theme.colors.white} />
          <Text style={styles.activeTabText} numberOfLines={1} adjustsFontSizeToFit>
            {label}
          </Text>
        </Animated.View>
      ) : (
        <Animated.View
          style={[
            styles.inactiveTabContent,
            { transform: [{ translateY: inactiveTranslateY }, { scale: inactiveScale }] },
          ]}
        >
          <MaterialIcons name={iconName} size={28} color={theme.colors.navIcon} />
          <Text style={styles.inactiveTabText} numberOfLines={1} adjustsFontSizeToFit>
            {label}
          </Text>
        </Animated.View>
      )}
    </TouchableOpacity>
  );
};

// Custom Bottom Tab Bar
const CustomTabBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);

  return (
    <View style={styles.tabBarContainer}>
      <View style={styles.tabBarBackground}>
        <LinearGradient
          colors={
            theme.isDark
              ? ['rgba(26, 30, 34, 0.98)', 'rgba(20, 24, 25, 0.95)']
              : ['rgba(255, 255, 255, 0.98)', 'rgba(255, 255, 255, 0.95)']
          }
          style={styles.tabBarGradient}
        >
          {state.routes.map((route, index) => {
            if (route.name === 'LeadsTab') return null;

            const { options } = descriptors[route.key];
            const label =
              options.tabBarLabel !== undefined
                ? options.tabBarLabel
                : options.title !== undefined
                ? options.title
                : route.name;

            const isFocused = state.index === index;
            const iconName = TAB_ICONS[route.name] || 'circle';
            const labelStr = typeof label === 'string' ? label : route.name;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <TabButton
                key={route.key}
                routeKey={route.key}
                isFocused={isFocused}
                iconName={iconName}
                label={labelStr}
                onPress={onPress}
                onLongPress={onLongPress}
                options={options}
                styles={styles}
                theme={theme}
              />
            );
          })}
        </LinearGradient>
      </View>
    </View>
  );
};

const AppTabs = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeStackNavigator}
        options={{ tabBarLabel: 'HOME' }}
      />
      <Tab.Screen
        name="TasksTab"
        component={TasksStackNavigator}
        options={{ tabBarLabel: 'TASKS' }}
      />
      <Tab.Screen
        name="TicketsTab"
        component={TicketsStackNavigator}
        options={{ tabBarLabel: 'TICKETS' }}
      />
      <Tab.Screen
        name="SearchTab"
        component={SearchStackNavigator}
        options={{ tabBarLabel: 'SEARCH' }}
      />
      <Tab.Screen
        name="LeadsTab"
        component={LeadsStackNavigator}
        options={{ tabBarLabel: 'LEADS' }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ tabBarLabel: 'PROFILE' }}
      />
    </Tab.Navigator>
  );
};

export const AppNavigator = () => {
  const theme = useAppTheme();
  return (
    <NavigationContainer ref={navigationRef}>
      <RootStack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <RootStack.Screen name="Splash" component={SplashScreen} />
        <RootStack.Screen name="Login" component={LoginScreen} />
        <RootStack.Screen name="OTP" component={OTPScreen} />
        <RootStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <RootStack.Screen name="AppTabs" component={AppTabs} />
      </RootStack.Navigator>
    </NavigationContainer>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'transparent',
    overflow: 'visible',
  },
  tabBarBackground: {
    marginHorizontal: 0,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    overflow: 'visible',
    // Shadow
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: theme.isDark ? 0.24 : 0.1,
    shadowRadius: 24,
    elevation: 12,
  },
  tabBarGradient: {
    flexDirection: 'row',
    height: Platform.OS === 'ios' ? 88 : 72,
    paddingBottom: Platform.OS === 'ios' ? 24 : TAB_BAR_H_PADDING,
    paddingTop: TAB_BAR_H_PADDING,
    paddingHorizontal: 12,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  activeTabContent: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    width: ACTIVE_SIZE,
    height: ACTIVE_SIZE,
    borderRadius: ACTIVE_SIZE / 2,
    // Accent shadow
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.36,
    shadowRadius: 8,
    elevation: 6,
  },
  activeTabText: {
    fontSize: 9,
    fontWeight: '800',
    color: theme.colors.white,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  inactiveTabContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactiveTabText: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.textMuted,
    marginTop: 4,
    textTransform: 'uppercase',
  },
});
