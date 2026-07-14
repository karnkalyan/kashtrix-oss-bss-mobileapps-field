import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AlertProvider } from './src/components/ui/AlertProvider';
import { ThemeProvider } from './src/theme/ThemeProvider';
import { AuthProvider } from './src/context/AuthContext';
import * as Notifications from 'expo-notifications';
import { navigationRef } from './src/navigation/navigationRef';

export default function App() {
  useEffect(() => {
    // 1. Foreground listener (when app is open)
    const foregroundSubscription = Notifications.addNotificationReceivedListener(notification => {
      console.log('Foreground notification received:', notification);
    });

    // 2. Notification click listener (when user taps on notification)
    const responseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
      try {
        const data = response.notification.request.content.data || {};
        const link = data.link;

        if (link && typeof link === 'string') {
          // Parse links like /tasks/:id or /tickets/:id
          const taskMatch = link.match(/\/tasks\/(\d+)/);
          const ticketMatch = link.match(/\/tickets\/([a-zA-Z0-9-]+)/);

          if (taskMatch && taskMatch[1]) {
            const taskId = parseInt(taskMatch[1], 10);
            if (navigationRef.isReady()) {
              navigationRef.navigate('AppTabs', {
                screen: 'TasksTab',
                params: {
                  screen: 'TaskDetails',
                  params: { taskId }
                }
              });
            }
          } else if (ticketMatch && ticketMatch[1]) {
            const ticketId = ticketMatch[1];
            if (navigationRef.isReady()) {
              navigationRef.navigate('AppTabs', {
                screen: 'TicketsTab',
                params: {
                  screen: 'TicketDetails',
                  params: { ticketId }
                }
              });
            }
          }
        }
      } catch (err) {
        console.error('Error handling notification click:', err);
      }
    });

    return () => {
      foregroundSubscription.remove();
      responseSubscription.remove();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <AlertProvider>
            <StatusBar style="auto" />
            <AppNavigator />
          </AlertProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
