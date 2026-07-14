import React, { useState, useEffect, useCallback } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, ScrollView, TouchableOpacity, TextInput, Platform, Switch } from 'react-native';
import { StackScreenProps } from '@react-navigation/stack';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HomeStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/ThemeProvider';
import { Header } from '../components/layout/Header';
import { useAlert } from '../components/ui/AlertProvider';
import { apiRequest } from '../api/client';

const buildNettvCredential = (value?: string | null) => {
  const cleaned = String(value || "").trim().replace(/^_?nettv/i, "").replace(/_nettv$/i, "")
  return cleaned ? `${cleaned}_nettv` : ""
};

type AddCustomerScreenProps = StackScreenProps<HomeStackParamList, 'AddCustomer'>;

interface DiscoveredOnt {
  ont_id: string;
  ont_id_details: string;
  interface: string;
  status?: string;
}

interface Splitter {
  id: number;
  name: string;
  splitterId: string;
  masterSplitterId?: string | null;
  ratio: string;
  type: string;
  ports: number;
  status: string;
  location?: { latitude?: number; longitude?: number } | null;
  connectedServiceBoard?: {
    boardType?: string;
    oltId?: number;
  } | null;
  olt?: {
    id: number;
    name: string;
  } | null;
}

export const AddCustomerScreen: React.FC<AddCustomerScreenProps> = ({ route, navigation }) => {
  const theme = useAppTheme();
  const styles = getStyles(theme);
  const { showAlert } = useAlert();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Lists from APIs
  const [leads, setLeads] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [olts, setOlts] = useState<any[]>([]);
  const [splitters, setSplitters] = useState<Splitter[]>([]);
  const [nasList, setNasList] = useState<any[]>([]);
  const [assignedInventory, setAssignedInventory] = useState<any[]>([]);
  const [selectedInventoryId, setSelectedInventoryId] = useState('');
  const [showInventoryDropdown, setShowInventoryDropdown] = useState(false);
  const [searchOltQuery, setSearchOltQuery] = useState('');
  const [searchSplitterQuery, setSearchSplitterQuery] = useState('');

  // Search lead
  const [searchLeadQuery, setSearchLeadQuery] = useState('');
  const [filteredLeads, setFilteredLeads] = useState<any[]>([]);
  const [selectedLead, setSelectedLead] = useState<any>(null);

  // Form State
  const [idNumber, setIdNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [selectedPkgId, setSelectedPkgId] = useState('');
  const [connectionType, setConnectionType] = useState<'Fiber (FTTH)' | 'Wireless' | 'Infrashare'>('Fiber (FTTH)');
  const [selectedNasId, setSelectedNasId] = useState('');

  // Fiber specific
  const [connectionMethod, setConnectionMethod] = useState<'splitter' | 'direct'>('splitter');
  const [oltId, setOltId] = useState('');
  const [oltPort, setOltPort] = useState('0/0/1');
  const [splitterId, setSplitterId] = useState('');
  const [splitterPort, setSplitterPort] = useState('1');
  const [selectedVlanIds, setSelectedVlanIds] = useState<number[]>([]);
  const [selectedProfileIds, setSelectedProfileIds] = useState<number[]>([]);
  
  // Dynamic devices
  const [devices, setDevices] = useState<any[]>([]);
  const [deviceBrand, setDeviceBrand] = useState('KISAN');
  const [deviceModel, setDeviceModel] = useState('ONT-G4');
  const [deviceSerial, setDeviceSerial] = useState('');
  const [devicePonSerial, setDevicePonSerial] = useState('');
  const [deviceMac, setDeviceMac] = useState('');

  // Portal Login
  const [portalUsername, setPortalUsername] = useState('');
  const [portalPassword, setPortalPassword] = useState('');

  // Dynamic PPPoE / Wi-Fi credentials
  const [wifiCreds, setWifiCreds] = useState<any[]>([{ username: '', password: '' }]);

  // Toggles for post-submit provisioning
  const [provisionRadius, setProvisionRadius] = useState(true);
  const [provisionNettv, setProvisionNettv] = useState(false);
  const [provisionAccounting, setProvisionAccounting] = useState(false);

  // NetTV custom inputs
  const [nettvUsername, setNettvUsername] = useState('');
  const [nettvPassword, setNettvPassword] = useState('');

  // Autofind States
  const [isAutoFinding, setIsAutoFinding] = useState(false);
  const [discoveredOnts, setDiscoveredOnts] = useState<DiscoveredOnt[]>([]);
  const [selectedDiscoveredOnt, setSelectedDiscoveredOnt] = useState<DiscoveredOnt | null>(null);

  // Dropdown UI toggles
  const [showLeadDropdown, setShowLeadDropdown] = useState(false);
  const [showPlanDropdown, setShowPlanDropdown] = useState(false);
  const [showDurationDropdown, setShowDurationDropdown] = useState(false);
  const [showPkgDropdown, setShowPkgDropdown] = useState(false);
  const [showOltDropdown, setShowOltDropdown] = useState(false);
  const [showSplitterDropdown, setShowSplitterDropdown] = useState(false);
  const [showNasDropdown, setShowNasDropdown] = useState(false);

  // Load Form Metadata on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [packagesRes, oltRes, splitterRes, nasRes, inventoryRes] = await Promise.all([
          apiRequest<any>('/package-price?active=true').catch(() => []),
          apiRequest<any>('/olt?limit=500').catch(() => ({ data: [] })),
          apiRequest<any>('/splitters?limit=500').catch(() => ({ data: [] })),
          apiRequest<any>('/nas').catch(() => []),
          apiRequest<any[]>('/inventory/assigned/me').catch(() => []),
        ]);

        setPackages(Array.isArray(packagesRes) ? packagesRes : []);
        setOlts(Array.isArray(oltRes?.data) ? oltRes.data : []);
        setSplitters(Array.isArray(splitterRes?.data) ? splitterRes.data : []);
        setAssignedInventory(Array.isArray(inventoryRes) ? inventoryRes : []);
        
        const rawNasList = Array.isArray(nasRes) ? nasRes : (nasRes?.data || []);
        setNasList(rawNasList);
        if (rawNasList.length > 0) {
          setSelectedNasId(String(rawNasList[0].id));
        }

        // Pre-filled parameter from navigate
        const prefilledLeadId = route.params?.leadId;
        if (prefilledLeadId) {
          try {
            const leadRes = await apiRequest<any>(`/lead/${prefilledLeadId}`);
            const leadObj = leadRes.data || leadRes;
            if (leadObj) {
              setSelectedLead(leadObj);
              setSearchLeadQuery(`${leadObj.firstName} ${leadObj.lastName}`);
            }
          } catch (err) {
            console.error('Failed to load pre-filled lead details:', err);
          }
        }
      } catch (err: any) {
        showAlert('Error', 'Unable to load onboarding options.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [route.params]);

  // Auto-select package plan and duration based on selected lead's interested package
  useEffect(() => {
    if (selectedLead && packages.length > 0) {
      const interestedPkgId = selectedLead.interestedPackageId || selectedLead.interestedPackage?.id;
      if (interestedPkgId) {
        const pkg = packages.find(p => String(p.id) === String(interestedPkgId));
        if (pkg) {
          setSelectedPlanId(String(pkg.planId));
          setSelectedPkgId(String(pkg.id));
        }
      }
    }
  }, [selectedLead, packages]);

  // Handle local searching of Leads
  const handleSearchLead = async (text: string) => {
    setSearchLeadQuery(text);
    if (!text.trim()) {
      setFilteredLeads([]);
      setShowLeadDropdown(false);
      return;
    }
    try {
      const res = await apiRequest<any>(`/leads?search=${encodeURIComponent(text)}&limit=50`);
      const list = Array.isArray(res) ? res : (res?.data || []);
      const filtered = list.filter((l: any) => l.status !== 'converted');
      setFilteredLeads(filtered);
      setShowLeadDropdown(true);
    } catch (err: any) {
      console.error('Failed to search leads dynamically:', err);
    }
  };

  // Splitter hierarchy details
  const getSelectedSplitter = (): Splitter | undefined => {
    return splitters.find(s => String(s.id) === String(splitterId));
  };

  const findUltimateOltForSplitter = (splitterIdStr: string) => {
    if (!splitterIdStr) return null;
    const splitter = splitters.find(s => String(s.id) === String(splitterIdStr));
    if (!splitter) return null;
    let current: Splitter | undefined = splitter;
    while (current) {
      const currentSplitter: Splitter = current;
      if (currentSplitter.olt) return currentSplitter.olt;
      if (!currentSplitter.masterSplitterId) break;
      const parent = splitters.find(s => s.splitterId === currentSplitter.masterSplitterId);
      current = parent;
    }
    return null;
  };

  const getSplitterPath = (splitterIdStr: string): Splitter[] => {
    const path: Splitter[] = [];
    let current = splitters.find(s => String(s.id) === String(splitterIdStr));
    while (current) {
      path.push(current);
      const currentSplitter: Splitter = current;
      if (!currentSplitter.masterSplitterId) break;
      const parent = splitters.find(s => s.splitterId === currentSplitter.masterSplitterId);
      current = parent;
    }
    return path;
  };

  const handleAutofindONT = async () => {
    let targetOltId = oltId;
    let frame = 0, slot = 0, port = 1;

    if (connectionMethod === 'splitter') {
      const ultimateOlt = findUltimateOltForSplitter(splitterId);
      if (!ultimateOlt) {
        showAlert('Error', 'No Olt connected to this Splitter');
        return;
      }
      targetOltId = String(ultimateOlt.id);
      // splitter port fallback or ultimate olt port
      const splitter = splitters.find(s => String(s.id) === String(splitterId));
      const boardPort = splitter?.connectedServiceBoard?.boardType || '0/0/1';
      const parts = boardPort.split('/').map(Number);
      if (parts.length === 3) {
        [frame, slot, port] = parts;
      }
    } else {
      if (!targetOltId) {
        showAlert('Error', 'Please select OLT Device');
        return;
      }
      const parts = oltPort.split('/').map(Number);
      if (parts.length !== 3 || parts.some(isNaN)) {
        showAlert('Error', 'OLT port must be in format frame/slot/port (e.g. 0/0/1)');
        return;
      }
      [frame, slot, port] = parts;
    }

    setIsAutoFinding(true);
    setDiscoveredOnts([]);
    setSelectedDiscoveredOnt(null);

    try {
      const response = await apiRequest<any>(`/device/${targetOltId}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'autofind',
          params: [frame, slot, port],
        }),
      });

      if (response.success && Array.isArray(response.data)) {
        setDiscoveredOnts(response.data);
        if (response.data.length === 0) {
          showAlert('Info', 'No unconfigured ONTs found on this port.');
        }
      } else {
        showAlert('Autofind Failed', response.error || 'Failed to discover ONTs');
      }
    } catch (err: any) {
      showAlert('Error', err.message || 'Error occurred during OLT discovery');
    } finally {
      setIsAutoFinding(false);
    }
  };

  const addDeviceToForm = () => {
    if (!deviceSerial && !devicePonSerial) {
      showAlert('Required', 'Please enter at least Serial or PON Serial');
      return;
    }
    const newDevice = {
      brand: deviceBrand,
      model: deviceModel,
      serialNumber: deviceSerial || null,
      ponSerial: devicePonSerial || null,
      macAddress: deviceMac || null,
      type: 'ONU',
      qty: 1,
    };
    setDevices([...devices, newDevice]);
    setDeviceSerial('');
    setDevicePonSerial('');
    setDeviceMac('');
    showAlert('Success', 'Device added to draft');
  };

  const addWifiCredRow = () => {
    setWifiCreds([...wifiCreds, { username: '', password: '' }]);
  };

  const updateWifiCredRow = (index: number, field: string, val: string) => {
    const updated = [...wifiCreds];
    updated[index][field] = val;
    setWifiCreds(updated);
  };

  const removeWifiCredRow = (index: number) => {
    const updated = [...wifiCreds];
    updated.splice(index, 1);
    setWifiCreds(updated);
  };

  const handleSelectDiscoveredOnt = (ont: DiscoveredOnt) => {
    setSelectedDiscoveredOnt(ont);
    // Autofill Device serial
    setDevicePonSerial(ont.ont_id_details);
    setDeviceSerial(ont.ont_id_details);
  };

  const getSelectedOlt = () => {
    return olts.find(o => String(o.id) === String(oltId));
  };

  const handleVlanToggle = (id: number) => {
    setSelectedVlanIds(prev =>
      prev.includes(id) ? prev.filter(vid => vid !== id) : [...prev, id]
    );
  };

  const handleProfileToggle = (id: number) => {
    setSelectedProfileIds(prev =>
      prev.includes(id) ? prev.filter(pid => pid !== id) : [...prev, id]
    );
  };

  const handleOnboardSubmit = async () => {
    if (!selectedLead) {
      showAlert('Required', 'Please select a Lead first');
      return;
    }
    if (!selectedPkgId) {
      showAlert('Required', 'Please select package plan');
      return;
    }

    setSubmitting(true);
    try {
      const activeOlt = connectionMethod === 'direct' ? oltId : '';
      const activeSplitter = connectionMethod === 'splitter' ? splitterId : '';

      const serviceConnection = {
        oltId: activeOlt ? Number(activeOlt) : null,
        splitterId: activeSplitter ? Number(activeSplitter) : null,
        oltPort: connectionMethod === 'direct' ? oltPort : null,
        splitterPort: connectionMethod === 'splitter' ? splitterPort : null,
        vlanIds: selectedVlanIds,
        profileIds: selectedProfileIds,
        connectionType,
        selectedOntSerial: deviceSerial || devicePonSerial || null,
        selectedOntId: selectedDiscoveredOnt?.ont_id || null,
      };

      const payload = {
        leadId: Number(selectedLead.id),
        idNumber: idNumber || null,
        panNumber: panNumber || null,
        subscribedPkgId: Number(selectedPkgId),
        devices: devices,
        wirelessCredentials: wifiCreds.filter(c => c.username && c.password),
        customerLoginUsername: portalUsername || null,
        customerLoginPassword: portalPassword || null,
        serviceConnection: serviceConnection,
        isReferenced: false,
        isFree: false,
      };

      // Step 1: Create draft customer record
      const customerRes = await apiRequest<any>('/customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!customerRes.success) {
        showAlert('Onboarding Failed', customerRes.error || 'Failed to create customer');
        setSubmitting(false);
        return;
      }

      const createdCustomer = customerRes.customer;

      // Step 2: Build services payload
      const servicesPayload: any[] = [];

      // Account Billing
      if (provisionAccounting) {
        servicesPayload.push({
          service: "TSHUL",
          data: {
            Name: `${selectedLead.firstName} ${selectedLead.lastName}`,
            ReferenceId: createdCustomer.customerUniqueId,
            PanNo: panNumber || '000000000',
            Address: selectedLead.address || 'Kathmandu',
            City: selectedLead.city || 'Kathmandu',
            Province: selectedLead.state || 'Bagmati',
            PostalCode: selectedLead.zipCode || '44600',
            Country: 'Nepal',
            Phone: selectedLead.phoneNumber,
            Email: selectedLead.email || 'customer@example.com',
            Website: '',
            ContactPerson: `${selectedLead.firstName} ${selectedLead.lastName}`,
            ContactPersonPhone: selectedLead.phoneNumber,
            Bank: '',
            AcNo: '',
            AcName: '',
            CustomerId: idNumber || '000',
            Notes: `Created via Field Staff app. Customer ID: ${createdCustomer.id}`,
          }
        });
      }

      // RADIUS
      if (provisionRadius) {
        const selectedNas = nasList.find(n => String(n.id) === String(selectedNasId));
        let pppUsername = "", pppPassword = "";
        const validWifi = wifiCreds.find(w => w.username && w.password);
        if (validWifi) {
          pppUsername = validWifi.username;
          pppPassword = validWifi.password;
        } else {
          pppUsername = `user_${createdCustomer.customerUniqueId}`;
          pppPassword = Math.random().toString(36).substring(2, 10) + "A1!";
        }

        const planCode = packages.find(p => String(p.id) === String(selectedPkgId))?.packagePlanDetails?.planName || "KISAN_FTTH";

        servicesPayload.push({
          service: "RADIUS",
          data: {
            username: pppUsername,
            password: pppPassword,
            planCode: planCode,
            attributes: {
              Expiration: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, ' '),
              ...(selectedNas?.nasname ? { "NAS-IP-Address": selectedNas.nasname } : {}),
            },
            nasId: selectedNas?.id,
            groups: [planCode],
          }
        });
      }

      // NetTV
      if (provisionNettv) {
        let nUsername = nettvUsername.trim();
        let nPassword = nettvPassword.trim();

        // Fallbacks like in the frontend
        if (!nUsername) {
          const cred = wifiCreds.find(w => w.username && w.password);
          nUsername = buildNettvCredential(cred?.username || createdCustomer.customerUniqueId);
        }
        if (!nPassword) {
          const cred = wifiCreds.find(w => w.username && w.password);
          nPassword = buildNettvCredential(cred?.password || Math.random().toString(36).substring(2, 10) + "A1!");
        }

        servicesPayload.push({
          service: "NETTV",
          data: {
            username: nUsername,
            password: nPassword,
            email: selectedLead.email || 'customer@example.com',
            status: "0",
            fname: selectedLead.firstName,
            mname: selectedLead.middleName || "",
            lname: selectedLead.lastName,
            address: selectedLead.address || selectedLead.street || 'Kathmandu',
            city: selectedLead.city || 'Kathmandu',
            district: selectedLead.district || 'Kathmandu',
            province: 3891, // Bagmati default
            country: 156, // Nepal default
            phone_no: selectedLead.phoneNumber,
            mobile_no: selectedLead.phoneNumber,
            longitude: selectedLead.metadata?.longitude || "0",
            latitude: selectedLead.metadata?.latitude || "0",
            website: "",
          }
        });
      }

      // Send Provision request
      const provisionRes = await apiRequest<any>(`/customer/${createdCustomer.id}/provision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ services: servicesPayload }),
      });

      if (provisionRes.success) {
        showAlert('Success', 'Customer fully onboarded and services provisioned successfully!');
        navigation.navigate('HomeScreen');
      } else {
        showAlert('Partial Success', 'Customer created, but some API services could not be provisioned automatically.');
        navigation.navigate('HomeScreen');
      }
    } catch (err: any) {
      showAlert('Error', err.message || 'Error occurred during customer onboarding');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header title="Add Customer" showBack={true} onBackPress={() => navigation.goBack()} />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          
          {/* Section 1: Lead Selection */}
          <Text style={styles.sectionHeader}>1. Select Target Lead</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Type name or phone to search leads..."
            placeholderTextColor={theme.colors.textSecondary}
            value={searchLeadQuery}
            onChangeText={handleSearchLead}
            onFocus={() => setShowLeadDropdown(true)}
          />
          {showLeadDropdown && (
            <View style={styles.dropdownMenu}>
              <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled={true} keyboardShouldPersistTaps="handled">
                {filteredLeads.length > 0 ? (
                  filteredLeads.map((l) => (
                    <TouchableOpacity
                      key={l.id}
                      style={styles.dropdownItem}
                      onPress={() => {
                        setSelectedLead(l);
                        setSearchLeadQuery(`${l.firstName} ${l.lastName}`);
                        setShowLeadDropdown(false);
                      }}
                    >
                      <Text style={styles.dropdownItemText}>{l.firstName} {l.lastName} ({l.phoneNumber})</Text>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.dropdownEmptyText}>No matching leads found.</Text>
                )}
              </ScrollView>
            </View>
          )}

          {selectedLead && (
            <View style={styles.leadDetailsCard}>
              <View style={styles.leadHeader}>
                <MaterialIcons name="person" size={20} color={theme.colors.primary} />
                <Text style={styles.leadTitle}>Selected Lead Details</Text>
              </View>
              <Text style={styles.leadText}>Name: {selectedLead.firstName} {selectedLead.lastName}</Text>
              <Text style={styles.leadText}>Phone: {selectedLead.phoneNumber}</Text>
              <Text style={styles.leadText}>Email: {selectedLead.email || 'N/A'}</Text>
              <Text style={styles.leadText}>Address: {selectedLead.address || 'N/A'}</Text>
            </View>
          )}

          {/* Section 2: Verification */}
          <Text style={styles.sectionHeader}>2. Verification Details</Text>
          <Text style={styles.label}>ID Number (National ID, Citizenship, Passport)</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Enter ID Number"
            placeholderTextColor={theme.colors.textSecondary}
            value={idNumber}
            onChangeText={setIdNumber}
          />
          <Text style={styles.label}>PAN Number</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Enter 9-digit PAN"
            placeholderTextColor={theme.colors.textSecondary}
            keyboardType="numeric"
            value={panNumber}
            onChangeText={setPanNumber}
          />

          {/* Section 3: Package Plan & Duration */}
          <Text style={styles.sectionHeader}>3. Package Plan & Duration</Text>
          
          <Text style={styles.label}>Select Service Plan</Text>
          <TouchableOpacity style={styles.dropdownSelector} onPress={() => setShowPlanDropdown(!showPlanDropdown)} activeOpacity={0.8}>
            <Text style={styles.selectorText}>
              {selectedPlanId
                ? packages.find(p => !p.isTrial && String(p.planId) === selectedPlanId)?.packageName?.replace(/\s+-\s+(1|3|6|12)\s+Months?$/i, "") || 'Selected Plan'
                : 'Select Service Plan'}
            </Text>
            <MaterialIcons name={showPlanDropdown ? "keyboard-arrow-up" : "keyboard-arrow-down"} size={22} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          {showPlanDropdown && (
            <View style={styles.dropdownMenu}>
              <ScrollView style={{ maxHeight: 300 }} nestedScrollEnabled={true} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={true}>
                {packages
                  .filter((pkg) => !pkg.isTrial)
                  .filter((pkg, index, rows) => rows.findIndex(p => p.planId === pkg.planId) === index)
                  .map((pkg) => {
                    const cleanedName = String(pkg.packageName || pkg.packagePlanDetails?.planName || "Package")
                      .replace(/\s+-\s+(1|3|6|12)\s+Months?$/i, "");
                    const isSelected = String(pkg.planId) === selectedPlanId;
                    return (
                      <TouchableOpacity
                        key={`plan-${pkg.planId}`}
                        style={[styles.dropdownItem, isSelected && styles.dropdownItemSelected]}
                        onPress={() => {
                          setSelectedPlanId(String(pkg.planId));
                          setSelectedPkgId(''); // reset duration selection
                          setShowPlanDropdown(false);
                        }}
                      >
                        <Text style={isSelected ? styles.dropdownItemTextSelected : styles.dropdownItemText}>{cleanedName}</Text>
                      </TouchableOpacity>
                    );
                  })}
              </ScrollView>
            </View>
          )}

          {selectedPlanId ? (
            <>
              <Text style={[styles.label, { marginTop: 12 }]}>Select Duration</Text>
              <TouchableOpacity style={styles.dropdownSelector} onPress={() => setShowDurationDropdown(!showDurationDropdown)} activeOpacity={0.8}>
                <Text style={styles.selectorText}>
                  {selectedPkgId
                    ? packages.find(p => String(p.id) === selectedPkgId)?.packageDuration + ` - Rs ${packages.find(p => String(p.id) === selectedPkgId)?.price}`
                    : 'Select Plan Duration'}
                </Text>
                <MaterialIcons name={showDurationDropdown ? "keyboard-arrow-up" : "keyboard-arrow-down"} size={22} color={theme.colors.textSecondary} />
              </TouchableOpacity>
              {showDurationDropdown && (
                <View style={styles.dropdownMenu}>
                  <ScrollView style={{ maxHeight: 300 }} nestedScrollEnabled={true} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={true}>
                    {packages
                      .filter(pkg => !pkg.isTrial && String(pkg.planId) === selectedPlanId && pkg.isActive !== false)
                      .map((pkg) => {
                        const isSelected = String(pkg.id) === selectedPkgId;
                        return (
                          <TouchableOpacity
                            key={`pkg-${pkg.id}`}
                            style={[styles.dropdownItem, isSelected && styles.dropdownItemSelected]}
                            onPress={() => {
                              setSelectedPkgId(String(pkg.id));
                              setShowDurationDropdown(false);
                            }}
                          >
                            <Text style={isSelected ? styles.dropdownItemTextSelected : styles.dropdownItemText}>{pkg.packageDuration} - Rs {pkg.price}</Text>
                          </TouchableOpacity>
                        );
                      })}
                  </ScrollView>
                </View>
              )}
            </>
          ) : null}

          {/* Section 4: Connection details */}
          <Text style={styles.sectionHeader}>4. Connection Configuration</Text>
          <Text style={styles.label}>Service Type</Text>
          <View style={styles.connTypeRow}>
            {['Fiber (FTTH)', 'Wireless', 'Infrashare'].map((type) => (
              <TouchableOpacity
                key={type}
                style={[styles.connTypeBtn, connectionType === type && styles.connTypeBtnActive]}
                onPress={() => setConnectionType(type as any)}
              >
                <Text style={[styles.connTypeBtnText, connectionType === type && styles.connTypeBtnTextActive]}>{type}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>RADIUS NAS Server</Text>
          <TouchableOpacity style={styles.dropdownSelector} onPress={() => setShowNasDropdown(!showNasDropdown)} activeOpacity={0.8}>
            <Text style={styles.selectorText}>
              {selectedNasId
                ? nasList.find(n => String(n.id) === String(selectedNasId))?.shortname || 'Select NAS'
                : 'Select NAS'}
            </Text>
            <MaterialIcons name={showNasDropdown ? "keyboard-arrow-up" : "keyboard-arrow-down"} size={22} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          {showNasDropdown && (
            <View style={styles.dropdownMenu}>
              <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled={true} keyboardShouldPersistTaps="handled">
                {nasList.map((n) => (
                  <TouchableOpacity
                    key={n.id}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setSelectedNasId(String(n.id));
                      setShowNasDropdown(false);
                    }}
                  >
                    <Text style={styles.dropdownItemText}>{n.shortname} ({n.nasname})</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Fiber Specific Setup */}
          {connectionType === 'Fiber (FTTH)' && (
            <View style={{ marginTop: 12 }}>
              <Text style={styles.label}>Connection Method</Text>
              <View style={styles.connTypeRow}>
                <TouchableOpacity
                  style={[styles.connTypeBtn, connectionMethod === 'splitter' && styles.connTypeBtnActive]}
                  onPress={() => setConnectionMethod('splitter')}
                >
                  <Text style={[styles.connTypeBtnText, connectionMethod === 'splitter' && styles.connTypeBtnTextActive]}>Via Splitter</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.connTypeBtn, connectionMethod === 'direct' && styles.connTypeBtnActive]}
                  onPress={() => setConnectionMethod('direct')}
                >
                  <Text style={[styles.connTypeBtnText, connectionMethod === 'direct' && styles.connTypeBtnTextActive]}>Direct OLT Port</Text>
                </TouchableOpacity>
              </View>

              {connectionMethod === 'direct' ? (
                 <View>
                  <Text style={styles.label}>OLT Device</Text>
                  <TouchableOpacity style={styles.dropdownSelector} onPress={() => setShowOltDropdown(!showOltDropdown)} activeOpacity={0.8}>
                    <Text style={styles.selectorText}>
                      {oltId ? olts.find(o => String(o.id) === String(oltId))?.name || 'Select OLT' : 'Select OLT'}
                    </Text>
                    <MaterialIcons name={showOltDropdown ? "keyboard-arrow-up" : "keyboard-arrow-down"} size={22} color={theme.colors.textSecondary} />
                  </TouchableOpacity>
                  {showOltDropdown && (
                    <View style={styles.dropdownMenu}>
                      <View style={styles.dropdownSearchContainer}>
                        <MaterialIcons name="search" size={18} color={theme.colors.textSecondary} style={{ marginRight: 6 }} />
                        <TextInput
                          style={styles.dropdownSearchInput}
                          placeholder="Search OLT by name or IP..."
                          placeholderTextColor={theme.colors.textSecondary}
                          value={searchOltQuery}
                          onChangeText={setSearchOltQuery}
                        />
                        {!!searchOltQuery && (
                          <TouchableOpacity onPress={() => setSearchOltQuery('')}>
                            <MaterialIcons name="cancel" size={16} color={theme.colors.textSecondary} />
                          </TouchableOpacity>
                        )}
                      </View>
                      <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled={true} keyboardShouldPersistTaps="handled">
                        {olts
                          .filter(o => 
                            (o.name || '').toLowerCase().includes(searchOltQuery.toLowerCase()) ||
                            (o.ipAddress || '').toLowerCase().includes(searchOltQuery.toLowerCase())
                          )
                          .map((o) => (
                            <TouchableOpacity
                              key={o.id}
                              style={styles.dropdownItem}
                              onPress={() => {
                                setOltId(String(o.id));
                                setShowOltDropdown(false);
                                setSearchOltQuery('');
                              }}
                            >
                              <Text style={styles.dropdownItemText}>{o.name} ({o.ipAddress})</Text>
                            </TouchableOpacity>
                          ))}
                      </ScrollView>
                    </View>
                  )}

                  <Text style={styles.label}>OLT Port (frame/slot/port)</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. 0/0/1"
                    placeholderTextColor={theme.colors.textSecondary}
                    value={oltPort}
                    onChangeText={setOltPort}
                  />
                </View>
              ) : (
                <View>
                   <Text style={styles.label}>Splitter</Text>
                  <TouchableOpacity style={styles.dropdownSelector} onPress={() => setShowSplitterDropdown(!showSplitterDropdown)} activeOpacity={0.8}>
                    <Text style={styles.selectorText}>
                      {splitterId ? splitters.find(s => String(s.id) === String(splitterId))?.name || 'Select Splitter' : 'Select Splitter'}
                    </Text>
                    <MaterialIcons name={showSplitterDropdown ? "keyboard-arrow-up" : "keyboard-arrow-down"} size={22} color={theme.colors.textSecondary} />
                  </TouchableOpacity>
                  {showSplitterDropdown && (
                    <View style={styles.dropdownMenu}>
                      <View style={styles.dropdownSearchContainer}>
                        <MaterialIcons name="search" size={18} color={theme.colors.textSecondary} style={{ marginRight: 6 }} />
                        <TextInput
                          style={styles.dropdownSearchInput}
                          placeholder="Search Splitter by name or ID..."
                          placeholderTextColor={theme.colors.textSecondary}
                          value={searchSplitterQuery}
                          onChangeText={setSearchSplitterQuery}
                        />
                        {!!searchSplitterQuery && (
                          <TouchableOpacity onPress={() => setSearchSplitterQuery('')}>
                            <MaterialIcons name="cancel" size={16} color={theme.colors.textSecondary} />
                          </TouchableOpacity>
                        )}
                      </View>
                      <ScrollView style={{ maxHeight: 300 }} nestedScrollEnabled={true} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={true}>
                        {splitters
                          .filter(s => 
                            (s.name || '').toLowerCase().includes(searchSplitterQuery.toLowerCase()) ||
                            (s.splitterId || '').toLowerCase().includes(searchSplitterQuery.toLowerCase())
                          )
                          .map((s) => {
                            const isSelected = String(s.id) === String(splitterId);
                            return (
                              <TouchableOpacity
                                key={s.id}
                                style={[styles.dropdownItem, isSelected && styles.dropdownItemSelected]}
                                onPress={() => {
                                  setSplitterId(String(s.id));
                                  setShowSplitterDropdown(false);
                                  setSearchSplitterQuery('');
                                }}
                              >
                                <Text style={isSelected ? styles.dropdownItemTextSelected : styles.dropdownItemText}>{s.name} ({s.splitterId})</Text>
                              </TouchableOpacity>
                            );
                          })}
                      </ScrollView>
                    </View>
                  )}

                  {splitterId && getSelectedSplitter() && (
                    <View style={styles.detailsBox}>
                      <Text style={styles.detailsBoxTitle}>Selected Splitter Details</Text>
                      <Text style={styles.detailsBoxText}><Text style={styles.detailsBoxLabel}>Name: </Text>{getSelectedSplitter()?.name}</Text>
                      <Text style={styles.detailsBoxText}><Text style={styles.detailsBoxLabel}>ID: </Text>{getSelectedSplitter()?.splitterId}</Text>
                      <Text style={styles.detailsBoxText}><Text style={styles.detailsBoxLabel}>Ratio: </Text>{getSelectedSplitter()?.ratio}</Text>
                      <Text style={styles.detailsBoxText}><Text style={styles.detailsBoxLabel}>Type: </Text>{getSelectedSplitter()?.type || 'PLC'}</Text>
                      <Text style={styles.detailsBoxText}><Text style={styles.detailsBoxLabel}>Ports: </Text>{getSelectedSplitter()?.ports} total, {getSelectedSplitter()?.ports} available</Text>
                      <Text style={styles.detailsBoxText}><Text style={styles.detailsBoxLabel}>Status: </Text>{getSelectedSplitter()?.status || 'active'}</Text>
                      
                      <Text style={[styles.detailsBoxTitle, { marginTop: 10 }]}>Splitter Hierarchy</Text>
                      {getSplitterPath(splitterId).map((s, idx) => (
                        <Text key={s.id} style={styles.detailsBoxText}>  {idx + 1}. {s.name} ({s.splitterId})</Text>
                      ))}

                      <Text style={[styles.detailsBoxTitle, { marginTop: 10 }]}>Ultimate OLT</Text>
                      <Text style={styles.detailsBoxText}><Text style={styles.detailsBoxLabel}>Name: </Text>{findUltimateOltForSplitter(splitterId)?.name || 'N/A'}</Text>
                      <Text style={styles.detailsBoxText}><Text style={styles.detailsBoxLabel}>Port: </Text>{getSelectedSplitter()?.connectedServiceBoard?.boardType || '0/0/1'}</Text>
                    </View>
                  )}

                  <Text style={styles.label}>Splitter Output Port</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. 1"
                    placeholderTextColor={theme.colors.textSecondary}
                    value={splitterPort}
                    onChangeText={setSplitterPort}
                  />
                </View>
              )}

              {/* Dynamic VLAN Selection */}
              {(() => {
                const targetOlt = connectionMethod === 'direct' ? getSelectedOlt() : findUltimateOltForSplitter(splitterId);
                if (targetOlt && Array.isArray(targetOlt.vlans) && targetOlt.vlans.length > 0) {
                  return (
                    <View style={{ marginTop: 12 }}>
                      <Text style={styles.label}>Select VLANs</Text>
                      <View style={styles.multiselectBox}>
                        {targetOlt.vlans.map((vlan: any) => {
                          const isSelected = selectedVlanIds.includes(vlan.id);
                          return (
                            <TouchableOpacity
                              key={vlan.id}
                              style={[styles.multiselectRow, isSelected && styles.multiselectRowActive]}
                              onPress={() => handleVlanToggle(vlan.id)}
                            >
                              <Text style={[styles.multiselectText, isSelected && styles.multiselectTextActive]}>
                                {vlan.vlanId} - {vlan.name}
                              </Text>
                              <MaterialIcons name={isSelected ? "check-box" : "check-box-outline-blank"} size={20} color={isSelected ? theme.colors.primary : theme.colors.textSecondary} />
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  );
                }
                return null;
              })()}

              {/* Dynamic Profile Selection */}
              {(() => {
                const targetOlt = connectionMethod === 'direct' ? getSelectedOlt() : findUltimateOltForSplitter(splitterId);
                if (targetOlt && Array.isArray(targetOlt.profiles) && targetOlt.profiles.length > 0) {
                  return (
                    <View style={{ marginTop: 12 }}>
                      <Text style={styles.label}>Select Profiles</Text>
                      <View style={styles.multiselectBox}>
                        {targetOlt.profiles.map((prof: any) => {
                          const isSelected = selectedProfileIds.includes(prof.id);
                          return (
                            <TouchableOpacity
                              key={prof.id}
                              style={[styles.multiselectRow, isSelected && styles.multiselectRowActive]}
                              onPress={() => handleProfileToggle(prof.id)}
                            >
                              <Text style={[styles.multiselectText, isSelected && styles.multiselectTextActive]}>
                                {prof.name}
                              </Text>
                              <MaterialIcons name={isSelected ? "check-box" : "check-box-outline-blank"} size={20} color={isSelected ? theme.colors.primary : theme.colors.textSecondary} />
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  );
                }
                return null;
              })()}

              {/* Autofind ONT */}
              <View style={{ marginTop: 16 }}>
                <TouchableOpacity
                  style={[styles.autofindBtn, isAutoFinding && styles.disabled]}
                  onPress={handleAutofindONT}
                  disabled={isAutoFinding}
                >
                  {isAutoFinding ? (
                    <ActivityIndicator color={theme.colors.primary} size="small" />
                  ) : (
                    <>
                      <MaterialIcons name="search" size={20} color={theme.colors.primary} style={{ marginRight: 6 }} />
                      <Text style={styles.autofindBtnText}>Autofind ONT Devices</Text>
                    </>
                  )}
                </TouchableOpacity>

                {discoveredOnts.length > 0 && (
                  <View style={{ marginTop: 12 }}>
                    <Text style={styles.label}>Select Discovered ONT *</Text>
                    <View style={styles.ontList}>
                      {discoveredOnts.map((ont) => {
                        const isSelected = selectedDiscoveredOnt?.ont_id_details === ont.ont_id_details;
                        return (
                          <TouchableOpacity
                            key={ont.ont_id_details}
                            style={[styles.ontRow, isSelected && styles.ontRowActive]}
                            onPress={() => handleSelectDiscoveredOnt(ont)}
                          >
                            <Text style={[styles.ontRowText, isSelected && styles.ontRowTextActive]}>
                              {ont.ont_id_details} (on {ont.interface})
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                )}
              </View>

            </View>
          )}

          {/* Section 5: Customer Devices */}
          <Text style={styles.sectionHeader}>5. Onboarded Devices</Text>
          {devices.map((device, index) => (
            <View key={index} style={styles.addedDeviceCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.addedDeviceTitle}>{device.brand} {device.model}</Text>
                <Text style={styles.addedDeviceSub}>MAC: {device.macAddress || 'N/A'} | S/N: {device.serialNumber || 'N/A'}</Text>
              </View>
              <TouchableOpacity onPress={() => setDevices(devices.filter((_, i) => i !== index))}>
                <MaterialIcons name="delete" size={20} color={theme.colors.error} />
              </TouchableOpacity>
            </View>
          ))}

          <View style={styles.addDeviceBox}>
            <Text style={styles.addDeviceBoxTitle}>Add Customer Device</Text>
            
            <Text style={styles.label}>Device Type *</Text>
            <View style={styles.connTypeRow}>
              {['ONT', 'Router'].map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[styles.connTypeBtn, deviceBrand === type && styles.connTypeBtnActive]}
                  onPress={() => {
                    // Update model defaults or similar
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.connTypeBtnText, deviceBrand === type && styles.connTypeBtnTextActive]}>{type === 'ONT' ? 'ONT (Optical Network Terminal)' : 'Wi-Fi Router'}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Select Available Stock *</Text>
            <TouchableOpacity style={styles.dropdownSelector} onPress={() => setShowInventoryDropdown(!showInventoryDropdown)} activeOpacity={0.8}>
              <Text style={styles.selectorText}>
                {selectedInventoryId
                  ? assignedInventory.find(i => String(i.id) === selectedInventoryId)?.name + ' (' + assignedInventory.find(i => String(i.id) === selectedInventoryId)?.serialNumber + ')'
                  : 'Select from branch stock'}
              </Text>
              <MaterialIcons name={showInventoryDropdown ? "keyboard-arrow-up" : "keyboard-arrow-down"} size={22} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            {showInventoryDropdown && (
              <View style={styles.dropdownMenu}>
                <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled={true} keyboardShouldPersistTaps="handled">
                  {assignedInventory.length > 0 ? (
                    assignedInventory.map((item) => (
                      <TouchableOpacity
                        key={item.id}
                        style={styles.dropdownItem}
                        onPress={() => {
                          setSelectedInventoryId(String(item.id));
                          setDeviceBrand(item.name || 'KISAN');
                          setDeviceModel(item.model || '');
                          setDeviceSerial(item.serialNumber || '');
                          setDevicePonSerial(item.ponSerialNumber || '');
                          setDeviceMac(item.macAddress || '');
                          setShowInventoryDropdown(false);
                        }}
                      >
                        <Text style={styles.dropdownItemText}>{item.name} - {item.model} (S/N: {item.serialNumber})</Text>
                      </TouchableOpacity>
                    ))
                  ) : (
                    <Text style={styles.dropdownEmptyText}>No stock assigned to your user.</Text>
                  )}
                </ScrollView>
              </View>
            )}

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Brand *</Text>
                <TextInput style={[styles.smallInput, { backgroundColor: theme.isDark ? '#334155' : '#E2E8F0', color: theme.colors.textSecondary }]} value={deviceBrand} editable={false} placeholder="e.g. KISAN" placeholderTextColor={theme.colors.textSecondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Model *</Text>
                <TextInput style={[styles.smallInput, { backgroundColor: theme.isDark ? '#334155' : '#E2E8F0', color: theme.colors.textSecondary }]} value={deviceModel} editable={false} placeholder="e.g. ONT-G4" placeholderTextColor={theme.colors.textSecondary} />
              </View>
            </View>
            <Text style={styles.label}>Serial Number *</Text>
            <TextInput style={[styles.smallInput, { backgroundColor: theme.isDark ? '#334155' : '#E2E8F0', color: theme.colors.textSecondary }]} placeholder="SN123456" placeholderTextColor={theme.colors.textSecondary} value={deviceSerial} editable={false} />
            <Text style={styles.label}>PON-SN (GPON)</Text>
            <TextInput style={[styles.smallInput, { backgroundColor: theme.isDark ? '#334155' : '#E2E8F0', color: theme.colors.textSecondary }]} placeholder="e.g. ALCLF12345678" placeholderTextColor={theme.colors.textSecondary} value={devicePonSerial} editable={false} />
            <Text style={styles.label}>MAC Address</Text>
            <TextInput style={[styles.smallInput, { backgroundColor: theme.isDark ? '#334155' : '#E2E8F0', color: theme.colors.textSecondary }]} placeholder="xxxx.xxxx.xxxx" placeholderTextColor={theme.colors.textSecondary} value={deviceMac} editable={false} />

            <TouchableOpacity style={styles.addDeviceInnerBtn} onPress={addDeviceToForm}>
              <Text style={styles.addDeviceInnerBtnText}>Add Device to List</Text>
            </TouchableOpacity>
          </View>

          {/* Section 6: Portal Login */}
          <Text style={styles.sectionHeader}>6. Customer Portal Login</Text>
          <Text style={styles.label}>Username (blank to auto-generate)</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Username"
            placeholderTextColor={theme.colors.textSecondary}
            value={portalUsername}
            onChangeText={setPortalUsername}
          />
          <Text style={styles.label}>Password (blank to auto-generate)</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Password"
            placeholderTextColor={theme.colors.textSecondary}
            secureTextEntry
            value={portalPassword}
            onChangeText={setPortalPassword}
          />

          {/* Section 7: PPPoE / Wi-Fi Credentials */}
          <Text style={styles.sectionHeader}>7. User PPPoE Credentials</Text>
          {wifiCreds.map((cred, index) => (
            <View key={index} style={styles.wifiRow}>
              <View style={{ flex: 1 }}>
                <TextInput
                  style={styles.smallInput}
                  placeholder="PPPoE Username"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={cred.username}
                  onChangeText={(val) => updateWifiCredRow(index, 'username', val)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <TextInput
                  style={styles.smallInput}
                  placeholder="PPPoE Password"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={cred.password}
                  onChangeText={(val) => updateWifiCredRow(index, 'password', val)}
                />
              </View>
              {wifiCreds.length > 1 && (
                <TouchableOpacity onPress={() => removeWifiCredRow(index)}>
                  <MaterialIcons name="remove-circle" size={24} color={theme.colors.error} />
                </TouchableOpacity>
              )}
            </View>
          ))}
          <TouchableOpacity style={styles.addCredBtn} onPress={addWifiCredRow}>
            <MaterialIcons name="add" size={18} color={theme.colors.primary} />
            <Text style={styles.addCredBtnText}>Add Another PPPoE Login</Text>
          </TouchableOpacity>

          {/* Section 8: Provisioning Services */}
          <Text style={styles.sectionHeader}>8. Service Provisioning Toggles</Text>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Provision RADIUS Account</Text>
            <Switch value={provisionRadius} onValueChange={setProvisionRadius} />
          </View>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Provision NetTV Subscription</Text>
            <Switch value={provisionNettv} onValueChange={setProvisionNettv} />
          </View>
          {provisionNettv && (
            <View style={styles.nettvFieldsCard}>
              <Text style={styles.label}>NetTV Username (blank to auto-generate)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter NetTV username"
                placeholderTextColor={theme.colors.textSecondary}
                value={nettvUsername}
                onChangeText={setNettvUsername}
              />
              <Text style={styles.label}>NetTV Password (blank to auto-generate)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter NetTV password"
                placeholderTextColor={theme.colors.textSecondary}
                secureTextEntry
                value={nettvPassword}
                onChangeText={setNettvPassword}
              />
            </View>
          )}
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Provision Accounting (TSHUL)</Text>
            <Switch value={provisionAccounting} onValueChange={setProvisionAccounting} />
          </View>

          {/* Submit */}
          <TouchableOpacity
            style={[styles.submitButton, submitting && styles.disabled]}
            onPress={handleOnboardSubmit}
            disabled={submitting}
            activeOpacity={0.8}
          >
            {submitting ? (
              <ActivityIndicator color={theme.colors.white} size="small" />
            ) : (
              <>
                <MaterialIcons name="person-add" size={22} color={theme.colors.white} style={{ marginRight: 6 }} />
                <Text style={styles.submitButtonText}>Onboard & Provision Customer</Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingHorizontal: theme.spacing.containerPadding, paddingTop: 16, paddingBottom: Platform.OS === 'ios' ? 120 : 100 },
  label: { fontSize: 13, fontWeight: '700', color: theme.colors.textPrimary, marginTop: 12, marginBottom: 4 },
  sectionHeader: { ...theme.typography.titleMd, fontSize: 15, color: theme.colors.primary, marginTop: 24, marginBottom: 8, borderTopWidth: 1, borderTopColor: theme.colors.divider, paddingTop: 16 },
  textInput: { backgroundColor: theme.colors.surface, height: 48, borderRadius: theme.radius.md, paddingHorizontal: 16, fontSize: 14, color: theme.colors.textPrimary, borderWidth: 1, borderColor: theme.colors.divider, marginBottom: 12 },
  dropdownSelector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.colors.surface, height: 48, borderRadius: theme.radius.md, paddingHorizontal: 16, borderWidth: 1, borderColor: theme.colors.divider, marginBottom: 12 },
  selectorText: { fontSize: 14, color: theme.colors.textPrimary },
  dropdownMenu: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.divider, borderRadius: theme.radius.md, marginTop: -8, marginBottom: 12, overflow: 'hidden' },
  dropdownSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
    paddingHorizontal: 12,
    height: 40,
    backgroundColor: theme.colors.surface,
  },
  dropdownSearchInput: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.textPrimary,
    paddingVertical: 0,
  },
  dropdownItem: { paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: theme.colors.divider },
  dropdownItemSelected: { backgroundColor: theme.colors.primaryContainer + '40' },
  dropdownItemText: { fontSize: 13, color: theme.colors.textPrimary },
  dropdownItemTextSelected: { fontSize: 13, color: theme.colors.primary, fontWeight: '700' },
  dropdownEmptyText: { padding: 16, fontSize: 13, color: theme.colors.textSecondary, textAlign: 'center' },
  leadDetailsCard: { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.divider, borderRadius: theme.radius.lg, padding: 16, marginBottom: 16 },
  leadHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  leadTitle: { fontSize: 14, fontWeight: '800', color: theme.colors.textPrimary },
  leadText: { fontSize: 13, color: theme.colors.textSecondary, marginBottom: 4 },
  connTypeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  connTypeBtn: { flex: 1, paddingVertical: 12, borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.colors.divider, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surface },
  connTypeBtnActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  connTypeBtnText: { fontSize: 12, fontWeight: '600', color: theme.colors.textSecondary },
  connTypeBtnTextActive: { color: theme.colors.white },
  detailsBox: { backgroundColor: theme.colors.surfaceContainerLow, padding: 12, borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.colors.divider, marginBottom: 12 },
  detailsBoxTitle: { fontSize: 13, fontWeight: '700', color: theme.colors.textPrimary, marginBottom: 6 },
  detailsBoxText: { fontSize: 12, color: theme.colors.textSecondary, marginBottom: 3 },
  detailsBoxLabel: { fontWeight: '700', color: theme.colors.textPrimary },
  multiselectBox: { borderWidth: 1, borderColor: theme.colors.divider, borderRadius: theme.radius.md, overflow: 'hidden', backgroundColor: theme.colors.surface },
  multiselectRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: theme.colors.divider },
  multiselectRowActive: { backgroundColor: theme.colors.primaryContainer + '30' },
  multiselectText: { fontSize: 13, color: theme.colors.textPrimary },
  multiselectTextActive: { color: theme.colors.primary, fontWeight: '700' },
  autofindBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 46, borderRadius: theme.radius.md, borderWidth: 1.5, borderColor: theme.colors.primary, paddingVertical: 12, backgroundColor: theme.colors.primaryContainer + '10' },
  autofindBtnText: { fontSize: 13, fontWeight: '700', color: theme.colors.primary },
  ontList: { borderWidth: 1, borderColor: theme.colors.divider, borderRadius: theme.radius.md, backgroundColor: theme.colors.surface, maxHeight: 150 },
  ontRow: { padding: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.divider },
  ontRowActive: { backgroundColor: theme.colors.primary },
  ontRowText: { fontSize: 12, color: theme.colors.textPrimary },
  ontRowTextActive: { color: theme.colors.white, fontWeight: '700' },
  addedDeviceCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.surface, padding: 12, borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.colors.divider, marginBottom: 8 },
  addedDeviceTitle: { fontSize: 13, fontWeight: '700', color: theme.colors.textPrimary },
  addedDeviceSub: { fontSize: 11, color: theme.colors.textSecondary, marginTop: 2 },
  addDeviceBox: { backgroundColor: theme.colors.surface, borderStyle: 'dashed', borderWidth: 1.5, borderColor: theme.colors.primary, borderRadius: theme.radius.lg, padding: 16, marginTop: 12 },
  addDeviceBoxTitle: { fontSize: 14, fontWeight: '800', color: theme.colors.primary, marginBottom: 8 },
  smallInput: { backgroundColor: theme.colors.background, height: 40, borderRadius: theme.radius.md, paddingHorizontal: 12, fontSize: 13, color: theme.colors.textPrimary, borderWidth: 1, borderColor: theme.colors.divider, marginBottom: 10 },
  addDeviceInnerBtn: { backgroundColor: theme.colors.primary, paddingVertical: 10, borderRadius: theme.radius.md, alignItems: 'center', marginTop: 10 },
  addDeviceInnerBtnText: { fontSize: 13, fontWeight: '700', color: theme.colors.white },
  wifiRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  addCredBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  addCredBtnText: { fontSize: 13, fontWeight: '700', color: theme.colors.primary, marginLeft: 4 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  toggleLabel: { fontSize: 13, color: theme.colors.textPrimary },
  nettvFieldsCard: {
    backgroundColor: theme.colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: theme.colors.divider,
    borderRadius: theme.radius.md,
    padding: 12,
    marginTop: 4,
    marginBottom: 12,
  },
  submitButton: { flexDirection: 'row', backgroundColor: theme.colors.primary, paddingVertical: 14, borderRadius: theme.radius.lg, alignItems: 'center', justifyContent: 'center', marginTop: 32, ...theme.shadows.soft },
  submitButtonText: { fontSize: 15, fontWeight: '700', color: theme.colors.white },
  disabled: { opacity: 0.6 },
});
