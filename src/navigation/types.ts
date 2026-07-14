import { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  OTP: { mobile?: string };
  ForgotPassword: undefined;
  AppTabs: NavigatorScreenParams<AppTabParamList>;
};

export type AppTabParamList = {
  HomeTab: undefined | NavigatorScreenParams<HomeStackParamList>;
  TasksTab: undefined | NavigatorScreenParams<TasksStackParamList>;
  TicketsTab: undefined | NavigatorScreenParams<TicketsStackParamList>;
  SearchTab: undefined | NavigatorScreenParams<SearchStackParamList>;
  LeadsTab: undefined | NavigatorScreenParams<LeadsStackParamList>;
  ProfileTab: undefined;
};

export type HomeStackParamList = {
  HomeScreen: undefined;
  Notifications: undefined;
  AddCustomer: { leadId?: string; leadData?: any } | undefined;
  CustomerSearch: undefined;
  CustomerDetails: { customerId: number };
};

export type SearchStackParamList = {
  CustomerSearch: undefined;
  CustomerDetails: { customerId: number };
};

export type TasksStackParamList = {
  TasksScreen: undefined;
  TaskDetails: { taskId: number };
};

export type TicketsStackParamList = {
  TicketsScreen: undefined;
  TicketDetails: { ticketId: string; ticketNumber?: string };
  Chat: { ticketId: string; ticketNumber?: string };
};

export type LeadsStackParamList = {
  LeadsScreen: undefined;
  LeadDetails: { leadId: number };
};
