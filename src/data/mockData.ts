export interface Device {
  id: string;
  name: string;
  type: 'smartphone' | 'desktop' | 'laptop' | 'tv' | 'tablet' | 'smart-home';
  status: 'active' | 'inactive';
  uploadSpeed: string;
  downloadSpeed: string;
  ipAddress: string;
  macAddress: string;
  signalStrength: 'Excellent' | 'Good' | 'Fair';
}

export interface Invoice {
  id: string;
  month: string;
  dueDate: string;
  renewalDate: string;
  amount: string;
  status: 'PAID' | 'UNPAID' | 'OVERDUE';
  paidDate?: string;
  invoiceNo: string;
}

export interface Ticket {
  id: string;
  ticketNo: string;
  title: string;
  status: 'Pending' | 'Resolved' | 'In Progress';
  updatedAt: string;
  description: string;
}

export interface Referral {
  id: string;
  name: string;
  avatar: string;
  joinedDate: string;
  status: 'SUCCESSFUL' | 'PENDING' | 'EXPIRED';
  reward: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  category: 'payment' | 'system' | 'speed' | 'support';
  read: boolean;
}

export interface SpeedTestResult {
  id: string;
  connectionType: 'wifi' | 'cellular';
  date: string;
  time: string;
  downloadSpeed: number;
  uploadSpeed: number;
  ping: number;
  jitter: number;
  loss: number;
  rating: 'Excellent' | 'Good' | 'Poor';
}

export const mockProfile = {
  name: 'Ramesh Kumar',
  greetingName: 'Vickey',
  avatarUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAzAj90fyWtr5LyrAh_4jHc8A4AoIkQWGVS4vpmC8nNnG4gPtYsNf9lz0qWj87oVsgLnNzJ4B9i2ND3OVP1TzGvdM1AwvWbVk6sCzPzurKGelUre--GloJr8N1PAqVnjzED0cI7rNFy29GzjxdYgZVQ3uYOhsSIz4U7l3Yh055EfpdW9kRL3ViFDrAdFXew6XYUT-WWC9_qKp3X1Z9tl2Yri93Tx6SHuMKKpE1dK9F3XLDd7HpYaGNkABGRGsIFrSFpjM34bKO9_ExW',
  address: 'Village 42, Sector 12, Haryana, 121001',
  phone: '98765-43210',
  pppoeUsername: 'ramesh_kn_78',
  customerId: '#KN-889021',
  autoRenew: true,
  upiId: 'kisan@axis',
};

export const mockPlan = {
  name: 'Fiber Ultra 100',
  description: '100 Mbps Unlimited FTTH',
  wifiGeneration: 'Wi-Fi 6',
  marketingName: 'WorldLink Mass 6G',
  detailSpeed: '400Mbps/2M Internet Only',
  daysLeft: 12,
  usageLimitGB: 500,
  usageConsumedGB: 375,
  peakSpeedToday: '482 Mbps',
  todayDownloadGB: 12.4,
  todayUploadGB: 2.8,
};

export const mockDevices: Device[] = [
  {
    id: '1',
    name: 'iPhone 15 Pro',
    type: 'smartphone',
    status: 'active',
    uploadSpeed: '14.2 Mbps',
    downloadSpeed: '128.5 Mbps',
    ipAddress: '192.168.1.101',
    macAddress: 'FC:FB:FB:12:34:56',
    signalStrength: 'Excellent',
  },
  {
    id: '2',
    name: 'MacBook Pro 16',
    type: 'laptop',
    status: 'active',
    uploadSpeed: '22.8 Mbps',
    downloadSpeed: '215.1 Mbps',
    ipAddress: '192.168.1.102',
    macAddress: 'D8:30:62:3B:4C:E8',
    signalStrength: 'Excellent',
  },
  {
    id: '3',
    name: 'Samsung 4K Smart TV',
    type: 'tv',
    status: 'active',
    uploadSpeed: '1.2 Mbps',
    downloadSpeed: '45.0 Mbps',
    ipAddress: '192.168.1.105',
    macAddress: '00:15:99:A2:B4:C6',
    signalStrength: 'Good',
  },
  {
    id: '4',
    name: 'Smart Refrigerator',
    type: 'smart-home',
    status: 'active',
    uploadSpeed: '0.1 Mbps',
    downloadSpeed: '0.5 Mbps',
    ipAddress: '192.168.1.110',
    macAddress: 'A4:E9:75:32:00:88',
    signalStrength: 'Fair',
  },
  {
    id: '5',
    name: 'iPad Pro 11',
    type: 'tablet',
    status: 'inactive',
    uploadSpeed: '0 Mbps',
    downloadSpeed: '0 Mbps',
    ipAddress: '192.168.1.103',
    macAddress: '7C:50:49:1F:B3:2E',
    signalStrength: 'Good',
  },
  {
    id: '6',
    name: 'Windows Desktop',
    type: 'desktop',
    status: 'inactive',
    uploadSpeed: '0 Mbps',
    downloadSpeed: '0 Mbps',
    ipAddress: '192.168.1.104',
    macAddress: 'E0:DB:55:04:78:B1',
    signalStrength: 'Good',
  },
];

export const mockInvoices: Invoice[] = [
  {
    id: '1',
    month: 'October 2024 Bill',
    dueDate: 'Oct 24, 2024',
    renewalDate: 'Nov 24, 2024',
    amount: 'Rs 1,499.00',
    status: 'PAID',
    paidDate: 'Oct 23, 2024',
    invoiceNo: 'KN-98231',
  },
  {
    id: '2',
    month: 'September 2023 Bill',
    dueDate: 'Sep 24, 2023',
    renewalDate: 'Oct 24, 2023',
    amount: 'Rs 1,499.00',
    status: 'PAID',
    paidDate: 'Sep 23, 2023',
    invoiceNo: 'KN-2901',
  },
  {
    id: '3',
    month: 'August 2023 Bill',
    dueDate: 'Aug 24, 2023',
    renewalDate: 'Sep 24, 2023',
    amount: 'Rs 1,499.00',
    status: 'PAID',
    paidDate: 'Aug 21, 2023',
    invoiceNo: 'KN-2856',
  },
  {
    id: '4',
    month: 'July 2023 Bill',
    dueDate: 'Jul 24, 2023',
    renewalDate: 'Aug 24, 2023',
    amount: 'Rs 1,499.00',
    status: 'PAID',
    paidDate: 'Jul 22, 2023',
    invoiceNo: 'KN-2804',
  },
];

export const mockTickets: Ticket[] = [
  {
    id: '1',
    ticketNo: '#TK-8821',
    title: 'Slow internet speed since morning',
    status: 'Pending',
    updatedAt: '2 hours ago',
    description: 'We are experiencing high latency and the download speed drops to below 10Mbps on both 2.4G and 5G bands.',
  },
  {
    id: '2',
    ticketNo: '#TK-8794',
    title: 'New connection request',
    status: 'Resolved',
    updatedAt: 'Yesterday',
    description: 'Installation of high speed fiber connection completed successfully.',
  },
];

export const mockReferrals: Referral[] = [
  {
    id: '1',
    name: 'Ramesh Kumar',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBG3Mg3oZ02jWQAPvDfiixngTSnrygSOGMtW4moMRKUSUs0R8wx4VBY16XuHntHJO6oTxZDqMyNsM5BPzrljjN-ETVUCKwba9xWdh0jcN3cbWyNQmMXINIL1hVseIb9YLTuTGkyz0_1mo433QBcRZrGJGjV2WcwJZ771zGC8qD6S0sz5q9qPa79kr4njohVliw-CiUMIJMwxRlE2ZsjAvi8ApkM007fHvYtX6ZOrm2_bWByUn0E2sTvQsGuQFxBHiuSWv9FbVrBqgMZ',
    joinedDate: '12 Oct',
    status: 'SUCCESSFUL',
    reward: '1 Month Free',
  },
  {
    id: '2',
    name: 'Anita Desai',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA-O5nOb4RnLjtXqXQUqgY8rNyDKZ8UAT-KaIeGbdvrjba4AHE0bxcgdUdNnXT3A5m0DNzcKqvGcJ95mGNp9lLorAhNgm03G74Q_uW4-8aZHaN4x69xj8nr-BlE1AdMKxyToLIf6ga-fJ59eD2oeSY8lWjPnN9YzQT2Jzvzf3qAe0natgdKtvnudKZbLIjTlRA0WL3EaHRWezZIgd0qBHbSrsDda2NF0YGdmd5EtN-BK0IDN11qb7LXskTlpZrwYfJ-JxvlMO80vuq9',
    joinedDate: 'Joined: pending installation',
    status: 'PENDING',
    reward: '1 Month Free',
  },
];

export const mockNotifications: NotificationItem[] = [
  {
    id: '1',
    title: 'Payment Successful',
    description: 'Your bill for Oct 2024 has been paid.',
    time: '2h ago',
    category: 'payment',
    read: false,
  },
  {
    id: '2',
    title: 'Support Ticket Update',
    description: 'Your support ticket #TK-8821 is being reviewed by our engineer.',
    time: '5h ago',
    category: 'support',
    read: false,
  },
  {
    id: '3',
    title: 'Usage Summary Ready',
    description: 'Your latest FTTH usage summary is ready to view.',
    time: '1 day ago',
    category: 'speed',
    read: true,
  },
  {
    id: '4',
    title: 'Router Update Complete',
    description: 'Your router firmware has been successfully updated to v4.2.1.',
    time: '3 days ago',
    category: 'system',
    read: true,
  },
];

export const mockSpeedHistory: SpeedTestResult[] = [
  {
    id: '1',
    connectionType: 'wifi',
    date: 'Oct 24, 2023',
    time: '09:45 AM',
    downloadSpeed: 452.8,
    uploadSpeed: 412.5,
    ping: 12,
    jitter: 4,
    loss: 0,
    rating: 'Excellent',
  },
  {
    id: '2',
    connectionType: 'cellular',
    date: 'Oct 23, 2023',
    time: '11:20 PM',
    downloadSpeed: 184.2,
    uploadSpeed: 45.1,
    ping: 28,
    jitter: 9,
    loss: 0.1,
    rating: 'Good',
  },
  {
    id: '3',
    connectionType: 'wifi',
    date: 'Oct 15, 2023',
    time: '02:15 PM',
    downloadSpeed: 384.5,
    uploadSpeed: 320.1,
    ping: 14,
    jitter: 6,
    loss: 0,
    rating: 'Excellent',
  },
];
