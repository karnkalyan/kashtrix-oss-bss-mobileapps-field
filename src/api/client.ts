export const API_BASE_URL = 'https://cms.kisan.net.np/api';

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

type ApiOptions = RequestInit & {
  query?: Record<string, string | number | boolean | undefined | null>;
};

function buildUrl(path: string, query?: ApiOptions['query']) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });

  return url.toString();
}

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(buildUrl(path, options.query), {
    ...options,
    headers,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.error || data?.message || `Request failed with status ${response.status}`);
  }

  return data as T;
}

export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(buildUrl(path), {
    method: 'POST',
    headers,
    body: formData,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.error || data?.message || `Request failed with status ${response.status}`);
  }

  return data as T;
}

export function formatMoney(value: unknown) {
  const amount = Number(value || 0);
  return `Rs ${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(value: unknown) {
  if (!value) return 'N/A';
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function bytesToGb(value: unknown) {
  return Number(value || 0) / (1024 ** 3);
}

export function formatBytes(value: unknown) {
  if (value === 'N/A' || value === undefined || value === null) return 'N/A';
  const bytes = Number(value);
  if (Number.isNaN(bytes)) return 'N/A';
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(2)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

export function formatDuration(secondsValue: unknown) {
  const seconds = Number(secondsValue || 0);
  if (!seconds || seconds <= 0) return '0s';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}

export function resolveAssetUrl(value: unknown) {
  if (!value) return undefined;
  const url = String(value);
  if (/^https?:\/\//i.test(url)) return url;
  const base = API_BASE_URL.replace(/\/+$/, '');
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
}

export function cleanIspName(value: unknown) {
  const cleaned = String(value || 'ISP')
    .replace(/\b(?:pvt\.?\s*ltd\.?|private\s+limited|limited|ltd\.?|pvt\.?)\b/gi, '')
    .replace(/[(),.-]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return cleaned || 'ISP';
}

export function getIspName(profile: any) {
  return cleanIspName(profile?.isp?.companyName || profile?.isp?.name || profile?.companyName || 'ISP');
}

export async function getPublicIspDetails() {
  try {
    const response = await apiRequest<any>('/isp/public');
    return response?.data || response;
  } catch {
    const status = await apiRequest<any>('/license/status');
    return status?.publicIsp || status?.isp || { companyName: status?.company || status?.dbLicense?.company || 'ISP' };
  }
}

export async function getPublicIspName() {
  const isp = await getPublicIspDetails();
  return cleanIspName(
    isp?.companyName ||
    isp?.displayName ||
    isp?.name ||
    'ISP'
  );
}

export function getProfileImageUrl(profile: any) {
  return resolveAssetUrl(
    profile?.portalUser?.profilePicture ||
    profile?.lead?.profilePicture ||
    profile?.lead?.photo ||
    profile?.profilePicture ||
    profile?.photo
  );
}

function firstMeaningful(...values: any[]) {
  return values.find((value) => value !== undefined && value !== null && value !== '' && value !== 'N/A');
}

export function getWifiPassword(ssid: any) {
  const params = ssid?.parameters || {};
  const security = ssid?.security || {};
  return firstMeaningful(
    ssid?.keyPassphrase,
    ssid?.KeyPassphrase,
    ssid?.preSharedKey,
    ssid?.PreSharedKey,
    security?.keyPassphrase,
    security?.KeyPassphrase,
    security?.preSharedKey,
    security?.PreSharedKey,
    params?.X_CMS_KeyPassphrase,
    params?.KeyPassphrase,
    params?.['KeyPassphrase'],
    params?.['PreSharedKey.1.KeyPassphrase'],
    params?.['InternetGatewayDevice.LANDevice.1.WLANConfiguration.5.PreSharedKey.1.KeyPassphrase'],
    params?.['Device.WiFi.AccessPoint.1.Security.KeyPassphrase'],
    params?.['Security.KeyPassphrase']
  ) || '';
}

export function normalizeInvoiceItems(order: any, profile: any) {
  if (Array.isArray(order?.items) && order.items.length > 0) {
    return order.items.map((item: any, index: number) => ({
      id: item.id || `${order?.id || 'order'}-${index}`,
      sn: index + 1,
      itemName: item.itemName || item.label || item.description || 'Invoice item',
      referenceId: item.referenceId || item.refId || 'N/A',
      qty: item.quantity || item.qty || 1,
      price: Number(item.itemPrice ?? item.price ?? item.amount ?? item.total ?? 0),
      total: Number(item.total ?? item.itemPrice ?? item.price ?? item.amount ?? 0),
    }));
  }

  const packagePrice = order?.packagePrice || profile?.packagePrice || profile?.subscribedPkg || {};
  return [{
    id: `${order?.id || 'order'}-package`,
    sn: 1,
    itemName: packagePrice.packageName || packagePrice.packagePlanDetails?.planName || 'Package Renewal',
    referenceId: packagePrice.referenceId || 'N/A',
    qty: 1,
    price: Number(packagePrice.price ?? order?.totalAmount ?? 0),
    total: Number(order?.totalAmount ?? packagePrice.price ?? 0),
  }];
}

export async function getCustomerDeviceBundle(serial: string) {
  const [deviceInfo, wanInfo, wlanInfo, lanInfo, connectedInfo] = await Promise.allSettled([
    apiRequest<any>(`/customer/profile/genieacs/${encodeURIComponent(serial)}/deviceinfo`),
    apiRequest<any>(`/customer/profile/genieacs/${encodeURIComponent(serial)}/waninfo`),
    apiRequest<any>(`/customer/profile/genieacs/${encodeURIComponent(serial)}/wlaninfo`),
    apiRequest<any>(`/customer/profile/genieacs/${encodeURIComponent(serial)}/laninfo`),
    apiRequest<any>(`/customer/profile/genieacs/${encodeURIComponent(serial)}/connected-devices-info`),
  ]);

  return {
    deviceInfo: deviceInfo.status === 'fulfilled' ? deviceInfo.value : null,
    wanInfo: wanInfo.status === 'fulfilled' ? wanInfo.value : null,
    wlanInfo: wlanInfo.status === 'fulfilled' ? wlanInfo.value : null,
    lanInfo: lanInfo.status === 'fulfilled' ? lanInfo.value : null,
    connectedInfo: connectedInfo.status === 'fulfilled' ? connectedInfo.value : null,
  };
}
